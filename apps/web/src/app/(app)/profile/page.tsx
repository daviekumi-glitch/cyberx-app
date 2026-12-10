import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProfileForm } from "@/features/profile/profile-form";
import { getServerSupabase } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const supabase = await getServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("username, display_name, headline, bio, website_url, country, timezone, created_at")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (error || !profile) {
    return (
      <Card className="p-6">
        <CardTitle>Profile unavailable</CardTitle>
        <CardDescription>We could not load your profile. Refresh the page or contact support.</CardDescription>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <p className="cx-eyebrow">Profile</p>
        <h1 className="text-2xl font-semibold tracking-tight text-content">Your public identity</h1>
        <p className="text-sm text-content-secondary">
          @{profile.username} · joined {formatDate(profile.created_at)}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
            <CardDescription>Shown to other members. Private profiles hide this from search.</CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileForm
              initial={{
                display_name: profile.display_name,
                username: profile.username,
                headline: profile.headline ?? "",
                bio: profile.bio ?? "",
                website_url: profile.website_url ?? "",
                country: profile.country ?? "",
                timezone: profile.timezone,
              }}
            />
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-content-secondary">Email</span>
              <span className="truncate font-mono text-xs text-content">{userData.user.email}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-content-secondary">Status</span>
              <Badge tone="primary">Active</Badge>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-content-secondary">Member ID</span>
              <span className="font-mono text-[11px] text-content-muted">{userData.user.id.slice(0, 8)}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
