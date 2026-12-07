import type { ProjectDimension } from "../../src/types/audit";
import type { RawAuditDraft, RawAuditItem } from "./guardrails.js";

/**
 * Local-only deterministic stand-in for Gemini, enabled with MOCK_GEMINI=1.
 * It deliberately confirms nothing: it exists so the HTTP layer, guardrails and
 * UI can be exercised without an API key or network access. It is force-disabled
 * when NODE_ENV=production so a stray environment variable can never serve fake
 * audits from a deployment.
 */
export function isMockEnabled(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  const value = (process.env.MOCK_GEMINI ?? "").trim().toLowerCase();
  return value === "1" || value === "true" || value === "yes";
}

function firstSentence(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const terminator = /[.!?](?=\s|$)/.exec(trimmed);
  const sentence = terminator
    ? trimmed.slice(0, terminator.index + 1)
    : trimmed;
  const quote = sentence.trim().slice(0, 240).trim();

  return quote.length >= 3 ? quote : null;
}

function missingItem(
  dimension: ProjectDimension,
  summary: string,
): RawAuditItem {
  return {
    dimension,
    status: "missing",
    summary,
    source_quote: null,
    reason: "Mock mode: no explicit client statement was found for this dimension.",
  };
}

export function mockAuditDraft(text: string): RawAuditDraft {
  const quote = firstSentence(text);

  return {
    items: [
      quote
        ? {
            dimension: "deliverables",
            status: "unclear",
            summary:
              "The request contains a client message, but does not pin down the deliverable scope or format.",
            source_quote: quote,
            reason:
              "Mock mode: the first sentence is quoted verbatim, but nothing is treated as confirmed.",
          }
        : missingItem(
            "deliverables",
            "The request does not describe what should be delivered.",
          ),
      missingItem("features", "No specific features are stated."),
      missingItem("timeline", "No deadline or delivery window is stated."),
      missingItem(
        "content_ownership",
        "Content responsibilities and ownership are not stated.",
      ),
      missingItem("constraints_budget", "No budget or constraints are stated."),
      missingItem(
        "definition_of_done",
        "The client has not defined what finished means.",
      ),
    ],
  };
}
