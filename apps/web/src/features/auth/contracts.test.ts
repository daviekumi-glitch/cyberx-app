import { describe, expect, it } from "vitest";
import {
  loginRequestSchema,
  profileUpdateSchema,
  registerRequestSchema,
  settingsUpdateSchema,
} from "@cyberx/api-contracts";

describe("register contract", () => {
  it("accepts a valid registration and normalises the email", () => {
    const parsed = registerRequestSchema.parse({
      email: "  ADA@CyberX.io ",
      password: "Str0ngPassword",
      display_name: "Ada Lovelace",
      username: "ada_lovelace",
    });
    expect(parsed.email).toBe("ada@cyberx.io");
  });

  it("rejects weak passwords and bad usernames", () => {
    expect(registerRequestSchema.safeParse({ email: "a@b.co", password: "short", display_name: "A" }).success).toBe(false);
    expect(
      registerRequestSchema.safeParse({
        email: "a@b.co",
        password: "Str0ngPassword",
        display_name: "Ada",
        username: "Ada Lovelace",
      }).success,
    ).toBe(false);
  });
});

describe("login contract", () => {
  it("requires an email and password", () => {
    expect(loginRequestSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    expect(loginRequestSchema.safeParse({ email: "", password: "" }).success).toBe(false);
  });
});

describe("profile contract", () => {
  it("refuses privilege fields", () => {
    expect(profileUpdateSchema.safeParse({ display_name: "Ada" }).success).toBe(true);
    expect(profileUpdateSchema.safeParse({ is_staff: true }).success).toBe(false);
    expect(profileUpdateSchema.safeParse({ roles: ["administrator"] }).success).toBe(false);
  });

  it("validates the website URL", () => {
    expect(profileUpdateSchema.safeParse({ website_url: "not a url" }).success).toBe(false);
    expect(profileUpdateSchema.safeParse({ website_url: "https://example.com" }).success).toBe(true);
  });
});

describe("settings contract", () => {
  it("only allows known themes and digests", () => {
    expect(settingsUpdateSchema.safeParse({ theme: "light", notification_digest: "weekly" }).success).toBe(true);
    expect(settingsUpdateSchema.safeParse({ theme: "neon" }).success).toBe(false);
    expect(settingsUpdateSchema.safeParse({ notification_digest: "hourly" }).success).toBe(false);
  });
});
