import type { CourseOutlineRow } from "@cyberx/api-contracts";

/** One section of a course outline with its lessons in position order. */
export type OutlineSection = {
  id: string;
  title: string;
  position: number;
  lessons: CourseOutlineRow[];
};

/** Groups flat outline rows (one row per lesson) into ordered sections. */
export function groupOutline(rows: CourseOutlineRow[]): OutlineSection[] {
  const sections = new Map<string, OutlineSection>();

  for (const row of rows) {
    const existing = sections.get(row.section_id);
    if (existing) {
      existing.lessons.push(row);
      continue;
    }
    sections.set(row.section_id, {
      id: row.section_id,
      title: row.section_title,
      position: row.section_position,
      lessons: [row],
    });
  }

  return [...sections.values()]
    .sort((a, b) => a.position - b.position)
    .map((section) => ({
      ...section,
      lessons: [...section.lessons].sort((a, b) => a.lesson_position - b.lesson_position),
    }));
}

export type OutlineStats = {
  sections: number;
  lessons: number;
  locked: number;
  previews: number;
  minutes: number;
};

export function outlineStats(rows: CourseOutlineRow[]): OutlineStats {
  return {
    sections: new Set(rows.map((row) => row.section_id)).size,
    lessons: rows.length,
    locked: rows.filter((row) => row.is_locked).length,
    previews: rows.filter((row) => row.is_preview).length,
    minutes: rows.reduce((total, row) => total + (row.duration_minutes ?? 0), 0),
  };
}

/** First lesson the viewer can open that they have not completed yet. */
export function nextLesson(
  rows: CourseOutlineRow[],
  completedLessonIds: ReadonlySet<string>,
): CourseOutlineRow | null {
  for (const row of rows) {
    if (row.is_locked) continue;
    if (!completedLessonIds.has(row.lesson_id)) return row;
  }
  return null;
}

/** Share of lessons completed, counting only lessons the viewer can open. */
export function completionPercent(
  rows: CourseOutlineRow[],
  completedLessonIds: ReadonlySet<string>,
): number {
  const available = rows.filter((row) => !row.is_locked);
  if (available.length === 0) return 0;
  const done = available.filter((row) => completedLessonIds.has(row.lesson_id)).length;
  return Math.round((done / available.length) * 100);
}

export function formatDuration(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return "Self paced";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}
