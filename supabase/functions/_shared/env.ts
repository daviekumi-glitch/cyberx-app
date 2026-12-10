import { internal } from "./errors.ts";

export interface ServerEnv {
  supabaseUrl: string;
  serviceRoleKey: string;
  allowedOrigins: string[];
  aiApiKey?: string;
  aiModel: string;
  stripeSecretKey?: string;
  stripeWebhookSecret?: string;
}

function required(name: string): string {
  const value = Deno.env.get(name);
  if (!value) {
    throw internal(`Server environment variable ${name} is missing`);
  }
  return value;
}

export function readEnv(): ServerEnv {
  const origins = (Deno.env.get("ALLOWED_ORIGINS") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  return {
    supabaseUrl: required("SUPABASE_URL"),
    serviceRoleKey: required("SUPABASE_SERVICE_ROLE_KEY"),
    allowedOrigins: origins,
    aiApiKey: Deno.env.get("AI_API_KEY"),
    aiModel: Deno.env.get("AI_MODEL") ?? "claude-sonnet-4-5",
    stripeSecretKey: Deno.env.get("STRIPE_SECRET_KEY"),
    stripeWebhookSecret: Deno.env.get("STRIPE_WEBHOOK_SECRET"),
  };
}
