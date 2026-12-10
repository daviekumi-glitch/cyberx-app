import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Access denied" };

const REASONS: Record<string, string> = {
  not_staff: "This account does not hold a staff role. The console is limited to moderators, administrators and super administrators.",
  missing_permission: "Your role does not include the permission this page requires.",
};

export default async function AccessDeniedPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; permission?: string }>;
}) {
  const params = await searchParams;
  const reason = params.reason ?? "not_staff";
  const message = REASONS[reason] ?? REASONS.not_staff;

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo showWordmark={false} />
        </div>
        <div className="cx-card p-6 sm:p-8">
          <p className="cx-eyebrow">Access denied</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-content">You cannot open this page</h1>
          <div className="mt-4">
            <Alert tone="error">{message}</Alert>
          </div>
          {params.permission ? (
            <p className="mt-3 font-mono text-xs text-content-muted">Required permission: {params.permission}</p>
          ) : null}
          <p className="mt-4 text-sm text-content-secondary">
            If you believe this is a mistake, contact a super administrator to review your role.
          </p>
          <div className="mt-6">
            <Link
              href="/login"
              className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-border bg-surface-raised text-sm font-medium text-content transition-colors hover:border-primary/50 hover:text-primary"
            >
              Back to sign in
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
