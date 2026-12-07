import type { AuditItem } from "../types/audit";
import { PROJECT_DIMENSIONS } from "./constants";

export interface AuditStats {
  confirmedDimensions: number;
  totalDimensions: number;
  dimensionCoverage: number;
}

/**
 * A dimension counts as confirmed when at least one of its findings is backed by
 * a verified quote. The percentage is always confirmed dimensions divided by
 * the six fixed project dimensions.
 */
export function getAuditStats(items: AuditItem[]): AuditStats {
  const confirmedDimensions = new Set(
    items
      .filter((item) => item.status === "confirmed")
      .map((item) => item.dimension),
  ).size;
  const totalDimensions = PROJECT_DIMENSIONS.length;

  return {
    confirmedDimensions,
    totalDimensions,
    dimensionCoverage: Math.round(
      (confirmedDimensions / totalDimensions) * 100,
    ),
  };
}
