"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/auth/actions";

type Action = (formData: FormData) => Promise<ActionResult>;

/**
 * Runs a server action and exposes its error result. Successful actions
 * redirect on the server, so `result` only ever holds failures or messages.
 */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);

  function run(action: Action, formData: FormData) {
    setResult(null);
    startTransition(async () => {
      const outcome = await action(formData);
      setResult(outcome);
    });
  }

  return { pending, result, run, reset: () => setResult(null) };
}
