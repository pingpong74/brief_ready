import type { ProjectDimension } from "@/types/audit";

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

export const DIMENSION_QUESTIONS: Record<ProjectDimension, string> = {
  deliverables:
    "What exactly should be delivered, and in which formats or quantities?",
  features: "Which specific features must the first release include?",
  timeline: "What is the target launch date or deadline?",
  content_ownership:
    "Who will provide the content, and who will own the final work?",
  constraints_budget:
    "What budget range and technical constraints should the proposal respect?",
  definition_of_done:
    "What measurable result will make this delivery feel finished?",
};
