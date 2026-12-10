import { assertEquals, assertThrows } from "jsr:@std/assert@1.0.8";
import { z } from "npm:zod@3.25.76";
import {
  accountDeleteRequestSchema,
  aiChatRequestSchema,
  emailSchema,
  notificationBroadcastSchema,
  passwordSchema,
  profileUpdateSchema,
  roleChangeRequestSchema,
  usernameSchema,
} from "../_shared/contracts.ts";

Deno.test("email schema normalises and rejects invalid addresses", () => {
  assertEquals(emailSchema.parse("  Member@CyberX.io "), "member@cyberx.io");
  assertEquals(emailSchema.safeParse("not-an-email").success, false);
});

Deno.test("password policy requires length and mixed characters", () => {
  assertEquals(passwordSchema.safeParse("short").success, false);
  assertEquals(passwordSchema.safeParse("alllowercase123").success, false);
  assertEquals(passwordSchema.safeParse("Str0ngPassword").success, true);
});

Deno.test("username only allows lowercase letters, numbers and underscores", () => {
  assertEquals(usernameSchema.safeParse("ada_lovelace").success, true);
  assertEquals(usernameSchema.safeParse("Ada Lovelace").success, false);
  assertEquals(usernameSchema.safeParse("ab").success, false);
});

Deno.test("profile updates reject unknown fields", () => {
  assertEquals(profileUpdateSchema.safeParse({ display_name: "Ada" }).success, true);
  assertEquals(profileUpdateSchema.safeParse({ role: "administrator" }).success, false);
});

Deno.test("account deletion requires the explicit confirmation word", () => {
  assertEquals(accountDeleteRequestSchema.safeParse({ action: "delete", confirm: "DELETE" }).success, true);
  assertEquals(accountDeleteRequestSchema.safeParse({ action: "delete", confirm: "delete" }).success, false);
});

Deno.test("role changes validate role names", () => {
  const base = { action: "assign_role", user_id: "11111111-1111-4111-8111-111111111111" };
  assertEquals(roleChangeRequestSchema.safeParse({ ...base, role: "moderator" }).success, true);
  assertEquals(roleChangeRequestSchema.safeParse({ ...base, role: "root" }).success, false);
});

Deno.test("notification audience is a discriminated union", () => {
  assertEquals(notificationBroadcastSchema.safeParse({ title: "Hi", audience: { type: "all" } }).success, true);
  assertEquals(
    notificationBroadcastSchema.safeParse({ title: "Hi", audience: { type: "role", role: "member" } }).success,
    true,
  );
  assertEquals(
    notificationBroadcastSchema.safeParse({ title: "Hi", audience: { type: "users", user_ids: [] } }).success,
    false,
  );
});

Deno.test("ai chat requires a non-empty message", () => {
  assertEquals(aiChatRequestSchema.safeParse({ message: "hello" }).success, true);
  assertEquals(aiChatRequestSchema.safeParse({ message: "   " }).success, false);
  assertEquals(aiChatRequestSchema.safeParse({}).success, false);
});

Deno.test("uuid fields are enforced", () => {
  const schema = z.object({ id: z.string().uuid() });
  assertThrows(() => schema.parse({ id: "nope" }));
});
