import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { getServerSupabase } from "@/lib/supabase/server";
import { loadStaffSession } from "@/lib/session";
import { hasStaffRole } from "@/permissions/access";
import { MfaPanel } from "@/features/auth/mfa-panel";

export const metadata: Metadata = { title: "Two-factor authentication" };

export default async function MfaPage() {
  const supabase = await getServerSupabase();
  const session = await loadStaffSession(supabase);

  if (!session) redirect("/login");
  if (!session.isStaff || !hasStaffRole(session.roles)) redirect("/access-denied?reason=not_staff");
  if (session.aal === "aal2") redirect("/dashboard");

  const { data: factorData } = await supabase.auth.mfa.listFactors();
  const totp = factorData?.totp ?? [];

  return (
    <main className="cx-aurora grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo showWordmark={false} />
        </div>
        <div className="cx-card animate-fade-up p-6 sm:p-8">
          <p className="cx-eyebrow">Step 2 of 2</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-content">Verify it is you</h1>
          <p className="mt-1.5 text-sm text-content-secondary">
            Administrative actions require a second factor. Use your authenticator app.
          </p>
          <div className="mt-6">
            <MfaPanel
              factors={totp.map((factor) => ({ id: factor.id, status: factor.status, friendlyName: factor.friendly_name ?? null }))}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
