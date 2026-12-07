import type { AuditItem } from "../types/audit";
import { PROJECT_DIMENSIONS } from "./constants";

export interface AuditStats {
  confirmedDimensions: number;
  totalDimensions: number;
  confirmedFindings: number;
  totalFindings: number;
  dimensionCoverage: number;
}

/**
 * A dimension counts as confirmed when at least one of its findings is backed by
 * a verified quote. Findings are counted separately so a dimension that is only
 * partly pinned down still shows how much evidence exists.
 */
export function getAuditStats(items: AuditItem[]): AuditStats {
  const confirmedDimensions = new Set(
    items
      .filter((item) => item.status === "confirmed")
      .map((item) => item.dimension),
  ).size;
  const confirmedFindings = items.filter(
    (item) => item.status === "confirmed",
  ).length;
  const totalDimensions = PROJECT_DIMENSIONS.length;

  return {
    confirmedDimensions,
    totalDimensions,
    confirmedFindings,
    totalFindings: items.length,
    dimensionCoverage: Math.round(
      (confirmedDimensions / totalDimensions) * 100,
    ),
  };
}
