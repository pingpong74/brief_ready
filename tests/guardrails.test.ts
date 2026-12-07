import { describe, expect, it } from "vitest";
import {
  DIMENSION_LABELS,
  PROJECT_DIMENSIONS,
  TO_BE_CONFIRMED,
  UNVERIFIED_QUOTE_NOTE,
  findVagueTerms,
  locateQuote,
  normalizeInput,
  verifyAndAssemble,
} from "../api/_lib/guardrails";
import type { RawAuditDraft } from "../api/_lib/guardrails";

const CLIENT_TEXT = [
  "We need a 5-page marketing website for our architecture studio by March 15.",
  "We will provide the copy and photos.",
  "Budget is $8,000.",
  "The site must include a projects gallery and a contact form.",
  "Final payment is due on delivery.",
].join("\n");

function fullDraft(): RawAuditDraft {
  return {
    items: [
      {
        dimension: "deliverables",
        status: "confirmed",
        summary: "Five-page marketing website.",
        source_quote: "5-page marketing website",
        reason: "The page count and deliverable type are explicit.",
      },
      {
        dimension: "features",
        status: "confirmed",
        summary: "Projects gallery and contact form.",
        source_quote: "projects gallery and a contact form",
        reason: "Both features are explicitly required.",
      },
      {
        dimension: "timeline",
        status: "confirmed",
        summary: "Delivered by March 15.",
        source_quote: "by March 15",
        reason: "A deadline is stated.",
      },
      {
        dimension: "content_ownership",
        status: "confirmed",
        summary: "The client provides copy and photos.",
        source_quote: "We will provide the copy and photos.",
        reason: "Content responsibility is explicit.",
      },
      {
        dimension: "constraints_budget",
        status: "confirmed",
        summary: "Budget of $8,000.",
        source_quote: "Budget is $8,000.",
        reason: "The budget is explicit.",
      },
      {
        dimension: "definition_of_done",
        status: "missing",
        summary: "No acceptance criteria were stated.",
        source_quote: null,
        reason: "The request never defines finished.",
      },
    ],
  };
}

describe("normalizeInput", () => {
  it("converts CRLF and lone CR to LF", () => {
    expect(normalizeInput("a\r\nb\rc\nd")).toBe("a\nb\nc\nd");
  });
});

describe("locateQuote", () => {
  it("returns exact offsets and original casing", () => {
    const location = locateQuote(CLIENT_TEXT, "Budget is $8,000.");
    expect(location).not.toBeNull();
    expect(location?.start).toBe(CLIENT_TEXT.indexOf("Budget is $8,000."));
    expect(location?.quote).toBe("Budget is $8,000.");
    expect(location?.end).toBe(
      CLIENT_TEXT.indexOf("Budget is $8,000.") + "Budget is $8,000.".length,
    );
  });

  it("falls back to a case-insensitive match while keeping source casing", () => {
    const location = locateQuote(CLIENT_TEXT, "BUDGET IS $8,000.");
    expect(location).not.toBeNull();
    expect(location?.quote).toBe("Budget is $8,000.");
  });

  it("handles quotes containing regex metacharacters", () => {
    const text = "Budget is $8,000 (approx.) per phase.";
    const location = locateQuote(text, "Budget is $8,000 (approx.)");
    expect(location?.start).toBe(0);
    expect(location?.end).toBe("Budget is $8,000 (approx.)".length);
  });

  it("returns null when the quote is absent", () => {
    expect(locateQuote(CLIENT_TEXT, "within ninety days")).toBeNull();
  });

  it("ignores empty or whitespace-only quotes", () => {
    expect(locateQuote(CLIENT_TEXT, "   ")).toBeNull();
  });
});

describe("verifyAndAssemble", () => {
  it("verifies quotes, maps offsets and assembles all six dimensions", () => {
    const result = verifyAndAssemble(CLIENT_TEXT, fullDraft());

    expect(result.original_text).toBe(CLIENT_TEXT);
    expect(result.audit_items).toHaveLength(6);
    expect(result.audit_items.map((item) => item.dimension)).toEqual([
      ...PROJECT_DIMENSIONS,
    ]);
    expect(result.audit_items.map((item) => item.id)).toEqual([
      "item-1",
      "item-2",
      "item-3",
      "item-4",
      "item-5",
      "item-6",
    ]);

    for (const item of result.audit_items) {
      if (item.status === "missing") {
        expect(item.quote_verified).toBe(false);
        expect(item.source_quote).toBeNull();
        expect(item.start_index).toBeNull();
        expect(item.end_index).toBeNull();
      } else {
        expect(item.quote_verified).toBe(true);
        expect(item.start_index).not.toBeNull();
        expect(item.end_index).not.toBeNull();
        expect(
          result.original_text.slice(
            item.start_index ?? -1,
            item.end_index ?? -1,
          ),
        ).toBe(item.source_quote);
      }
    }
  });

  it("builds the brief only from verified confirmed items", () => {
    const result = verifyAndAssemble(CLIENT_TEXT, fullDraft());

    expect(result.brief.deliverables).toBe("Five-page marketing website.");
    expect(result.brief.features).toBe("Projects gallery and contact form.");
    expect(result.brief.timeline).toBe("Delivered by March 15.");
    expect(result.brief.content_ownership).toBe(
      "The client provides copy and photos.",
    );
    expect(result.brief.constraints_budget).toBe("Budget of $8,000.");
    expect(result.brief.definition_of_done).toBe(TO_BE_CONFIRMED);
  });

  it("marks confirmed deliverables and features on the checklist", () => {
    const result = verifyAndAssemble(CLIENT_TEXT, fullDraft());

    const confirmed = result.checklist.filter((item) => item.confirmed);
    expect(confirmed).toHaveLength(2);
    expect(confirmed.map((item) => item.label)).toEqual([
      "Five-page marketing website.",
      "Projects gallery and contact form.",
    ]);
    expect(confirmed.every((item) => item.completed === false)).toBe(true);

    const unresolved = result.checklist.filter((item) => !item.confirmed);
    expect(unresolved).toHaveLength(1);
    expect(unresolved[0]?.label).toBe(
      `${DIMENSION_LABELS.definition_of_done}: ${TO_BE_CONFIRMED}`,
    );
  });

  it("downgrades a confirmed item when its quote cannot be verified", () => {
    const draft = fullDraft();
    const timeline = draft.items?.[2];
    if (!timeline) throw new Error("fixture missing timeline item");
    timeline.source_quote = "within ninety days";

    const result = verifyAndAssemble(CLIENT_TEXT, draft);
    const item = result.audit_items.find(
      (candidate) => candidate.dimension === "timeline",
    );

    expect(item?.status).toBe("unclear");
    expect(item?.quote_verified).toBe(false);
    expect(item?.start_index).toBeNull();
    expect(item?.end_index).toBeNull();
    expect(item?.reason).toContain(UNVERIFIED_QUOTE_NOTE);
    expect(result.brief.timeline).toBe(TO_BE_CONFIRMED);
    expect(result.checklist.map((entry) => entry.label)).toContain(
      `${DIMENSION_LABELS.timeline}: ${TO_BE_CONFIRMED}`,
    );
  });

  it("keeps a verified unclear item out of the brief", () => {
    const draft = fullDraft();
    const budget = draft.items?.[4];
    if (!budget) throw new Error("fixture missing budget item");
    budget.status = "unclear";
    budget.summary = "Budget is mentioned but unclear.";

    const result = verifyAndAssemble(CLIENT_TEXT, draft);
    const item = result.audit_items.find(
      (candidate) => candidate.dimension === "constraints_budget",
    );

    expect(item?.status).toBe("unclear");
    expect(item?.quote_verified).toBe(true);
    expect(result.brief.constraints_budget).toBe(TO_BE_CONFIRMED);
  });

  it("inserts missing items for dimensions the model omitted", () => {
    const result = verifyAndAssemble("Hello there.", {});

    expect(result.audit_items).toHaveLength(6);
    expect(result.audit_items.every((item) => item.status === "missing")).toBe(
      true,
    );
    expect(Object.values(result.brief)).toEqual(
      Array.from({ length: 6 }, () => TO_BE_CONFIRMED),
    );
    expect(result.checklist).toHaveLength(6);
    expect(result.checklist.every((item) => item.confirmed === false)).toBe(
      true,
    );
    expect(result.prioritized_questions).toHaveLength(6);
    expect(
      result.prioritized_questions.map((question) => question.dimension),
    ).toEqual([...PROJECT_DIMENSIONS]);
  });

  it("enforces null evidence fields for missing items", () => {
    const result = verifyAndAssemble(CLIENT_TEXT, {
      items: [
        {
          dimension: "constraints_budget",
          status: "missing",
          summary: "Budget is not stated.",
          source_quote: "Budget is $8,000.",
          reason: "No budget.",
        },
      ],
    });

    const item = result.audit_items.find(
      (candidate) => candidate.dimension === "constraints_budget",
    );
    expect(item?.status).toBe("missing");
    expect(item?.source_quote).toBeNull();
    expect(item?.quote_verified).toBe(false);
    expect(item?.start_index).toBeNull();
    expect(item?.end_index).toBeNull();
  });

  it("downgrades confirmed items that have no quote", () => {
    const result = verifyAndAssemble(CLIENT_TEXT, {
      items: [
        {
          dimension: "deliverables",
          status: "confirmed",
          summary: "A website.",
          source_quote: null,
          reason: "Claimed.",
        },
      ],
    });

    const item = result.audit_items.find(
      (candidate) => candidate.dimension === "deliverables",
    );
    expect(item?.status).toBe("unclear");
    expect(item?.quote_verified).toBe(false);
    expect(item?.source_quote).toBeNull();
  });

  it("normalizes CRLF before computing offsets", () => {
    const text = "Build a site.\r\nBudget is $5,000.";
    const result = verifyAndAssemble(text, {
      items: [
        {
          dimension: "constraints_budget",
          status: "confirmed",
          summary: "Budget of $5,000.",
          source_quote: "Budget is $5,000.",
          reason: "Explicit.",
        },
      ],
    });

    expect(result.original_text).toBe("Build a site.\nBudget is $5,000.");
    const item = result.audit_items.find(
      (candidate) => candidate.dimension === "constraints_budget",
    );
    expect(item?.start_index).toBe("Build a site.\n".length);
    expect(item?.source_quote).toBe("Budget is $5,000.");
  });

  it("joins multiple verified confirmed summaries per dimension", () => {
    const result = verifyAndAssemble(CLIENT_TEXT, {
      items: [
        {
          dimension: "deliverables",
          status: "confirmed",
          summary: "Marketing website.",
          source_quote: "marketing website",
          reason: "Explicit.",
        },
        {
          dimension: "deliverables",
          status: "confirmed",
          summary: "Five pages.",
          source_quote: "5-page",
          reason: "Explicit.",
        },
      ],
    });

    expect(result.brief.deliverables).toBe("Marketing website.\nFive pages.");
  });

  it("asks one question per missing dimension when no items are returned", () => {
    const result = verifyAndAssemble(CLIENT_TEXT, { items: [] });

    expect(result.prioritized_questions).toHaveLength(6);
    expect(
      result.prioritized_questions.map((question) => question.dimension),
    ).toEqual([...PROJECT_DIMENSIONS]);
    expect(result.prioritized_questions.map((question) => question.rank)).toEqual(
      [1, 2, 3, 4, 5, 6],
    );
    expect(result.prioritized_questions[0]?.question).toContain("delivered");
  });

  it("creates one question per unclear item without a cap", () => {
    const result = verifyAndAssemble(CLIENT_TEXT, {
      items: [
        {
          dimension: "deliverables",
          status: "unclear",
          summary: "Website scope is vague.",
          source_quote: "5-page marketing website",
          reason: "Needs detail.",
        },
        {
          dimension: "features",
          status: "unclear",
          summary: "Gallery is vague.",
          source_quote: "projects gallery",
          reason: "Needs detail.",
        },
        {
          dimension: "timeline",
          status: "unclear",
          summary: "Deadline is vague.",
          source_quote: "by March 15",
          reason: "Needs detail.",
        },
        {
          dimension: "content_ownership",
          status: "unclear",
          summary: "Ownership is vague.",
          source_quote: "We will provide the copy and photos.",
          reason: "Needs detail.",
        },
        {
          dimension: "constraints_budget",
          status: "unclear",
          summary: "Budget is vague.",
          source_quote: "Budget is $8,000.",
          reason: "Needs detail.",
        },
        {
          dimension: "definition_of_done",
          status: "unclear",
          summary: "Done is vague.",
          source_quote: "Final payment is due on delivery.",
          reason: "Needs detail.",
        },
        {
          dimension: "deliverables",
          status: "unclear",
          summary: "Website type is vague.",
          source_quote: "marketing website",
          reason: "Needs detail.",
        },
        {
          dimension: "features",
          status: "unclear",
          summary: "Contact form is vague.",
          source_quote: "contact form",
          reason: "Needs detail.",
        },
      ],
    });

    expect(result.prioritized_questions).toHaveLength(8);
    expect(result.prioritized_questions.map((question) => question.rank)).toEqual(
      [1, 2, 3, 4, 5, 6, 7, 8],
    );
  });

  it("ignores invalid dimensions and statuses instead of corrupting output", () => {
    const result = verifyAndAssemble(CLIENT_TEXT, {
      items: [
        {
          dimension: "pricing",
          status: "confirmed",
          summary: "Unknown dimension.",
          source_quote: "Budget is $8,000.",
          reason: "Invalid.",
        },
        {
          dimension: "timeline",
          status: "maybe",
          summary: "Invalid status.",
          source_quote: "by March 15",
          reason: "Invalid.",
        },
      ],
    });

    expect(result.audit_items).toHaveLength(6);
    expect(result.audit_items.every((item) => item.status === "missing")).toBe(
      true,
    );
  });
});

describe("findVagueTerms", () => {
  it("finds subjective style words in reading order", () => {
    const terms = findVagueTerms(
      "Build me a modern, simple website with a clean look.",
    );

    expect(terms.map((term) => term.text)).toEqual([
      "modern",
      "simple",
      "clean",
    ]);
    expect(terms.every((term) => term.dimension === "deliverables")).toBe(true);
  });

  it("ignores concrete requests", () => {
    expect(
      findVagueTerms(
        "Build a 5-page marketing website by March 15. The budget is $8,000. Include a gallery and a contact form.",
      ),
    ).toEqual([]);
  });

  it("matches whole words only", () => {
    const terms = findVagueTerms("Modernise the simplest layout quickly.");

    expect(terms.map((term) => term.canonical)).toEqual(["quickly"]);
  });

  it("preserves the original casing in the detected phrase", () => {
    const terms = findVagueTerms("Need it ASAP.");
    const asap = terms.find((term) => term.canonical === "asap");

    expect(asap?.text).toBe("ASAP");
    expect(asap?.dimension).toBe("timeline");
  });
});

describe("vagueness questions", () => {
  it("adds a targeted question for an undefined style term", () => {
    const result = verifyAndAssemble(
      "Build me a modern website about architecture.",
      {
        items: [
          {
            dimension: "deliverables",
            status: "unclear",
            summary: "A website with an undefined visual style.",
            source_quote: "modern website",
            reason: "The style is subjective.",
          },
        ],
      },
    );

    expect(result.prioritized_questions).toHaveLength(6);
    const first = result.prioritized_questions[0];
    expect(first?.dimension).toBe("deliverables");
    expect(first?.question).toContain('"modern"');
    expect(first?.question.toLowerCase()).toContain("mean concretely");

    const deliverables = result.audit_items.find(
      (item) => item.dimension === "deliverables",
    );
    expect(deliverables?.reason).toContain('Subjective term "modern"');
  });

  it("groups several vague terms into one question", () => {
    const result = verifyAndAssemble(
      "I need a simple, clean landing page for my startup.",
      {
        items: [
          {
            dimension: "deliverables",
            status: "unclear",
            summary: "The visual style is undefined.",
            source_quote: "simple, clean landing page",
            reason: "The style is subjective.",
          },
        ],
      },
    );

    expect(result.prioritized_questions).toHaveLength(6);
    const first = result.prioritized_questions[0];
    expect(first?.dimension).toBe("deliverables");
    expect(first?.question).toContain('"simple"');
    expect(first?.question).toContain('"clean"');
  });

  it("covers budget, timeline and style wording separately", () => {
    const result = verifyAndAssemble(
      "We need a clean landing page ASAP with an affordable budget.",
      {
        items: [
          {
            dimension: "deliverables",
            status: "unclear",
            summary: "The visual style is undefined.",
            source_quote: "clean landing page",
            reason: "The style is subjective.",
          },
          {
            dimension: "timeline",
            status: "unclear",
            summary: "The deadline is vague.",
            source_quote: "ASAP",
            reason: "Urgency is not a date.",
          },
          {
            dimension: "constraints_budget",
            status: "unclear",
            summary: "The budget is vague.",
            source_quote: "affordable budget",
            reason: "The budget is subjective.",
          },
        ],
      },
    );

    const questions = result.prioritized_questions.map((entry) => entry.question);
    expect(questions.some((question) => question.includes('"clean"'))).toBe(
      true,
    );
    expect(questions.some((question) => question.includes('"ASAP"'))).toBe(true);
    expect(
      questions.some((question) => question.includes('"affordable"')),
    ).toBe(true);
    expect(result.prioritized_questions).toHaveLength(6);
  });

  it("groups quality claims into one definition-of-done question", () => {
    const result = verifyAndAssemble(
      "Please deliver a high-quality, robust build.",
      {
        items: [
          {
            dimension: "definition_of_done",
            status: "unclear",
            summary: "The quality bar is undefined.",
            source_quote: "high-quality, robust build",
            reason: "The quality terms are subjective.",
          },
        ],
      },
    );

    const question = result.prioritized_questions.find(
      (entry) => entry.dimension === "definition_of_done",
    );
    expect(question?.question).toContain('"high-quality"');
    expect(question?.question).toContain('"robust"');
  });

  it("asks one question for the vague term in a finding", () => {
    const result = verifyAndAssemble("Build a modern website.", {
      items: [
        {
          dimension: "deliverables",
          status: "unclear",
          summary: "The visual style is undefined.",
          source_quote: "modern website",
          reason: "The style is subjective.",
        },
      ],
    });

    expect(result.prioritized_questions).toHaveLength(6);
    expect(
      result.prioritized_questions.filter((entry) =>
        entry.question.includes('"modern"'),
      ),
    ).toHaveLength(1);
  });

  it("asks exactly one question per vague and missing finding", () => {
    const result = verifyAndAssemble(
      "We need a modern website ASAP with an affordable budget and a high-quality finish.",
      {
        items: [
          {
            dimension: "deliverables",
            status: "unclear",
            summary: "The visual style is undefined.",
            source_quote: "modern website",
            reason: "The style is subjective.",
          },
          {
            dimension: "features",
            status: "confirmed",
            summary: "A website.",
            source_quote: "website",
            reason: "Explicit.",
          },
          {
            dimension: "timeline",
            status: "unclear",
            summary: "The deadline is vague.",
            source_quote: "ASAP",
            reason: "Urgency is not a date.",
          },
          {
            dimension: "content_ownership",
            status: "missing",
            summary: "No ownership terms.",
            source_quote: null,
            reason: "Not mentioned.",
          },
          {
            dimension: "constraints_budget",
            status: "unclear",
            summary: "The budget is vague.",
            source_quote: "affordable budget",
            reason: "The budget is subjective.",
          },
          {
            dimension: "definition_of_done",
            status: "unclear",
            summary: "The quality bar is undefined.",
            source_quote: "high-quality finish",
            reason: "The quality terms are subjective.",
          },
        ],
      },
    );

    expect(result.prioritized_questions).toHaveLength(5);
    expect(
      result.prioritized_questions.map((question) => question.dimension),
    ).toEqual([
      "deliverables",
      "timeline",
      "constraints_budget",
      "definition_of_done",
      "content_ownership",
    ]);
    expect(result.prioritized_questions.map((question) => question.rank)).toEqual(
      [1, 2, 3, 4, 5],
    );
  });

  it("notes the vague term without discarding confirmed concrete facts", () => {
    const result = verifyAndAssemble("Build a modern 5-page website.", {
      items: [
        {
          dimension: "deliverables",
          status: "confirmed",
          summary: "Five-page website.",
          source_quote: "modern 5-page website",
          reason: "The page count is explicit.",
        },
      ],
    });

    const deliverables = result.audit_items.find(
      (item) => item.dimension === "deliverables",
    );
    expect(deliverables?.status).toBe("confirmed");
    expect(deliverables?.reason).toContain('Subjective term "modern"');
    expect(result.brief.deliverables).toBe("Five-page website.");
  });

  it("does not repeat a vagueness note the model already wrote", () => {
    const result = verifyAndAssemble("Build a modern website.", {
      items: [
        {
          dimension: "deliverables",
          status: "unclear",
          summary: "A website with an undefined style.",
          source_quote: "modern website",
          reason:
            'The word "modern" is subjective and its visual meaning is undefined.',
        },
      ],
    });

    const deliverables = result.audit_items.find(
      (item) => item.dimension === "deliverables",
    );
    expect(deliverables?.reason).not.toContain("Subjective term");
  });
});
