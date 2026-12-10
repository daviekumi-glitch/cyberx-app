import { cn } from "@/lib/utils";

export function Logo({ className, withWordmark = true }: { className?: string; withWordmark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true" className="text-primary">
        <path d="M16 2.5 27 6.6v8.6c0 6.6-4.4 12.3-11 14.3C9.4 27.5 5 21.8 5 15.2V6.6L16 2.5Z" fill="currentColor" opacity="0.16" />
        <path d="M16 2.5 27 6.6v8.6c0 6.6-4.4 12.3-11 14.3C9.4 27.5 5 21.8 5 15.2V6.6L16 2.5Z" stroke="currentColor" strokeWidth="1.6" fill="none" />
        <path d="m11.5 16.2 3.1 3.1 6-6.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
      {withWordmark ? <span className="text-base font-semibold tracking-tight text-content">CyberX</span> : null}
    </span>
  );
}
