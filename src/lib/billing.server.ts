import type { User } from "@supabase/supabase-js";
import { LIFETIME_INCLUDED_AI_ACTIONS, SINGLE_CV_ACCESS_DAYS } from "@/config/plans";
import { getBillingProduct, type PaidProductId } from "@/config/stripe-prices.server";
import { shouldFulfilCheckout } from "@/lib/checkout-fulfilment";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { HttpError } from "@/lib/request-auth.server";
import { getStripeMode, stripeRequest } from "@/lib/stripe.server";

type StripeId = string | { id?: string } | null | undefined;

interface StripeCustomer {
  id: string;
}

interface StripeCheckoutSession {
  id: string;
  url: string | null;
  mode?: string;
  payment_status?: string;
  customer?: StripeId;
  payment_intent?: StripeId;
  subscription?: StripeId;
  metadata?: Record<string, string | undefined>;
}

interface StripeSubscription {
  id: string;
  customer?: StripeId;
  status?: string;
  current_period_end?: number;
  cancel_at_period_end?: boolean;
  metadata?: Record<string, string | undefined>;
  items?: { data?: Array<{ current_period_end?: number }> };
}

interface StripeInvoice {
  subscription?: StripeId;
  parent?: { subscription_details?: { subscription?: StripeId } };
}

export interface StripeEvent {
  id: string;
  type: string;
  created?: number;
  livemode: boolean;
  data: { object: Record<string, unknown> };
}

function stripeId(value: StripeId) {
  return typeof value === "string" ? value : value?.id;
}

function siteOrigin(request: Request) {
  const configured = process.env["APP_URL"]?.trim().replace(/\/+$/, "");
  if (configured) {
    const url = new URL(configured);
    if (url.protocol !== "https:" && url.hostname !== "localhost") {
      throw new Error("APP_URL must use HTTPS");
    }
    return url.origin;
  }
  return new URL(request.url).origin;
}

async function getOrCreateCustomer(user: User) {
  const stripeMode = getStripeMode();
  const existing = await supabaseAdmin
    .from("billing_customers")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .eq("stripe_mode", stripeMode)
    .maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data?.stripe_customer_id) return existing.data.stripe_customer_id;

  const customer = await stripeRequest<StripeCustomer>("/customers", {
    body: {
      email: user.email,
      "metadata[supabase_user_id]": user.id,
      description: "NextStep CV UK customer",
    },
    idempotencyKey: `nextstep-${stripeMode}-customer-${user.id}`,
  });
  const saved = await supabaseAdmin
    .from("billing_customers")
    .upsert(
      { user_id: user.id, stripe_mode: stripeMode, stripe_customer_id: customer.id },
      { onConflict: "user_id,stripe_mode" },
    );
  if (saved.error) throw saved.error;
  return customer.id;
}

async function assertCheckoutAllowed(userId: string, product: PaidProductId, resumeId?: string) {
  const profile = await supabaseAdmin
    .from("profiles")
    .select("plan, plan_status")
    .eq("id", userId)
    .maybeSingle();
  if (profile.error) throw profile.error;

  if (product === "lifetime" && profile.data?.plan === "lifetime") {
    throw new HttpError(409, "Lifetime access is already active on this account");
  }
  if (product === "pro" && profile.data?.plan === "lifetime") {
    throw new HttpError(409, "Lifetime access already includes all Pro features");
  }
  if (
    product === "pro" &&
    profile.data?.plan === "pro" &&
    ["active", "trialing", "past_due"].includes(profile.data.plan_status)
  ) {
    throw new HttpError(409, "Pro is already active. Manage it from your account page.");
  }

  if (product !== "single_cv") return;
  if (!resumeId) throw new HttpError(400, "Choose the CV you want to unlock");
  const resume = await supabaseAdmin
    .from("resumes")
    .select("id")
    .eq("id", resumeId)
    .eq("user_id", userId)
    .maybeSingle();
  if (resume.error) throw resume.error;
  if (!resume.data) throw new HttpError(404, "CV not found");

  const entitlement = await supabaseAdmin
    .from("resume_entitlements")
    .select("id")
    .eq("resume_id", resumeId)
    .eq("user_id", userId)
    .eq("product", "single_cv")
    .eq("status", "active")
    .gt("access_expires_at", new Date().toISOString())
    .maybeSingle();
  if (entitlement.error) throw entitlement.error;
  if (entitlement.data) throw new HttpError(409, "This CV is already unlocked");
}

export async function createCheckoutSession(
  request: Request,
  user: User,
  input: { product: PaidProductId; resumeId?: string },
) {
  const recentCheckouts = await supabaseAdmin
    .from("billing_purchases")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", new Date(Date.now() - 10 * 60_000).toISOString());
  if (recentCheckouts.error) throw recentCheckouts.error;
  if ((recentCheckouts.count ?? 0) >= 8) {
    throw new HttpError(429, "Too many checkout attempts. Please wait a few minutes.");
  }
  await assertCheckoutAllowed(user.id, input.product, input.resumeId);
  const product = getBillingProduct(input.product);
  const customerId = await getOrCreateCustomer(user);
  const purchaseId = crypto.randomUUID();
  const origin = siteOrigin(request);

  const pending = await supabaseAdmin.from("billing_purchases").insert({
    id: purchaseId,
    user_id: user.id,
    product: product.id,
    resume_id: product.id === "single_cv" ? input.resumeId! : null,
    status: "pending",
    amount_pence: product.amountPence,
    currency: product.currency,
    stripe_mode: getStripeMode(),
    stripe_customer_id: customerId,
  });
  if (pending.error) throw pending.error;

  const metadata = {
    "metadata[purchase_id]": purchaseId,
    "metadata[user_id]": user.id,
    "metadata[product]": product.id,
    "metadata[resume_id]": product.id === "single_cv" ? input.resumeId : undefined,
  };

  try {
    const session = await stripeRequest<StripeCheckoutSession>("/checkout/sessions", {
      idempotencyKey: `nextstep-checkout-${purchaseId}`,
      body: {
        mode: product.mode,
        customer: customerId,
        client_reference_id: user.id,
        "line_items[0][price]": product.priceId,
        "line_items[0][quantity]": 1,
        success_url: `${origin}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/billing/cancelled`,
        allow_promotion_codes: true,
        ...metadata,
        ...(product.mode === "payment"
          ? {
              "payment_intent_data[metadata][purchase_id]": purchaseId,
              "payment_intent_data[metadata][user_id]": user.id,
              "payment_intent_data[metadata][product]": product.id,
            }
          : {
              "subscription_data[metadata][purchase_id]": purchaseId,
              "subscription_data[metadata][user_id]": user.id,
              "subscription_data[metadata][product]": product.id,
            }),
      },
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL");

    const saved = await supabaseAdmin
      .from("billing_purchases")
      .update({ stripe_checkout_session_id: session.id })
      .eq("id", purchaseId)
      .eq("user_id", user.id);
    if (saved.error) throw saved.error;
    return { url: session.url };
  } catch (error) {
    await supabaseAdmin.from("billing_purchases").update({ status: "failed" }).eq("id", purchaseId);
    throw error;
  }
}

export async function createPortalSession(request: Request, userId: string) {
  const mapping = await supabaseAdmin
    .from("billing_customers")
    .select("stripe_customer_id")
    .eq("user_id", userId)
    .eq("stripe_mode", getStripeMode())
    .maybeSingle();
  if (mapping.error) throw mapping.error;
  if (!mapping.data) throw new HttpError(404, "No billing account was found");

  const portal = await stripeRequest<{ url?: string }>("/billing_portal/sessions", {
    body: {
      customer: mapping.data.stripe_customer_id,
      return_url: `${siteOrigin(request)}/account`,
    },
  });
  if (!portal.url) throw new Error("Stripe did not return a billing portal URL");
  return { url: portal.url };
}

export async function getResumeExportAccess(userId: string, resumeId: string) {
  const resume = await supabaseAdmin
    .from("resumes")
    .select("id, title, template, settings, data")
    .eq("id", resumeId)
    .eq("user_id", userId)
    .maybeSingle();
  if (resume.error) throw resume.error;
  if (!resume.data) throw new HttpError(404, "CV not found");

  const [profile, entitlement] = await Promise.all([
    supabaseAdmin
      .from("profiles")
      .select("plan, plan_status, plan_renews_at")
      .eq("id", userId)
      .maybeSingle(),
    supabaseAdmin
      .from("resume_entitlements")
      .select("id, access_expires_at")
      .eq("user_id", userId)
      .eq("resume_id", resumeId)
      .eq("product", "single_cv")
      .eq("status", "active")
      .gt("access_expires_at", new Date().toISOString())
      .maybeSingle(),
  ]);
  if (profile.error) throw profile.error;
  if (entitlement.error) throw entitlement.error;

  const lifetime = profile.data?.plan === "lifetime" && profile.data.plan_status === "active";
  const pro =
    profile.data?.plan === "pro" &&
    ["active", "trialing", "past_due"].includes(profile.data.plan_status) &&
    (!profile.data.plan_renews_at || new Date(profile.data.plan_renews_at).getTime() > Date.now());

  return {
    resume: resume.data,
    cleanExport: lifetime || pro || Boolean(entitlement.data),
  };
}

async function claimEvent(event: StripeEvent): Promise<"claimed" | "done" | "busy"> {
  const inserted = await supabaseAdmin.from("stripe_events").insert({
    event_id: event.id,
    type: event.type,
    status: "processing",
  });
  if (!inserted.error) return "claimed";
  if (inserted.error.code !== "23505") throw inserted.error;

  const existing = await supabaseAdmin
    .from("stripe_events")
    .select("status, attempt_count, updated_at")
    .eq("event_id", event.id)
    .single();
  if (existing.error) throw existing.error;
  if (existing.data.status === "succeeded") return "done";
  const recentlyClaimed =
    existing.data.status === "processing" &&
    Date.now() - new Date(existing.data.updated_at).getTime() < 120_000;
  if (recentlyClaimed) return "busy";

  const reclaimed = await supabaseAdmin
    .from("stripe_events")
    .update({
      status: "processing",
      attempt_count: existing.data.attempt_count + 1,
      last_error: null,
      processed_at: null,
    })
    .eq("event_id", event.id);
  if (reclaimed.error) throw reclaimed.error;
  return "claimed";
}

async function finishEvent(eventId: string, error?: unknown) {
  const message =
    error instanceof Error ? error.message.slice(0, 500) : "Webhook processing failed";
  const result = await supabaseAdmin
    .from("stripe_events")
    .update(
      error
        ? { status: "failed", last_error: message, processed_at: null }
        : { status: "succeeded", last_error: null, processed_at: new Date().toISOString() },
    )
    .eq("event_id", eventId);
  if (result.error) throw result.error;
}

async function findPurchase(session: StripeCheckoutSession) {
  const purchaseId = session.metadata?.["purchase_id"];
  const query = supabaseAdmin.from("billing_purchases").select("*").limit(1);
  const result = purchaseId
    ? await query.eq("id", purchaseId).maybeSingle()
    : await query.eq("stripe_checkout_session_id", session.id).maybeSingle();
  if (result.error) throw result.error;
  if (!result.data) throw new Error("No billing purchase matches the Checkout Session");
  if (
    (result.data.stripe_checkout_session_id &&
      result.data.stripe_checkout_session_id !== session.id) ||
    (session.metadata?.["user_id"] && session.metadata["user_id"] !== result.data.user_id) ||
    (session.metadata?.["product"] && session.metadata["product"] !== result.data.product) ||
    (session.metadata?.["resume_id"] && session.metadata["resume_id"] !== result.data.resume_id)
  ) {
    throw new Error("Checkout metadata does not match the stored purchase");
  }
  return result.data;
}

async function fulfilCheckout(session: StripeCheckoutSession) {
  const purchase = await findPurchase(session);
  if (!shouldFulfilCheckout(session, purchase.product as PaidProductId)) return;

  const paymentIntentId = stripeId(session.payment_intent) ?? null;
  const subscriptionId = stripeId(session.subscription) ?? null;
  const customerId = stripeId(session.customer) ?? purchase.stripe_customer_id;
  const saved = await supabaseAdmin
    .from("billing_purchases")
    .update({
      stripe_checkout_session_id: session.id,
      stripe_customer_id: customerId,
      stripe_payment_intent_id: paymentIntentId,
      stripe_subscription_id: subscriptionId,
      status: purchase.product === "pro" ? "active" : "paid",
      purchased_at: new Date().toISOString(),
    })
    .eq("id", purchase.id);
  if (saved.error) throw saved.error;

  if (purchase.product === "single_cv") {
    const expiresAt = new Date(Date.now() + SINGLE_CV_ACCESS_DAYS * 86_400_000).toISOString();
    const entitlement = await supabaseAdmin.from("resume_entitlements").upsert(
      {
        user_id: purchase.user_id,
        resume_id: purchase.resume_id!,
        product: "single_cv",
        status: "active",
        access_expires_at: expiresAt,
        ats_checks_remaining: 1,
        stripe_checkout_session_id: session.id,
        stripe_payment_intent_id: paymentIntentId,
        purchased_at: new Date().toISOString(),
      },
      { onConflict: "resume_id,product" },
    );
    if (entitlement.error) throw entitlement.error;
    await supabaseAdmin
      .from("billing_purchases")
      .update({ access_expires_at: expiresAt })
      .eq("id", purchase.id);
    return;
  }

  if (purchase.product === "lifetime") {
    const current = await supabaseAdmin
      .from("profiles")
      .select("ai_actions_remaining")
      .eq("id", purchase.user_id)
      .single();
    if (current.error) throw current.error;
    const profile = await supabaseAdmin
      .from("profiles")
      .update({
        plan: "lifetime",
        plan_status: "active",
        plan_renews_at: null,
        stripe_subscription_id: null,
        ai_actions_remaining: Math.max(
          current.data.ai_actions_remaining,
          LIFETIME_INCLUDED_AI_ACTIONS,
        ),
      })
      .eq("id", purchase.user_id);
    if (profile.error) throw profile.error;
    return;
  }

  if (!subscriptionId) throw new Error("Pro checkout did not include a subscription");
  const profile = await supabaseAdmin
    .from("profiles")
    .update({
      plan: "pro",
      plan_status: "active",
      stripe_subscription_id: subscriptionId,
    })
    .eq("id", purchase.user_id);
  if (profile.error) throw profile.error;
}

function subscriptionPeriodEnd(subscription: StripeSubscription) {
  const candidates = [
    subscription.current_period_end,
    ...(subscription.items?.data?.map((item) => item.current_period_end) ?? []),
  ].filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  return candidates.length ? new Date(Math.max(...candidates) * 1_000).toISOString() : null;
}

async function syncSubscription(subscription: StripeSubscription, deleted = false) {
  const result = await supabaseAdmin
    .from("billing_purchases")
    .select("id, user_id, product")
    .eq("stripe_subscription_id", subscription.id)
    .maybeSingle();
  if (result.error) throw result.error;
  if (!result.data || result.data.product !== "pro") return;

  const status = deleted ? "cancelled" : subscription.status || "active";
  const renewsAt = subscriptionPeriodEnd(subscription);
  const active = !deleted && ["active", "trialing", "past_due"].includes(status);
  const purchase = await supabaseAdmin
    .from("billing_purchases")
    .update({
      status: active ? (status === "past_due" ? "past_due" : "active") : "cancelled",
      access_expires_at: renewsAt,
    })
    .eq("id", result.data.id);
  if (purchase.error) throw purchase.error;

  const current = await supabaseAdmin
    .from("profiles")
    .select("plan")
    .eq("id", result.data.user_id)
    .single();
  if (current.error) throw current.error;
  if (current.data.plan === "lifetime") return;

  const profile = await supabaseAdmin
    .from("profiles")
    .update(
      active
        ? {
            plan: "pro",
            plan_status: status,
            plan_renews_at: renewsAt,
            stripe_subscription_id: subscription.id,
          }
        : {
            plan: "free",
            plan_status: status,
            plan_renews_at: null,
            stripe_subscription_id: subscription.id,
          },
    )
    .eq("id", result.data.user_id);
  if (profile.error) throw profile.error;
}

function invoiceSubscriptionId(invoice: StripeInvoice) {
  return (
    stripeId(invoice.subscription) || stripeId(invoice.parent?.subscription_details?.subscription)
  );
}

async function syncInvoice(invoice: StripeInvoice, failed: boolean) {
  const subscriptionId = invoiceSubscriptionId(invoice);
  if (!subscriptionId) return;
  if (!failed) {
    const subscription = await stripeRequest<StripeSubscription>(
      `/subscriptions/${encodeURIComponent(subscriptionId)}`,
      { method: "GET" },
    );
    await syncSubscription(subscription);
    return;
  }

  const purchase = await supabaseAdmin
    .from("billing_purchases")
    .select("id, user_id")
    .eq("stripe_subscription_id", subscriptionId)
    .maybeSingle();
  if (purchase.error) throw purchase.error;
  if (!purchase.data) return;
  await supabaseAdmin
    .from("billing_purchases")
    .update({ status: "past_due" })
    .eq("id", purchase.data.id);
  await supabaseAdmin
    .from("profiles")
    .update({ plan_status: "past_due" })
    .eq("id", purchase.data.user_id)
    .eq("plan", "pro");
}

async function revokeOneTimePurchase(object: Record<string, unknown>, disputed: boolean) {
  const paymentIntentId = stripeId(object["payment_intent"] as StripeId);
  if (!paymentIntentId) return;
  const purchase = await supabaseAdmin
    .from("billing_purchases")
    .select("id, user_id, resume_id, product")
    .eq("stripe_payment_intent_id", paymentIntentId)
    .maybeSingle();
  if (purchase.error) throw purchase.error;
  if (!purchase.data || purchase.data.product === "pro") return;

  const status = disputed ? "disputed" : "refunded";
  const updated = await supabaseAdmin
    .from("billing_purchases")
    .update({ status, refunded_at: new Date().toISOString() })
    .eq("id", purchase.data.id);
  if (updated.error) throw updated.error;

  if (purchase.data.product === "single_cv") {
    await supabaseAdmin
      .from("resume_entitlements")
      .update({ status: disputed ? "revoked" : "refunded" })
      .eq("user_id", purchase.data.user_id)
      .eq("resume_id", purchase.data.resume_id!);
  } else {
    await supabaseAdmin
      .from("profiles")
      .update({ plan: "free", plan_status: status, plan_renews_at: null })
      .eq("id", purchase.data.user_id)
      .eq("plan", "lifetime");
  }
}

async function dispatchStripeEvent(event: StripeEvent) {
  const object = event.data.object;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await fulfilCheckout(object as unknown as StripeCheckoutSession);
      return;
    case "customer.subscription.updated":
      await syncSubscription(object as unknown as StripeSubscription);
      return;
    case "customer.subscription.deleted":
      await syncSubscription(object as unknown as StripeSubscription, true);
      return;
    case "invoice.paid":
      await syncInvoice(object as unknown as StripeInvoice, false);
      return;
    case "invoice.payment_failed":
      await syncInvoice(object as unknown as StripeInvoice, true);
      return;
    case "charge.refunded":
      await revokeOneTimePurchase(object, false);
      return;
    case "charge.dispute.created":
      await revokeOneTimePurchase(object, true);
      return;
    default:
      return;
  }
}

export async function processStripeEvent(event: StripeEvent) {
  if (event.livemode !== (getStripeMode() === "live")) {
    throw new HttpError(400, "Stripe event mode does not match the configured account");
  }
  const claim = await claimEvent(event);
  if (claim === "done") return { duplicate: true };
  if (claim === "busy") throw new HttpError(409, "Webhook event is already being processed");

  try {
    await dispatchStripeEvent(event);
    await finishEvent(event.id);
    return { duplicate: false };
  } catch (error) {
    await finishEvent(event.id, error);
    throw error;
  }
}
