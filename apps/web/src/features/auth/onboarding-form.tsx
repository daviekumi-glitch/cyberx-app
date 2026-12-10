"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { completeOnboardingAction } from "@/lib/auth/actions";
import { useAction } from "@/lib/use-action";

const GOALS = [
  { id: "foundations", label: "Build security foundations" },
  { id: "offensive", label: "Move into offensive security" },
  { id: "defensive", label: "Sharpen defensive operations" },
  { id: "career", label: "Prepare for a security role" },
];

export function OnboardingForm({ timezone }: { timezone: string }) {
  const { pending, result, run } = useAction();
  const [goal, setGoal] = useState<string>(GOALS[0]!.id);

  function onSubmit(formData: FormData) {
    formData.set("timezone", timezone);
    formData.set("goal", goal);
    run(completeOnboardingAction, formData);
  }

  return (
    <form action={onSubmit} className="space-y-6">
      {result && !result.ok ? <Alert tone="error">{result.error}</Alert> : null}

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-content">What brings you to CyberX?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {GOALS.map((option) => (
            <label
              key={option.id}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-3 text-sm transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/10"
            >
              <input
                type="radio"
                name="goal"
                value={option.id}
                checked={goal === option.id}
                onChange={() => setGoal(option.id)}
                className="h-4 w-4 accent-[rgb(var(--cx-primary))]"
              />
              <span className="text-content">{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="rounded-xl border border-border bg-surface-raised px-4 py-3 text-xs text-content-secondary">
        Timezone detected as <span className="font-mono text-content">{timezone}</span>. You can change this later in settings.
      </div>

      <Button type="submit" fullWidth loading={pending}>
        Enter CyberX
      </Button>
    </form>
  );
}
