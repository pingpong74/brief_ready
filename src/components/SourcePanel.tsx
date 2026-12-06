import { useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  Loader2,
  MousePointerClick,
  PencilLine,
  Quote,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MAX_INPUT_LENGTH } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface SourcePanelProps {
  text: string;
  highlight: { start: number; end: number } | null;
  isReauditing: boolean;
  onReaudit: (text: string) => void;
}

export function SourcePanel({
  text,
  highlight,
  isReauditing,
  onReaudit,
}: SourcePanelProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text);
  const markRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setDraft(text);
  }, [text]);

  useEffect(() => {
    if (!highlight) return;
    markRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [highlight]);

  function renderText() {
    if (!highlight) return text;
    const { start, end } = highlight;
    if (start < 0 || end > text.length || start >= end) return text;

    return (
      <>
        {text.slice(0, start)}
        <mark
          ref={markRef}
          className="rounded-[3px] bg-amber-200/80 px-0.5 text-foreground ring-1 ring-amber-300/70 dark:bg-amber-400/25 dark:ring-amber-400/40"
        >
          {text.slice(start, end)}
        </mark>
        {text.slice(end)}
      </>
    );
  }

  return (
    <section
      aria-label="Client request"
      className="overflow-hidden rounded-2xl border border-border/80 bg-card/70 shadow-sm backdrop-blur"
    >
      <div
        className={cn(
          "grid gap-4 p-4 sm:p-5",
          !editing && "lg:grid-cols-[minmax(0,1fr)_15rem]",
        )}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Quote className="size-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold tracking-tight">
                  Client request
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  The single source of truth for this audit.
                </p>
              </div>
            </div>

            {isReauditing ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
                <Loader2 className="size-3.5 animate-spin" />
                Re-auditing…
              </span>
            ) : editing ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDraft(text);
                  setEditing(false);
                }}
              >
                <X className="size-3.5" />
                Cancel
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditing(true)}
              >
                <PencilLine className="size-3.5" />
                Edit request
              </Button>
            )}
          </div>

          {editing ? (
            <div className="mt-3 space-y-3">
              <Textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={6}
                maxLength={MAX_INPUT_LENGTH}
                disabled={isReauditing}
                aria-label="Edit the client request"
                className="min-h-[160px] resize-y border-border/80 bg-background/80 px-3.5 py-3 text-sm leading-6"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] text-muted-foreground">
                  {draft.length.toLocaleString("en-US")} /{" "}
                  {MAX_INPUT_LENGTH.toLocaleString("en-US")}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setDraft(text);
                      setEditing(false);
                    }}
                  >
                    Discard
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isReauditing || draft.trim().length === 0}
                    onClick={() => onReaudit(draft)}
                  >
                    {isReauditing ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <BadgeCheck className="size-3.5" />
                    )}
                    {isReauditing ? "Re-auditing…" : "Re-audit request"}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-3 max-h-36 overflow-y-auto rounded-xl border border-border/70 bg-background/60 p-4">
              <p className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground/90">
                {renderText()}
              </p>
            </div>
          )}
        </div>

        {!editing ? (
          <aside className="hidden border-l border-border/70 pl-5 lg:block">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              How to read this
            </p>
            <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-5 text-muted-foreground">
              <MousePointerClick className="mt-0.5 size-3.5 shrink-0 text-primary" />
              Click any card on the board to highlight the sentence it was
              verified against.
            </p>
            <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-5 text-muted-foreground">
              <BadgeCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
              Nothing outside this text is treated as confirmed.
            </p>
            <p className="mt-3 text-[10px] tabular-nums text-muted-foreground">
              {text.length.toLocaleString("en-US")} characters
            </p>
          </aside>
        ) : null}
      </div>
    </section>
  );
}
