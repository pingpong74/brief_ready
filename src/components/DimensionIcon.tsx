import {
  BadgeCheck,
  CalendarDays,
  FileText,
  Layers,
  Package,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { ProjectDimension } from "@/types/audit";

const DIMENSION_ICONS: Record<ProjectDimension, LucideIcon> = {
  deliverables: Package,
  features: Layers,
  timeline: CalendarDays,
  content_ownership: FileText,
  constraints_budget: Wallet,
  definition_of_done: BadgeCheck,
};

export function DimensionIcon({
  dimension,
  className,
}: {
  dimension: ProjectDimension;
  className?: string;
}) {
  const Icon = DIMENSION_ICONS[dimension];
  return <Icon className={className} />;
}
