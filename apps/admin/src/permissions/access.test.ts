import { describe, expect, it } from "vitest";
import { evaluateAccess, hasPermission, hasStaffRole, redirectFor, type StaffSession } from "@/permissions/access";
import { navFor } from "@/permissions/navigation";

function session(overrides: Partial<StaffSession> = {}): StaffSession {
  return {
    userId: "11111111-1111-4111-8111-111111111111",
    email: "ada@cyberx.test",
    roles: ["administrator"],
    permissions: ["users.read", "roles.manage", "audit.read"],
    isStaff: true,
    aal: "aal2",
    ...overrides,
  };
}

describe("staff authorization", () => {
  it("recognises only the three staff roles", () => {
    expect(hasStaffRole(["moderator"])).toBe(true);
    expect(hasStaffRole(["administrator"])).toBe(true);
    expect(hasStaffRole(["super_administrator"])).toBe(true);
    expect(hasStaffRole(["member"])).toBe(false);
    expect(hasStaffRole(["premium_member", "instructor", "mentor"])).toBe(false);
  });

  it("rejects an anonymous request", () => {
    const decision = evaluateAccess(null, "users.read");
    expect(decision).toEqual({ allowed: false, reason: "unauthenticated" });
    expect(redirectFor(decision)).toBe("/login");
  });

  it("rejects a signed-in member without a staff role", () => {
    const decision = evaluateAccess(session({ roles: ["member"], isStaff: false }), "users.read");
    expect(decision).toEqual({ allowed: false, reason: "not_staff" });
    expect(redirectFor(decision)).toContain("/access-denied");
  });

  it("requires a second factor before any permission check", () => {
    // A staff member with the permission but no MFA must be sent to MFA, not in.
    const decision = evaluateAccess(session({ aal: "aal1" }), "roles.manage");
    expect(decision).toEqual({ allowed: false, reason: "mfa_required" });
    expect(redirectFor(decision)).toBe("/mfa");
  });

  it("refuses a staff member who lacks the required permission", () => {
    const decision = evaluateAccess(session({ permissions: ["users.read"] }), "settings.manage");
    expect(decision).toMatchObject({ allowed: false, reason: "missing_permission", permission: "settings.manage" });
    expect(redirectFor(decision)).toContain("permission=settings.manage");
  });

  it("allows a staff member with MFA and the permission", () => {
    expect(evaluateAccess(session(), "users.read")).toEqual({ allowed: true });
  });

  it("does not treat a non-staff account as privileged even with a permission string", () => {
    const decision = evaluateAccess(
      session({ roles: ["member"], isStaff: false, permissions: ["users.read", "roles.manage"] }),
      "roles.manage",
    );
    expect(decision.allowed).toBe(false);
  });

  it("checks permissions exactly, without prefix matching", () => {
    expect(hasPermission(["users.read"], "users.manage")).toBe(false);
    expect(hasPermission(["users.manage"], "users.read")).toBe(false);
  });
});

describe("navigation", () => {
  it("only exposes entries the session can actually open", () => {
    const items = navFor(["users.read"]);
    expect(items.map((item) => item.href)).toEqual(["/users"]);
  });

  it("marks unfinished modules as placeholders", () => {
    const items = navFor(["courses.manage", "moderation.read", "settings.manage"]);
    expect(items.every((item) => item.status === "placeholder")).toBe(true);
  });

  it("shows nothing for a session with no staff permissions", () => {
    expect(navFor([])).toEqual([]);
  });
});
