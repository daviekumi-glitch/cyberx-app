"use client";

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function Switch({ checked, onChange, label, description, disabled }: SwitchProps) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-3">
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-content">{label}</span>
        {description ? <span className="text-xs text-content-secondary">{description}</span> : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full border border-border bg-surface-raised transition-colors aria-checked:border-primary aria-checked:bg-primary disabled:opacity-60"
      >
        <span className="absolute left-0.5 top-0.5 h-4.5 w-4.5 rounded-full bg-content transition-transform aria-checked:translate-x-5" style={{ height: 18, width: 18, transform: checked ? "translateX(20px)" : undefined }} />
      </button>
    </label>
  );
}
