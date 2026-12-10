/**
 * The permissions this console knows about, with the navigation entry that uses
 * them. Keys are the authoritative strings stored in `public.permissions`; if a
 * key is missing from the database the page simply denies access, which is the
 * safe direction.
 */

export interface NavItem {
  href: string;
  label: string;
  permission: string;
  /** Modules that exist as a shell only, clearly marked in the UI. */
  status: "implemented" | "placeholder";
  description: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Overview",
    permission: "audit.read",
    status: "implemented",
    description: "Platform health and recent staff activity.",
  },
  {
    href: "/users",
    label: "Users",
    permission: "users.read",
    status: "implemented",
    description: "Search accounts, inspect roles, grant and revoke roles.",
  },
  {
    href: "/audit",
    label: "Audit log",
    permission: "audit.read",
    status: "implemented",
    description: "Read-only trail of privileged operations.",
  },
  {
    href: "/courses",
    label: "Courses",
    permission: "courses.manage",
    status: "placeholder",
    description: "Course authoring and publishing.",
  },
  {
    href: "/moderation",
    label: "Moderation",
    permission: "moderation.read",
    status: "placeholder",
    description: "Reports queue and moderation actions.",
  },
  {
    href: "/settings",
    label: "System settings",
    permission: "settings.manage",
    status: "placeholder",
    description: "Feature flags and platform configuration.",
  },
];

export function navFor(permissions: readonly string[]): NavItem[] {
  return NAV_ITEMS.filter((item) => permissions.includes(item.permission));
}
