import { describe, expect, it } from "vitest";
import { buildReplyEmail, questionsToPlainText } from "../src/lib/format";
import type { EditableQuestion } from "../src/types/audit";

function question(
  id: string,
  text: string,
  dimension: EditableQuestion["dimension"] = "deliverables",
): EditableQuestion {
  return { id, question: text, dimension };
}

describe("buildReplyEmail", () => {
  it("skips blank questions and numbers the rest from 1", () => {
    const reply = buildReplyEmail(
      [
        question("a", "What is the deadline?"),
        question("b", "   "),
        question("c", "Who owns the work?"),
      ],
      "concise",
    );

    expect(reply).toContain("1. What is the deadline?");
    expect(reply).toContain("2. Who owns the work?");
    expect(reply).not.toContain("3.");
    expect(reply).not.toMatch(/^\s*\d+\.\s*$/m);
  });

  it("falls back to the no-questions reply when every question is blank", () => {
    const reply = buildReplyEmail([question("a", " ")], "consultative");
    expect(reply).toContain("I have everything I need");
    expect(reply).not.toMatch(/^\s*\d+\.\s*$/m);
  });
});

describe("questionsToPlainText", () => {
  it("omits blank questions and keeps dimension labels", () => {
    const text = questionsToPlainText([
      question("a", "What is the deadline?", "timeline"),
      question("b", ""),
    ]);

    expect(text).toBe("1. [Timeline] What is the deadline?");
  });

  it("reports no open questions when the list is empty", () => {
    expect(questionsToPlainText([question("a", "  ")])).toBe(
      "No open questions.",
    );
  });
});
