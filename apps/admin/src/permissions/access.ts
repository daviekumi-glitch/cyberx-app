/**
 * Staff authorization shared by the middleware, the layouts and every page.
 *
 * The rules mirror the backend (`supabase/functions/_shared/auth.ts` and the RLS
 * policies): a staff member is a role with `is_staff = true`, and every
 * privileged action additionally requires a verified second factor (AAL2).
 * The UI is only a convenience layer — the same checks run in Postgres and in
 * the Edge Functions, and those are the controls that actually protect data.
 */

export const STAFF_ROLES = ["moderator", "administrator", "super_administrator"] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

/** The subset of the AuthContext the console needs to make routing decisions. */
export interface StaffSession {
  userId: string;
  email: string | null;
  roles: string[];
  permissions: string[];
  isStaff: boolean;
  aal: "aal1" | "aal2";
}

export type AccessDecision =
  | { allowed: true }
  | { allowed: false; reason: "unauthenticated" | "not_staff" | "mfa_required" | "missing_permission"; permission?: string };

export function hasStaffRole(roles: readonly string[]): boolean {
  return roles.some((role) => (STAFF_ROLES as readonly string[]).includes(role));
}

export function hasPermission(permissions: readonly string[], permission: string): boolean {
  return permissions.includes(permission);
}

/**
 * Decides whether a session may load a staff page that requires `permission`.
 * Order matters: an anonymous visitor is sent to login, a non-staff account is
 * refused outright, and a staff account without a second factor is sent to MFA
 * before any role or permission information is considered.
 */
export function evaluateAccess(session: StaffSession | null, permission: string): AccessDecision {
  if (!session || !session.userId) return { allowed: false, reason: "unauthenticated" };
  if (!session.isStaff || !hasStaffRole(session.roles)) return { allowed: false, reason: "not_staff" };
  if (session.aal !== "aal2") return { allowed: false, reason: "mfa_required" };
  if (!hasPermission(session.permissions, permission)) {
    return { allowed: false, reason: "missing_permission", permission };
  }
  return { allowed: true };
}

/** Path a refused request should be redirected to, with a machine-readable reason. */
export function redirectFor(decision: AccessDecision): string {
  if (decision.allowed) return "/";
  switch (decision.reason) {
    case "unauthenticated":
      return "/login";
    case "not_staff":
      return "/access-denied?reason=not_staff";
    case "mfa_required":
      return "/mfa";
    case "missing_permission":
      return `/access-denied?reason=missing_permission&permission=${encodeURIComponent(decision.permission ?? "")}`;
  }
}
