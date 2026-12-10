"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getServerSupabase } from "@/lib/supabase/server";
import { loadStaffSession } from "@/lib/session";
import { safeNextPath } from "@/lib/utils";
import { hasStaffRole } from "@/permissions/access";

export type AuthActionResult =
  | { ok: true; next: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(8, "Passwords are at least 8 characters"),
});

const GENERIC_ERROR = "That email and password combination is not correct.";

/**
 * Staff sign-in. The same Supabase identity system serves the public site, so a
 * successful password sign-in is not enough: the account must hold a staff role,
 * or the session is destroyed immediately and the attempt is refused.
 */
export async function staffSignInAction(formData: FormData): Promise<AuthActionResult> {
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: "Check the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const supabase = await getServerSupabase();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (error.message.toLowerCase().includes("email not confirmed")) {
      return { ok: false, error: "Confirm your email address before signing in." };
    }
    return { ok: false, error: GENERIC_ERROR };
  }

  const session = await loadStaffSession(supabase);

  if (!session || !session.isStaff || !hasStaffRole(session.roles)) {
    await supabase.auth.signOut();
    return { ok: false, error: "This account does not have staff access." };
  }

  const next = safeNextPath(formData.get("next") as string | null);

  if (session.aal !== "aal2") {
    return { ok: true, next: "/mfa" };
  }

  return { ok: true, next };
}

/** Ensures the caller is signed in before starting an MFA challenge. */
export async function requireSignedInForMfa(): Promise<{ factors: number; aal: "aal1" | "aal2" } | null> {
  const supabase = await getServerSupabase();
  const session = await loadStaffSession(supabase);
  if (!session) return null;
  return { factors: 0, aal: session.aal };
}

/** Sign out and clear the cookie session. */
export async function staffSignOutAction(): Promise<void> {
  const supabase = await getServerSupabase();
  await supabase.auth.signOut();
  redirect("/login");
}
