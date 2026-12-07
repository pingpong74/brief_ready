import type { IncomingMessage, ServerResponse } from "node:http";
import type { AuditErrorResponse } from "../src/types/audit";
import {
  auditCacheKey,
  readAuditCache,
  writeAuditCache,
} from "./_lib/cache.js";
import { MAX_INPUT_LENGTH } from "./_lib/constants.js";
import { UpstreamQuotaError, upstreamErrorDetails } from "./_lib/errors.js";
import { normalizeInput, verifyAndAssemble } from "./_lib/guardrails.js";
import { isMockEnabled, mockAuditDraft } from "./_lib/mock.js";
import { checkRateLimit, getClientKey } from "./_lib/rateLimit.js";
import { AUDIT_MODEL, callGeminiForAudit } from "./_lib/schema.js";

export { MAX_INPUT_LENGTH };

const MAX_BODY_BYTES = 64 * 1_024;

type ApiRequest = IncomingMessage & { body?: unknown };

function apiError(code: string, message: string): AuditErrorResponse {
  return { error: { code, message } };
}

function sendJson(
  res: ServerResponse,
  status: number,
  payload: unknown,
  extraHeaders?: Record<string, string>,
): void {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Length", Buffer.byteLength(body).toString());
  if (extraHeaders) {
    for (const [name, value] of Object.entries(extraHeaders)) {
      res.setHeader(name, value);
    }
  }
  res.end(body);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readRawBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;

  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_BODY_BYTES) {
      throw new Error("BODY_TOO_LARGE");
    }
    chunks.push(buffer);
  }

  return Buffer.concat(chunks).toString("utf8");
}

function parseJson(raw: string): unknown {
  // Tolerate a UTF-8 BOM, which some editors and PowerShell add to JSON files.
  const cleaned = raw.replace(/^\uFEFF/, "");
  if (!cleaned.trim()) return undefined;
  return JSON.parse(cleaned);
}

/**
 * Vercel parses JSON bodies for us; the local Vite harness does not. Supporting
 * both keeps one handler for production and development.
 */
async function parseBody(req: ApiRequest): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === "string") return parseJson(req.body);
    if (Buffer.isBuffer(req.body)) {
      return parseJson(req.body.toString("utf8"));
    }
    return req.body;
  }

  return parseJson(await readRawBody(req));
}

export default async function handler(
  req: ApiRequest,
  res: ServerResponse,
): Promise<void> {
  try {
    if ((req.method ?? "").toUpperCase() !== "POST") {
      sendJson(
        res,
        405,
        apiError("METHOD_NOT_ALLOWED", "Only POST is supported."),
        { Allow: "POST" },
      );
      return;
    }

    const limit = checkRateLimit(getClientKey(req));
    if (!limit.allowed) {
      sendJson(
        res,
        429,
        apiError(
          "RATE_LIMITED",
          limit.retryAfterSeconds > 60
            ? "The audit service has reached its daily limit. Please try again later."
            : "Too many audit requests. Please wait a moment and try again.",
        ),
        {
          "Retry-After": String(limit.retryAfterSeconds),
          "X-RateLimit-Limit": String(limit.limit),
          "X-RateLimit-Remaining": "0",
        },
      );
      return;
    }

    let body: unknown;
    try {
      body = await parseBody(req);
    } catch (error) {
      const message =
        error instanceof Error && error.message === "BODY_TOO_LARGE"
          ? "Request body is too large."
          : 'Request body must be valid JSON containing a "text" field.';
      sendJson(res, 400, apiError("INVALID_BODY", message));
      return;
    }

    if (!isRecord(body)) {
      sendJson(
        res,
        400,
        apiError("INVALID_INPUT", 'Request body must be a JSON object with a "text" field.'),
      );
      return;
    }

    const { text } = body;
    if (typeof text !== "string") {
      sendJson(
        res,
        400,
        apiError("INVALID_INPUT", 'Field "text" is required and must be a string.'),
      );
      return;
    }

    if (text.trim().length === 0) {
      sendJson(
        res,
        400,
        apiError("INVALID_INPUT", 'Field "text" must not be empty or whitespace-only.'),
      );
      return;
    }

    if (text.length > MAX_INPUT_LENGTH) {
      sendJson(
        res,
        400,
        apiError(
          "INPUT_TOO_LONG",
          `Field "text" must be at most ${MAX_INPUT_LENGTH.toLocaleString("en-US")} characters.`,
        ),
      );
      return;
    }

    const normalized = normalizeInput(text);

    let draft;
    let cacheKey: string | null = null;
    if (isMockEnabled()) {
      draft = mockAuditDraft(normalized);
    } else {
      const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
      if (!apiKey) {
        console.error("audit: GEMINI_API_KEY is not configured");
        sendJson(
          res,
          500,
          apiError(
            "SERVER_MISCONFIGURED",
            "The audit service is not configured. Set GEMINI_API_KEY.",
          ),
        );
        return;
      }

      cacheKey = auditCacheKey(normalized, AUDIT_MODEL);
      const cached = readAuditCache(cacheKey);
      if (cached) {
        sendJson(res, 200, cached, { "X-Audit-Cache": "hit" });
        return;
      }

      try {
        draft = await callGeminiForAudit(normalized, apiKey);
      } catch (error) {
        if (error instanceof UpstreamQuotaError) {
          console.error("audit: Gemini quota exhausted");
          sendJson(
            res,
            429,
            apiError(
              "RATE_LIMITED",
              "The audit service has reached its usage limit. Please try again later.",
            ),
            { "Retry-After": "60" },
          );
          return;
        }

        console.error("audit: Gemini call failed", upstreamErrorDetails(error));
        sendJson(
          res,
          502,
          apiError(
            "UPSTREAM_FAILURE",
            "The audit provider could not complete the request. Please try again.",
          ),
        );
        return;
      }
    }

    let audit;
    try {
      audit = verifyAndAssemble(normalized, draft);
    } catch (error) {
      console.error("audit: assembly failed", error);
      sendJson(
        res,
        500,
        apiError("INTERNAL_ERROR", "The audit could not be assembled."),
      );
      return;
    }

    if (cacheKey) writeAuditCache(cacheKey, audit);

    sendJson(res, 200, audit, {
      "X-Audit-Cache": cacheKey ? "miss" : "bypass",
    });
  } catch (error) {
    console.error("audit: unexpected error", error);
    sendJson(
      res,
      500,
      apiError("INTERNAL_ERROR", "An unexpected server error occurred."),
    );
  }
}
