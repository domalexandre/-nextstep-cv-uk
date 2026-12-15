const STRIPE_API_BASE = "https://api.stripe.com/v1";

type StripePrimitive = string | number | boolean | null | undefined;

export class StripeRequestError extends Error {
  readonly status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "StripeRequestError";
    this.status = status;
  }
}

export function livePaymentsEnabled() {
  return process.env["PAYMENTS_LIVE_ENABLED"]?.trim().toLowerCase() === "true";
}

export function assertCheckoutPaymentsEnabled() {
  if (process.env["VERCEL_ENV"] === "production" && !livePaymentsEnabled()) {
    throw new StripeRequestError(
      "Payments are temporarily unavailable. Please try again later.",
      503,
    );
  }
}

function getStripeSecretKey() {
  const key = (
    livePaymentsEnabled() ? process.env["STRIPE_SECRET_KEY_LIVE"] : process.env["STRIPE_SECRET_KEY"]
  )?.trim();
  if (!key || !/^(?:sk|rk)_(?:test|live)_/.test(key)) {
    throw new StripeRequestError("Stripe is not configured", 503);
  }
  if (livePaymentsEnabled() && !/^(?:sk|rk)_live_/.test(key)) {
    throw new StripeRequestError("Live payments are not configured", 503);
  }
  if (!livePaymentsEnabled() && !/^(?:sk|rk)_test_/.test(key)) {
    throw new StripeRequestError("Test payments are not configured", 503);
  }
  return key;
}

export function getStripeMode(): "test" | "live" {
  return /^(?:sk|rk)_live_/.test(getStripeSecretKey()) ? "live" : "test";
}

function formBody(values: Record<string, StripePrimitive>) {
  const body = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null) body.set(key, String(value));
  });
  return body;
}

export async function stripeRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST";
    body?: Record<string, StripePrimitive>;
    idempotencyKey?: string;
  } = {},
): Promise<T> {
  const method = options.method ?? "POST";
  const response = await fetch(`${STRIPE_API_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${getStripeSecretKey()}`,
      ...(method === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      ...(options.idempotencyKey ? { "Idempotency-Key": options.idempotencyKey } : {}),
    },
    ...(method === "POST" ? { body: formBody(options.body ?? {}) } : {}),
  });

  const payload = (await response.json().catch(() => null)) as {
    error?: { message?: string };
    [key: string]: unknown;
  } | null;
  if (!response.ok) {
    const message = payload?.error?.message || "Stripe could not complete the request";
    throw new StripeRequestError(message, response.status >= 500 ? 502 : response.status);
  }
  return payload as T;
}

function hex(bytes: ArrayBuffer) {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

export async function verifyStripeSignature(
  rawBody: string,
  signatureHeader: string | null,
  toleranceSeconds = 300,
) {
  const webhookSecrets = [
    process.env["STRIPE_WEBHOOK_SECRET"]?.trim(),
    process.env["STRIPE_WEBHOOK_SECRET_LIVE"]?.trim(),
  ].filter((secret): secret is string => Boolean(secret?.startsWith("whsec_")));
  if (!webhookSecrets.length) {
    throw new StripeRequestError("Stripe webhook is not configured", 503);
  }
  if (!signatureHeader) throw new StripeRequestError("Missing Stripe signature", 401);

  const pairs = signatureHeader.split(",").map((part) => part.trim().split("=", 2));
  const timestampText = pairs.find(([key]) => key === "t")?.[1];
  const signatures = pairs
    .filter(([key, value]) => key === "v1" && typeof value === "string")
    .map(([, value]) => value as string);
  const timestamp = Number(timestampText);
  if (!Number.isFinite(timestamp) || !signatures.length) {
    throw new StripeRequestError("Invalid Stripe signature", 401);
  }
  if (Math.abs(Math.floor(Date.now() / 1000) - timestamp) > toleranceSeconds) {
    throw new StripeRequestError("Expired Stripe signature", 401);
  }

  const expectedSignatures = await Promise.all(
    webhookSecrets.map(async (webhookSecret) => {
      const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(webhookSecret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"],
      );
      const digest = await crypto.subtle.sign(
        "HMAC",
        key,
        new TextEncoder().encode(`${timestamp}.${rawBody}`),
      );
      return hex(digest);
    }),
  );
  const valid = expectedSignatures.some((expected) =>
    signatures.some((signature) => timingSafeEqual(expected, signature)),
  );
  if (!valid) {
    throw new StripeRequestError("Invalid Stripe signature", 401);
  }
}
