import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SiteLayout } from "@/components/site/SiteLayout";
import { PLANS, type PricingProductId } from "@/config/plans";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { startCheckout } from "@/lib/billing-client";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing | NextStep CV UK" },
      {
        name: "description",
        content:
          "Start free and upgrade when you need unlimited CVs, all templates, cover letters and ATS checks. Simple UK pricing.",
      },
      { property: "og:title", content: "Pricing | NextStep CV UK" },
      {
        property: "og:description",
        content: "Free to start. Affordable plans for serious job hunters.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Pricing,
});

function Pricing() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [checkingOut, setCheckingOut] = useState<PricingProductId | null>(null);

  async function choosePlan(product: PricingProductId) {
    if (product === "free") {
      navigate({ to: "/builder" });
      return;
    }
    if (!user) {
      toast.info("Sign in or create an account to continue securely.");
      navigate({ to: "/auth" });
      return;
    }

    setCheckingOut(product);
    try {
      if (product === "single_cv") {
        const { data, error } = await supabase
          .from("resumes")
          .select("id")
          .order("updated_at", { ascending: false })
          .limit(2);
        if (error) throw error;
        if (!data?.length) {
          toast.info("Create and save your CV first, then unlock that CV.");
          navigate({ to: "/builder" });
          return;
        }
        if (data.length > 1) {
          toast.info("Open the CV you want to unlock and choose Unlock Word.");
          navigate({ to: "/dashboard" });
          return;
        }
        const onlyResume = data[0];
        if (!onlyResume) throw new Error("CV not found");
        await startCheckout("single_cv", onlyResume.id);
        return;
      }
      await startCheckout(product);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start secure checkout");
    } finally {
      setCheckingOut(null);
    }
  }

  return (
    <SiteLayout>
      <div className="mx-auto max-w-7xl px-4 py-16">
        <h1 className="text-center text-3xl font-bold sm:text-4xl">Simple, honest pricing</h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-muted-foreground">
          Start free, pay once for a single CV, or choose ongoing access for an active job search.
        </p>
        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {PLANS.map((plan) => (
            <article
              key={plan.id}
              className={`surface-card relative flex flex-col p-6 ${plan.mostPopular ? "ring-2 ring-accent" : ""}`}
            >
              {plan.mostPopular && (
                <span className="absolute -top-3 right-5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                  Most Popular
                </span>
              )}
              {!plan.mostPopular && plan.badge && (
                <span className="absolute -top-3 right-5 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-foreground shadow-sm">
                  {plan.badge}
                </span>
              )}
              <h2 className="text-lg font-semibold">{plan.name}</h2>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-4xl font-bold">{plan.price}</span>
                <span className="text-sm text-muted-foreground">{plan.period}</span>
              </div>
              <ul className="mt-6 flex-1 space-y-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-accent" />
                    {feature}
                  </li>
                ))}
              </ul>
              <Button
                className="mt-6"
                variant={plan.mostPopular ? "default" : "outline"}
                disabled={loading || checkingOut !== null}
                onClick={() => void choosePlan(plan.id)}
              >
                {checkingOut === plan.id && <LoaderCircle className="size-4 animate-spin" />}
                {checkingOut === plan.id ? "Opening secure checkout…" : plan.cta}
              </Button>
            </article>
          ))}
        </div>
        <p className="mt-10 text-center text-sm text-muted-foreground">
          Secure card payments are processed by Stripe. Free PDFs include NextStep branding. Single
          CV, Pro and Lifetime unlock clean PDF and editable Word files, with no hidden renewal on
          one-time purchases.
        </p>
      </div>
    </SiteLayout>
  );
}
