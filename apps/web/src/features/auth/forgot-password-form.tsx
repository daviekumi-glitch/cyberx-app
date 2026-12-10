"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { forgotPasswordRequestSchema } from "@cyberx/api-contracts";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { requestPasswordResetAction } from "@/lib/auth/actions";
import { useAction } from "@/lib/use-action";

type Values = z.infer<typeof forgotPasswordRequestSchema>;

export function ForgotPasswordForm() {
  const { pending, result, run } = useAction();
  const form = useForm<Values>({ resolver: zodResolver(forgotPasswordRequestSchema), defaultValues: { email: "" } });

  function onSubmit(values: Values) {
    const data = new FormData();
    data.set("email", values.email);
    run(requestPasswordResetAction, data);
  }

  if (result?.ok) {
    return <Alert tone="success" title="Check your inbox">{result.message}</Alert>;
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {result && !result.ok ? <Alert tone="error">{result.error}</Alert> : null}
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        required
        placeholder="you@company.com"
        error={form.formState.errors.email?.message}
        {...form.register("email")}
      />
      <Button type="submit" fullWidth loading={pending}>
        Send reset link
      </Button>
    </form>
  );
}
