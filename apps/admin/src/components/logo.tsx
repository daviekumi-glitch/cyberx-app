import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, showWordmark = true }: { className?: string; showWordmark?: boolean }) {
  return (
    <Link href="/dashboard" className={cn("inline-flex items-center gap-2.5", className)} aria-label="CyberX staff console home">
      <span aria-hidden="true" className="relative grid h-8 w-8 place-items-center rounded-lg bg-primary/15 ring-1 ring-primary/30">
        <svg viewBox="0 0 24 24" className="h-4 w-4 text-primary" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3l7 3v6c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6l7-3z" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9.5 12.2l1.8 1.8 3.4-3.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {showWordmark ? (
        <span className="flex items-baseline gap-1.5">
          <span className="text-sm font-semibold tracking-tight text-content">CyberX</span>
          <span className="rounded-md border border-border bg-surface-raised px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-content-muted">
            Staff
          </span>
        </span>
      ) : null}
    </Link>
  );
}
