"use server";

import { z } from "zod";
import { getServerSupabase } from "@/lib/supabase/server";
import { loadStaffSession } from "@/lib/session";
import { hasStaffRole } from "@/permissions/access";

export type MfaEnrollment = { factorId: string; qrCode: string; secret: string };
export type MfaActionResult =
  | { ok: true }
  | { ok: false; error: string };

/** Returns the verified TOTP factors already enrolled for the staff member. */
export async function listFactors(): Promise<{ verified: number; unverified: number } | null> {
  const supabase = await getServerSupabase();
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) return null;
  const totp = data.totp ?? [];
  return {
    verified: totp.filter((factor) => factor.status === "verified").length,
    unverified: totp.filter((factor) => factor.status !== "verified").length,
  };
}

/**
 * Starts TOTP enrollment. Only a staff member may enroll a second factor for
 * this console; the factor itself is managed by Supabase Auth.
 */
export async function beginTotpEnrollment(): Promise<MfaEnrollment | { error: string }> {
  const supabase = await getServerSupabase();
  const session = await loadStaffSession(supabase);

  if (!session) return { error: "Sign in again to continue." };
  if (!session.isStaff || !hasStaffRole(session.roles)) return { error: "Staff access only." };

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `CyberX staff ${new Date().toISOString().slice(0, 10)}`,
  });

  if (error) {
    // A previous unverified factor blocks re-enrollment; report it plainly.
    if (error.message.toLowerCase().includes("already")) {
      return { error: "An unverified factor already exists. Remove it before enrolling again." };
    }
    return { error: "Could not start MFA enrollment. Try again." };
  }

  return {
    factorId: data.id,
    qrCode: data.totp.qr_code,
    secret: data.totp.secret,
  };
}

const codeSchema = z.string().regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator");

/** Verifies a TOTP code and raises the session to AAL2. */
export async function verifyTotpAction(formData: FormData): Promise<MfaActionResult> {
  const parsed = codeSchema.safeParse(String(formData.get("code") ?? "").trim());
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid code" };
  }

  const supabase = await getServerSupabase();
  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) return { ok: false, error: "Could not read your factors. Try again." };

  const verified = (factors.totp ?? []).filter((factor) => factor.status === "verified");

  // Prefer an explicit factor id; otherwise verify the quickest path Supabase offers.
  const factorId = formData.get("factor_id");
  const target = typeof factorId === "string" ? verified.find((factor) => factor.id === factorId) : verified[0];

  if (!target) {
    return { ok: false, error: "Enroll an authenticator app before verifying a code." };
  }

  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId: target.id,
    code: parsed.data,
  });

  if (error) {
    return { ok: false, error: "That code is not valid. Check the clock on your device and try again." };
  }

  return { ok: true };
}
