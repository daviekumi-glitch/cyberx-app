import { describe, expect, it } from "vitest";
import type { CourseOutlineRow } from "@cyberx/api-contracts";
import {
  completionPercent,
  formatDuration,
  groupOutline,
  nextLesson,
  outlineStats,
} from "./outline";

function row(overrides: Partial<CourseOutlineRow> & Pick<CourseOutlineRow, "lesson_id">): CourseOutlineRow {
  return {
    section_id: "sec-1",
    section_title: "Getting started",
    section_position: 1,
    lesson_title: "Lesson",
    lesson_position: 1,
    lesson_type: "text",
    duration_minutes: 10,
    is_preview: false,
    is_locked: false,
    ...overrides,
  };
}

describe("groupOutline", () => {
  it("groups rows into sections ordered by position", () => {
    const sections = groupOutline([
      row({ section_id: "b", section_title: "Second", section_position: 2, lesson_id: "l3", lesson_position: 1 }),
      row({ section_id: "a", section_title: "First", section_position: 1, lesson_id: "l2", lesson_position: 2 }),
      row({ section_id: "a", section_title: "First", section_position: 1, lesson_id: "l1", lesson_position: 1 }),
    ]);

    expect(sections.map((section) => section.title)).toEqual(["First", "Second"]);
    expect(sections[0]?.lessons.map((lesson) => lesson.lesson_id)).toEqual(["l1", "l2"]);
  });

  it("returns an empty list for an empty outline", () => {
    expect(groupOutline([])).toEqual([]);
  });
});

describe("outlineStats", () => {
  it("counts sections, lessons, locked lessons and minutes", () => {
    const stats = outlineStats([
      row({ lesson_id: "l1", duration_minutes: 15 }),
      row({ lesson_id: "l2", is_locked: true, duration_minutes: 45 }),
      row({ section_id: "s2", section_position: 2, lesson_id: "l3", duration_minutes: null }),
    ]);

    expect(stats).toEqual({ sections: 2, lessons: 3, locked: 1, previews: 0, minutes: 60 });
  });
});

describe("nextLesson", () => {
  const rows = [
    row({ lesson_id: "l1" }),
    row({ lesson_id: "l2", lesson_position: 2 }),
    row({ lesson_id: "l3", lesson_position: 3, is_locked: true }),
  ];

  it("skips completed and locked lessons", () => {
    expect(nextLesson(rows, new Set(["l1"]))?.lesson_id).toBe("l2");
  });

  it("returns null when everything available is done", () => {
    expect(nextLesson(rows, new Set(["l1", "l2"]))).toBeNull();
  });
});

describe("completionPercent", () => {
  it("ignores locked lessons so an enrolled member can reach 100", () => {
    const rows = [
      row({ lesson_id: "l1" }),
      row({ lesson_id: "l2", lesson_position: 2 }),
      row({ lesson_id: "l3", lesson_position: 3, is_locked: true }),
    ];
    expect(completionPercent(rows, new Set(["l1", "l2"]))).toBe(100);
  });

  it("returns 0 when nothing is available", () => {
    expect(completionPercent([row({ lesson_id: "l1", is_locked: true })], new Set())).toBe(0);
  });
});

describe("formatDuration", () => {
  it("formats minutes and hours", () => {
    expect(formatDuration(null)).toBe("Self paced");
    expect(formatDuration(0)).toBe("Self paced");
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(60)).toBe("1 hr");
    expect(formatDuration(95)).toBe("1 hr 35 min");
  });
});
