"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";
import { completeLessonAction } from "./actions";

export function CompleteLessonForm({ slug, lessonId }: { slug: string; lessonId: string }) {
  const { pending, result, run } = useAction();

  return (
    <form action={(formData) => run(completeLessonAction, formData)} className="space-y-2">
      <input type="hidden" name="course_slug" value={slug} />
      <input type="hidden" name="lesson_id" value={lessonId} />
      {result && !result.ok ? <Alert tone="error">{result.error}</Alert> : null}
      <Button type="submit" loading={pending}>
        Mark complete and continue
      </Button>
    </form>
  );
}
