import { describe, expect, it } from "vitest";
import { getAuditStats } from "../src/lib/auditStats";
import type { AuditItem, AuditStatus, ProjectDimension } from "../src/types/audit";

function item(
  dimension: ProjectDimension,
  status: AuditStatus,
  index: number,
): AuditItem {
  return {
    id: `${dimension}-${index}`,
    dimension,
    status,
    summary: "summary",
    source_quote: status === "missing" ? null : "quote",
    quote_verified: status !== "missing",
    start_index: status === "missing" ? null : 0,
    end_index: status === "missing" ? null : 5,
    reason: "reason",
  };
}

describe("getAuditStats", () => {
  it("counts dimensions separately from findings", () => {
    const stats = getAuditStats([
      item("deliverables", "confirmed", 1),
      item("deliverables", "unclear", 2),
      item("deliverables", "confirmed", 3),
      item("features", "confirmed", 4),
      item("timeline", "unclear", 5),
      item("content_ownership", "missing", 6),
      item("constraints_budget", "missing", 7),
      item("definition_of_done", "missing", 8),
    ]);

    expect(stats.confirmedDimensions).toBe(2);
    expect(stats.totalDimensions).toBe(6);
    expect(stats.confirmedFindings).toBe(3);
    expect(stats.totalFindings).toBe(8);
    expect(stats.dimensionCoverage).toBe(33);
  });

  it("reports full coverage when every dimension has a confirmed finding", () => {
    const stats = getAuditStats(
      (
        [
          "deliverables",
          "features",
          "timeline",
          "content_ownership",
          "constraints_budget",
          "definition_of_done",
        ] as const
      ).map((dimension, index) => item(dimension, "confirmed", index)),
    );

    expect(stats.confirmedDimensions).toBe(6);
    expect(stats.dimensionCoverage).toBe(100);
    expect(stats.confirmedFindings).toBe(6);
    expect(stats.totalFindings).toBe(6);
  });

  it("does not divide by zero when the audit has no items", () => {
    const stats = getAuditStats([]);

    expect(stats.confirmedDimensions).toBe(0);
    expect(stats.confirmedFindings).toBe(0);
    expect(stats.totalFindings).toBe(0);
    expect(stats.dimensionCoverage).toBe(0);
  });
});
