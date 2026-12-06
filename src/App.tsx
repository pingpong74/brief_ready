import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Landing } from "@/components/Landing";
import { Workspace } from "@/components/Workspace";
import { Toaster } from "@/components/ui/sonner";
import { MAX_INPUT_LENGTH } from "@/lib/constants";
import type { AuditErrorResponse, AuditResponse } from "@/types/audit";

/** Hard client-side ceiling so a stalled function cannot hang the UI. */
const REQUEST_TIMEOUT_MS = 45_000;

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as Partial<AuditErrorResponse>;
    const message = body.error?.message;
    if (typeof message === "string" && message.trim().length > 0) {
      return message;
    }
  } catch {
    // Fall through to the status-based message below.
  }
  return `The audit request failed (HTTP ${response.status}).`;
}

function isAuditResponse(value: unknown): value is AuditResponse {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<AuditResponse>;
  return (
    typeof candidate.original_text === "string" &&
    Array.isArray(candidate.audit_items) &&
    typeof candidate.brief === "object" &&
    candidate.brief !== null &&
    Array.isArray(candidate.checklist) &&
    Array.isArray(candidate.prioritized_questions)
  );
}

export default function App() {
  const [input, setInput] = useState("");
  const [audit, setAudit] = useState<AuditResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    if (!audit) return;
    window.scrollTo(0, 0);
    const timer = window.setTimeout(() => window.scrollTo(0, 0), 60);
    return () => window.clearTimeout(timer);
  }, [audit, runId]);

  async function runAudit(text: string, mode: "new" | "reaudit") {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    setIsLoading(true);
    setError(null);
    setInput(trimmed);
    if (mode === "new") setAudit(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS,
    );

    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
        signal: controller.signal,
      });

      if (!response.ok) {
        setError(await getErrorMessage(response));
        return;
      }

      const data: unknown = await response.json();
      if (!isAuditResponse(data)) {
        setError("The audit service returned an unexpected response.");
        return;
      }

      setAudit(data);
      setRunId((current) => current + 1);
      window.scrollTo(0, 0);
    } catch (requestError) {
      if (controller.signal.aborted) {
        setError(
          "The audit took too long to respond. Please check your connection and try again.",
        );
        return;
      }

      setError(
        requestError instanceof Error
          ? `Could not reach the audit service: ${requestError.message}`
          : "Could not reach the audit service.",
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  }

  function handleNewAudit() {
    setAudit(null);
    setError(null);
    window.scrollTo(0, 0);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header hasAudit={audit !== null} onNewAudit={handleNewAudit} />

      {audit ? (
        <Workspace
          key={runId}
          audit={audit}
          onReaudit={(text) => runAudit(text, "reaudit")}
          isReauditing={isLoading}
          error={error}
        />
      ) : (
        <Landing
          value={input}
          onChange={setInput}
          onSubmit={() => runAudit(input, "new")}
          onSample={(text) => {
            setInput(text);
            setError(null);
          }}
          isLoading={isLoading}
          error={error}
          maxLength={MAX_INPUT_LENGTH}
        />
      )}

      <footer className="mt-auto border-t border-border/70 bg-card/40">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-4 py-8 text-xs leading-5 text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            <span className="font-semibold text-foreground">BriefReady</span> —
            verified scope audits for people who quote work.
          </p>
          <p className="max-w-xl sm:text-right">
            Stateless by design. Your text runs in memory for this request and
            is sent to the Google Gemini API. Nothing is stored in a database.
          </p>
        </div>
      </footer>

      <Toaster position="bottom-right" />
    </div>
  );
}
