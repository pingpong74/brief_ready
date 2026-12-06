import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  FileSearch,
  Loader2,
  PencilLine,
  Send,
  Sparkles,
} from "lucide-react";
import type { KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SAMPLE_REQUESTS } from "@/data/samples";

interface LandingProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onSample: (text: string) => void;
  isLoading: boolean;
  error: string | null;
  maxLength: number;
}

const FEATURES = [
  {
    icon: BadgeCheck,
    title: "Quote-verified",
    body: "Every confirmed requirement links back to the client's exact words.",
  },
  {
    icon: PencilLine,
    title: "Editable output",
    body: "Rewrite the brief, checklist and questions before anything is sent.",
  },
  {
    icon: Send,
    title: "Client-ready",
    body: "Copy a clean brief, a ranked question list, or a polished reply email.",
  },
];

export function Landing({
  value,
  onChange,
  onSubmit,
  onSample,
  isLoading,
  error,
  maxLength,
}: LandingProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      onSubmit();
    }
  }

  return (
    <main className="mx-auto max-w-[1400px] px-4 pb-24 pt-12 sm:px-6 sm:pt-16 lg:px-8">
      <section className="mx-auto max-w-3xl text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/80 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground shadow-sm">
          <Sparkles className="size-3.5 text-primary" />
          Scope audits that refuse to invent
        </div>

        <h1 className="mt-7 text-balance font-display text-5xl leading-[0.98] tracking-[-0.03em] text-foreground sm:text-6xl lg:text-7xl">
          If the client didn&rsquo;t say it,
          <span className="block italic text-primary">it isn&rsquo;t in the brief.</span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-balance text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
          Paste a raw client message. BriefReady separates what was actually
          promised from what everyone assumed, then turns every gap into a
          question you can send.
        </p>
      </section>

      <section className="mx-auto mt-10 max-w-3xl" aria-label="Audit a client request">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
          className="rounded-[1.9rem] border border-border/80 bg-card/90 p-2 shadow-[0_35px_100px_-45px_rgba(15,76,76,0.45)] backdrop-blur"
        >
          <div className="rounded-[1.45rem] border border-border/70 bg-background/70">
            <div className="flex items-center justify-between gap-4 px-5 pt-4 sm:px-6">
              <Label
                htmlFor="client-request"
                className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground"
              >
                Client request
              </Label>
              <span className="text-xs tabular-nums text-muted-foreground">
                {value.length.toLocaleString("en-US")} /{" "}
                {maxLength.toLocaleString("en-US")}
              </span>
            </div>

            <Textarea
              id="client-request"
              name="client-request"
              rows={7}
              maxLength={maxLength}
              required
              value={value}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              placeholder="e.g. Build me a modern website for our architecture studio. We need a gallery and a contact form. Budget is $8,000. Launch by March 15."
              className="mb-2 min-h-[200px] resize-none border-0 bg-transparent px-5 py-4 text-[15px] leading-7 shadow-none placeholder:text-muted-foreground/70 focus-visible:border-0 focus-visible:ring-0 sm:px-6 md:text-[15px] dark:bg-transparent disabled:bg-transparent disabled:opacity-100 dark:disabled:bg-transparent"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <FileSearch className="size-3.5 text-primary" />
                <span className="hidden sm:inline">
                  Paste it exactly as received — typos and all.
                </span>
                <span className="sm:hidden">Paste the raw message.</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden text-[11px] text-muted-foreground md:inline">
                  ⌘/Ctrl + Enter
                </span>
                <Button
                  type="submit"
                  size="lg"
                  disabled={isLoading || value.trim().length === 0}
                  className="h-11 min-w-[160px] px-4 text-[0.9rem]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Auditing…
                    </>
                  ) : (
                    <>
                      Audit request
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </form>

        <div className="min-h-6">
          {isLoading ? (
            <p
              role="status"
              className="mt-3 flex items-center justify-center gap-2 text-sm text-muted-foreground"
            >
              <span className="size-1.5 animate-pulse rounded-full bg-primary" />
              Checking every claim against the client&rsquo;s words…
            </p>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-900"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <div>
                <p className="font-semibold">The audit could not finish</p>
                <p className="mt-0.5 text-rose-800">{error}</p>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-5xl" aria-label="Sample requests">
        <div className="flex items-center gap-4">
          <p className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Start from a real brief
          </p>
          <span className="h-px flex-1 bg-border/80" />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SAMPLE_REQUESTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={isLoading}
              onClick={() => {
                onSample(sample.text);
                const field = document.getElementById("client-request");
                field?.scrollIntoView({ behavior: "instant", block: "center" });
                field?.focus({ preventScroll: true });
              }}
              className="group flex min-h-[132px] flex-col justify-between rounded-2xl border border-border/80 bg-card/70 p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:bg-card hover:shadow-md disabled:pointer-events-none disabled:opacity-60"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm font-semibold leading-tight tracking-tight">
                  {sample.title}
                </span>
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                {sample.description}
              </p>
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-4xl" aria-label="What BriefReady does">
        <div className="grid gap-6 sm:grid-cols-3">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="flex gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-card text-primary shadow-sm">
                <feature.icon className="size-4" />
              </span>
              <div>
                <p className="text-sm font-semibold tracking-tight">
                  {feature.title}
                </p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {feature.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
