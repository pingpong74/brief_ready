import {
  ArrowDown,
  ArrowUp,
  MessageSquareText,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { DIMENSION_LABELS } from "@/lib/dimensions";
import {
  questionsToPlainText,
  type ReplyTone,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { EditableQuestion } from "@/types/audit";

interface QuestionsPanelProps {
  questions: EditableQuestion[];
  onQuestionsChange: (questions: EditableQuestion[]) => void;
  tone: ReplyTone;
  onToneChange: (tone: ReplyTone) => void;
  reply: string;
  onReplyChange: (value: string) => void;
  replyDirty: boolean;
  onResetReply: () => void;
}

export function QuestionsPanel({
  questions,
  onQuestionsChange,
  tone,
  onToneChange,
  reply,
  onReplyChange,
  replyDirty,
  onResetReply,
}: QuestionsPanelProps) {
  function updateQuestion(id: string, question: string) {
    onQuestionsChange(
      questions.map((entry) =>
        entry.id === id ? { ...entry, question } : entry,
      ),
    );
  }

  function moveQuestion(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(target, 0, item);
    onQuestionsChange(next);
  }

  function addQuestion() {
    onQuestionsChange([
      ...questions,
      {
        id: `question-custom-${Date.now()}`,
        question: "",
        dimension: "deliverables",
      },
    ]);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <MessageSquareText className="size-3.5 text-primary" />
          Ranked by impact. Edit, reorder, or remove anything.
        </p>
        <CopyButton
          value={questionsToPlainText(questions)}
          label="Copy questions"
        />
      </div>

      <div className="space-y-3">
        {questions.map((question, index) => (
          <div
            key={question.id}
            className="rounded-2xl border border-border/80 bg-card/80 p-4 shadow-sm transition-colors focus-within:border-primary/30"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {index + 1}
              </span>

              <div className="min-w-0 flex-1">
                <Textarea
                  value={question.question}
                  onChange={(event) =>
                    updateQuestion(question.id, event.target.value)
                  }
                  placeholder="Type a clarifying question…"
                  aria-label={`Question ${index + 1}`}
                  className="min-h-[32px] resize-none border-0 bg-transparent px-0 py-0 text-sm leading-6 shadow-none focus-visible:ring-0 dark:bg-transparent"
                />

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <Badge
                    variant="outline"
                    className="rounded-full border-border/80 px-2 py-0 text-[10px] font-medium text-muted-foreground"
                  >
                    {DIMENSION_LABELS[question.dimension]}
                  </Badge>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={index === 0}
                      onClick={() => moveQuestion(index, -1)}
                      aria-label={`Move question ${index + 1} up`}
                    >
                      <ArrowUp className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={index === questions.length - 1}
                      onClick={() => moveQuestion(index, 1)}
                      aria-label={`Move question ${index + 1} down`}
                    >
                      <ArrowDown className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() =>
                        onQuestionsChange(
                          questions.filter(
                            (entry) => entry.id !== question.id,
                          ),
                        )
                      }
                      aria-label={`Remove question ${index + 1}`}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={addQuestion}
        className="w-full border-dashed"
      >
        <Plus className="size-3.5" />
        Add question
      </Button>

      <Card className="border-border/80 bg-card/80 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Send className="size-3.5" />
            </span>
            Client reply
          </CardTitle>
          <CardDescription>
            A ready-to-send email built from the questions above. Edit it freely.
          </CardDescription>
          <CardAction>
            <div
              className="inline-flex rounded-lg border border-border/80 bg-muted/60 p-1"
              role="group"
              aria-label="Reply tone"
            >
              {(["concise", "consultative"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={tone === option}
                  onClick={() => onToneChange(option)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors",
                    tone === option
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </CardAction>
        </CardHeader>

        <CardContent className="space-y-3">
          <Textarea
            value={reply}
            onChange={(event) => onReplyChange(event.target.value)}
            aria-label="Client reply email"
            className="min-h-[280px] resize-y border-border/80 bg-background/70 px-3.5 py-3 text-sm leading-6"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 text-[11px]",
                replyDirty ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground",
              )}
            >
              <Sparkles className="size-3" />
              {replyDirty
                ? "Edited draft — switching tone rebuilds it"
                : "Generated from the current questions"}
            </span>

            <div className="flex items-center gap-2">
              {replyDirty ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onResetReply}
                >
                  <RotateCcw className="size-3.5" />
                  Reset draft
                </Button>
              ) : null}
              <CopyButton value={reply} label="Copy reply" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
