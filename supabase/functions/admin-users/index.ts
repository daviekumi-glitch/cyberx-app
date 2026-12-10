import { errorResponse, jsonResponse, methodNotAllowed, preflight, requestId } from "../_shared/http.ts";
import { readEnv } from "../_shared/env.ts";
import { authenticate, requirePermission, requireStaffMfa } from "../_shared/auth.ts";
import { createServiceClient } from "../_shared/supabase.ts";
import { adminListUsersQuerySchema, roleChangeRequestSchema, userSuspensionRequestSchema } from "../_shared/contracts.ts";
import { parseJson } from "../_shared/validate.ts";
import { recordAudit } from "../_shared/audit.ts";
import { badRequest, conflict, forbidden, notFound } from "../_shared/errors.ts";
import { enforceRateLimit } from "../_shared/rate-limit.ts";
import {
  indexProfiles,
  indexRoles,
  matchesSearch,
  SEARCH_MAX_PAGES,
  SEARCH_PAGE_SIZE,
  toAdminUserRow,
  type AuthAdminUser,
  type ProfileRow,
} from "./search.ts";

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

      // With a search term we scan the directory first, because the auth API has
      // no text search: filtering a single page would only ever match users who
      // happen to sit on that page. Without one we ask for exactly one page.
      const search = query.search?.toLowerCase();
      let candidates: AuthAdminUser[];
      let total: number;
      let searchTruncated = false;

      if (search) {
        const users: AuthAdminUser[] = [];
        for (let page = 1; page <= SEARCH_MAX_PAGES; page += 1) {
          const { data, error } = await admin.auth.admin.listUsers({ page, perPage: SEARCH_PAGE_SIZE });
          if (error) throw error;
          users.push(...(data.users as AuthAdminUser[]));
          if (data.users.length < SEARCH_PAGE_SIZE) break;
          if (page === SEARCH_MAX_PAGES) searchTruncated = true;
        }
        candidates = users;
        total = users.length;
      } else {
        const page = Math.floor(query.offset / query.limit) + 1;
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage: query.limit });
        if (error) throw error;
        candidates = data.users as AuthAdminUser[];
        total = data.total ?? candidates.length;
      }

      if (candidates.length === 0) {
        return jsonResponse(
          { items: [], total, limit: query.limit, offset: query.offset, search_truncated: searchTruncated },
          options,
        );
      }

      const ids = candidates.map((user) => user.id);
      const { data: profileRows, error: profileError } = await admin
        .from("profiles")
        .select("id, username, display_name, created_at, last_seen_at, deleted_at")
        .in("id", ids);
      if (profileError) throw profileError;

      const { data: roleRows, error: roleError } = await admin
        .from("user_roles")
        .select("user_id, roles!inner(key)")
        .in("user_id", ids);
      if (roleError) throw roleError;

      const profiles = indexProfiles(profileRows as ProfileRow[] | null);
      const roles = indexRoles(
        roleRows as Array<{ user_id: string; roles: { key: string } | { key: string }[] }> | null,
      );

      const matched = search ? candidates.filter((user) => matchesSearch(user, search, profiles)) : candidates;
      const pageItems = search
        ? matched.slice(query.offset, query.offset + query.limit)
        : matched;

      return jsonResponse(
        {
          items: pageItems.map((user) => toAdminUserRow(user, profiles, roles)),
          total: search ? matched.length : total,
          limit: query.limit,
          offset: query.offset,
          search_truncated: searchTruncated,
        },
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
