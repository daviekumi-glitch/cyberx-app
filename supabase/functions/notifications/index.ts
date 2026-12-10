import { errorResponse, jsonResponse, methodNotAllowed, preflight, requestId } from "../_shared/http.ts";
import { readEnv } from "../_shared/env.ts";
import { authenticate, requirePermission, requireStaffMfa } from "../_shared/auth.ts";
import { createServiceClient } from "../_shared/supabase.ts";
import { notificationBroadcastSchema } from "../_shared/contracts.ts";
import { parseJson } from "../_shared/validate.ts";
import { recordAudit } from "../_shared/audit.ts";
import { enforceRateLimit } from "../_shared/rate-limit.ts";

/** Staff broadcast of in-app notifications. Email and push dispatch plug in later. */
Deno.serve(async (req) => {
  const env = readEnv();
  const origin = req.headers.get("origin");
  const rid = requestId(req);
  const options = { origin, allowedOrigins: env.allowedOrigins, requestId: rid };

  if (req.method === "OPTIONS") return preflight(req, env.allowedOrigins);

  try {
    const admin = createServiceClient(env);
    const ctx = await authenticate(req, admin);
    requireStaffMfa(ctx);
    requirePermission(ctx, "notifications.send");

    if (req.method !== "POST") return methodNotAllowed(["POST"], options);
    await enforceRateLimit(admin, { key: `notify:${ctx.userId}`, limit: 20, windowSeconds: 3600 });

    const payload = await parseJson(req, notificationBroadcastSchema);

    let userIds: string[] = [];
    if (payload.audience.type === "all") {
      const { data, error } = await admin.from("profiles").select("id").is("deleted_at", null);
      if (error) throw error;
      userIds = (data ?? []).map((row) => row.id);
    } else if (payload.audience.type === "role") {
      const { data, error } = await admin
        .from("user_roles")
        .select("user_id, roles!inner(key)")
        .eq("roles.key", payload.audience.role);
      if (error) throw error;
      userIds = (data ?? []).map((row) => row.user_id);
    } else {
      userIds = payload.audience.user_ids;
    }

    let delivered = 0;
    for (const userId of userIds) {
      const { error } = await admin.rpc("enqueue_notification", {
        p_user: userId,
        p_type: "system",
        p_title: payload.title,
        p_body: payload.body ?? null,
        p_data: { source: "admin_broadcast", sent_by: ctx.userId },
      });
      if (!error) delivered += 1;
    }

    await recordAudit(admin, ctx, {
      action: "notification.broadcast",
      targetType: "notification",
      metadata: { audience: payload.audience.type, recipients: userIds.length, delivered },
      ip: req.headers.get("x-forwarded-for"),
      userAgent: req.headers.get("user-agent"),
    });

    return jsonResponse({ recipients: userIds.length, delivered }, options);
  } catch (error) {
    return errorResponse(error, options);
  }
});
