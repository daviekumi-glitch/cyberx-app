import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { StaffLoginForm } from "@/features/auth/login-form";
import { staffSignInAction } from "@/features/auth/actions";
import { safeNextPath } from "@/lib/utils";

export const metadata: Metadata = { title: "Staff sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);

  return (
    <main className="cx-aurora grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo showWordmark={false} />
        </div>
        <div className="cx-card animate-fade-up p-6 sm:p-8">
          <p className="cx-eyebrow">Staff access</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-content">Sign in to the console</h1>
          <p className="mt-1.5 text-sm text-content-secondary">
            Staff accounts only. Two-factor authentication is required after sign-in.
          </p>
          <div className="mt-6">
            <StaffLoginForm action={staffSignInAction} next={next} />
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-content-muted">
          Not staff? Use the public site instead.
        </p>
      </div>
    </main>
  );
}
