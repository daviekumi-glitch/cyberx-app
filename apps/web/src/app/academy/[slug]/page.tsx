import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EnrollForm } from "@/features/academy/enroll-form";
import { completionPercent, formatDuration, groupOutline, nextLesson, outlineStats } from "@/features/academy/outline";
import { getCourseView } from "@/features/academy/queries";
import { getServerSupabase } from "@/lib/supabase/server";
import { pluralise } from "@/lib/utils";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const view = await getCourseView(slug);
  if (!view) return { title: "Course not found" };
  return {
    title: view.course.title,
    description: view.course.subtitle ?? view.course.description ?? undefined,
  };
}

export default async function CoursePage({ params }: Params) {
  const { slug } = await params;
  const view = await getCourseView(slug);
  if (!view) notFound();

  const supabase = await getServerSupabase();
  const { data: userData } = await supabase.auth.getUser();

  const sections = groupOutline(view.outline);
  const stats = outlineStats(view.outline);
  const percent = completionPercent(view.outline, view.completedLessonIds);
  const upcoming = nextLesson(view.outline, view.completedLessonIds);

  return (
    <div className="space-y-8">
      <nav aria-label="Breadcrumb" className="text-xs text-content-muted">
        <Link href="/academy" className="hover:text-content">
          Academy
        </Link>
        {view.course.category_name ? <span> / {view.course.category_name}</span> : null}
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="primary">{view.course.level}</Badge>
              {view.course.is_premium ? <Badge tone="warning">Premium</Badge> : <Badge>Free</Badge>}
              <span className="text-xs text-content-muted">
                {pluralise(stats.sections, "section")} · {pluralise(stats.lessons, "lesson")} ·{" "}
                {formatDuration(stats.minutes)}
              </span>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-content">{view.course.title}</h1>
            {view.course.subtitle ? <p className="text-base text-content-secondary">{view.course.subtitle}</p> : null}
          </header>

          {view.course.description ? (
            <p className="whitespace-pre-line text-sm leading-relaxed text-content-secondary">
              {view.course.description}
            </p>
          ) : null}

          <section className="space-y-4" aria-labelledby="outline-heading">
            <h2 id="outline-heading" className="text-lg font-semibold text-content">
              Course outline
            </h2>

            {sections.length === 0 ? (
              <p className="text-sm text-content-secondary">This course has no lessons yet.</p>
            ) : (
              <ol className="space-y-4">
                {sections.map((section) => (
                  <li key={section.id}>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">
                          {section.position}. {section.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="divide-y divide-border">
                          {section.lessons.map((lesson) => (
                            <li key={lesson.lesson_id} className="flex items-center justify-between gap-3 py-2.5">
                              <div className="min-w-0">
                                <p className="truncate text-sm text-content">{lesson.lesson_title}</p>
                                <p className="text-xs text-content-muted">
                                  {lesson.lesson_type} · {formatDuration(lesson.duration_minutes)}
                                  {lesson.is_preview ? " · preview" : ""}
                                </p>
                              </div>
                              {lesson.is_locked ? (
                                <Badge>Locked</Badge>
                              ) : (
                                <Link
                                  href={`/academy/${slug}/lessons/${lesson.lesson_id}`}
                                  className="shrink-0 text-sm font-medium text-primary hover:underline"
                                >
                                  {view.completedLessonIds.has(lesson.lesson_id) ? "Review" : "Open"}
                                </Link>
                              )}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                {view.enrollment ? "Your progress" : "Start this course"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {view.enrollment ? (
                <>
                  <p className="text-2xl font-semibold text-content">{percent}%</p>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-raised">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${percent}%` }}
                      role="progressbar"
                      aria-valuenow={percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    />
                  </div>
                  <p className="text-xs text-content-muted">
                    {view.completedLessonIds.size} of {stats.lessons} lessons complete
                  </p>
                  {upcoming ? (
                    <Link
                      href={`/academy/${slug}/lessons/${upcoming.lesson_id}`}
                      className="block text-sm font-medium text-primary hover:underline"
                    >
                      Continue: {upcoming.lesson_title}
                    </Link>
                  ) : (
                    <p className="text-sm text-content-secondary">Every available lesson is complete.</p>
                  )}
                </>
              ) : (
                <>
                  <p className="text-sm text-content-secondary">
                    {stats.previews > 0
                      ? `${pluralise(stats.previews, "lesson")} open for preview. Enrol to unlock the rest.`
                      : "Enrol to unlock every lesson and track your progress."}
                  </p>
                  <EnrollForm slug={slug} signedIn={Boolean(userData.user)} />
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">What you get</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-content-secondary">
                <li>Server-tracked progress across web and Android</li>
                <li>{stats.locked === 0 ? "Every lesson unlocked" : `${stats.lessons - stats.locked} lessons included`}</li>
                <li>Access to community discussion as a member</li>
              </ul>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
