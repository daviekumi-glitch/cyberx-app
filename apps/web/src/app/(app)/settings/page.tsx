import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SettingsForm } from "@/features/profile/settings-form";
import { DeleteAccount } from "@/features/profile/delete-account";
import { getServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const supabase = await getServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login");

  const { data: settings } = await supabase
    .from("user_settings")
    .select("email_notifications, push_notifications, marketing_emails, notification_digest")
    .eq("user_id", userData.user.id)
    .maybeSingle();

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <p className="cx-eyebrow">Settings</p>
        <h1 className="text-2xl font-semibold tracking-tight text-content">Preferences and account</h1>
        <p className="text-sm text-content-secondary">These values are stored against your account, not this browser.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Notifications and appearance</CardTitle>
          <CardDescription>Only channels that are actually wired up are shown as available.</CardDescription>
        </CardHeader>
        <CardContent>
          <SettingsForm
            initial={{
              email_notifications: settings?.email_notifications ?? true,
              push_notifications: settings?.push_notifications ?? true,
              marketing_emails: settings?.marketing_emails ?? false,
              notification_digest: (settings?.notification_digest as "off" | "daily" | "weekly") ?? "daily",
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Danger zone</CardTitle>
          <CardDescription>Account deletion is irreversible after the 30 day grace period.</CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteAccount />
        </CardContent>
      </Card>
    </div>
  );
}
