import type { ProjectDimension } from "../../src/types/audit";

/**
 * Vercel compiles only the files inside `api/` and loads them as native ES
 * modules, so a runtime import from `../src/lib/constants` fails with
 * ERR_MODULE_NOT_FOUND. The API keeps its own copy of the constants it needs;
 * `tests/constants.test.ts` fails if this drifts from `src/lib/constants.ts`.
 */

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
