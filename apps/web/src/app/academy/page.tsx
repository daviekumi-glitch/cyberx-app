import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDuration } from "@/features/academy/outline";
import { listCatalog } from "@/features/academy/queries";
import { pluralise } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Academy",
  description: "Structured cybersecurity courses with progress that follows you across web and Android.",
};

export default async function AcademyPage() {
  const courses = await listCatalog();

  const groups = new Map<string, typeof courses>();
  for (const course of courses) {
    const key = course.category_name ?? "All courses";
    groups.set(key, [...(groups.get(key) ?? []), course]);
  }

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <p className="cx-eyebrow">Academy</p>
        <h1 className="text-3xl font-semibold tracking-tight text-content">Learn the work, then prove it</h1>
        <p className="max-w-2xl text-sm text-content-secondary">
          Every course is built from sections and lessons. Preview lessons are open to everyone, and
          your progress is stored on your account so it carries across web and Android.
        </p>
      </header>

      {courses.length === 0 ? (
        <EmptyState
          title="No courses published yet"
          description="Courses appear here as soon as they are published. Check back shortly."
        />
      ) : (
        [...groups.entries()].map(([category, items]) => (
          <section key={category} className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-semibold text-content">{category}</h2>
              <span className="text-xs text-content-muted">{pluralise(items.length, "course")}</span>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {items.map((course) => (
                <Card key={course.course_id} className="flex flex-col">
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="primary">{course.level}</Badge>
                      {course.is_premium ? <Badge tone="warning">Premium</Badge> : <Badge>Free</Badge>}
                      {course.preview_count > 0 ? <Badge>{course.preview_count} preview</Badge> : null}
                    </div>
                    <CardTitle className="text-base">
                      <Link href={`/academy/${course.slug}`} className="hover:text-primary">
                        {course.title}
                      </Link>
                    </CardTitle>
                    <CardDescription>{course.subtitle ?? "Course details"}</CardDescription>
                  </CardHeader>
                  <CardContent className="mt-auto">
                    <p className="text-xs text-content-muted">
                      {pluralise(course.section_count, "section")} · {pluralise(course.lesson_count, "lesson")} ·{" "}
                      {formatDuration(course.duration_minutes)}
                    </p>
                  </CardContent>
                  <CardFooter>
                    <Link
                      href={`/academy/${course.slug}`}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      View course
                    </Link>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
