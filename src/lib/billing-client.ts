import type { PaidProductId } from "@/config/stripe-prices.server";
import { supabase } from "@/integrations/supabase/client";
import { trackEvent } from "@/lib/analytics";
import { deliverBlob, type DeliveryMethod } from "@/lib/export-shared";

export class BillingClientError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "BillingClientError";
    this.status = status;
  }
}

async function authorisedFetch(path: string, init: RequestInit = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new BillingClientError("Sign in to continue", 401);
  return fetch(path, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });
}

async function readError(response: Response) {
  const payload = (await response.json().catch(() => null)) as { error?: string } | null;
  return payload?.error || "The request could not be completed";
}

export async function startCheckout(product: PaidProductId, resumeId?: string) {
  const response = await authorisedFetch("/api/billing/checkout", {
    method: "POST",
    body: JSON.stringify({ product, ...(resumeId ? { resumeId } : {}) }),
  });
  if (!response.ok) throw new BillingClientError(await readError(response), response.status);
  const result = (await response.json()) as { url?: string };
  if (!result.url) throw new BillingClientError("Checkout did not return a secure link", 502);
  trackEvent("checkout_started", { product, resume_id: resumeId });
  window.location.assign(result.url);
}

export async function openBillingPortal() {
  const response = await authorisedFetch("/api/billing/portal", { method: "POST", body: "{}" });
  if (!response.ok) throw new BillingClientError(await readError(response), response.status);
  const result = (await response.json()) as { url?: string };
  if (!result.url) throw new BillingClientError("Billing portal did not return a secure link", 502);
  window.location.assign(result.url);
}

function responseFileName(response: Response, fallback: string) {
  const disposition = response.headers.get("content-disposition");
  const match = disposition?.match(/filename="([^"]+)"/i);
  return match?.[1] || fallback;
}

export async function downloadResumeExport(
  resumeId: string,
  format: "pdf" | "docx",
): Promise<DeliveryMethod> {
  const response = await authorisedFetch("/api/billing/export", {
    method: "POST",
    body: JSON.stringify({ resumeId, format }),
  });
  if (!response.ok) throw new BillingClientError(await readError(response), response.status);
  const blob = await response.blob();
  const delivery = await deliverBlob(blob, responseFileName(response, `NextStep-CV.${format}`));
  if (format === "pdf" && delivery !== "cancelled") {
    trackEvent("pdf_downloaded", {
      resume_id: resumeId,
      branding: response.headers.get("x-nextstep-branding") || "unknown",
    });
  }
  return delivery;
}
