import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark mode"
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggleTheme}
      className="relative inline-flex h-9 w-16 shrink-0 items-center justify-between rounded-full border border-border/80 bg-muted/70 px-2 text-muted-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40"
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-1 top-1 size-7 rounded-full bg-card shadow-sm ring-1 ring-border/70 transition-transform duration-300",
          isDark && "translate-x-7",
        )}
      />
      <Sun
        aria-hidden="true"
        className={cn(
          "relative z-10 size-3.5 transition-colors",
          !isDark && "text-foreground",
        )}
      />
      <Moon
        aria-hidden="true"
        className={cn(
          "relative z-10 size-3.5 transition-colors",
          isDark && "text-foreground",
        )}
      />
    </button>
  );
}
