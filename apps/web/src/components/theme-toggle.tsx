"use client";

import { useTheme, type Theme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

const OPTIONS: { value: Theme; label: string }[] = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
  { value: "system", label: "System" },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div role="group" aria-label="Colour theme" className="inline-flex rounded-xl border border-border bg-surface p-0.5">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => setTheme(option.value)}
          aria-pressed={theme === option.value}
          className={cn(
            "rounded-[10px] px-2.5 py-1 text-xs font-medium transition-colors",
            theme === option.value
              ? "bg-primary/15 text-primary"
              : "text-content-muted hover:text-content",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
