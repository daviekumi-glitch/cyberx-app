import { errorResponse, jsonResponse, methodNotAllowed, preflight, requestId } from "../_shared/http.ts";
import { readEnv } from "../_shared/env.ts";
import { authenticate } from "../_shared/auth.ts";
import { createServiceClient } from "../_shared/supabase.ts";

/** Resolves the caller's paid entitlement from trusted server-side records. */
Deno.serve(async (req) => {
  const env = readEnv();
  const origin = req.headers.get("origin");
  const rid = requestId(req);
  const options = { origin, allowedOrigins: env.allowedOrigins, requestId: rid };

  if (req.method === "OPTIONS") return preflight(req, env.allowedOrigins);

  try {
    const admin = createServiceClient(env);
    const ctx = await authenticate(req, admin);

    if (req.method !== "GET") return methodNotAllowed(["GET"], options);

    const { data, error } = await admin
      .from("subscriptions")
      .select("status, current_period_end, plans!inner(key, name, features)")
      .eq("user_id", ctx.userId)
      .in("status", ["active", "trialing", "past_due"])
      .order("current_period_end", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;

    const plan = (data as { plans?: { key: string; name: string; features: string[] } } | null)?.plans ?? null;
    const status = (data?.status as string | undefined) ?? "none";
    const periodEnd = (data?.current_period_end as string | null | undefined) ?? null;
    const stillValid = status === "active" || status === "trialing";

    return jsonResponse(
      {
        is_premium: Boolean(data) && stillValid && (periodEnd === null || new Date(periodEnd) > new Date()),
        status,
        plan_key: plan?.key ?? null,
        plan_name: plan?.name ?? null,
        current_period_end: periodEnd,
        features: plan?.features ?? [],
      },
      options,
    );
  } catch (error) {
    return errorResponse(error, options);
  }
});
