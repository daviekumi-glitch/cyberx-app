import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { getServerSupabase } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/utils";

/**
 * Handles token-hash email links (magic links and email OTP confirmations).
 * Enable this template in Supabase Auth if you prefer token_hash links.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(searchParams.get("next"));

  if (!tokenHash || !type) {
    return NextResponse.redirect(`${origin}/login?error=session_expired`);
  }

  const supabase = await getServerSupabase();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });

  if (error) {
    return NextResponse.redirect(`${origin}/login?error=session_expired`);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
