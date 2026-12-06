/**
 * Shared contract between the stateless audit API and every frontend phase.
 * Locking this shape in Phase 1 keeps Phases 2–4 from needing backend rewrites.
 */

export type ProjectDimension =
  | "deliverables"
  | "features"
  | "timeline"
  | "content_ownership"
  | "constraints_budget"
  | "definition_of_done";

export type AuditStatus = "confirmed" | "unclear" | "missing";

export interface AuditItem {
  id: string;
  dimension: ProjectDimension;
  status: AuditStatus;
  summary: string;
  source_quote: string | null;
  quote_verified: boolean;
  start_index: number | null;
  end_index: number | null;
  reason: string;
}

export interface ProjectBrief {
  deliverables: string;
  features: string;
  timeline: string;
  content_ownership: string;
  constraints_budget: string;
  definition_of_done: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  confirmed: boolean;
  completed: boolean;
}

export interface PrioritizedQuestion {
  rank: number;
  question: string;
  dimension: ProjectDimension;
}

/** Frontend-only question with a stable key for editing and reordering. */
export interface EditableQuestion {
  id: string;
  question: string;
  dimension: ProjectDimension;
}

export interface AuditResponse {
  original_text: string;
  audit_items: AuditItem[];
  brief: ProjectBrief;
  checklist: ChecklistItem[];
  prioritized_questions: PrioritizedQuestion[];
}

/** Clean JSON error body returned for every non-2xx response. */
export interface AuditErrorResponse {
  error: {
    code: string;
    message: string;
  };
}
