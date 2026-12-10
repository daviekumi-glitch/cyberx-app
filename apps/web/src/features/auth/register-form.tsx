"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerRequestSchema } from "@cyberx/api-contracts";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { signUpAction } from "@/lib/auth/actions";
import { useAction } from "@/lib/use-action";

type Values = z.infer<typeof registerRequestSchema>;

export function RegisterForm() {
  const { pending, result, run } = useAction();
  const form = useForm<Values>({
    resolver: zodResolver(registerRequestSchema),
    defaultValues: { email: "", password: "", display_name: "", username: "" },
  });

  function onSubmit(values: Values) {
    const data = new FormData();
    data.set("email", values.email);
    data.set("password", values.password);
    data.set("display_name", values.display_name);
    if (values.username) data.set("username", values.username);
    run(signUpAction, data);
  }

  if (result?.ok) {
    return (
      <div className="space-y-4">
        <Alert tone="success" title="Confirm your email">
          {result.message ?? "Check your inbox to finish creating your account."}
        </Alert>
        <p className="text-sm text-content-secondary">
          Already confirmed? <a href="/login" className="text-primary hover:underline">Sign in</a>.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {result && !result.ok ? <Alert tone="error">{result.error}</Alert> : null}

      <Input
        label="Full name"
        autoComplete="name"
        required
        placeholder="Ada Lovelace"
        error={form.formState.errors.display_name?.message}
        {...form.register("display_name")}
      />
      <Input
        label="Username"
        autoComplete="username"
        placeholder="ada_lovelace"
        hint="Optional. Lowercase letters, numbers and underscores."
        error={form.formState.errors.username?.message}
        {...form.register("username")}
      />
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        required
        placeholder="you@company.com"
        error={form.formState.errors.email?.message}
        {...form.register("email")}
      />
      <Input
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        hint="At least 10 characters with upper, lower and a number."
        error={form.formState.errors.password?.message}
        {...form.register("password")}
      />

      <Button type="submit" fullWidth loading={pending}>
        Create account
      </Button>
    </form>
  );
}
