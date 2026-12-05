import { Readable } from "node:stream";
import type { IncomingMessage, ServerResponse } from "node:http";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RawAuditDraft } from "../api/_lib/guardrails";

vi.mock("../api/_lib/schema", () => ({
  callGeminiForAudit: vi.fn(),
}));

import { callGeminiForAudit } from "../api/_lib/schema";
import handler, { MAX_INPUT_LENGTH } from "../api/audit";
import type { AuditResponse } from "../src/types/audit";

interface ResponseState {
  statusCode: number;
  headers: Record<string, string | number>;
  body: string;
}

function createResponse(): {
  res: ServerResponse;
  state: ResponseState;
} {
  const state: ResponseState = { statusCode: 200, headers: {}, body: "" };

  const res = {
    get statusCode(): number {
      return state.statusCode;
    },
    set statusCode(value: number) {
      state.statusCode = value;
    },
    setHeader(name: string, value: string | number): void {
      state.headers[name.toLowerCase()] = value;
    },
    end(chunk?: string | Buffer): void {
      if (chunk) state.body += chunk.toString();
    },
  };

  return { res: res as unknown as ServerResponse, state };
}

function createRequest(
  method: string,
  body?: unknown,
): IncomingMessage & { body?: unknown } {
  return { method, body } as unknown as IncomingMessage & { body?: unknown };
}

function createStreamRequest(payload: string): IncomingMessage & {
  body?: unknown;
} {
  const stream = Readable.from([payload]) as unknown as IncomingMessage & {
    body?: unknown;
  };
  Object.assign(stream, { method: "POST" });
  return stream;
}

function parseBody(state: ResponseState): Record<string, unknown> {
  return JSON.parse(state.body) as Record<string, unknown>;
}

const DRAFT: RawAuditDraft = {
  items: [
    {
      dimension: "deliverables",
      status: "confirmed",
      summary: "Five-page website.",
      source_quote: "5-page website",
      reason: "Explicit.",
    },
    {
      dimension: "timeline",
      status: "missing",
      summary: "No deadline stated.",
      source_quote: null,
      reason: "No date.",
    },
  ],
  prioritized_questions: [
    {
      rank: 1,
      question: "What should be delivered?",
      dimension: "deliverables",
    },
    {
      rank: 2,
      question: "Which features are required?",
      dimension: "features",
    },
    {
      rank: 3,
      question: "When is the deadline?",
      dimension: "timeline",
    },
    {
      rank: 4,
      question: "What does done mean?",
      dimension: "definition_of_done",
    },
  ],
};

beforeEach(() => {
  process.env.GEMINI_API_KEY = "test-key";
  delete process.env.MOCK_GEMINI;
  vi.mocked(callGeminiForAudit).mockReset();
});

describe("POST /api/audit", () => {
  it("rejects non-POST methods with 405 and an Allow header", async () => {
    const { res, state } = createResponse();
    await handler(createRequest("GET"), res);

    expect(state.statusCode).toBe(405);
    expect(state.headers.allow).toBe("POST");
    expect(parseBody(state)).toEqual({
      error: {
        code: "METHOD_NOT_ALLOWED",
        message: "Only POST is supported.",
      },
    });
  });

  it("rejects whitespace-only text with 400", async () => {
    const { res, state } = createResponse();
    await handler(createRequest("POST", { text: "   \n\t " }), res);

    expect(state.statusCode).toBe(400);
    expect(parseBody(state).error).toMatchObject({ code: "INVALID_INPUT" });
    expect(callGeminiForAudit).not.toHaveBeenCalled();
  });

  it("rejects missing text with 400", async () => {
    const { res, state } = createResponse();
    await handler(createRequest("POST", {}), res);

    expect(state.statusCode).toBe(400);
    expect(parseBody(state).error).toMatchObject({ code: "INVALID_INPUT" });
  });

  it("rejects text over the 10,000 character cap with 400", async () => {
    const { res, state } = createResponse();
    await handler(
      createRequest("POST", { text: "x".repeat(MAX_INPUT_LENGTH + 1) }),
      res,
    );

    expect(state.statusCode).toBe(400);
    expect(parseBody(state).error).toMatchObject({ code: "INPUT_TOO_LONG" });
    expect(callGeminiForAudit).not.toHaveBeenCalled();
  });

  it("accepts text at exactly the cap", async () => {
    vi.mocked(callGeminiForAudit).mockResolvedValue(DRAFT);
    const { res, state } = createResponse();
    await handler(
      createRequest("POST", { text: "x".repeat(MAX_INPUT_LENGTH) }),
      res,
    );

    expect(state.statusCode).toBe(200);
  });

  it("rejects malformed JSON with 400", async () => {
    const { res, state } = createResponse();
    await handler(createRequest("POST", "{not json"), res);

    expect(state.statusCode).toBe(400);
    expect(parseBody(state).error).toMatchObject({ code: "INVALID_BODY" });
  });

  it("rejects a non-object body with 400", async () => {
    const { res, state } = createResponse();
    await handler(createRequest("POST", ["nope"]), res);

    expect(state.statusCode).toBe(400);
    expect(parseBody(state).error).toMatchObject({ code: "INVALID_INPUT" });
  });

  it("returns a verified audit for a valid request", async () => {
    vi.mocked(callGeminiForAudit).mockResolvedValue(DRAFT);
    const { res, state } = createResponse();

    await handler(
      createRequest("POST", { text: "Build a 5-page website.\r\nBy Friday." }),
      res,
    );

    expect(state.statusCode).toBe(200);
    expect(state.headers["cache-control"]).toBe("no-store");
    expect(callGeminiForAudit).toHaveBeenCalledWith(
      "Build a 5-page website.\nBy Friday.",
      "test-key",
    );

    const audit = parseBody(state) as unknown as AuditResponse;
    expect(audit.original_text).toBe("Build a 5-page website.\nBy Friday.");
    expect(audit.audit_items).toHaveLength(6);
    expect(audit.brief.deliverables).toBe("Five-page website.");
    expect(audit.brief.timeline).toBe("To be confirmed");
    expect(audit.checklist.length).toBeGreaterThan(0);
    expect(audit.prioritized_questions).toHaveLength(4);
  });

  it("reads a raw Node request stream when no parsed body exists", async () => {
    vi.mocked(callGeminiForAudit).mockResolvedValue(DRAFT);
    const { res, state } = createResponse();
    const payload = JSON.stringify({ text: "Build a 5-page website." });

    await handler(createStreamRequest(payload), res);

    expect(state.statusCode).toBe(200);
    expect(callGeminiForAudit).toHaveBeenCalledWith(
      "Build a 5-page website.",
      "test-key",
    );
  });

  it("tolerates a UTF-8 BOM on a raw request body", async () => {
    vi.mocked(callGeminiForAudit).mockResolvedValue(DRAFT);
    const { res, state } = createResponse();
    const payload = `\uFEFF${JSON.stringify({
      text: "Build a 5-page website.",
    })}`;

    await handler(createStreamRequest(payload), res);

    expect(state.statusCode).toBe(200);
    expect(callGeminiForAudit).toHaveBeenCalledWith(
      "Build a 5-page website.",
      "test-key",
    );
  });

  it("returns 502 when the Gemini call fails", async () => {
    vi.mocked(callGeminiForAudit).mockRejectedValue(
      new Error("upstream exploded"),
    );
    const { res, state } = createResponse();

    await handler(createRequest("POST", { text: "A valid request." }), res);

    expect(state.statusCode).toBe(502);
    expect(parseBody(state).error).toMatchObject({
      code: "UPSTREAM_FAILURE",
    });
  });

  it("returns 500 when GEMINI_API_KEY is missing", async () => {
    delete process.env.GEMINI_API_KEY;
    const { res, state } = createResponse();

    await handler(createRequest("POST", { text: "A valid request." }), res);

    expect(state.statusCode).toBe(500);
    expect(parseBody(state).error).toMatchObject({
      code: "SERVER_MISCONFIGURED",
    });
    expect(callGeminiForAudit).not.toHaveBeenCalled();
  });

  it("uses the deterministic mock when MOCK_GEMINI=1", async () => {
    process.env.MOCK_GEMINI = "1";
    const { res, state } = createResponse();

    await handler(
      createRequest("POST", {
        text: "Build me a modern website about architecture.",
      }),
      res,
    );

    expect(state.statusCode).toBe(200);
    expect(callGeminiForAudit).not.toHaveBeenCalled();

    const audit = parseBody(state) as unknown as AuditResponse;
    expect(audit.original_text).toBe(
      "Build me a modern website about architecture.",
    );
    expect(Object.values(audit.brief)).toEqual(
      Array.from({ length: 6 }, () => "To be confirmed"),
    );
    const deliverables = audit.audit_items.find(
      (item) => item.dimension === "deliverables",
    );
    expect(deliverables?.status).toBe("unclear");
    expect(deliverables?.quote_verified).toBe(true);
  });

  it("never uses the mock in production even when MOCK_GEMINI=1", async () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    process.env.MOCK_GEMINI = "1";
    vi.mocked(callGeminiForAudit).mockResolvedValue(DRAFT);

    try {
      const { res, state } = createResponse();
      await handler(createRequest("POST", { text: "A valid request." }), res);

      expect(state.statusCode).toBe(200);
      expect(callGeminiForAudit).toHaveBeenCalledTimes(1);
    } finally {
      process.env.NODE_ENV = previous;
    }
  });
});
