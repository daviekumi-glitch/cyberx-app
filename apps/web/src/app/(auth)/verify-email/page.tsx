import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/auth-shell";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifyEmailPage() {
  return (
    <AuthShell
      title="Confirm your email"
      subtitle="One click and your account is active."
      footer={
        <Link href="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      }
    >
      <div className="space-y-4">
        <Alert tone="info" title="Check your inbox">
          We sent a confirmation link to your email address. Open it on this device to finish signing in.
        </Alert>
        <p className="text-sm text-content-secondary">
          Nothing arrived? Check your spam folder, or sign in and request a new link from the login screen.
        </p>
      </div>
    </AuthShell>
  );
}
