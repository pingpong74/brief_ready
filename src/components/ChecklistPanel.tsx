import { BadgeCheck, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { ChecklistItem } from "@/types/audit";

interface ChecklistPanelProps {
  checklist: ChecklistItem[];
  onChecklistChange: (items: ChecklistItem[]) => void;
}

export function ChecklistPanel({
  checklist,
  onChecklistChange,
}: ChecklistPanelProps) {
  const completed = checklist.filter((item) => item.completed).length;

  function updateItem(id: string, patch: Partial<ChecklistItem>) {
    onChecklistChange(
      checklist.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  function addItem() {
    onChecklistChange([
      ...checklist,
      {
        id: `check-custom-${Date.now()}`,
        label: "New deliverable",
        confirmed: true,
        completed: false,
      },
    ]);
  }

  return (
    <div className="rounded-xl border border-border/80 bg-card/70 p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <BadgeCheck className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold tracking-tight">
              Deliverables checklist
            </h3>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {completed} of {checklist.length} complete · edit labels or add
              your own
            </p>
          </div>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={addItem}>
          <Plus className="size-3.5" />
          Add item
        </Button>
      </div>

      <div className="mt-3 space-y-2">
        {checklist.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border/80 px-4 py-6 text-center text-xs text-muted-foreground">
            No checklist items yet. Add the deliverables you want to track.
          </p>
        ) : (
          checklist.map((item, index) => (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/60 px-3.5 py-2.5 transition-colors focus-within:border-primary/30"
            >
              <Checkbox
                checked={item.completed}
                onCheckedChange={() =>
                  updateItem(item.id, { completed: !item.completed })
                }
                aria-label={`Mark ${item.label || "item"} complete`}
              />
              <Input
                value={item.label}
                onChange={(event) =>
                  updateItem(item.id, { label: event.target.value })
                }
                aria-label={`Checklist item ${index + 1}`}
                className={cn(
                  "h-9 flex-1 border-0 bg-transparent px-0 text-sm text-ellipsis shadow-none focus-visible:ring-0 dark:bg-transparent",
                  item.completed && "text-muted-foreground line-through",
                )}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() =>
                  onChecklistChange(
                    checklist.filter((entry) => entry.id !== item.id),
                  )
                }
                aria-label={`Remove ${item.label || "checklist item"}`}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
