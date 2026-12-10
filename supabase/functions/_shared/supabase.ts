import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";
import type { ServerEnv } from "./env.ts";
import { internal } from "./errors.ts";

export type ServiceClient = SupabaseClient;

export function createServiceClient(env: ServerEnv): ServiceClient {
  if (!env.supabaseUrl || !env.serviceRoleKey) {
    throw internal("Supabase credentials are not configured");
  }
  return createClient(env.supabaseUrl, env.serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { "X-Client-Info": "cyberx-edge" } },
  });
}
