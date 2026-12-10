import type { SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";
import { forbidden, unauthorized } from "./errors.ts";

interface RoleRow {
  roles: { key?: string; is_staff?: boolean; role_permissions?: unknown } | unknown[];
}

interface RolePermissionRow {
  role_permissions: unknown;
}

interface PermissionLink {
  permissions: unknown;
}

/** PostgREST returns embedded relations as objects or arrays depending on shape. */
function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === "object") return [value as T];
  return [];
}

export interface AuthProfile {
  id: string;
  username: string;
  display_name: string;
  onboarding_completed: boolean;
  deleted_at: string | null;
}

export interface AuthContext {
  userId: string;
  email: string | null;
  aal: "aal1" | "aal2";
  profile: AuthProfile;
  roles: string[];
  permissions: Set<string>;
  isStaff: boolean;
}

function decodeJwtPayload(token: string): Record<string, unknown> {
  const segment = token.split(".")[1];
  if (!segment) return {};
  const normalised = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalised.padEnd(Math.ceil(normalised.length / 4) * 4, "=");
  try {
    return JSON.parse(atob(padded)) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function bearerToken(req: Request): string | null {
  const header = req.headers.get("authorization") ?? "";
  if (!header.toLowerCase().startsWith("bearer ")) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

/**
 * Verifies the caller's JWT with Supabase Auth and loads their roles and
 * permissions from the database. Never trusts client-supplied identity.
 */
export async function authenticate(req: Request, admin: SupabaseClient): Promise<AuthContext> {
  const token = bearerToken(req);
  if (!token) throw unauthorized();

  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData.user) throw unauthorized("Your session is no longer valid");

  const userId = userData.user.id;

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id, username, display_name, onboarding_completed, deleted_at")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) throw profileError;
  if (!profile) throw unauthorized("Profile not found for this account");
  if (profile.deleted_at) throw forbidden("This account has been deactivated");

  const { data: roleRows, error: roleError } = await admin
    .from("user_roles")
    .select("role_id, roles!inner(key, is_staff)")
    .eq("user_id", userId);
  if (roleError) throw roleError;

  const roles = roleRows ?? [];
  const roleNames = roles.flatMap((row) => asArray<{ key: string }>((row as RoleRow).roles).map((role) => role.key));
  const isStaff = roles.some((row) =>
    asArray<{ is_staff: boolean }>((row as RoleRow).roles).some((role) => role.is_staff === true)
  );

  const { data: permissionRows, error: permissionError } = await admin
    .from("user_roles")
    .select("roles!inner(role_permissions!inner(permissions!inner(key)))")
    .eq("user_id", userId);
  if (permissionError) throw permissionError;

  const permissions = new Set<string>();
  for (const row of permissionRows ?? []) {
    for (const role of asArray<RolePermissionRow>((row as RoleRow).roles)) {
      for (const rp of asArray<PermissionLink>(role.role_permissions)) {
        for (const permission of asArray<{ key: string }>(rp.permissions)) {
          if (permission?.key) permissions.add(permission.key);
        }
      }
    }
  }

  const claims = decodeJwtPayload(token);
  const aal = claims["aal"] === "aal2" ? "aal2" : "aal1";

  return {
    userId,
    email: userData.user.email ?? null,
    aal,
    profile: profile as AuthProfile,
    roles: [...new Set(roleNames)],
    permissions,
    isStaff,
  };
}

export function requirePermission(ctx: AuthContext, permission: string): void {
  if (!ctx.permissions.has(permission)) {
    throw forbidden(`Missing permission: ${permission}`);
  }
}

/** Staff operations require a verified second factor. */
export function requireStaffMfa(ctx: AuthContext): void {
  if (!ctx.isStaff) throw forbidden("Staff access only");
  if (ctx.aal !== "aal2") {
    throw forbidden("Multi-factor authentication is required for staff operations");
  }
}
