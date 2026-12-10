import type { ReactNode } from "react";

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
      <p className="text-sm font-semibold text-content">{title}</p>
      <p className="max-w-sm text-sm text-content-secondary">{description}</p>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
