import type { Metadata } from "next";
import { requireStaffSession } from "@/lib/require-staff";
import { ModulePlaceholder } from "@/components/module-placeholder";

export const metadata: Metadata = { title: "Courses" };

export default async function CoursesPage() {
  await requireStaffSession("courses.manage");

  return (
    <ModulePlaceholder
      title="Course management"
      summary="Authoring, publishing and archiving academy courses. The catalogue and lesson access rules already exist in the database; the authoring interface does not."
      ready={[
        "course_categories, courses, course_sections, lessons and lesson_videos tables",
        "RLS so drafts are staff-only and lessons unlock on enrolment or preview",
        "course-thumbnails and course-attachments storage buckets with policies",
        "course progress triggers that recalculate enrolment percentages",
        "courses.manage permission checked here, in RLS and in the backend",
      ]}
      missing={[
        "Course editor with sections, lessons and media upload",
        "Publish and archive workflow with review states",
        "Instructor assignment screens",
        "Video provider integration for lesson playback",
      ]}
    />
  );
}
