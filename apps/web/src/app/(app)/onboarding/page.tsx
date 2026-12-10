import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { OnboardingForm } from "@/features/auth/onboarding-form";
import { getServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Set up your account" };

export default async function OnboardingPage() {
  const supabase = await getServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed, timezone, display_name")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (!profile) redirect("/login?error=session_expired");
  if (profile.onboarding_completed) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <CardHeader>
          <p className="cx-eyebrow">Step 1 of 1</p>
          <CardTitle>Welcome, {profile.display_name.split(" ")[0]}</CardTitle>
          <CardDescription>Tell us what you are here for so we can point you at the right path.</CardDescription>
        </CardHeader>
        <CardContent>
          <OnboardingForm timezone={profile.timezone} />
        </CardContent>
      </Card>
    </div>
  );
}
