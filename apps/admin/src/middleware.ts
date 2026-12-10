import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnv } from "@/lib/env";
import { decodeAal } from "@/lib/session";
import { STAFF_ROLES } from "@/permissions/access";

/**
 * Edge gate for the staff console.
 *
 * This is a coarse gate on purpose: it rejects anonymous visitors and anyone
 * whose JWT does not carry a staff role claim, so an unauthenticated request
 * never reaches a page. The authoritative checks (role read from Postgres, AAL2,
 * and the per-page permission) happen again on the server in
 * `requireStaffSession`, and finally in RLS and the Edge Functions.
 *
 * Nothing is authorized from a cookie value alone: the role claim is read from a
 * JWT whose signature Supabase has already verified before this runs.
 */
const PUBLIC_PATHS = ["/login", "/auth/callback", "/access-denied"];

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some((path) => pathname === path || pathname === `${path}/`);
}

function jwtRoleClaims(accessToken: string | undefined): string[] {
  if (!accessToken) return [];
  const segment = accessToken.split(".")[1];
  if (!segment) return [];
  try {
    const normalised = segment.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalised.padEnd(Math.ceil(normalised.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded)) as { user_role?: string; app_role?: string; role?: string };
    return [payload.user_role, payload.app_role, payload.role].filter((value): value is string => typeof value === "string");
  } catch {
    return [];
  }
}

/** True only when the token explicitly carries a staff role claim. */
export function tokenHasStaffRole(accessToken: string | undefined): boolean {
  return jwtRoleClaims(accessToken).some((role) => (STAFF_ROLES as readonly string[]).includes(role));
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const env = getPublicEnv();

  const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (isPublic(pathname)) {
    if (user && pathname === "/login") {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return response;
  }

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;

  // The page-level check still runs; this only keeps obvious non-staff traffic
  // out early. A token without a staff claim is refused, never merely hidden.
  if (!tokenHasStaffRole(token) && !(await hasStaffRow(supabase, user.id))) {
    const url = request.nextUrl.clone();
    url.pathname = "/access-denied";
    url.search = "?reason=not_staff";
    return NextResponse.redirect(url);
  }

  const aal = decodeAal(token);
  if (aal !== "aal2" && pathname !== "/mfa") {
    const url = request.nextUrl.clone();
    url.pathname = "/mfa";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

/** Fallback when the JWT has no role claim: confirm the staff role in the database. */
async function hasStaffRow(
  supabase: ReturnType<typeof createServerClient>,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("user_roles")
    .select("roles!inner(is_staff)")
    .eq("user_id", userId)
    .limit(20);
  for (const row of (data ?? []) as { roles: { is_staff?: boolean } | { is_staff?: boolean }[] }[]) {
    const roles = Array.isArray(row.roles) ? row.roles : [row.roles];
    if (roles.some((role) => role.is_staff === true)) return true;
  }
  return false;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
