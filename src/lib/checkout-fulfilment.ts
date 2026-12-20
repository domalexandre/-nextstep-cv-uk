import type { PaidProductId } from "@/config/stripe-prices.server";

export function shouldFulfilCheckout(
  session: { mode?: string; payment_status?: string },
  product: PaidProductId,
): boolean {
  const expectedMode = product === "pro" ? "subscription" : "payment";
  if (session.mode !== expectedMode) {
    throw new Error("Checkout mode does not match the stored purchase");
  }

  // A completed Checkout Session can precede settlement for delayed methods.
  // A fully discounted checkout has no payment to collect.
  return session.payment_status === "paid" || session.payment_status === "no_payment_required";
}
