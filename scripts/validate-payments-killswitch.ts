import assert from "node:assert/strict";
import { assertCheckoutPaymentsEnabled, StripeRequestError } from "../src/lib/stripe.server";

const originalVercelEnv = process.env.VERCEL_ENV;
const originalLiveEnabled = process.env.PAYMENTS_LIVE_ENABLED;

try {
  process.env.VERCEL_ENV = "production";

  for (const disabledValue of [undefined, "", "false", "0", "no"]) {
    if (disabledValue === undefined) delete process.env.PAYMENTS_LIVE_ENABLED;
    else process.env.PAYMENTS_LIVE_ENABLED = disabledValue;

    assert.throws(
      () => assertCheckoutPaymentsEnabled(),
      (error) =>
        error instanceof StripeRequestError &&
        error.status === 503 &&
        error.message === "Payments are temporarily unavailable. Please try again later.",
    );
  }

  process.env.PAYMENTS_LIVE_ENABLED = "true";
  assert.doesNotThrow(() => assertCheckoutPaymentsEnabled());

  process.env.VERCEL_ENV = "preview";
  process.env.PAYMENTS_LIVE_ENABLED = "false";
  assert.doesNotThrow(() => assertCheckoutPaymentsEnabled());

  process.env.VERCEL_ENV = "development";
  assert.doesNotThrow(() => assertCheckoutPaymentsEnabled());

  console.log("Live payments kill switch validation passed.");
} finally {
  if (originalVercelEnv === undefined) delete process.env.VERCEL_ENV;
  else process.env.VERCEL_ENV = originalVercelEnv;

  if (originalLiveEnabled === undefined) delete process.env.PAYMENTS_LIVE_ENABLED;
  else process.env.PAYMENTS_LIVE_ENABLED = originalLiveEnabled;
}
