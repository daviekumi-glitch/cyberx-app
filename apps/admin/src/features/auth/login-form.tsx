"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import type { AuthActionResult } from "@/features/auth/actions";

export function StaffLoginForm({
  action,
  next,
}: {
  action: (formData: FormData) => Promise<AuthActionResult>;
  next: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("next", next);
    setError(null);
    setFieldErrors({});

    startTransition(async () => {
      const result = await action(formData);
      if (!result.ok) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      router.replace(result.next);
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error ? <Alert tone="error" title="Sign-in failed">{error}</Alert> : null}

      <Input
        label="Work email"
        name="email"
        type="email"
        autoComplete="username"
        inputMode="email"
        required
        error={fieldErrors.email?.[0]}
      />
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={fieldErrors.password?.[0]}
      />

      <Button type="submit" fullWidth loading={pending}>
        Continue
      </Button>

      <p className="text-center text-xs text-content-muted">
        Access attempts are logged. Repeated failures are rate limited.
      </p>
    </form>
  );
}
