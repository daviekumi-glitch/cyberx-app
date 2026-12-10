import { cache } from "react";
import {
  courseCatalogItemSchema,
  courseOutlineRowSchema,
  type CourseCatalogItem,
  type CourseOutlineRow,
} from "@cyberx/api-contracts";
import { getServerSupabase } from "@/lib/supabase/server";

export type CourseHeader = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  level: "beginner" | "intermediate" | "advanced";
  is_premium: boolean;
  price_cents: number;
  currency: string;
  duration_minutes: number | null;
  thumbnail_path: string | null;
  category_name: string | null;
};

export type EnrollmentSummary = {
  id: string;
  status: "active" | "completed" | "cancelled";
  progress_percent: number;
};

export type CourseView = {
  course: CourseHeader;
  outline: CourseOutlineRow[];
  enrollment: EnrollmentSummary | null;
  completedLessonIds: Set<string>;
};

export type LessonView = {
  course: CourseHeader;
  outline: CourseOutlineRow[];
  lesson: {
    id: string;
    title: string;
    content_md: string | null;
    lesson_type: "video" | "text" | "quiz" | "lab";
    duration_minutes: number | null;
    is_preview: boolean;
  };
  enrollment: EnrollmentSummary | null;
  completedLessonIds: Set<string>;
};

const COURSE_COLUMNS =
  "id, slug, title, subtitle, description, level, is_premium, price_cents, currency, duration_minutes, thumbnail_path, course_categories(name)";

type RawCourse = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  level: CourseHeader["level"];
  is_premium: boolean;
  price_cents: number;
  currency: string;
  duration_minutes: number | null;
  thumbnail_path: string | null;
  course_categories: { name: string } | { name: string }[] | null;
};

function toHeader(raw: RawCourse): CourseHeader {
  const embedded = raw.course_categories;
  const category = Array.isArray(embedded) ? embedded[0] : embedded;
  return {
    id: raw.id,
    slug: raw.slug,
    title: raw.title,
    subtitle: raw.subtitle,
    description: raw.description,
    level: raw.level,
    is_premium: raw.is_premium,
    price_cents: raw.price_cents,
    currency: raw.currency,
    duration_minutes: raw.duration_minutes,
    thumbnail_path: raw.thumbnail_path,
    category_name: category?.name ?? null,
  };
}

/** Published courses for the public catalog. Rows are validated against the contract. */
export const listCatalog = cache(async (): Promise<CourseCatalogItem[]> => {
  const supabase = await getServerSupabase();
  const { data, error } = await supabase.rpc("course_catalog");
  if (error) return [];

  const items: CourseCatalogItem[] = [];
  for (const raw of data ?? []) {
    const parsed = courseCatalogItemSchema.safeParse(raw);
    if (parsed.success) items.push(parsed.data);
  }
  return items;
});

async function loadOutline(slug: string): Promise<CourseOutlineRow[]> {
  const supabase = await getServerSupabase();
  const { data, error } = await supabase.rpc("course_outline", { p_course_slug: slug });
  if (error) return [];

  const rows: CourseOutlineRow[] = [];
  for (const raw of data ?? []) {
    const parsed = courseOutlineRowSchema.safeParse(raw);
    if (parsed.success) rows.push(parsed.data);
  }
  return rows;
}

/** A published course with its outline and the viewer's enrollment state. */
export const getCourseView = cache(async (slug: string): Promise<CourseView | null> => {
  const supabase = await getServerSupabase();

  const [{ data: courseRow }, { data: userData }, outline] = await Promise.all([
    supabase
      .from("courses")
      .select(COURSE_COLUMNS)
      .eq("slug", slug)
      .eq("status", "published")
      .is("deleted_at", null)
      .maybeSingle(),
    supabase.auth.getUser(),
    loadOutline(slug),
  ]);

  if (!courseRow) return null;
  const course = toHeader(courseRow as unknown as RawCourse);

  let enrollment: EnrollmentSummary | null = null;
  const completedLessonIds = new Set<string>();

  if (userData.user) {
    const { data: enrollmentRow } = await supabase
      .from("course_enrollments")
      .select("id, status, progress_percent")
      .eq("course_id", course.id)
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (enrollmentRow) {
      enrollment = enrollmentRow as EnrollmentSummary;
      const { data: progressRows } = await supabase
        .from("lesson_progress")
        .select("lesson_id, status")
        .eq("enrollment_id", enrollment.id)
        .eq("status", "completed");
      for (const row of progressRows ?? []) completedLessonIds.add(row.lesson_id as string);
    }
  }

  return { course, outline, enrollment, completedLessonIds };
});

/**
 * One lesson for the viewer. Row level security decides whether the body is
 * visible, so a locked lesson comes back as null and the page offers enrolment.
 */
export const getLessonView = cache(
  async (slug: string, lessonId: string): Promise<LessonView | null> => {
    const courseView = await getCourseView(slug);
    if (!courseView) return null;

    const supabase = await getServerSupabase();
    const { data: lessonRow } = await supabase
      .from("lessons")
      .select("id, title, content_md, lesson_type, duration_minutes, is_preview")
      .eq("id", lessonId)
      .eq("course_id", courseView.course.id)
      .maybeSingle();

    if (!lessonRow) return null;

    return {
      course: courseView.course,
      outline: courseView.outline,
      lesson: lessonRow as LessonView["lesson"],
      enrollment: courseView.enrollment,
      completedLessonIds: courseView.completedLessonIds,
    };
  },
);
