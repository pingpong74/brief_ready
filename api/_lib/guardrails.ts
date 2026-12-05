import type {
  AuditItem,
  AuditResponse,
  AuditStatus,
  ChecklistItem,
  PrioritizedQuestion,
  ProjectBrief,
  ProjectDimension,
} from "../../src/types/audit";

/**
 * The six dimensions the audit must always cover. Every response is guaranteed
 * to contain at least one item for each, even when the model omits one.
 */
export const PROJECT_DIMENSIONS = [
  "deliverables",
  "features",
  "timeline",
  "content_ownership",
  "constraints_budget",
  "definition_of_done",
] as const satisfies readonly ProjectDimension[];

export const DIMENSION_LABELS: Record<ProjectDimension, string> = {
  deliverables: "Deliverables",
  features: "Features",
  timeline: "Timeline",
  content_ownership: "Content & Ownership",
  constraints_budget: "Constraints & Budget",
  definition_of_done: "Definition of Done",
};

export const TO_BE_CONFIRMED = "To be confirmed";
export const UNVERIFIED_QUOTE_NOTE =
  "Quote could not be verified verbatim in original text.";

/** Shape the model is asked to return (ids and offsets are assigned in code). */
export interface RawAuditItem {
  dimension?: string | null;
  status?: string | null;
  summary?: string | null;
  source_quote?: string | null;
  reason?: string | null;
}

export interface RawPrioritizedQuestion {
  rank?: number | string | null;
  question?: string | null;
  dimension?: string | null;
}

export interface RawAuditDraft {
  items?: RawAuditItem[] | null;
  prioritized_questions?: RawPrioritizedQuestion[] | null;
}

export interface QuoteLocation {
  start: number;
  end: number;
  /** The exact original casing, sliced from the source text. */
  quote: string;
}

const DIMENSION_SET: ReadonlySet<string> = new Set(PROJECT_DIMENSIONS);

const FALLBACK_QUESTIONS: Record<ProjectDimension, string> = {
  deliverables:
    "What exactly should be delivered at the end of the project, and in which formats?",
  features: "Which specific features are required for the first release?",
  timeline: "What is the target launch date or deadline for this project?",
  content_ownership:
    "Who will provide the content, and who will own the final work?",
  constraints_budget:
    "What budget range and technical constraints should the proposal respect?",
  definition_of_done:
    "What does a successful final delivery look like to you?",
};

function isProjectDimension(value: string): value is ProjectDimension {
  return DIMENSION_SET.has(value);
}

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function appendReason(reason: string, note: string): string {
  return reason ? `${reason} ${note}` : note;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Normalizes Windows/old-Mac line endings to `\n`. Every returned offset is an
 * index into this normalized string, which is also returned as `original_text`.
 */
export function normalizeInput(input: string): string {
  return input.replace(/\r\n?/g, "\n");
}

/**
 * Finds a quote in the source text. Exact match wins; a case-insensitive match
 * is the only fallback. The returned span always points at the original text,
 * so the UI can highlight exactly what the client wrote.
 */
export function locateQuote(
  text: string,
  rawQuote: string,
): QuoteLocation | null {
  const needle = rawQuote.trim();
  if (!needle) return null;

  const exactStart = text.indexOf(needle);
  if (exactStart !== -1) {
    const exactEnd = exactStart + needle.length;
    return {
      start: exactStart,
      end: exactEnd,
      quote: text.slice(exactStart, exactEnd),
    };
  }

  // Use a regex instead of lowercasing both sides so offsets and character
  // counts always refer to the original (Unicode case folding can change length).
  const match = new RegExp(escapeRegExp(needle), "i").exec(text);
  if (!match) return null;

  const start = match.index;
  const end = start + match[0].length;
  return { start, end, quote: text.slice(start, end) };
}

type DraftAuditItem = Omit<AuditItem, "id">;

function buildAuditItem(
  raw: RawAuditItem,
  sourceText: string,
): DraftAuditItem | null {
  const dimension = asText(raw.dimension).trim();
  if (!isProjectDimension(dimension)) return null;

  const status = asText(raw.status).trim().toLowerCase();
  if (status !== "confirmed" && status !== "unclear" && status !== "missing") {
    return null;
  }

  const summary = asText(raw.summary).trim() || "No summary was provided.";
  const reason = asText(raw.reason).trim();

  if (status === "missing") {
    return {
      dimension,
      status,
      summary,
      source_quote: null,
      quote_verified: false,
      start_index: null,
      end_index: null,
      reason:
        reason || "The client request does not address this dimension.",
    };
  }

  const rawQuote = asText(raw.source_quote);
  if (!rawQuote.trim()) {
    return {
      dimension,
      status: "unclear",
      summary,
      source_quote: null,
      quote_verified: false,
      start_index: null,
      end_index: null,
      reason: appendReason(
        reason,
        "No source quote was provided, so the item cannot be verified.",
      ),
    };
  }

  const location = locateQuote(sourceText, rawQuote);
  if (!location) {
    return {
      dimension,
      status: "unclear",
      summary,
      source_quote: rawQuote.trim(),
      quote_verified: false,
      start_index: null,
      end_index: null,
      reason: appendReason(reason, UNVERIFIED_QUOTE_NOTE),
    };
  }

  return {
    dimension,
    status: status as AuditStatus,
    summary,
    source_quote: location.quote,
    quote_verified: true,
    start_index: location.start,
    end_index: location.end,
    reason,
  };
}

function dedupeStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const key = value.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(value.trim());
  }
  return result;
}

function buildBrief(items: AuditItem[]): ProjectBrief {
  const brief = {} as ProjectBrief;
  for (const dimension of PROJECT_DIMENSIONS) {
    const summaries = items
      .filter(
        (item) =>
          item.dimension === dimension && item.status === "confirmed",
      )
      .map((item) => item.summary);
    const unique = dedupeStrings(summaries);
    brief[dimension] = unique.length ? unique.join("\n") : TO_BE_CONFIRMED;
  }
  return brief;
}

function buildChecklist(items: AuditItem[]): ChecklistItem[] {
  const checklist: ChecklistItem[] = [];
  const seenLabels = new Set<string>();

  for (const item of items) {
    if (item.status !== "confirmed") continue;
    if (item.dimension !== "deliverables" && item.dimension !== "features") {
      continue;
    }
    const label = item.summary.trim();
    const key = label.toLowerCase();
    if (!key || seenLabels.has(key)) continue;
    seenLabels.add(key);
    checklist.push({
      id: `check-${checklist.length + 1}`,
      label,
      confirmed: true,
      completed: false,
    });
  }

  for (const dimension of PROJECT_DIMENSIONS) {
    const isResolved = items.some(
      (item) =>
        item.dimension === dimension && item.status === "confirmed",
    );
    if (isResolved) continue;

    checklist.push({
      id: `check-${checklist.length + 1}`,
      label: `${DIMENSION_LABELS[dimension]}: ${TO_BE_CONFIRMED}`,
      confirmed: false,
      completed: false,
    });
  }

  return checklist;
}

function buildQuestions(
  rawQuestions: RawPrioritizedQuestion[] | null | undefined,
): PrioritizedQuestion[] {
  const candidates = Array.isArray(rawQuestions) ? rawQuestions : [];
  const parsed: PrioritizedQuestion[] = [];

  for (const raw of candidates) {
    if (!raw || typeof raw !== "object") continue;

    const dimension = asText(raw.dimension).trim();
    if (!isProjectDimension(dimension)) continue;

    const question = asText(raw.question).trim();
    if (!question) continue;

    const rankValue =
      typeof raw.rank === "number" ? raw.rank : Number(raw.rank);
    parsed.push({
      rank: Number.isFinite(rankValue) ? rankValue : parsed.length + 1,
      question,
      dimension,
    });
  }

  parsed.sort((a, b) => a.rank - b.rank);

  const seenQuestions = new Set<string>();
  const result: PrioritizedQuestion[] = [];
  for (const question of parsed) {
    const key = question.question.toLowerCase();
    if (seenQuestions.has(key)) continue;
    seenQuestions.add(key);
    result.push(question);
    if (result.length === 6) break;
  }

  // The contract promises 4–6 ranked questions. Fill deterministically when the
  // model returns too few, preferring dimensions that are not represented yet.
  for (const dimension of PROJECT_DIMENSIONS) {
    if (result.length >= 4) break;
    if (result.some((question) => question.dimension === dimension)) continue;
    result.push({
      rank: result.length + 1,
      question: FALLBACK_QUESTIONS[dimension],
      dimension,
    });
  }

  return result.map((question, index) => ({
    ...question,
    rank: index + 1,
  }));
}

/**
 * Stage 2 of the pipeline: pure, deterministic verification and assembly.
 *
 * - Every quote is checked against the normalized source text.
 * - Unverifiable `confirmed` items are downgraded to `unclear`.
 * - Offsets always point into `original_text`.
 * - All six dimensions are present.
 * - Brief and checklist are built only from verified `confirmed` items.
 */
export function verifyAndAssemble(
  originalText: string,
  draft: RawAuditDraft | null | undefined,
): AuditResponse {
  const text = normalizeInput(originalText);
  const rawItems = Array.isArray(draft?.items) ? draft.items : [];

  const items: DraftAuditItem[] = [];
  const seenDimensions = new Set<ProjectDimension>();

  for (const raw of rawItems) {
    if (!raw || typeof raw !== "object") continue;
    const item = buildAuditItem(raw, text);
    if (!item) continue;
    items.push(item);
    seenDimensions.add(item.dimension);
  }

  for (const dimension of PROJECT_DIMENSIONS) {
    if (seenDimensions.has(dimension)) continue;
    items.push({
      dimension,
      status: "missing",
      summary: "No information was provided for this dimension.",
      source_quote: null,
      quote_verified: false,
      start_index: null,
      end_index: null,
      reason: "The model did not return an analysis item for this dimension.",
    });
  }

  items.sort(
    (a, b) =>
      PROJECT_DIMENSIONS.indexOf(a.dimension) -
      PROJECT_DIMENSIONS.indexOf(b.dimension),
  );

  const auditItems: AuditItem[] = items.map((item, index) => ({
    id: `item-${index + 1}`,
    ...item,
  }));

  return {
    original_text: text,
    audit_items: auditItems,
    brief: buildBrief(auditItems),
    checklist: buildChecklist(auditItems),
    prioritized_questions: buildQuestions(draft?.prioritized_questions),
  };
}
