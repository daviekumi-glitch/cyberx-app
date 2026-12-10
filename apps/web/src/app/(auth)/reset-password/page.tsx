import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/features/auth/auth-shell";
import { ResetPasswordForm } from "@/features/auth/reset-password-form";
import { getServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage() {
  const supabase = await getServerSupabase();
  const { data } = await supabase.auth.getUser();

  if (!data.user) redirect("/login?error=session_expired");

  return (
    <AuthShell title="Choose a new password" subtitle="Pick something you have not used before.">
      <ResetPasswordForm />
    </AuthShell>
  );
}
