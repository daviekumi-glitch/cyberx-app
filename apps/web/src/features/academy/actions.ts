"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  enrollRequestSchema,
  lessonProgressRequestSchema,
} from "@cyberx/api-contracts";
import type { ActionResult } from "@/lib/auth/actions";
import { getServerSupabase } from "@/lib/supabase/server";
import { getCourseView } from "./queries";
import { nextLesson } from "./outline";

const DUPLICATE_KEY = "23505";

function revalidateCourse(slug: string) {
  revalidatePath("/academy");
  revalidatePath(`/academy/${slug}`);
  revalidatePath("/dashboard");
}

/** Enrols the signed-in member in a published course. Safe to submit twice. */
export async function enrollAction(formData: FormData): Promise<ActionResult> {
  const parsed = enrollRequestSchema.safeParse({ course_slug: formData.get("course_slug") });
  if (!parsed.success) return { ok: false, error: "That course link is not valid." };

  const supabase = await getServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, error: "Sign in to enrol in a course." };
  }

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, slug")
    .eq("slug", parsed.data.course_slug)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

  if (courseError) return { ok: false, error: "Could not load that course." };
  if (!course) return { ok: false, error: "That course is not available." };

  const { error } = await supabase.from("course_enrollments").insert({
    course_id: course.id,
    user_id: userData.user.id,
  });

  if (error && error.code !== DUPLICATE_KEY) {
    return { ok: false, error: "Could not enrol you in that course." };
  }

  revalidateCourse(course.slug as string);
  redirect(`/academy/${course.slug}`);
}

/** Marks a lesson complete and moves the member to their next lesson. */
export async function completeLessonAction(formData: FormData): Promise<ActionResult> {
  const parsed = lessonProgressRequestSchema.safeParse({
    course_slug: formData.get("course_slug"),
    lesson_id: formData.get("lesson_id"),
    status: "completed",
  });
  if (!parsed.success) return { ok: false, error: "That lesson link is not valid." };

  const supabase = await getServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { ok: false, error: "Sign in to track your progress." };
  }

  const view = await getCourseView(parsed.data.course_slug);
  if (!view) return { ok: false, error: "That course is not available." };
  if (!view.enrollment) return { ok: false, error: "Enrol in this course before marking lessons complete." };

  const { error } = await supabase.from("lesson_progress").upsert(
    {
      enrollment_id: view.enrollment.id,
      lesson_id: parsed.data.lesson_id,
      user_id: userData.user.id,
      status: "completed",
      completed_at: new Date().toISOString(),
    },
    { onConflict: "enrollment_id,lesson_id" },
  );

  if (error) return { ok: false, error: "Could not save your progress." };

  const completed = new Set(view.completedLessonIds);
  completed.add(parsed.data.lesson_id);
  const upcoming = nextLesson(view.outline, completed);

  revalidateCourse(parsed.data.course_slug);
  redirect(
    upcoming
      ? `/academy/${parsed.data.course_slug}/lessons/${upcoming.lesson_id}`
      : `/academy/${parsed.data.course_slug}`,
  );
}
