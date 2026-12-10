import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CompleteLessonForm } from "@/features/academy/complete-lesson-form";
import { EnrollForm } from "@/features/academy/enroll-form";
import { formatDuration } from "@/features/academy/outline";
import { getCourseView, getLessonView } from "@/features/academy/queries";
import { getServerSupabase } from "@/lib/supabase/server";

type Params = { params: Promise<{ slug: string; lessonId: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, lessonId } = await params;
  const view = await getLessonView(slug, lessonId);
  return { title: view ? view.lesson.title : "Lesson" };
}

/** Renders plain lesson text: blank-line separated blocks, code fences preserved. */
function LessonBody({ markdown }: { markdown: string }) {
  const blocks = markdown.split(/\n{2,}/);
  return (
    <div className="space-y-4 text-sm leading-relaxed text-content-secondary">
      {blocks.map((block, index) => {
        const trimmed = block.trim();
        if (trimmed.startsWith("```")) {
          return (
            <pre key={index} className="overflow-x-auto rounded-xl border border-border bg-surface-raised p-4 text-xs text-content">
              <code>{trimmed.replace(/^```[a-z]*\n?/i, "").replace(/```$/, "")}</code>
            </pre>
          );
        }
        return (
          <p key={index} className="whitespace-pre-line">
            {trimmed}
          </p>
        );
      })}
    </div>
  );
}

export default async function LessonPage({ params }: Params) {
  const { slug, lessonId } = await params;

  const supabase = await getServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect(`/login?next=${encodeURIComponent(`/academy/${slug}/lessons/${lessonId}`)}`);
  }

  const view = await getLessonView(slug, lessonId);

  if (!view) {
    // Either the course is gone or row level security hid the body. Tell the two apart
    // so a locked lesson offers enrolment instead of a 404.
    const courseView = await getCourseView(slug);
    if (!courseView) notFound();

    const row = courseView.outline.find((item) => item.lesson_id === lessonId);
    if (!row) notFound();

    return (
      <div className="mx-auto max-w-xl space-y-4 py-10">
        <Badge tone="warning">Locked lesson</Badge>
        <h1 className="text-2xl font-semibold tracking-tight text-content">{row.lesson_title}</h1>
        <p className="text-sm text-content-secondary">
          This lesson is part of {courseView.course.title}. Enrol to unlock it and every other lesson in the course.
        </p>
        <EnrollForm slug={slug} signedIn label="Enrol to unlock" />
        <Link href={`/academy/${slug}`} className="block text-sm text-primary hover:underline">
          Back to the course outline
        </Link>
      </div>
    );
  }

  const position = view.outline.findIndex((item) => item.lesson_id === lessonId);
  const previous = position > 0 ? view.outline[position - 1] : null;
  const next = position >= 0 && position < view.outline.length - 1 ? view.outline[position + 1] : null;
  const completed = view.completedLessonIds.has(lessonId);

  return (
    <div className="space-y-8">
      <nav aria-label="Breadcrumb" className="text-xs text-content-muted">
        <Link href="/academy" className="hover:text-content">
          Academy
        </Link>
        <span> / </span>
        <Link href={`/academy/${slug}`} className="hover:text-content">
          {view.course.title}
        </Link>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
        <article className="space-y-6">
          <header className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="primary">{view.lesson.lesson_type}</Badge>
              <span className="text-xs text-content-muted">{formatDuration(view.lesson.duration_minutes)}</span>
              {completed ? <Badge tone="primary">Completed</Badge> : null}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-content">{view.lesson.title}</h1>
          </header>

          {view.lesson.content_md ? (
            <LessonBody markdown={view.lesson.content_md} />
          ) : (
            <p className="text-sm text-content-secondary">This lesson has no written content yet.</p>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
            {view.enrollment && !completed ? (
              <CompleteLessonForm slug={slug} lessonId={lessonId} />
            ) : null}
            {!view.enrollment ? <EnrollForm slug={slug} signedIn label="Enrol to track progress" /> : null}
            {completed ? <p className="text-sm text-content-secondary">You have completed this lesson.</p> : null}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-border pt-4 text-sm">
            {previous && !previous.is_locked ? (
              <Link href={`/academy/${slug}/lessons/${previous.lesson_id}`} className="text-primary hover:underline">
                Previous: {previous.lesson_title}
              </Link>
            ) : (
              <span />
            )}
            {next && !next.is_locked ? (
              <Link href={`/academy/${slug}/lessons/${next.lesson_id}`} className="text-primary hover:underline">
                Next: {next.lesson_title}
              </Link>
            ) : (
              <span />
            )}
          </div>
        </article>

        <aside>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">In this course</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-2 text-sm">
                {view.outline.map((item) => {
                  const active = item.lesson_id === lessonId;
                  return (
                    <li key={item.lesson_id}>
                      {item.is_locked ? (
                        <span className="flex items-center justify-between gap-2 text-content-muted">
                          <span className="truncate">{item.lesson_title}</span>
                          <span className="text-[11px] uppercase">Locked</span>
                        </span>
                      ) : (
                        <Link
                          href={`/academy/${slug}/lessons/${item.lesson_id}`}
                          className={active ? "block truncate font-medium text-primary" : "block truncate text-content-secondary hover:text-content"}
                        >
                          {item.lesson_title}
                          {view.completedLessonIds.has(item.lesson_id) ? " ✓" : ""}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
