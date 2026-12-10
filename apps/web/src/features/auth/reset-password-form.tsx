"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resetPasswordRequestSchema } from "@cyberx/api-contracts";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { updatePasswordAction } from "@/lib/auth/actions";
import { useAction } from "@/lib/use-action";

type Values = z.infer<typeof resetPasswordRequestSchema>;

export function ResetPasswordForm() {
  const { pending, result, run } = useAction();
  const form = useForm<Values>({ resolver: zodResolver(resetPasswordRequestSchema), defaultValues: { password: "" } });

  function onSubmit(values: Values) {
    const data = new FormData();
    data.set("password", values.password);
    run(updatePasswordAction, data);
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {result && !result.ok ? <Alert tone="error">{result.error}</Alert> : null}
      <Input
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        hint="At least 10 characters with upper, lower and a number."
        error={form.formState.errors.password?.message}
        {...form.register("password")}
      />
      <Button type="submit" fullWidth loading={pending}>
        Update password
      </Button>
    </form>
  );
}
