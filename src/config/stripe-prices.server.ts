import { PLANS, type PricingProductId } from "@/config/plans";

export type PaidProductId = Exclude<PricingProductId, "free">;

export const STRIPE_PRICE_ENV_NAMES: Record<PaidProductId, string> = {
  single_cv: "STRIPE_PRICE_SINGLE_CV",
  pro: "STRIPE_PRICE_PRO",
  lifetime: "STRIPE_PRICE_LIFETIME",
};

const STRIPE_LIVE_PRICE_ENV_NAMES: Record<PaidProductId, string> = {
  single_cv: "STRIPE_PRICE_SINGLE_CV_LIVE",
  pro: "STRIPE_PRICE_PRO_LIVE",
  lifetime: "STRIPE_PRICE_LIFETIME_LIVE",
};

const TEST_PRICE_IDS: Partial<Record<PaidProductId, string>> = {
  single_cv: "price_1U6QHjBxsXVmtHpn4Pntf301",
  pro: "price_1U6R7iBxsXVmtHpnxbVL240s",
  lifetime: "price_1U6SE6BxsXVmtHpnWHBZUb5t",
};

export function getBillingProduct(product: PaidProductId) {
  const plan = PLANS.find((candidate) => candidate.id === product);
  if (!plan || plan.checkoutMode === "free") throw new Error("Unknown billing product");

  const liveMode = process.env["PAYMENTS_LIVE_ENABLED"]?.trim().toLowerCase() === "true";
  const priceEnvName = liveMode
    ? STRIPE_LIVE_PRICE_ENV_NAMES[product]
    : STRIPE_PRICE_ENV_NAMES[product];
  const configuredPriceId = process.env[priceEnvName]?.trim();
  const priceId = configuredPriceId || (!liveMode ? TEST_PRICE_IDS[product] : undefined);
  if (!priceId || !/^price_[A-Za-z0-9]+$/.test(priceId)) {
    throw new Error(`${plan.name} checkout is not configured yet`);
  }

  if (liveMode && !configuredPriceId) {
    throw new Error(`Live ${plan.name} price is not configured`);
  }

  return {
    id: product,
    name: plan.name,
    amountPence: plan.amountPence,
    currency: "gbp" as const,
    mode: plan.checkoutMode,
    priceId,
  };
}
