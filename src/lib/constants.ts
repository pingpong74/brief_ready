import type { ProjectDimension } from "../types/audit";

/** Maximum client-request length accepted by the composer and the API. */
export const MAX_INPUT_LENGTH = 10_000;

/** The six dimensions every audit must cover, in display order. */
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
  content_ownership: "Content & ownership",
  constraints_budget: "Constraints & budget",
  definition_of_done: "Definition of done",
};
