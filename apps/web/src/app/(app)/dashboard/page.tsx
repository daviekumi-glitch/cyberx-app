import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getServerSupabase } from "@/lib/supabase/server";
import { formatDate, pluralise } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const supabase = await getServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, onboarding_completed, created_at")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (profile && !profile.onboarding_completed) redirect("/onboarding");

  const [{ data: enrollments }, { count: unreadCount }, { data: recentNotifications }] = await Promise.all([
    supabase
      .from("course_enrollments")
      .select("id, progress_percent, status, enrolled_at, courses!inner(title, slug)")
      .eq("user_id", userData.user.id)
      .order("last_activity_at", { ascending: false })
      .limit(3),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
    supabase
      .from("notifications")
      .select("id, title, body, created_at, read_at")
      .order("created_at", { ascending: false })
      .limit(4),
  ]);

  const firstName = (profile?.display_name ?? "there").split(" ")[0];
  const courses = enrollments ?? [];

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <p className="cx-eyebrow">Dashboard</p>
        <h1 className="text-2xl font-semibold tracking-tight text-content">Welcome back, {firstName}</h1>
        <p className="text-sm text-content-secondary">
          Member since {profile ? formatDate(profile.created_at) : "today"}.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Active courses</CardDescription>
            <CardTitle className="text-2xl">{courses.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-content-muted">
              {courses.length === 0 ? (
                <Link href="/academy" className="text-primary hover:underline">
                  Browse the academy to begin.
                </Link>
              ) : (
                pluralise(courses.length, "course") + " in progress."
              )}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Unread notifications</CardDescription>
            <CardTitle className="text-2xl">{unreadCount ?? 0}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-content-muted">In-app notifications only.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Account</CardDescription>
            <CardTitle className="text-2xl">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-content-muted">Email {userData.user.email ? "verified" : "pending"}.</p>
          </CardContent>
        </Card>
      </div>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Continue learning</CardTitle>
            <CardDescription>Your most recent courses.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {courses.length === 0 ? (
              <EmptyState
                title="No courses yet"
                description="Browse the academy and enrol in your first course. Your progress appears here."
                action={
                  <Link href="/academy">
                    <Button size="sm">Browse courses</Button>
                  </Link>
                }
              />
            ) : (
              courses.map((row) => {
                const course = (row as unknown as { courses: { title: string; slug: string } }).courses;
                return (
                  <div key={row.id}>
                    <div className="flex items-center justify-between gap-3">
                      <Link href={`/academy/${course.slug}`} className="text-sm font-medium text-content hover:text-primary">
                        {course.title}
                      </Link>
                      <Badge tone={row.status === "completed" ? "primary" : "neutral"}>{row.progress_percent}%</Badge>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-raised">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${row.progress_percent}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>System and account updates.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(recentNotifications ?? []).length === 0 ? (
              <EmptyState title="Nothing new" description="Account and platform notifications will appear here." />
            ) : (
              (recentNotifications ?? []).map((notification) => (
                <div key={notification.id} className="rounded-xl border border-border bg-surface-raised/60 px-3.5 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-content">{notification.title}</p>
                    {!notification.read_at ? <Badge tone="primary">New</Badge> : null}
                  </div>
                  {notification.body ? <p className="mt-1 text-xs text-content-secondary">{notification.body}</p> : null}
                  <p className="mt-1.5 text-[11px] text-content-muted">{formatDate(notification.created_at)}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-content">Keep your profile current</h2>
          <p className="mt-1 text-sm text-content-secondary">
            Your headline and skills help instructors and mentors find you.
          </p>
          <Link href="/profile" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">
            Edit profile
          </Link>
        </Card>
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-content">Notifications and theme</h2>
          <p className="mt-1 text-sm text-content-secondary">
            Choose what reaches you by email and in the app, and switch between dark and light.
          </p>
          <Link href="/settings" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">
            Open settings
          </Link>
        </Card>
      </section>
    </div>
  );
}
