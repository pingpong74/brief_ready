/**
 * Raised when Gemini rejects a request for quota/rate reasons (HTTP 429). The
 * handler maps it to its own 429 instead of a generic 502, so the client can
 * tell "out of quota" apart from "the provider is broken".
 */
export class UpstreamQuotaError extends Error {
  constructor(message = "Gemini quota exhausted.") {
    super(message);
    this.name = "UpstreamQuotaError";
  }
}

/** True for rate-limit or quota-exhaustion responses from the provider. */
export function isQuotaError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;

  const candidate = error as {
    status?: unknown;
    code?: unknown;
    message?: unknown;
  };

  if (candidate.status === 429) return true;
  if (candidate.code === "RESOURCE_EXHAUSTED") return true;

  const message =
    typeof candidate.message === "string" ? candidate.message : "";
  return /RESOURCE_EXHAUSTED|\bquota\b/i.test(message);
}

/**
 * Reduces an upstream error to non-sensitive fields for logs. SDK messages can
 * echo request content, so they are deliberately not logged.
 */
export function upstreamErrorDetails(
  error: unknown,
): Record<string, string | number> {
  if (!error || typeof error !== "object") {
    return { type: typeof error };
  }

  const candidate = error as {
    name?: unknown;
    status?: unknown;
    code?: unknown;
  };

  const details: Record<string, string | number> = {};
  if (typeof candidate.name === "string" && candidate.name) {
    details.name = candidate.name;
  }
  if (typeof candidate.status === "number") {
    details.status = candidate.status;
  }
  if (typeof candidate.code === "string" && candidate.code) {
    details.code = candidate.code;
  }
  return details;
}
