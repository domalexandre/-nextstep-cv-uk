export type PlanId = "free" | "pro" | "lifetime";
export type PricingProductId = PlanId | "single_cv";

export const SINGLE_CV_PRICE_PENCE = 599;
export const SINGLE_CV_ACCESS_DAYS = 7;
export const LIFETIME_INCLUDED_AI_ACTIONS = 100;

export interface PlanConfig {
  id: PricingProductId;
  name: string;
  price: string;
  amountPence: number;
  period: string;
  checkoutMode: "free" | "subscription" | "payment";
  mostPopular?: boolean;
  badge?: string;
  features: string[];
  cta: string;
}

export interface PlanEntitlements {
  maximumResumes: number | null;
  cleanPdf: boolean;
  wordDownload: boolean;
}

export const PLAN_ENTITLEMENTS: Record<PlanId, PlanEntitlements> = {
  free: {
    maximumResumes: 1,
    cleanPdf: false,
    wordDownload: false,
  },
  pro: {
    maximumResumes: null,
    cleanPdf: true,
    wordDownload: true,
  },
  lifetime: {
    maximumResumes: null,
    cleanPdf: true,
    wordDownload: true,
  },
};

export function normalisePlan(value: string | null | undefined): PlanId {
  return value === "pro" || value === "lifetime" ? value : "free";
}

export function getPlanEntitlements(value: string | null | undefined): PlanEntitlements {
  return PLAN_ENTITLEMENTS[normalisePlan(value)];
}

export function getResumeEntitlements(
  value: string | null | undefined,
  singleCvPassActive = false,
): PlanEntitlements {
  const accountEntitlements = getPlanEntitlements(value);
  if (!singleCvPassActive || accountEntitlements.cleanPdf) return accountEntitlements;

  return {
    ...accountEntitlements,
    cleanPdf: true,
    wordDownload: true,
  };
}

export function isPaidPlan(value: string | null | undefined): boolean {
  return normalisePlan(value) !== "free";
}

// Keep commercial values in one place so Stripe and the pricing UI can share
// the same source of truth when checkout is enabled.
export const PLANS: PlanConfig[] = [
  {
    id: "free",
    name: "Free",
    price: "£0",
    amountPence: 0,
    period: "forever",
    checkoutMode: "free",
    features: [
      "Create 1 CV",
      "Basic templates",
      "Live editing and preview",
      "Branded PDF download",
      "Limited AI guidance",
    ],
    cta: "Start Free",
  },
  {
    id: "single_cv",
    name: "Single CV",
    price: "£5.99",
    amountPence: SINGLE_CV_PRICE_PENCE,
    period: "one-time",
    checkoutMode: "payment",
    badge: "Pay once",
    features: [
      "Unlock one saved CV",
      "Clean PDF and Word downloads",
      `${SINGLE_CV_ACCESS_DAYS} days to edit and re-download`,
      "1 ATS CV check",
      "No subscription or automatic renewal",
    ],
    cta: "Get Single CV",
  },
  {
    id: "pro",
    name: "Pro",
    price: "£7.99",
    amountPence: 799,
    period: "per month",
    checkoutMode: "subscription",
    mostPopular: true,
    features: [
      "Unlimited CVs",
      "All six templates",
      "AI CV Writing",
      "ATS Checker and Job Matching",
      "Cover Letters",
      "Clean PDF and Word downloads",
      "Fair-use AI while subscribed",
    ],
    cta: "Go Pro",
  },
  {
    id: "lifetime",
    name: "Lifetime",
    price: "£39.99",
    amountPence: 3999,
    period: "one-time",
    checkoutMode: "payment",
    features: [
      "Unlimited CVs",
      "Permanent templates and clean downloads",
      `${LIFETIME_INCLUDED_AI_ACTIONS} AI writing actions included`,
      "Optional AI top-ups when needed",
      "No monthly subscription",
    ],
    cta: "Get Lifetime Access",
  },
];
