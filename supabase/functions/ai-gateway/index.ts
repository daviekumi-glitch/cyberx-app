import { errorResponse, jsonResponse, methodNotAllowed, preflight, requestId } from "../_shared/http.ts";
import { readEnv } from "../_shared/env.ts";
import { authenticate } from "../_shared/auth.ts";
import { createServiceClient } from "../_shared/supabase.ts";
import { aiChatRequestSchema } from "../_shared/contracts.ts";
import { parseJson } from "../_shared/validate.ts";
import { enforceRateLimit } from "../_shared/rate-limit.ts";
import { ApiError, forbidden, notConfigured } from "../_shared/errors.ts";

interface ProviderReply {
  text: string;
  model: string;
}

async function callAnthropic(apiKey: string, model: string, prompt: string): Promise<ProviderReply> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error(JSON.stringify({ level: "error", message: "ai provider error", status: response.status, detail }));
    throw new ApiError("provider_error", "The AI provider rejected the request", 502);
  }

  const payload = await response.json() as { content?: { type: string; text?: string }[]; model?: string };
  const text = (payload.content ?? [])
    .filter((part) => part.type === "text" && typeof part.text === "string")
    .map((part) => part.text)
    .join("\n")
    .trim();

  if (!text) throw new ApiError("provider_error", "The AI provider returned an empty answer", 502);
  return { text, model: payload.model ?? model };
}

Deno.serve(async (req) => {
  const env = readEnv();
  const origin = req.headers.get("origin");
  const rid = requestId(req);
  const options = { origin, allowedOrigins: env.allowedOrigins, requestId: rid };

  if (req.method === "OPTIONS") return preflight(req, env.allowedOrigins);

  try {
    const admin = createServiceClient(env);
    const ctx = await authenticate(req, admin);

    if (req.method !== "POST") return methodNotAllowed(["POST"], options);

    const { data: flag, error: flagError } = await admin
      .from("feature_flags")
      .select("enabled")
      .eq("key", "ai_assistant")
      .maybeSingle();
    if (flagError) throw flagError;
    if (!flag?.enabled) throw forbidden("The AI assistant is not enabled for this workspace");

    const { data: subscription } = await admin
      .from("subscriptions")
      .select("status, current_period_end")
      .eq("user_id", ctx.userId)
      .in("status", ["active", "trialing"])
      .maybeSingle();
    const isPremium = Boolean(subscription) &&
      (subscription?.current_period_end === null || new Date(subscription!.current_period_end) > new Date());
    if (!isPremium && !ctx.isStaff) throw forbidden("The AI assistant requires a premium plan");

    await enforceRateLimit(admin, { key: `ai:${ctx.userId}`, limit: 20, windowSeconds: 3600 });

    const payload = await parseJson(req, aiChatRequestSchema);

    if (!env.aiApiKey) {
      throw notConfigured("The AI provider is not configured. Set AI_API_KEY on the project.");
    }

    let conversationId = payload.conversation_id ?? null;
    if (conversationId) {
      const { data: existing, error } = await admin
        .from("ai_conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("user_id", ctx.userId)
        .maybeSingle();
      if (error) throw error;
      if (!existing) throw forbidden("Conversation not found for this account");
    } else {
      const { data, error } = await admin
        .from("ai_conversations")
        .insert({ user_id: ctx.userId, title: payload.message.slice(0, 80), model: env.aiModel })
        .select("id")
        .single();
      if (error) throw error;
      conversationId = data.id;
    }

    const { error: userMessageError } = await admin.from("ai_messages").insert({
      conversation_id: conversationId,
      role: "user",
      content: payload.message,
    });
    if (userMessageError) throw userMessageError;

    const reply = await callAnthropic(env.aiApiKey, env.aiModel, payload.message);

    const { data: assistantMessage, error: assistantError } = await admin
      .from("ai_messages")
      .insert({ conversation_id: conversationId, role: "assistant", content: reply.text })
      .select("id")
      .single();
    if (assistantError) throw assistantError;

    await admin.from("ai_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);

    return jsonResponse(
      {
        conversation_id: conversationId,
        message_id: assistantMessage.id,
        reply: reply.text,
        model: reply.model,
      },
      options,
    );
  } catch (error) {
    return errorResponse(error, options);
  }
});
