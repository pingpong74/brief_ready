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

type VagueTopic = "style" | "scope" | "budget" | "timeline" | "quality";

interface VagueTermRule {
  /** Stable key used to deduplicate alternative spellings. */
  canonical: string;
  pattern: RegExp;
  dimension: ProjectDimension;
  topic: VagueTopic;
}

export interface DetectedVagueTerm {
  canonical: string;
  /** The phrase exactly as it appeared in the request. */
  text: string;
  dimension: ProjectDimension;
  topic: VagueTopic;
  index: number;
}

function vaguePattern(...alternatives: string[]): RegExp {
  return new RegExp(`\\b(?:${alternatives.join("|")})\\b`, "i");
}

/**
 * Subjective qualifiers that cannot be verified as requirements. Detection is
 * deterministic, so a clarifying question is raised even when the model accepts
 * the word as confirmed. Consumers still decide how to phrase the question.
 */
const VAGUE_TERM_RULES: readonly VagueTermRule[] = [
  // Visual and tone language that must be pinned down before design work.
  { canonical: "modern", pattern: vaguePattern("modern", "contemporary"), dimension: "deliverables", topic: "style" },
  { canonical: "sleek", pattern: vaguePattern("sleek"), dimension: "deliverables", topic: "style" },
  { canonical: "clean", pattern: vaguePattern("clean"), dimension: "deliverables", topic: "style" },
  { canonical: "minimal", pattern: vaguePattern("minimal", "minimalist"), dimension: "deliverables", topic: "style" },
  { canonical: "simple", pattern: vaguePattern("simple", "simplistic"), dimension: "deliverables", topic: "style" },
  { canonical: "professional", pattern: vaguePattern("professional"), dimension: "deliverables", topic: "style" },
  { canonical: "polished", pattern: vaguePattern("polished"), dimension: "deliverables", topic: "style" },
  { canonical: "premium", pattern: vaguePattern("premium"), dimension: "deliverables", topic: "style" },
  { canonical: "high-end", pattern: vaguePattern("high[- ]end"), dimension: "deliverables", topic: "style" },
  { canonical: "elegant", pattern: vaguePattern("elegant"), dimension: "deliverables", topic: "style" },
  { canonical: "stylish", pattern: vaguePattern("stylish"), dimension: "deliverables", topic: "style" },
  { canonical: "beautiful", pattern: vaguePattern("beautiful", "gorgeous", "good-looking"), dimension: "deliverables", topic: "style" },
  { canonical: "stunning", pattern: vaguePattern("stunning"), dimension: "deliverables", topic: "style" },
  { canonical: "attractive", pattern: vaguePattern("attractive", "eye[- ]catching"), dimension: "deliverables", topic: "style" },
  { canonical: "creative", pattern: vaguePattern("creative"), dimension: "deliverables", topic: "style" },
  { canonical: "unique", pattern: vaguePattern("unique"), dimension: "deliverables", topic: "style" },
  { canonical: "trendy", pattern: vaguePattern("trendy"), dimension: "deliverables", topic: "style" },
  { canonical: "cutting-edge", pattern: vaguePattern("cutting[- ]edge", "futuristic", "next[- ]generation"), dimension: "deliverables", topic: "style" },
  { canonical: "bold", pattern: vaguePattern("bold"), dimension: "deliverables", topic: "style" },
  { canonical: "vibrant", pattern: vaguePattern("vibrant"), dimension: "deliverables", topic: "style" },
  { canonical: "luxurious", pattern: vaguePattern("luxurious", "classy"), dimension: "deliverables", topic: "style" },
  { canonical: "playful", pattern: vaguePattern("playful"), dimension: "deliverables", topic: "style" },
  { canonical: "sophisticated", pattern: vaguePattern("sophisticated", "refined"), dimension: "deliverables", topic: "style" },
  { canonical: "seamless", pattern: vaguePattern("seamless", "intuitive", "user[- ]friendly", "easy to use"), dimension: "deliverables", topic: "style" },
  { canonical: "world-class", pattern: vaguePattern("world[- ]class", "best[- ]in[- ]class", "state[- ]of[- ]the[- ]art"), dimension: "deliverables", topic: "style" },

  // Undefined breadth of the build.
  { canonical: "comprehensive", pattern: vaguePattern("comprehensive", "full[- ]featured", "feature[- ]rich", "extensive"), dimension: "features", topic: "scope" },
  { canonical: "advanced", pattern: vaguePattern("advanced", "enterprise[- ]grade", "production[- ]ready"), dimension: "features", topic: "scope" },

  // Price language that only becomes actionable as a number.
  { canonical: "affordable", pattern: vaguePattern("affordable"), dimension: "constraints_budget", topic: "budget" },
  { canonical: "cheap", pattern: vaguePattern("cheap"), dimension: "constraints_budget", topic: "budget" },
  { canonical: "low-cost", pattern: vaguePattern("low[- ]cost", "cost[- ]effective", "economical"), dimension: "constraints_budget", topic: "budget" },
  { canonical: "budget-friendly", pattern: vaguePattern("budget[- ]friendly"), dimension: "constraints_budget", topic: "budget" },
  { canonical: "reasonable-price", pattern: vaguePattern("reasonable (?:price|rate|budget)"), dimension: "constraints_budget", topic: "budget" },
  { canonical: "competitive-price", pattern: vaguePattern("competitive (?:price|rate|budget)"), dimension: "constraints_budget", topic: "budget" },
  { canonical: "tight-budget", pattern: vaguePattern("tight budget", "limited budget", "flexible budget", "not too expensive"), dimension: "constraints_budget", topic: "budget" },

  // Urgency is not a date.
  { canonical: "asap", pattern: vaguePattern("asap", "as soon as possible"), dimension: "timeline", topic: "timeline" },
  { canonical: "soon", pattern: vaguePattern("soon"), dimension: "timeline", topic: "timeline" },
  { canonical: "urgent", pattern: vaguePattern("urgent", "urgently"), dimension: "timeline", topic: "timeline" },
  { canonical: "right-away", pattern: vaguePattern("right away", "immediately"), dimension: "timeline", topic: "timeline" },
  { canonical: "quickly", pattern: vaguePattern("quickly", "at your earliest convenience"), dimension: "timeline", topic: "timeline" },

  // Quality claims that need measurable acceptance criteria.
  { canonical: "high-quality", pattern: vaguePattern("high[- ]quality", "top[- ]notch", "excellent"), dimension: "definition_of_done", topic: "quality" },
  { canonical: "flawless", pattern: vaguePattern("flawless", "bug[- ]free"), dimension: "definition_of_done", topic: "quality" },
  { canonical: "robust", pattern: vaguePattern("robust", "reliable"), dimension: "definition_of_done", topic: "quality" },
  { canonical: "secure", pattern: vaguePattern("secure"), dimension: "definition_of_done", topic: "quality" },
  { canonical: "scalable", pattern: vaguePattern("scalable"), dimension: "definition_of_done", topic: "quality" },
  { canonical: "high-performance", pattern: vaguePattern("high[- ]performance", "performant"), dimension: "definition_of_done", topic: "quality" },
  { canonical: "smooth", pattern: vaguePattern("smooth"), dimension: "definition_of_done", topic: "quality" },
  { canonical: "works-well", pattern: vaguePattern("works well", "looks good"), dimension: "definition_of_done", topic: "quality" },
];

const VAGUE_RULE_BY_CANONICAL = new Map(
  VAGUE_TERM_RULES.map((rule) => [rule.canonical, rule]),
);

/**
 * Finds every distinct subjective qualifier in the request, in reading order.
 * Whole-word matching keeps "modernise" or "simplest" from matching.
 */
export function findVagueTerms(text: string): DetectedVagueTerm[] {
  const found = new Map<string, DetectedVagueTerm>();

  for (const rule of VAGUE_TERM_RULES) {
    const match = rule.pattern.exec(text);
    if (!match) continue;

    const existing = found.get(rule.canonical);
    if (existing && existing.index <= match.index) continue;

    found.set(rule.canonical, {
      canonical: rule.canonical,
      text: match[0],
      dimension: rule.dimension,
      topic: rule.topic,
      index: match.index,
    });
  }

  return [...found.values()].sort((a, b) => a.index - b.index);
}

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

function formatQuotedTerms(terms: string[]): string {
  const quoted = terms.map((term) => `"${term}"`);
  if (quoted.length <= 1) return quoted[0] ?? "";
  if (quoted.length === 2) return `${quoted[0]} and ${quoted[1]}`;
  return `${quoted.slice(0, -1).join(", ")}, and ${quoted[quoted.length - 1]}`;
}

function vagueQuestion(topic: VagueTopic, terms: string[]): string {
  const quoted = formatQuotedTerms(terms);
  const plural = terms.length > 1;

  switch (topic) {
    case "style":
      return `You described the work as ${quoted}. What ${
        plural ? "do those terms" : "does that term"
      } mean concretely — for example layout, typography, colour, density, and any reference sites?`;
    case "scope":
      return `You described the scope as ${quoted}. Which specific features must the first release include, and which are explicitly out of scope?`;
    case "budget":
      return `What numeric budget range do you mean by ${quoted}?`;
    case "timeline":
      return `What exact date or delivery window do you mean by ${quoted}?`;
    case "quality":
      return `What measurable criteria would make the work count as ${quoted}?`;
    default:
      return `What exactly do you mean by ${quoted}?`;
  }
}

interface VagueGroup {
  dimension: ProjectDimension;
  topic: VagueTopic;
  terms: DetectedVagueTerm[];
}

function groupVagueTerms(terms: DetectedVagueTerm[]): VagueGroup[] {
  const groups: VagueGroup[] = [];

  for (const term of terms) {
    const group = groups.find(
      (candidate) =>
        candidate.dimension === term.dimension &&
        candidate.topic === term.topic,
    );

    if (group) {
      if (!group.terms.some((entry) => entry.canonical === term.canonical)) {
        group.terms.push(term);
      }
      continue;
    }

    groups.push({
      dimension: term.dimension,
      topic: term.topic,
      terms: [term],
    });
  }

  return groups;
}

function questionMentionsTerm(
  question: string,
  term: DetectedVagueTerm,
): boolean {
  const rule = VAGUE_RULE_BY_CANONICAL.get(term.canonical);
  return rule ? rule.pattern.test(question) : false;
}

function reasonAlreadyFlagsTerm(
  reason: string,
  term: DetectedVagueTerm,
): boolean {
  const rule = VAGUE_RULE_BY_CANONICAL.get(term.canonical);
  if (!rule || !rule.pattern.test(reason)) return false;
  return /subjectiv|vague|undefined|not (?:concretely )?defined|unclear|ambig/i.test(
    reason,
  );
}

/**
 * Guarantees a definition question for every subjective term the model did not
 * already ask about. One question covers all uncovered terms in a group.
 */
function buildVaguenessQuestions(
  sourceText: string,
  existing: PrioritizedQuestion[],
): PrioritizedQuestion[] {
  const questions: PrioritizedQuestion[] = [];

  for (const group of groupVagueTerms(findVagueTerms(sourceText))) {
    const uncovered = group.terms.filter(
      (term) =>
        !existing.some((question) =>
          questionMentionsTerm(question.question, term),
        ) &&
        !questions.some((question) =>
          questionMentionsTerm(question.question, term),
        ),
    );

    if (!uncovered.length) continue;

    questions.push({
      rank: questions.length + 1,
      question: vagueQuestion(
        group.topic,
        uncovered.map((term) => term.text),
      ),
      dimension: group.dimension,
    });
  }

  return questions;
}

/**
 * Records subjective wording on the audit item itself, so the reason shown to
 * the user explains why a clarification question was raised. The status is left
 * untouched: concrete facts in the same item stay confirmed.
 */
function noteVagueTerms(
  item: DraftAuditItem,
  detected: DetectedVagueTerm[],
): DraftAuditItem {
  if (item.status === "missing" || !item.source_quote) return item;

  const matches: DetectedVagueTerm[] = [];
  const seen = new Set<string>();

  for (const term of detected) {
    if (seen.has(term.canonical)) continue;
    const rule = VAGUE_RULE_BY_CANONICAL.get(term.canonical);
    if (!rule || !rule.pattern.test(item.source_quote)) continue;
    if (reasonAlreadyFlagsTerm(item.reason, term)) continue;
    seen.add(term.canonical);
    matches.push(term);
  }

  if (!matches.length) return item;

  const quoted = formatQuotedTerms(matches.map((term) => term.text));
  const note =
    matches.length === 1
      ? `Subjective term ${quoted} is not concretely defined in the request.`
      : `Subjective terms ${quoted} are not concretely defined in the request.`;

  return { ...item, reason: appendReason(item.reason, note) };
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
  sourceText: string,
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
  const existing: PrioritizedQuestion[] = [];
  for (const question of parsed) {
    const key = question.question.toLowerCase();
    if (seenQuestions.has(key)) continue;
    seenQuestions.add(key);
    existing.push(question);
    if (existing.length === 6) break;
  }

  // Subjective terms ("modern", "simple", "ASAP", "affordable") outrank the
  // model's generic questions: they are the gaps most likely to cause rework.
  const merged = [
    ...buildVaguenessQuestions(sourceText, existing),
    ...existing,
  ].slice(0, 6);

  // The contract promises 4–6 ranked questions. Fill deterministically when the
  // result is too short, preferring dimensions that are not represented yet.
  for (const dimension of PROJECT_DIMENSIONS) {
    if (merged.length >= 4) break;
    if (merged.some((question) => question.dimension === dimension)) continue;
    merged.push({
      rank: merged.length + 1,
      question: FALLBACK_QUESTIONS[dimension],
      dimension,
    });
  }

  return merged.map((question, index) => ({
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
  const vagueTerms = findVagueTerms(text);
  const rawItems = Array.isArray(draft?.items) ? draft.items : [];

  const items: DraftAuditItem[] = [];
  const seenDimensions = new Set<ProjectDimension>();

  for (const raw of rawItems) {
    if (!raw || typeof raw !== "object") continue;
    const item = buildAuditItem(raw, text);
    if (!item) continue;
    items.push(noteVagueTerms(item, vagueTerms));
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
    prioritized_questions: buildQuestions(text, draft?.prioritized_questions),
  };
}
