import { describe, expect, it } from "vitest";
import { decodeAal } from "@/lib/session";
import { tokenHasStaffRole } from "@/middleware";

function fakeJwt(payload: Record<string, unknown>): string {
  const encode = (value: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(value))
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.signature`;
}

describe("session claim parsing", () => {
  it("reads AAL from the verified token payload", () => {
    expect(decodeAal(fakeJwt({ aal: "aal2" }))).toBe("aal2");
    expect(decodeAal(fakeJwt({ aal: "aal1" }))).toBe("aal1");
  });

  it("defaults to the weaker level when the claim is absent or malformed", () => {
    expect(decodeAal(undefined)).toBe("aal1");
    expect(decodeAal("")).toBe("aal1");
    expect(decodeAal("not-a-jwt")).toBe("aal1");
    expect(decodeAal(fakeJwt({}))).toBe("aal1");
  });

  it("accepts a staff role claim and rejects a member claim", () => {
    expect(tokenHasStaffRole(fakeJwt({ user_role: "administrator" }))).toBe(true);
    expect(tokenHasStaffRole(fakeJwt({ user_role: "super_administrator" }))).toBe(true);
    expect(tokenHasStaffRole(fakeJwt({ user_role: "moderator" }))).toBe(true);
    expect(tokenHasStaffRole(fakeJwt({ user_role: "member" }))).toBe(false);
    expect(tokenHasStaffRole(fakeJwt({ user_role: "instructor" }))).toBe(false);
    expect(tokenHasStaffRole(undefined)).toBe(false);
  });

  it("does not treat a forged-looking role string as staff", () => {
    expect(tokenHasStaffRole(fakeJwt({ user_role: "administrator_evil" }))).toBe(false);
    expect(tokenHasStaffRole(fakeJwt({ user_role: "ADMINISTRATOR" }))).toBe(false);
  });
});
