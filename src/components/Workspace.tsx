import { useEffect, useRef, useState } from "react";
import { AlertTriangle, LayoutGrid, PencilLine } from "lucide-react";
import { AuditBoard } from "@/components/AuditBoard";
import { BriefFields } from "@/components/BriefFields";
import { ChecklistPanel } from "@/components/ChecklistPanel";
import { QuestionsPanel } from "@/components/QuestionsPanel";
import { SourcePanel } from "@/components/SourcePanel";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { PROJECT_DIMENSIONS } from "@/lib/dimensions";
import { buildReplyEmail, type ReplyTone } from "@/lib/format";
import type {
  AuditItem,
  AuditResponse,
  ChecklistItem,
  EditableQuestion,
  ProjectBrief,
  ProjectDimension,
} from "@/types/audit";

interface WorkspaceProps {
  audit: AuditResponse;
  onReaudit: (text: string) => void;
  isReauditing: boolean;
  error: string | null;
}

function toEditableQuestions(audit: AuditResponse): EditableQuestion[] {
  return audit.prioritized_questions.map((question, index) => ({
    id: `question-${index + 1}`,
    question: question.question,
    dimension: question.dimension,
  }));
}

export function Workspace({
  audit,
  onReaudit,
  isReauditing,
  error,
}: WorkspaceProps) {
  const [brief, setBrief] = useState<ProjectBrief>(audit.brief);
  const [checklist, setChecklist] = useState<ChecklistItem[]>(audit.checklist);
  const [questions, setQuestions] = useState<EditableQuestion[]>(() =>
    toEditableQuestions(audit),
  );
  const [tone, setTone] = useState<ReplyTone>("consultative");
  const [reply, setReply] = useState(() =>
    buildReplyEmail(toEditableQuestions(audit), "consultative"),
  );
  const [replyDirty, setReplyDirty] = useState(false);
  const [activeHighlight, setActiveHighlight] = useState<{
    start: number;
    end: number;
  } | null>(null);
  const [tab, setTab] = useState("brief");
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Move focus to the result heading after a completed audit so keyboard and
  // screen-reader users are not dropped back on <body>.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    if (replyDirty) return;
    setReply(buildReplyEmail(questions, tone));
  }, [questions, tone, replyDirty]);

  const resolvedDimensions = new Set(
    audit.audit_items
      .filter((item) => item.status === "confirmed")
      .map((item) => item.dimension),
  ).size;
  const clarity = Math.round(
    (resolvedDimensions / PROJECT_DIMENSIONS.length) * 100,
  );

  function handleBriefChange(dimension: ProjectDimension, value: string) {
    setBrief((current) => ({ ...current, [dimension]: value }));
  }

  function handleSelectItem(item: AuditItem) {
    if (item.start_index === null || item.end_index === null) {
      setActiveHighlight(null);
      return;
    }
    setActiveHighlight({ start: item.start_index, end: item.end_index });
  }

  function handleToneChange(nextTone: ReplyTone) {
    setTone(nextTone);
    setReplyDirty(false);
    setReply(buildReplyEmail(questions, nextTone));
  }

  function handleReaudit(text: string) {
    setActiveHighlight(null);
    onReaudit(text);
  }

  return (
    <main className="mx-auto max-w-[1400px] px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <section className="overflow-hidden rounded-3xl border border-border/80 bg-card/80 shadow-sm backdrop-blur">
        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-center">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">
              Audit complete
            </p>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="mt-2 text-balance font-display text-3xl leading-tight tracking-[-0.02em] outline-none sm:text-4xl"
            >
              Your verified scope audit
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
              What the client committed to, what they left vague, and the
              questions that close the gap. Nothing here was invented.
            </p>
          </div>

          <div className="rounded-2xl border border-border/70 bg-background/60 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Scope clarity
              </span>
              <span className="text-lg font-semibold tabular-nums tracking-tight">
                {clarity}%
              </span>
            </div>
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={clarity}
              aria-label="Scope clarity"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500"
                style={{ width: `${clarity}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] tabular-nums text-muted-foreground">
              {resolvedDimensions} of {PROJECT_DIMENSIONS.length} dimensions
              confirmed
            </p>
          </div>
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-semibold">The re-audit could not finish</p>
            <p className="mt-0.5 text-rose-800 dark:text-rose-300">{error}</p>
            <p className="mt-1 text-rose-800/90 dark:text-rose-300/90">
              Your request is still in the editor above. Everything below shows
              the previous audit.
            </p>
          </div>
        </div>
      ) : null}

      <div className="mt-5">
        <SourcePanel
          text={audit.original_text}
          highlight={activeHighlight}
          isReauditing={isReauditing}
          onReaudit={handleReaudit}
        />
      </div>

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-2">
        <section
          aria-labelledby="scope-breakdown-heading"
          className="min-w-0 rounded-3xl border border-border/80 bg-card/60 p-4 shadow-sm backdrop-blur sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <LayoutGrid className="size-4" />
              </span>
              <div>
                <h2
                  id="scope-breakdown-heading"
                  className="text-sm font-semibold tracking-tight"
                >
                  Scope breakdown
                </h2>
                <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">
                  Confirmed, vague, and missing. Click any card to trace its
                  quote.
                </p>
              </div>
            </div>
            <span className="rounded-full border border-border/80 bg-background/60 px-2.5 py-1 text-[10px] font-semibold tabular-nums text-muted-foreground">
              {audit.audit_items.length} findings
            </span>
          </div>

          <div className="mt-4">
            <AuditBoard
              items={audit.audit_items}
              activeHighlight={activeHighlight}
              onSelect={handleSelectItem}
            />
          </div>
        </section>

        <section
          aria-labelledby="responses-heading"
          className="min-w-0 rounded-3xl border border-border/80 bg-card/60 p-4 shadow-sm backdrop-blur sm:p-5"
        >
          <div className="flex items-start gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <PencilLine className="size-4" />
            </span>
            <div>
              <h2
                id="responses-heading"
                className="text-sm font-semibold tracking-tight"
              >
                Your responses
              </h2>
              <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">
                Draft the brief, track deliverables, and send the gap-closing
                questions. Edits stay in this session.
              </p>
            </div>
          </div>

          <Tabs value={tab} onValueChange={setTab} className="mt-4">
            <TabsList className="w-full">
              <TabsTrigger value="brief" className="text-xs sm:text-sm">
                Brief
              </TabsTrigger>
              <TabsTrigger value="checklist" className="text-xs sm:text-sm">
                Checklist
                <span className="ml-1 hidden rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground sm:inline">
                  {checklist.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="questions" className="text-xs sm:text-sm">
                Questions &amp; reply
              </TabsTrigger>
            </TabsList>

            <TabsContent value="brief" className="mt-4">
              <BriefFields
                brief={brief}
                onBriefChange={handleBriefChange}
                checklist={checklist}
              />
            </TabsContent>

            <TabsContent value="checklist" className="mt-4">
              <ChecklistPanel
                checklist={checklist}
                onChecklistChange={setChecklist}
              />
            </TabsContent>

            <TabsContent value="questions" className="mt-4">
              <QuestionsPanel
                questions={questions}
                onQuestionsChange={setQuestions}
                tone={tone}
                onToneChange={handleToneChange}
                reply={reply}
                onReplyChange={(value) => {
                  setReply(value);
                  setReplyDirty(true);
                }}
                replyDirty={replyDirty}
                onResetReply={() => {
                  setReplyDirty(false);
                  setReply(buildReplyEmail(questions, tone));
                }}
              />
            </TabsContent>
          </Tabs>
        </section>
      </div>
    </main>
  );
}
