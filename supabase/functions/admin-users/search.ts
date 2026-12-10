// Pure helpers for the staff user directory: search matching, role collapsing and
// row shaping. Keeping them free of the Supabase client means they can be unit
// tested without a database or a service-role key.

export type AuthAdminUser = {
  id: string;
  email?: string | null;
  created_at: string;
};

export type ProfileRow = {
  id: string;
  username: string | null;
  display_name: string | null;
  created_at: string;
  last_seen_at: string | null;
  deleted_at: string | null;
};

export type ProfileIndex = Map<string, ProfileRow>;
export type RolesIndex = Map<string, string[]>;

/** Number of auth users fetched per page while scanning for a search match. */
export const SEARCH_PAGE_SIZE = 1000;
/** Upper bound on scan pages, so one query cannot exhaust the function budget. */
export const SEARCH_MAX_PAGES = 10;

export function indexProfiles(rows: ProfileRow[] | null | undefined): ProfileIndex {
  const profiles: ProfileIndex = new Map();
  for (const row of rows ?? []) profiles.set(row.id, row);
  return profiles;
}

/** Collapses `user_roles` rows (with an embedded `roles` join) into user -> role keys. */
export function indexRoles(
  rows: Array<{ user_id: string; roles: { key: string } | { key: string }[] }> | null | undefined,
): RolesIndex {
  const roles: RolesIndex = new Map();
  for (const row of rows ?? []) {
    const embedded = row.roles;
    const keys = Array.isArray(embedded) ? embedded.map((role) => role.key) : [embedded.key];
    roles.set(row.user_id, [...(roles.get(row.user_id) ?? []), ...keys]);
  }
  return roles;
}

export function matchesSearch(user: AuthAdminUser, needle: string, profiles: ProfileIndex): boolean {
  const profile = profiles.get(user.id);
  return (
    (user.email ?? "").toLowerCase().includes(needle) ||
    (profile?.username ?? "").toLowerCase().includes(needle) ||
    (profile?.display_name ?? "").toLowerCase().includes(needle)
  );
}

export function toAdminUserRow(user: AuthAdminUser, profiles: ProfileIndex, roles: RolesIndex) {
  const profile = profiles.get(user.id);
  return {
    id: user.id,
    username: profile?.username ?? "",
    display_name: profile?.display_name ?? "",
    email: user.email ?? null,
    roles: roles.get(user.id) ?? [],
    created_at: profile?.created_at ?? user.created_at,
    last_seen_at: profile?.last_seen_at ?? null,
    deactivated_at: profile?.deleted_at ?? null,
  };
}
