import { assertEquals, assertRejects } from "jsr:@std/assert@1.0.8";
import { requirePermission, requireStaffMfa, bearerToken, type AuthContext } from "../_shared/auth.ts";
import { enforceRateLimit } from "../_shared/rate-limit.ts";
import { verifyStripeSignature } from "../_shared/stripe.ts";

function context(overrides: Partial<AuthContext> = {}): AuthContext {
  return {
    userId: "11111111-1111-4111-8111-111111111111",
    email: "member@cyberx.test",
    aal: "aal1",
    profile: {
      id: "11111111-1111-4111-8111-111111111111",
      username: "member",
      display_name: "Member",
      onboarding_completed: true,
      deleted_at: null,
    },
    roles: ["member"],
    permissions: new Set(["users.read"]),
    isStaff: false,
    ...overrides,
  };
}

Deno.test("bearerToken parses only bearer headers", () => {
  assertEquals(bearerToken(new Request("http://x", { headers: { authorization: "Bearer abc" } })), "abc");
  assertEquals(bearerToken(new Request("http://x", { headers: { authorization: "Basic abc" } })), null);
  assertEquals(bearerToken(new Request("http://x")), null);
});

Deno.test("requirePermission blocks missing permissions", () => {
  requirePermission(context(), "users.read");
  let blocked = false;
  try {
    requirePermission(context(), "roles.manage");
  } catch (error) {
    blocked = (error as { status?: number }).status === 403;
  }
  assertEquals(blocked, true);
});

Deno.test("staff operations require staff role and aal2", () => {
  let nonStaff = false;
  try {
    requireStaffMfa(context());
  } catch {
    nonStaff = true;
  }
  assertEquals(nonStaff, true);

  let noMfa = false;
  try {
    requireStaffMfa(context({ isStaff: true, roles: ["administrator"], aal: "aal1" }));
  } catch {
    noMfa = true;
  }
  assertEquals(noMfa, true);

  requireStaffMfa(context({ isStaff: true, roles: ["administrator"], aal: "aal2" }));
});

Deno.test("rate limiter throws 429 when the window is exhausted", async () => {
  const fake = {
    rpc: () => Promise.resolve({ data: [{ allowed: false, remaining: 0, reset_at: new Date().toISOString() }], error: null }),
  };
  await assertRejects(
    () => enforceRateLimit(fake as never, { key: "k", limit: 1, windowSeconds: 60 }),
    Error,
    "Rate limit exceeded",
  );

  const allowed = {
    rpc: () => Promise.resolve({ data: [{ allowed: true, remaining: 4, reset_at: null }], error: null }),
  };
  await enforceRateLimit(allowed as never, { key: "k", limit: 5, windowSeconds: 60 });
});

async function sign(payload: string, timestamp: number, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${payload}`));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.test("stripe signatures verify, reject tampering and reject stale events", async () => {
  const secret = "whsec_test_secret";
  const payload = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
  const now = Math.floor(Date.now() / 1000);
  const signature = await sign(payload, now, secret);

  assertEquals(await verifyStripeSignature(payload, `t=${now},v1=${signature}`, secret), true);
  assertEquals(await verifyStripeSignature(`${payload} `, `t=${now},v1=${signature}`, secret), false);
  assertEquals(await verifyStripeSignature(payload, `t=${now},v1=${signature}`, "whsec_other"), false);
  assertEquals(await verifyStripeSignature(payload, `t=${now - 900},v1=${signature}`, secret), false);
  assertEquals(await verifyStripeSignature(payload, "garbage", secret), false);
});
