import assert from "node:assert/strict";
import {
  getPlanEntitlements,
  getResumeEntitlements,
  isPaidPlan,
  LIFETIME_INCLUDED_AI_ACTIONS,
  normalisePlan,
  PLANS,
  SINGLE_CV_ACCESS_DAYS,
  SINGLE_CV_PRICE_PENCE,
} from "../src/config/plans";

assert.equal(normalisePlan(undefined), "free");
assert.equal(normalisePlan("unexpected"), "free");
assert.equal(normalisePlan("pro"), "pro");
assert.equal(normalisePlan("lifetime"), "lifetime");

assert.deepEqual(getPlanEntitlements("free"), {
  maximumResumes: 1,
  cleanPdf: false,
  wordDownload: false,
});
assert.equal(getPlanEntitlements("pro").maximumResumes, null);
assert.equal(getPlanEntitlements("pro").cleanPdf, true);
assert.equal(getPlanEntitlements("lifetime").wordDownload, true);
assert.deepEqual(getResumeEntitlements("free", true), {
  maximumResumes: 1,
  cleanPdf: true,
  wordDownload: true,
});
assert.deepEqual(getResumeEntitlements("free", false), getPlanEntitlements("free"));
assert.equal(isPaidPlan("free"), false);
assert.equal(isPaidPlan("pro"), true);

const singleCv = PLANS.find((plan) => plan.id === "single_cv");
assert.ok(singleCv);
assert.equal(singleCv.amountPence, SINGLE_CV_PRICE_PENCE);
assert.equal(singleCv.amountPence, 599);
assert.equal(singleCv.checkoutMode, "payment");
assert.match(singleCv.features.join(" "), new RegExp(`${SINGLE_CV_ACCESS_DAYS} days`));

const lifetime = PLANS.find((plan) => plan.id === "lifetime");
assert.ok(lifetime);
assert.match(lifetime.features.join(" "), new RegExp(`${LIFETIME_INCLUDED_AI_ACTIONS} AI`));

console.log("Free, Single CV, Pro and Lifetime entitlement validation passed.");
