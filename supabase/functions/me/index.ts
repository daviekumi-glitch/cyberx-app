import { errorResponse, jsonResponse, methodNotAllowed, preflight, requestId } from "../_shared/http.ts";
import { readEnv } from "../_shared/env.ts";
import { authenticate } from "../_shared/auth.ts";
import { createServiceClient } from "../_shared/supabase.ts";
import { profileUpdateSchema } from "../_shared/contracts.ts";
import { parseJson } from "../_shared/validate.ts";
import { recordAudit } from "../_shared/audit.ts";
import { conflict, notFound } from "../_shared/errors.ts";

const PROFILE_COLUMNS =
  "id, username, display_name, avatar_path, bio, headline, country, timezone, locale, website_url, is_private, onboarding_completed, created_at, updated_at";

Deno.serve(async (req) => {
  const env = readEnv();
  const origin = req.headers.get("origin");
  const rid = requestId(req);
  const options = { origin, allowedOrigins: env.allowedOrigins, requestId: rid };

  if (req.method === "OPTIONS") return preflight(req, env.allowedOrigins);

  try {
    const admin = createServiceClient(env);
    const ctx = await authenticate(req, admin);

    if (req.method === "GET") {
      const { data: profile, error } = await admin
        .from("profiles")
        .select(PROFILE_COLUMNS)
        .eq("id", ctx.userId)
        .single();
      if (error) throw error;
      if (!profile) throw notFound("Profile not found");

      const { data: settings, error: settingsError } = await admin
        .from("user_settings")
        .select("theme, language, reduce_motion, email_notifications, push_notifications, marketing_emails, notification_digest")
        .eq("user_id", ctx.userId)
        .maybeSingle();
      if (settingsError) throw settingsError;

      return jsonResponse(
        {
          profile,
          settings: settings ?? null,
          roles: ctx.roles,
          permissions: [...ctx.permissions],
          is_staff: ctx.isStaff,
          mfa_verified: ctx.aal === "aal2",
        },
        options,
      );
    }

    if (req.method === "PATCH") {
      const patch = await parseJson(req, profileUpdateSchema);

      if (patch.username) {
        const { data: taken, error: takenError } = await admin
          .from("profiles")
          .select("id")
          .eq("username", patch.username)
          .neq("id", ctx.userId)
          .maybeSingle();
        if (takenError) throw takenError;
        if (taken) throw conflict("That username is already taken");
      }

      const { data, error } = await admin
        .from("profiles")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", ctx.userId)
        .select(PROFILE_COLUMNS)
        .single();
      if (error) throw error;

      await recordAudit(admin, ctx, {
        action: "profile.update",
        targetType: "profile",
        targetId: ctx.userId,
        metadata: { fields: Object.keys(patch) },
        ip: req.headers.get("x-forwarded-for"),
        userAgent: req.headers.get("user-agent"),
      });

      return jsonResponse({ profile: data }, options);
    }

    return methodNotAllowed(["GET", "PATCH"], options);
  } catch (error) {
    return errorResponse(error, options);
  }
});
