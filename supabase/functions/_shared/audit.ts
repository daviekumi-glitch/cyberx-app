import type { SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";
import type { AuthContext } from "./auth.ts";

export interface AuditInput {
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ip?: string | null;
  userAgent?: string | null;
}

/** Writes to the append-only audit trail through the trusted database function. */
export async function recordAudit(
  admin: SupabaseClient,
  ctx: Pick<AuthContext, "userId">,
  input: AuditInput,
): Promise<void> {
  const { error } = await admin.rpc("record_audit", {
    p_actor: ctx.userId,
    p_action: input.action,
    p_target_type: input.targetType ?? null,
    p_target_id: input.targetId ?? null,
    p_metadata: input.metadata ?? {},
    p_ip: input.ip ?? null,
    p_user_agent: input.userAgent ?? null,
  });

  if (error) throw error;
}
