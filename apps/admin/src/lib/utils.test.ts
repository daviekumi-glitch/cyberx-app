import { describe, expect, it } from "vitest";
import { cn, formatDate, humanise, relativeTime, safeNextPath } from "@/lib/utils";

describe("safeNextPath", () => {
  it("keeps absolute same-origin paths", () => {
    expect(safeNextPath("/users")).toBe("/users");
    expect(safeNextPath("/users?offset=25")).toBe("/users?offset=25");
  });

  it("refuses protocol-relative and absolute URLs", () => {
    expect(safeNextPath("//evil.example")).toBe("/dashboard");
    expect(safeNextPath("https://evil.example")).toBe("/dashboard");
    expect(safeNextPath("javascript:alert(1)")).toBe("/dashboard");
  });

  it("falls back when the value is missing", () => {
    expect(safeNextPath(null)).toBe("/dashboard");
    expect(safeNextPath(undefined, "/audit")).toBe("/audit");
    expect(safeNextPath("")).toBe("/dashboard");
  });
});

describe("formatting", () => {
  it("renders a missing date as an em dash", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate("not-a-date")).toBe("—");
  });

  it("renders a relative time in words", () => {
    const twoHoursAgo = new Date(Date.now() - 2 * 3_600_000).toISOString();
    expect(relativeTime(twoHoursAgo)).toBe("2 hours ago");
    expect(relativeTime(null)).toBe("—");
  });

  it("humanises snake_case role keys", () => {
    expect(humanise("super_administrator")).toBe("Super Administrator");
    expect(humanise("premium_member")).toBe("Premium Member");
    expect(humanise(null)).toBe("—");
  });

  it("composes class names and drops falsy values", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });
});
