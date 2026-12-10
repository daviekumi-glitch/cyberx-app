import type { SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";
import { tooManyRequests } from "./errors.ts";

export interface RateLimitOptions {
  key: string;
  limit: number;
  windowSeconds: number;
}

/**
 * Fixed-window limiter backed by Postgres so limits survive cold starts and
 * are shared across every edge function instance.
 */
export async function enforceRateLimit(admin: SupabaseClient, options: RateLimitOptions): Promise<void> {
  const { data, error } = await admin.rpc("consume_rate_limit", {
    p_key: options.key,
    p_limit: options.limit,
    p_window_seconds: options.windowSeconds,
  });

  if (error) throw error;

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || row.allowed !== true) {
    throw tooManyRequests("Rate limit exceeded, try again shortly", {
      reset_at: row?.reset_at ?? null,
    });
  }
}
