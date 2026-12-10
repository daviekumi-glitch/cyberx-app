import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { requireStaffSession } from "@/lib/require-staff";
import { NAV_ITEMS } from "@/permissions/navigation";
import { humanise, relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };

export default async function DashboardPage() {
  const { session, supabase } = await requireStaffSession("audit.read");

  // Real counts from the platform. RLS applies: a moderator sees what their
  // permissions allow and nothing more.
  const [{ count: auditCount }, { data: recentAudit }, { count: userCount }] = await Promise.all([
    supabase.from("audit_logs").select("id", { count: "exact", head: true }),
    supabase
      .from("audit_logs")
      .select("id, action, target_type, created_at, actor_id")
      .order("created_at", { ascending: false })
      .limit(6),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
  ]);

  const available = NAV_ITEMS.filter((item) => session.permissions.includes(item.permission));

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <p className="cx-eyebrow">Overview</p>
        <h1 className="text-2xl font-semibold tracking-tight text-content">Staff console</h1>
        <p className="text-sm text-content-secondary">
          Signed in as {session.email ?? session.userId.slice(0, 8)} · {session.roles.map(humanise).join(", ")}
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Accounts</CardDescription>
            <CardTitle className="text-2xl">{typeof userCount === "number" ? userCount : "—"}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-content-muted">Visible to your role under RLS.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Audit entries</CardDescription>
            <CardTitle className="text-2xl">{typeof auditCount === "number" ? auditCount : "—"}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-content-muted">Append-only record of privileged actions.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Your session</CardDescription>
            <CardTitle className="text-2xl">AAL2</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-content-muted">Second factor verified.</p>
          </CardContent>
        </Card>
      </div>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent staff activity</CardTitle>
            <CardDescription>Newest audit entries you are permitted to read.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(recentAudit ?? []).length === 0 ? (
              <EmptyState title="No activity yet" description="Privileged actions will appear here as staff use the console." />
            ) : (
              (recentAudit ?? []).map((entry) => (
                <div key={entry.id} className="rounded-xl border border-border bg-surface-raised/60 px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-xs text-content">{entry.action}</p>
                    <span className="text-[11px] text-content-muted">{relativeTime(entry.created_at)}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-content-muted">Target: {entry.target_type ?? "—"}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Modules</CardTitle>
            <CardDescription>What your role can open today.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {available.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-start justify-between gap-3 rounded-xl border border-border px-3.5 py-3 transition-colors hover:border-primary/40"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-content">{item.label}</span>
                  <span className="mt-0.5 block text-xs text-content-secondary">{item.description}</span>
                </span>
                {item.status === "placeholder" ? <Badge tone="neutral">Not built</Badge> : <Badge tone="primary">Live</Badge>}
              </Link>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
