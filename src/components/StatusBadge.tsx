import {
  AlertCircle,
  CheckCircle2,
  CircleDashed,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { AuditStatus } from "@/types/audit";

interface StatusMeta {
  label: string;
  description: string;
  icon: LucideIcon;
  badge: string;
  iconTone: string;
  dot: string;
  border: string;
}

export const STATUS_META: Record<AuditStatus, StatusMeta> = {
  confirmed: {
    label: "Confirmed",
    description: "Backed by a verbatim quote.",
    icon: CheckCircle2,
    badge:
      "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
    iconTone:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    dot: "bg-emerald-500",
    border: "border-l-emerald-400 dark:border-l-emerald-500",
  },
  unclear: {
    label: "Vague",
    description: "Mentioned, but left undefined.",
    icon: AlertCircle,
    badge:
      "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
    iconTone:
      "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    dot: "bg-amber-500",
    border: "border-l-amber-400 dark:border-l-amber-500",
  },
  missing: {
    label: "Missing",
    description: "Not addressed in the request.",
    icon: CircleDashed,
    badge:
      "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
    iconTone:
      "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
    dot: "bg-rose-500",
    border: "border-l-rose-400 dark:border-l-rose-500",
  },
};

export function StatusBadge({ status }: { status: AuditStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;

  return (
    <Badge
      variant="outline"
      className={`gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
    >
      <Icon className="size-3" />
      {meta.label}
    </Badge>
  );
}
