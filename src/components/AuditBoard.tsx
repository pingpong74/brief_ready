import { BadgeCheck, Quote, ShieldAlert } from "lucide-react";
import { DimensionIcon } from "@/components/DimensionIcon";
import { STATUS_META } from "@/components/StatusBadge";
import { DIMENSION_LABELS } from "@/lib/dimensions";
import { cn } from "@/lib/utils";
import type { AuditItem, AuditStatus } from "@/types/audit";

const COLUMN_ORDER: AuditStatus[] = ["confirmed", "unclear", "missing"];

interface AuditBoardProps {
  items: AuditItem[];
  activeHighlight: { start: number; end: number } | null;
  onSelect: (item: AuditItem) => void;
}

export function AuditBoard({
  items,
  activeHighlight,
  onSelect,
}: AuditBoardProps) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {COLUMN_ORDER.map((status) => {
        const meta = STATUS_META[status];
        const Icon = meta.icon;
        const columnItems = items.filter((item) => item.status === status);

        return (
          <section
            key={status}
            aria-label={`${meta.label} dimensions`}
            className="flex min-w-0 flex-col rounded-2xl border border-border/70 bg-muted/30 p-2.5"
          >
            <header className="flex items-start justify-between gap-2 px-1 pb-2.5">
              <div className="flex min-w-0 flex-1 items-start gap-2">
                <span
                  className={cn(
                    "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg",
                    meta.iconTone,
                  )}
                >
                  <Icon className="size-3.5" />
                </span>
                <div className="min-w-0">
                  <h3 className="truncate text-xs font-semibold tracking-tight">
                    {meta.label}
                  </h3>
                  <p className="text-[10px] leading-4 text-muted-foreground">
                    {meta.description}
                  </p>
                </div>
              </div>
              <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-background px-1.5 text-[10px] font-semibold tabular-nums text-muted-foreground ring-1 ring-border/70">
                {columnItems.length}
              </span>
            </header>

            <div className="flex flex-1 flex-col gap-2">
              {columnItems.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border/80 px-3 py-6 text-center text-[11px] leading-4 text-muted-foreground">
                  Nothing here yet.
                </p>
              ) : (
                columnItems.map((item) => {
                  const isActive =
                    item.start_index !== null &&
                    item.end_index !== null &&
                    activeHighlight?.start === item.start_index &&
                    activeHighlight?.end === item.end_index;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelect(item)}
                      aria-pressed={isActive}
                      className={cn(
                        "group w-full rounded-xl border border-border/70 bg-card p-3 text-left shadow-sm outline-none transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/40",
                        isActive &&
                          "border-primary/40 ring-2 ring-primary/25",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="flex min-w-0 items-start gap-1.5 text-[10px] font-semibold uppercase leading-3 tracking-[0.06em] text-muted-foreground">
                          <DimensionIcon
                            dimension={item.dimension}
                            className="mt-px size-3.5 shrink-0 text-primary"
                          />
                          <span className="break-words">
                            {DIMENSION_LABELS[item.dimension]}
                          </span>
                        </span>

                        {item.status !== "missing" ? (
                          <span
                            role="img"
                            aria-label={
                              item.quote_verified
                                ? "Quote verified against the client request"
                                : "Quote could not be verified"
                            }
                            title={
                              item.quote_verified
                                ? "Verified against the client request"
                                : "Quote could not be verified"
                            }
                            className={cn(
                              "shrink-0",
                              item.quote_verified
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-amber-600 dark:text-amber-400",
                            )}
                          >
                            {item.quote_verified ? (
                              <BadgeCheck className="size-3.5" />
                            ) : (
                              <ShieldAlert className="size-3.5" />
                            )}
                          </span>
                        ) : null}
                      </div>

                      <p className="mt-2 break-words text-[13px] font-medium leading-5 text-foreground">
                        {item.summary}
                      </p>
                      <p className="mt-1 line-clamp-2 break-words text-[11px] leading-4 text-muted-foreground">
                        {item.reason}
                      </p>

                      {item.source_quote ? (
                        <p className="mt-2 flex items-start gap-1 text-[10px] leading-4 text-muted-foreground">
                          <Quote className="mt-0.5 size-2.5 shrink-0 text-primary" />
                          <span className="line-clamp-1 italic">
                            &ldquo;{item.source_quote}&rdquo;
                          </span>
                        </p>
                      ) : (
                        <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
                          No source quote
                        </p>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
