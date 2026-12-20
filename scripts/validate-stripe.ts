import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

process.env.STRIPE_PRICE_PRO = "price_testpro";
process.env.STRIPE_PRICE_LIFETIME = "price_testlifetime";
process.env.STRIPE_SECRET_KEY = "sk_test_validation_only";

const { getBillingProduct, STRIPE_PRICE_ENV_NAMES } =
  await import("../src/config/stripe-prices.server");

const { getStripeMode } = await import("../src/lib/stripe.server");
const { shouldFulfilCheckout } = await import("../src/lib/checkout-fulfilment");

assert.equal(
  shouldFulfilCheckout({ mode: "subscription", payment_status: "unpaid" }, "pro"),
  false,
);
assert.equal(shouldFulfilCheckout({ mode: "subscription", payment_status: "paid" }, "pro"), true);
assert.equal(
  shouldFulfilCheckout({ mode: "payment", payment_status: "unpaid" }, "single_cv"),
  false,
);
assert.equal(shouldFulfilCheckout({ mode: "payment", payment_status: "paid" }, "single_cv"), true);
assert.equal(
  shouldFulfilCheckout({ mode: "payment", payment_status: "no_payment_required" }, "lifetime"),
  true,
);
assert.equal(shouldFulfilCheckout({ mode: "payment" }, "lifetime"), false);
assert.throws(() => shouldFulfilCheckout({ mode: "payment", payment_status: "paid" }, "pro"));

assert.equal(getStripeMode(), "test");
process.env.STRIPE_SECRET_KEY = "rk_test_validation_only";
assert.equal(getStripeMode(), "test");
process.env.PAYMENTS_LIVE_ENABLED = "true";
process.env.STRIPE_SECRET_KEY_LIVE = "rk_live_validation_only";
assert.equal(getStripeMode(), "live");
process.env.STRIPE_SECRET_KEY_LIVE = "sk_live_validation_only";
assert.equal(getStripeMode(), "live");
process.env.PAYMENTS_LIVE_ENABLED = "false";

assert.equal(getBillingProduct("single_cv").amountPence, 599);
assert.equal(getBillingProduct("single_cv").mode, "payment");
assert.equal(getBillingProduct("pro").amountPence, 799);
assert.equal(getBillingProduct("pro").mode, "subscription");
assert.equal(getBillingProduct("lifetime").amountPence, 3999);
assert.equal(getBillingProduct("lifetime").mode, "payment");
assert.deepEqual(Object.keys(STRIPE_PRICE_ENV_NAMES).sort(), ["lifetime", "pro", "single_cv"]);

const migration = await readFile(
  new URL("../supabase/migrations/20260820113000_add_stripe_billing.sql", import.meta.url),
  "utf8",
);
assert.match(migration, /ALTER TABLE public\.billing_customers ENABLE ROW LEVEL SECURITY/);
assert.match(migration, /ALTER TABLE public\.billing_purchases ENABLE ROW LEVEL SECURITY/);
assert.match(
  migration,
  /REVOKE ALL ON TABLE public\.stripe_events FROM PUBLIC, anon, authenticated/,
);
assert.match(migration, /FOREIGN KEY \(resume_id, user_id\)/);
assert.match(migration, /stripe_mode text NOT NULL CHECK \(stripe_mode IN \('test', 'live'\)\)/);

const billing = await readFile(new URL("../src/lib/billing.server.ts", import.meta.url), "utf8");
assert.match(billing, /shouldFulfilCheckout\(session, purchase\.product/);

const webhook = await readFile(
  new URL("../src/routes/api/public/stripe/webhook.ts", import.meta.url),
  "utf8",
);
assert.match(webhook, /verifyStripeSignature\(rawBody/);
assert.doesNotMatch(webhook, /sk_(?:test|live)_[A-Za-z0-9]{8,}/);
assert.doesNotMatch(webhook, /whsec_[A-Za-z0-9]{8,}/);

console.log("Stripe prices, RLS, ownership and webhook validation passed.");
