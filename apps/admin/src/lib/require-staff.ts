import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getServerSupabase } from "@/lib/supabase/server";
import { loadStaffSession } from "@/lib/session";
import { evaluateAccess, redirectFor, type StaffSession } from "@/permissions/access";

export interface StaffContext {
  session: StaffSession;
  supabase: SupabaseClient;
}

/**
 * The authoritative page guard. Every protected page calls this with the
 * permission it needs, on the server, before it reads or renders anything.
 *
 * Hiding a navigation entry is never the control: this function decides, and the
 * same rule is enforced again by RLS and by the Edge Functions for writes.
 */
export async function requireStaffSession(permission: string): Promise<StaffContext> {
  const supabase = await getServerSupabase();
  const session = await loadStaffSession(supabase);
  const decision = evaluateAccess(session, permission);

  if (!decision.allowed || !session) {
    redirect(redirectFor(decision));
  }

  return { session, supabase };
}
