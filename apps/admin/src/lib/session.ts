import type { SupabaseClient } from "@supabase/supabase-js";
import type { StaffSession } from "@/permissions/access";

interface RoleRow {
  roles: { key?: string; is_staff?: boolean } | { key?: string; is_staff?: boolean }[] | null;
}

interface PermissionRow {
  roles:
    | {
        role_permissions?: { permissions?: { key?: string } | { key?: string }[] | null } | null;
      }
    | {
        role_permissions?: { permissions?: { key?: string } | { key?: string }[] | null } | null;
      }[]
    | null;
}

function asArray<T>(value: T | T[] | null | undefined): T[] {
  if (Array.isArray(value)) return value;
  if (value === null || value === undefined) return [];
  return [value];
}

export function decodeAal(accessToken: string | undefined): "aal1" | "aal2" {
  if (!accessToken) return "aal1";
  const segment = accessToken.split(".")[1];
  if (!segment) return "aal1";
  try {
    const normalised = segment.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalised.padEnd(Math.ceil(normalised.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded)) as { aal?: string };
    return payload.aal === "aal2" ? "aal2" : "aal1";
  } catch {
    return "aal1";
  }
}

/**
 * Loads the roles and permissions for the signed-in user straight from the
 * database, using their own session so RLS decides what is visible. Nothing is
 * trusted from the client: roles are never read from a cookie or a header.
 */
export async function loadStaffSession(supabase: SupabaseClient): Promise<StaffSession | null> {
  const [{ data: userData }, { data: sessionData }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.auth.getSession(),
  ]);

  if (!userData.user) return null;

  const userId = userData.user.id;

  const [{ data: roleRows, error: roleError }, { data: permissionRows, error: permissionError }] =
    await Promise.all([
      supabase.from("user_roles").select("roles!inner(key, is_staff)").eq("user_id", userId),
      supabase.from("user_roles").select("roles!inner(role_permissions!inner(permissions!inner(key)))").eq("user_id", userId),
    ]);

  if (roleError || permissionError) {
    // Fail closed: an unreadable role list means no staff access.
    return null;
  }

  const roles: string[] = [];
  let isStaff = false;
  for (const row of (roleRows ?? []) as RoleRow[]) {
    for (const role of asArray(row.roles)) {
      if (role.key) roles.push(role.key);
      if (role.is_staff === true) isStaff = true;
    }
  }

  const permissions = new Set<string>();
  for (const row of (permissionRows ?? []) as PermissionRow[]) {
    for (const role of asArray(row.roles)) {
      for (const rp of asArray(role.role_permissions)) {
        for (const permission of asArray(rp?.permissions)) {
          if (permission?.key) permissions.add(permission.key);
        }
      }
    }
  }

  return {
    userId,
    email: userData.user.email ?? null,
    roles: [...new Set(roles)],
    permissions: [...permissions],
    isStaff,
    aal: decodeAal(sessionData.session?.access_token),
  };
}
