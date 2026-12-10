import { errorResponse, jsonResponse, methodNotAllowed, preflight, requestId } from "../_shared/http.ts";
import { readEnv } from "../_shared/env.ts";
import { authenticate, bearerToken } from "../_shared/auth.ts";
import { createServiceClient } from "../_shared/supabase.ts";
import { accountDeleteRequestSchema } from "../_shared/contracts.ts";
import { parseJson } from "../_shared/validate.ts";
import { recordAudit } from "../_shared/audit.ts";
import { enforceRateLimit } from "../_shared/rate-limit.ts";

/**
 * Account deletion is a two-step workflow:
 *  1. This function deactivates the account immediately (sessions revoked,
 *     profile anonymised) and records the request.
 *  2. A scheduled maintenance job hard-deletes auth users whose deleted_at is
 *     older than the 30 day grace period.
 */
Deno.serve(async (req) => {
  const env = readEnv();
  const origin = req.headers.get("origin");
  const rid = requestId(req);

  if (req.method === "OPTIONS") return preflight(req, env.allowedOrigins);

  try {
    const admin = createServiceClient(env);
    const ctx = await authenticate(req, admin);

    if (req.method !== "POST") {
      return methodNotAllowed(["POST"], { origin, allowedOrigins: env.allowedOrigins, requestId: rid });
    }

    await enforceRateLimit(admin, { key: `account:${ctx.userId}`, limit: 5, windowSeconds: 3600 });
    const payload = await parseJson(req, accountDeleteRequestSchema);

    const now = new Date().toISOString();
    const { error: profileError } = await admin
      .from("profiles")
      .update({
        deleted_at: now,
        username: `deleted_${ctx.userId.slice(0, 8)}`,
        display_name: "Deleted member",
        bio: null,
        headline: null,
        avatar_path: null,
        website_url: null,
        is_private: true,
      })
      .eq("id", ctx.userId);
    if (profileError) throw profileError;

    await admin.from("user_devices").update({ revoked_at: now }).eq("user_id", ctx.userId);

    // Global scope revokes every refresh token for this user.
    const token = bearerToken(req);
    if (token) {
      const { error: signOutError } = await admin.auth.admin.signOut(token, "global");
      if (signOutError) {
        console.error(JSON.stringify({ level: "warn", message: "global sign out failed", error: signOutError.message }));
      }
    }

    await recordAudit(admin, ctx, {
      action: "account.delete_requested",
      targetType: "profile",
      targetId: ctx.userId,
      metadata: { reason: payload.reason ?? null, purge_after_days: 30 },
      ip: req.headers.get("x-forwarded-for"),
      userAgent: req.headers.get("user-agent"),
    });

    return jsonResponse(
      { status: "deactivated", purge_after_days: 30 },
      { origin, allowedOrigins: env.allowedOrigins, requestId: rid },
    );
  } catch (error) {
    return errorResponse(error, { origin, allowedOrigins: env.allowedOrigins, requestId: rid });
  }
});
