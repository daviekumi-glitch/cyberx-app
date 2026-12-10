import { errorResponse, jsonResponse, methodNotAllowed, preflight, requestId } from "../_shared/http.ts";
import { readEnv } from "../_shared/env.ts";
import { authenticate, requirePermission, requireStaffMfa } from "../_shared/auth.ts";
import { createServiceClient } from "../_shared/supabase.ts";
import { adminListUsersQuerySchema, roleChangeRequestSchema, userSuspensionRequestSchema } from "../_shared/contracts.ts";
import { parseJson } from "../_shared/validate.ts";
import { recordAudit } from "../_shared/audit.ts";
import { badRequest, conflict, forbidden, notFound } from "../_shared/errors.ts";
import { enforceRateLimit } from "../_shared/rate-limit.ts";

const STAFF_ROLES = new Set(["moderator", "administrator", "super_administrator"]);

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

    if (req.method === "GET") {
      requirePermission(ctx, "users.read");
      await enforceRateLimit(admin, { key: `admin-users:list:${ctx.userId}`, limit: 120, windowSeconds: 60 });

      const url = new URL(req.url);
      const query = adminListUsersQuerySchema.parse({
        limit: url.searchParams.get("limit") ?? undefined,
        offset: url.searchParams.get("offset") ?? undefined,
        search: url.searchParams.get("search") ?? undefined,
      });

      const page = Math.floor(query.offset / query.limit) + 1;
      const { data: authUsers, error: authError } = await admin.auth.admin.listUsers({
        page,
        perPage: query.limit,
      });
      if (authError) throw authError;

      const ids = authUsers.users.map((user) => user.id);
      if (ids.length === 0) {
        return jsonResponse({ items: [], total: authUsers.total ?? 0, limit: query.limit, offset: query.offset }, options);
      }

      const { data: profiles, error: profileError } = await admin
        .from("profiles")
        .select("id, username, display_name, created_at, last_seen_at, deleted_at")
        .in("id", ids);
      if (profileError) throw profileError;

      const { data: roles, error: roleError } = await admin
        .from("user_roles")
        .select("user_id, roles!inner(key)")
        .in("user_id", ids);
      if (roleError) throw roleError;

      const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));
      const rolesById = new Map<string, string[]>();
      for (const row of roles ?? []) {
        const embedded = (row as unknown as { roles: { key: string } | { key: string }[] }).roles;
        const keys = Array.isArray(embedded) ? embedded.map((role) => role.key) : [embedded.key];
        rolesById.set(row.user_id, [...(rolesById.get(row.user_id) ?? []), ...keys]);
      }

      const items = authUsers.users
        .filter((user) => {
          if (!query.search) return true;
          const needle = query.search.toLowerCase();
          const profile = profileById.get(user.id);
          return (
            (user.email ?? "").toLowerCase().includes(needle) ||
            (profile?.username ?? "").toLowerCase().includes(needle) ||
            (profile?.display_name ?? "").toLowerCase().includes(needle)
          );
        })
        .map((user) => {
          const profile = profileById.get(user.id);
          return {
            id: user.id,
            username: profile?.username ?? "",
            display_name: profile?.display_name ?? "",
            email: user.email ?? null,
            roles: rolesById.get(user.id) ?? [],
            created_at: profile?.created_at ?? user.created_at,
            last_seen_at: profile?.last_seen_at ?? null,
            deactivated_at: profile?.deleted_at ?? null,
          };
        });

      return jsonResponse(
        { items, total: authUsers.total ?? items.length, limit: query.limit, offset: query.offset },
        options,
      );
    }

    if (req.method === "POST") {
      const raw = await req.clone().json().catch(() => ({}));
      const action = (raw as { action?: string }).action;

      if (action === "assign_role" || action === "revoke_role") {
        requirePermission(ctx, "roles.manage");
        const payload = await parseJson(req, roleChangeRequestSchema);

        if (STAFF_ROLES.has(payload.role) && !ctx.roles.includes("super_administrator")) {
          throw forbidden("Only a super administrator can change staff roles");
        }

        const { data: roleRow, error: roleError } = await admin
          .from("roles")
          .select("id, key")
          .eq("key", payload.role)
          .maybeSingle();
        if (roleError) throw roleError;
        if (!roleRow) throw notFound("Unknown role");

        if (payload.action === "assign_role") {
          const { error } = await admin
            .from("user_roles")
            .upsert({ user_id: payload.user_id, role_id: roleRow.id, granted_by: ctx.userId }, {
              onConflict: "user_id,role_id",
            });
          if (error) throw error;
        } else {
          const { error } = await admin
            .from("user_roles")
            .delete()
            .eq("user_id", payload.user_id)
            .eq("role_id", roleRow.id);
          if (error) throw error;
        }

        await recordAudit(admin, ctx, {
          action: payload.action === "assign_role" ? "role.assign" : "role.revoke",
          targetType: "user",
          targetId: payload.user_id,
          metadata: { role: payload.role },
          ip: req.headers.get("x-forwarded-for"),
          userAgent: req.headers.get("user-agent"),
        });

        return jsonResponse({ status: "ok", role: payload.role, user_id: payload.user_id }, options);
      }

      if (action === "suspend" || action === "restore") {
        requirePermission(ctx, "users.manage");
        const payload = await parseJson(req, userSuspensionRequestSchema);

        if (payload.user_id === ctx.userId) throw badRequest("You cannot suspend your own account");

        if (payload.action === "suspend") {
          const hours = payload.duration_hours ?? 24;
          const { error } = await admin.auth.admin.updateUserById(payload.user_id, {
            ban_duration: `${hours}h`,
          });
          if (error) throw error;
        } else {
          const { error } = await admin.auth.admin.updateUserById(payload.user_id, { ban_duration: "none" });
          if (error) throw error;
        }

        await recordAudit(admin, ctx, {
          action: payload.action === "suspend" ? "user.suspend" : "user.restore",
          targetType: "user",
          targetId: payload.user_id,
          metadata: { reason: payload.reason, duration_hours: payload.duration_hours ?? null },
          ip: req.headers.get("x-forwarded-for"),
          userAgent: req.headers.get("user-agent"),
        });

        return jsonResponse({ status: "ok", user_id: payload.user_id }, options);
      }

      throw badRequest("Unsupported action", { allowed: ["assign_role", "revoke_role", "suspend", "restore"] });
    }

    return methodNotAllowed(["GET", "POST"], options);
  } catch (error) {
    return errorResponse(error, options);
  }
});
