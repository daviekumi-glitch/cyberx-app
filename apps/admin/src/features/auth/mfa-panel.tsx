"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { beginTotpEnrollment, verifyTotpAction, type MfaEnrollment } from "@/features/auth/mfa-actions";

interface FactorView {
  id: string;
  status: string;
  friendlyName: string | null;
}

export function MfaPanel({ factors }: { factors: FactorView[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [enrollment, setEnrollment] = useState<MfaEnrollment | null>(null);

  const verified = factors.filter((factor) => factor.status === "verified");
  const activeFactorId = verified[0]?.id ?? null;

  function onVerify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (activeFactorId) formData.set("factor_id", activeFactorId);
    setError(null);

    startTransition(async () => {
      const result = await verifyTotpAction(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    });
  }

  function onEnroll() {
    setError(null);
    startTransition(async () => {
      const result = await beginTotpEnrollment();
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setEnrollment(result);
    });
  }

  if (verified.length === 0 && !enrollment) {
    return (
      <div className="space-y-4">
        {error ? <Alert tone="error" title="Enrollment failed">{error}</Alert> : null}
        <Alert tone="info" title="No authenticator enrolled">
          Staff accounts must enroll a TOTP authenticator before using the console. You only need to do this once.
        </Alert>
        <Button type="button" fullWidth loading={pending} onClick={onEnroll}>
          Set up authenticator
        </Button>
      </div>
    );
  }

  if (enrollment) {
    return (
      <div className="space-y-4">
        {error ? <Alert tone="error" title="Verification failed">{error}</Alert> : null}
        <p className="text-sm text-content-secondary">
          Scan this code with an authenticator app, then enter the 6-digit code it shows.
        </p>
        <div className="flex justify-center rounded-xl border border-border bg-white p-3">
          <Image src={enrollment.qrCode} alt="Authenticator QR code" width={176} height={176} unoptimized />
        </div>
        <div className="rounded-xl border border-border bg-surface-raised px-3 py-2">
          <p className="text-[11px] uppercase tracking-wide text-content-muted">Manual entry key</p>
          <p className="mt-1 break-all font-mono text-xs text-content">{enrollment.secret}</p>
        </div>
        <form onSubmit={onVerify} className="space-y-3">
          <input type="hidden" name="factor_id" value={enrollment.factorId} />
          <Input
            label="6-digit code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            autoFocus
          />
          <Button type="submit" fullWidth loading={pending}>
            Verify and continue
          </Button>
        </form>
      </div>
    );
  }

  return (
    <form onSubmit={onVerify} className="space-y-4">
      {error ? <Alert tone="error" title="Verification failed">{error}</Alert> : null}
      <div className="flex items-center justify-between rounded-xl border border-border bg-surface-raised px-3 py-2">
        <span className="text-sm text-content">{verified[0]?.friendlyName ?? "Authenticator app"}</span>
        <Badge tone="primary">Enrolled</Badge>
      </div>
      <Input
        label="6-digit code"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        required
        autoFocus
      />
      <Button type="submit" fullWidth loading={pending}>
        Verify
      </Button>
    </form>
  );
}
