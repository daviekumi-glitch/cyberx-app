import { describe, expect, it } from "vitest";
import { cn, formatDate, initials, pluralise, safeNextPath } from "@/lib/utils";

describe("cn", () => {
  it("joins truthy class names", () => {
    expect(cn("a", false, null, "b", undefined)).toBe("a b");
  });
});

describe("initials", () => {
  it("takes the first letter of the first two words", () => {
    expect(initials("Ada Lovelace")).toBe("AL");
    expect(initials("  grace   hopper ")).toBe("GH");
    expect(initials("Prince")).toBe("P");
  });
});

describe("safeNextPath", () => {
  it("keeps internal paths", () => {
    expect(safeNextPath("/settings?tab=account")).toBe("/settings?tab=account");
  });

  it("rejects absolute and protocol-relative URLs", () => {
    expect(safeNextPath("https://evil.example")).toBe("/dashboard");
    expect(safeNextPath("//evil.example")).toBe("/dashboard");
    expect(safeNextPath(null)).toBe("/dashboard");
  });

  it("rejects backslash and control-character smuggling", () => {
    // Browsers normalise these to a host, so they must not survive as paths.
    expect(safeNextPath("/\\evil.example")).toBe("/dashboard");
    expect(safeNextPath("/\t/evil.example")).toBe("/dashboard");
    expect(safeNextPath("/\n/evil.example")).toBe("/dashboard");
    expect(safeNextPath("/\u0000evil")).toBe("/dashboard");
    expect(safeNextPath("/ /evil.example")).toBe("/dashboard");
  });
});

describe("formatDate", () => {
  it("formats valid dates and ignores invalid input", () => {
    expect(formatDate("2026-01-15T10:00:00Z")).toMatch(/2026/);
    expect(formatDate("not-a-date")).toBe("");
  });
});

describe("pluralise", () => {
  it("handles singular and plural", () => {
    expect(pluralise(1, "course")).toBe("1 course");
    expect(pluralise(3, "course")).toBe("3 courses");
  });
});
