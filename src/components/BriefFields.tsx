import { BadgeCheck, PencilLine } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { DimensionIcon } from "@/components/DimensionIcon";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DIMENSION_LABELS, PROJECT_DIMENSIONS } from "@/lib/dimensions";
import { briefToMarkdown } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  ChecklistItem,
  ProjectBrief,
  ProjectDimension,
} from "@/types/audit";

interface BriefFieldsProps {
  brief: ProjectBrief;
  onBriefChange: (dimension: ProjectDimension, value: string) => void;
  checklist: ChecklistItem[];
}

function isUnresolved(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return normalized.length === 0 || normalized === "to be confirmed";
}

export function BriefFields({
  brief,
  onBriefChange,
  checklist,
}: BriefFieldsProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <PencilLine className="size-3.5 text-primary" />
          Every field is editable. Changes stay in this browser session.
        </p>
        <CopyButton
          value={briefToMarkdown(brief, checklist)}
          label="Copy brief"
        />
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {PROJECT_DIMENSIONS.map((dimension) => {
          const value = brief[dimension];
          const unresolved = isUnresolved(value);

          return (
            <div
              key={dimension}
              className={cn(
                "rounded-xl border p-4 transition-colors focus-within:ring-2 focus-within:ring-primary/10",
                unresolved
                  ? "border-amber-200 bg-amber-50/60 focus-within:border-amber-300 dark:border-amber-500/25 dark:bg-amber-500/[0.07] dark:focus-within:border-amber-500/40"
                  : "border-border/80 bg-card/80 focus-within:border-primary/30",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor={`brief-${dimension}`}
                  className="flex min-w-0 items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
                >
                  <DimensionIcon
                    dimension={dimension}
                    className="size-3.5 shrink-0"
                  />
                  <span className="truncate">
                    {DIMENSION_LABELS[dimension]}
                  </span>
                </Label>
                {unresolved ? (
                  <Badge
                    variant="outline"
                    className="shrink-0 rounded-full border-amber-200 bg-amber-100/70 px-2 py-0 text-[10px] font-semibold text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                  >
                    To clarify
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="shrink-0 rounded-full border-emerald-200 bg-emerald-50 px-2 py-0 text-[10px] font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                  >
                    <BadgeCheck className="size-2.5" />
                    Ready
                  </Badge>
                )}
              </div>

              <Textarea
                id={`brief-${dimension}`}
                value={value}
                onChange={(event) =>
                  onBriefChange(dimension, event.target.value)
                }
                aria-label={`${DIMENSION_LABELS[dimension]} brief field`}
                placeholder="Add the missing detail, or send the matching question."
                className={cn(
                  "mt-2.5 min-h-[88px] resize-none border-0 bg-transparent px-0 py-0 pt-1 text-sm leading-6 shadow-none focus-visible:ring-0 dark:bg-transparent",
                  unresolved
                    ? "text-amber-900 dark:text-amber-200"
                    : "text-foreground/90",
                )}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
