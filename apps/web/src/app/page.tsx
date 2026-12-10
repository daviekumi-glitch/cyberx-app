import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getServerSupabase } from "@/lib/supabase/server";

const PILLARS = [
  {
    title: "Academy",
    body: "Structured paths from fundamentals to advanced offensive and defensive work, with progress that follows you across web and Android.",
  },
  {
    title: "Hands-on labs",
    body: "Practise in isolated environments with scored attempts, so what you learn is proven rather than assumed.",
  },
  {
    title: "Community",
    body: "Groups, discussions and direct messaging with practitioners who work in the field every day.",
  },
  {
    title: "Competitions",
    body: "Timed challenges that test real skill, with private flags and server-verified scoring.",
  },
];

const SECURITY = [
  "Row level security on every table, tested against anonymous, member and staff roles.",
  "Staff operations require a second factor and are written to an append-only audit log.",
  "Lab flags and payment records never leave the server.",
  "Private buckets with signed URLs and strict content-type limits.",
];

export default async function LandingPage() {
  const supabase = await getServerSupabase();
  const { data } = await supabase.auth.getUser();

  return (
    <>
      <SiteHeader signedIn={Boolean(data.user)} />
      <main id="main">
        <section className="relative overflow-hidden border-b border-border">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 cx-aurora" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 cx-grid-lines opacity-40" />
          <div className="cx-container relative py-20 sm:py-28">
            <div className="max-w-2xl animate-fade-up">
              <Badge tone="primary" className="mb-5">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                Built for practitioners, not spectators
              </Badge>
              <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight text-content sm:text-6xl">
                Learn security the way it is actually practised.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-content-secondary sm:text-lg">
                CyberX combines a structured academy, hands-on labs and a working community in one platform,
                on the web and on Android.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/register">
                  <Button size="lg">Create your account</Button>
                </Link>
                <Link href="/login">
                  <Button size="lg" variant="secondary">
                    Sign in
                  </Button>
                </Link>
              </div>
              <p className="mt-4 text-xs text-content-muted">
                Free to join. Premium unlocks labs, competitions and certificates.
              </p>
            </div>
          </div>
        </section>

        <section id="platform" className="border-b border-border">
          <div className="cx-container py-16">
            <p className="cx-eyebrow">The platform</p>
            <h2 className="cx-title mt-2 max-w-xl">Four systems that reinforce each other</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {PILLARS.map((pillar) => (
                <Card key={pillar.title} className="p-5">
                  <h3 className="text-sm font-semibold text-content">{pillar.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-content-secondary">{pillar.body}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="academy" className="border-b border-border bg-surface/30">
          <div className="cx-container grid gap-10 py-16 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="cx-eyebrow">Academy</p>
              <h2 className="cx-title mt-2">A path, not a playlist</h2>
              <p className="cx-body mt-4">
                Sections and lessons carry real progress. Completing a lesson updates your course progress on the
                server, so the Android app and the website always agree.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-content-secondary">
                <li className="flex gap-3"><span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />Preview lessons stay open to everyone.</li>
                <li className="flex gap-3"><span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />Enrolled lessons unlock per course, enforced by policy.</li>
                <li className="flex gap-3"><span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />Instructors see progress without seeing private data.</li>
              </ul>
            </div>
            <Card className="p-5">
              <p className="cx-eyebrow">Lesson progress</p>
              <div className="mt-4 space-y-4">
                {[
                  { title: "Threat modelling fundamentals", state: "Completed", pct: 100 },
                  { title: "Detection engineering basics", state: "In progress", pct: 55 },
                  { title: "Incident response playbooks", state: "Locked", pct: 0 },
                ].map((row) => (
                  <div key={row.title}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-content">{row.title}</span>
                      <span className="cx-meta">{row.state}</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-raised">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${row.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-5 text-xs text-content-muted">
                Illustrative layout of the lesson tracker. Live progress appears in your dashboard.
              </p>
            </Card>
          </div>
        </section>

        <section id="community" className="border-b border-border">
          <div className="cx-container grid gap-6 py-16 sm:grid-cols-3">
            <div>
              <p className="cx-eyebrow">Community</p>
              <h2 className="cx-title mt-2">Where the work continues</h2>
            </div>
            <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2">
              <Card className="p-5">
                <h3 className="text-sm font-semibold text-content">Groups and channels</h3>
                <p className="mt-2 text-sm text-content-secondary">
                  Public, private and invite-only groups with membership enforced by the database.
                </p>
              </Card>
              <Card className="p-5">
                <h3 className="text-sm font-semibold text-content">Direct messaging</h3>
                <p className="mt-2 text-sm text-content-secondary">
                  Private conversations readable only by their participants, with realtime delivery.
                </p>
              </Card>
            </div>
          </div>
        </section>

        <section id="security" className="border-b border-border bg-surface/30">
          <div className="cx-container py-16">
            <p className="cx-eyebrow">Security</p>
            <h2 className="cx-title mt-2 max-w-2xl">The platform is the first lab</h2>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {SECURITY.map((item) => (
                <div key={item} className="flex gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-content-secondary">
                  <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="cx-container py-16">
          <Card className="relative overflow-hidden p-8 text-center">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 cx-aurora" />
            <div className="relative">
              <h2 className="text-2xl font-semibold tracking-tight text-content">Start with the foundations</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-content-secondary">
                Create an account, pick your path, and your progress follows you to the Android app.
              </p>
              <div className="mt-6 flex justify-center">
                <Link href="/register">
                  <Button size="lg">Create your account</Button>
                </Link>
              </div>
            </div>
          </Card>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
