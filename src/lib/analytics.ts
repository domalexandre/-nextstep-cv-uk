export type AnalyticsEvent =
  | "account_created"
  | "resume_created"
  | "resume_completed"
  | "ai_generation_used"
  | "ats_check_completed"
  | "template_selected"
  | "checkout_started"
  | "subscription_started"
  | "pdf_downloaded";

export function trackEvent(name: AnalyticsEvent, properties: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("nextstep:analytics", { detail: { name, properties } }));
  const target = window as typeof window & { dataLayer?: Array<Record<string, unknown>> };
  target.dataLayer?.push({ event: name, ...properties });
}
