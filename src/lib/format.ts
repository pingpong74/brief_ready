import type {
  ChecklistItem,
  EditableQuestion,
  ProjectBrief,
} from "@/types/audit";
import { DIMENSION_LABELS, PROJECT_DIMENSIONS } from "./dimensions";

export type ReplyTone = "concise" | "consultative";

export function briefToMarkdown(
  brief: ProjectBrief,
  checklist: ChecklistItem[],
): string {
  const lines: string[] = ["# Project brief", ""];

  for (const dimension of PROJECT_DIMENSIONS) {
    lines.push(`## ${DIMENSION_LABELS[dimension]}`, "");
    lines.push(brief[dimension].trim() || "To be confirmed", "");
  }

  lines.push("## Checklist", "");
  if (checklist.length === 0) {
    lines.push("_No checklist items yet._");
  } else {
    for (const item of checklist) {
      lines.push(`- [${item.completed ? "x" : " "}] ${item.label.trim()}`);
    }
  }

  return `${lines.join("\n").trim()}\n`;
}

/** Drops blank questions so the copy/export never emits an empty numbered line. */
function nonEmptyQuestions(questions: EditableQuestion[]): EditableQuestion[] {
  return questions.filter((question) => question.question.trim().length > 0);
}

export function questionsToPlainText(questions: EditableQuestion[]): string {
  const answered = nonEmptyQuestions(questions);
  if (answered.length === 0) return "No open questions.";
  return answered
    .map(
      (question, index) =>
        `${index + 1}. [${DIMENSION_LABELS[question.dimension]}] ${question.question.trim()}`,
    )
    .join("\n");
}

export function buildReplyEmail(
  questions: EditableQuestion[],
  tone: ReplyTone,
): string {
  const answered = nonEmptyQuestions(questions);
  if (answered.length === 0) {
    return "Hi,\n\nThanks for the brief — I have everything I need to put a proposal together.\n\nBest regards,";
  }

  const numbered = answered
    .map((question, index) => `${index + 1}. ${question.question.trim()}`)
    .join("\n");

  if (tone === "concise") {
    return `Hi,\n\nA few quick questions before I can quote this accurately:\n\n${numbered}\n\nThanks!`;
  }

  return `Hi,\n\nThank you for the brief. Before I can put together an accurate proposal, I need to clarify a few points:\n\n${numbered}\n\nOnce I have your answers, I'll send a fixed-scope proposal with timeline and cost.\n\nBest regards,`;
}

/** Clipboard helper with a legacy fallback for non-secure browser contexts. */
export async function copyText(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {
      // Permission can be denied; fall through to the legacy path.
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  try {
    if (!document.execCommand("copy")) {
      throw new Error("The browser refused the copy command.");
    }
  } finally {
    document.body.removeChild(textarea);
  }
}
