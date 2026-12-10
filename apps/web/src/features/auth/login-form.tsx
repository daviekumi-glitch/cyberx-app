"use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginRequestSchema } from "@cyberx/api-contracts";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { signInAction } from "@/lib/auth/actions";
import { useAction } from "@/lib/use-action";

type Values = z.infer<typeof loginRequestSchema>;

export function LoginForm({ next }: { next?: string }) {
  const { pending, result, run } = useAction();
  const form = useForm<Values>({ resolver: zodResolver(loginRequestSchema), defaultValues: { email: "", password: "" } });

  function onSubmit(values: Values) {
    const data = new FormData();
    data.set("email", values.email);
    data.set("password", values.password);
    if (next) data.set("next", next);
    run(signInAction, data);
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
      <Input
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        placeholder="Your password"
        error={form.formState.errors.password?.message}
        {...form.register("password")}
      />

      <div className="flex items-center justify-between text-sm">
        <Link href="/forgot-password" className="text-primary hover:underline">
          Forgot password?
        </Link>
      </div>

      <Button type="submit" fullWidth loading={pending}>
        Sign in
      </Button>
    </form>
  );
}
