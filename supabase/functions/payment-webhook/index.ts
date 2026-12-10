import { errorResponse, jsonResponse, methodNotAllowed, preflight, requestId } from "../_shared/http.ts";
import { readEnv } from "../_shared/env.ts";
import { createServiceClient } from "../_shared/supabase.ts";
import { ApiError, badRequest, notConfigured } from "../_shared/errors.ts";
import { verifyStripeSignature } from "../_shared/stripe.ts";

interface StripeEvent {
  id: string;
  type: string;
  data: { object: Record<string, unknown> };
}

Deno.serve(async (req) => {
  const env = readEnv();
  const origin = req.headers.get("origin");
  const rid = requestId(req);
  const options = { origin, allowedOrigins: env.allowedOrigins, requestId: rid };

  if (req.method === "OPTIONS") return preflight(req, env.allowedOrigins);
  if (req.method !== "POST") return methodNotAllowed(["POST"], options);

  try {
    if (!env.stripeWebhookSecret) {
      throw notConfigured("Stripe webhooks are not configured. Set STRIPE_WEBHOOK_SECRET.");
    }

    const raw = await req.text();
    const signature = req.headers.get("stripe-signature") ?? "";
    const valid = await verifyStripeSignature(raw, signature, env.stripeWebhookSecret);
    if (!valid) throw new ApiError("invalid_signature", "Invalid webhook signature", 400);

    let event: StripeEvent;
    try {
      event = JSON.parse(raw) as StripeEvent;
    } catch {
      throw badRequest("Webhook payload is not valid JSON");
    }
    if (!event.id || !event.type) throw badRequest("Webhook payload is missing id or type");

    const admin = createServiceClient(env);

    const { error: insertError } = await admin.from("payment_webhooks").insert({
      provider: "stripe",
      event_id: event.id,
      event_type: event.type,
      payload: event as unknown as Record<string, unknown>,
      status: "received",
    });

    if (insertError) {
      if (insertError.code === "23505") {
        return jsonResponse({ status: "duplicate", event_id: event.id }, options);
      }
      throw insertError;
    }

    let status: "processed" | "ignored" | "failed" = "ignored";
    let note: string | null = null;

    try {
      const object = event.data.object;

      if (event.type === "checkout.session.completed") {
        const metadata = (object.metadata ?? {}) as Record<string, string>;
        const userId = metadata.user_id ?? (object.client_reference_id as string | undefined);
        const planKey = metadata.plan_key;
        const subscriptionId = (object.subscription as string | undefined) ?? null;

        if (!userId || !planKey) {
          note = "checkout session is missing user_id or plan_key metadata";
        } else {
          const { data: plan, error: planError } = await admin
            .from("plans")
            .select("id")
            .eq("key", planKey)
            .maybeSingle();
          if (planError) throw planError;
          if (!plan) throw new Error(`unknown plan ${planKey}`);

          const { error: upsertError } = await admin.from("subscriptions").upsert(
            {
              user_id: userId,
              plan_id: plan.id,
              status: "active",
              provider: "stripe",
              provider_subscription_id: subscriptionId,
              current_period_start: new Date().toISOString(),
              current_period_end: null,
            },
            { onConflict: "provider_subscription_id" },
          );
          if (upsertError) throw upsertError;
          status = "processed";
        }
      } else if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
        const providerId = object.id as string | undefined;
        const stripeStatus = object.status as string | undefined;
        if (!providerId) {
          note = "subscription event without id";
        } else {
          const mapped = event.type === "customer.subscription.deleted"
            ? "canceled"
            : stripeStatus === "active" || stripeStatus === "trialing"
            ? stripeStatus
            : stripeStatus === "past_due"
            ? "past_due"
            : "canceled";

          const { error: updateError } = await admin
            .from("subscriptions")
            .update({
              status: mapped,
              current_period_end: typeof object.current_period_end === "number"
                ? new Date((object.current_period_end as number) * 1000).toISOString()
                : null,
              cancel_at_period_end: Boolean(object.cancel_at_period_end),
            })
            .eq("provider_subscription_id", providerId);
          if (updateError) throw updateError;
          status = "processed";
        }
      } else if (event.type === "invoice.payment_failed") {
        const providerId = object.subscription as string | undefined;
        if (!providerId) {
          note = "invoice event without subscription id";
        } else {
          const { error } = await admin
            .from("subscriptions")
            .update({ status: "past_due" })
            .eq("provider_subscription_id", providerId);
          if (error) throw error;
          status = "processed";
        }
      } else {
        note = "event type not handled yet";
      }
    } catch (processingError) {
      status = "failed";
      note = processingError instanceof Error ? processingError.message : "unknown processing error";
      console.error(JSON.stringify({ level: "error", message: "webhook processing failed", event: event.id, note }));
    }

    await admin
      .from("payment_webhooks")
      .update({ status, processed_at: new Date().toISOString(), error: note })
      .eq("event_id", event.id);

    return jsonResponse({ status, event_id: event.id }, options);
  } catch (error) {
    return errorResponse(error, options);
  }
});
