import { FileCheck2, Plus, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  hasAudit: boolean;
  onNewAudit: () => void;
}

export function Header({ hasAudit, onNewAudit }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/95 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onNewAudit}
          className="group flex items-center gap-3 rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-transform group-hover:-rotate-3">
            <FileCheck2 className="size-5" />
          </span>
          <span>
            <span className="block text-[15px] font-semibold leading-none tracking-tight">
              BriefReady
            </span>
            <span className="mt-1 hidden text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground sm:block">
              Verified scope audits
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-border/80 bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground lg:inline-flex">
            <ShieldCheck className="size-3.5 text-primary" />
            Private by design
          </span>
          {hasAudit ? (
            <Button
              variant="outline"
              size="sm"
              onClick={onNewAudit}
              aria-label="Start a new audit"
              className="px-2.5 sm:px-3"
            >
              <Plus className="size-3.5" />
              <span className="hidden sm:inline">New audit</span>
            </Button>
          ) : null}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
