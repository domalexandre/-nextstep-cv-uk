import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { trackEvent } from "@/lib/analytics";

export const Route = createFileRoute("/billing/success")({
  head: () => ({
    meta: [{ title: "Payment confirmed | NextStep CV UK" }, { name: "robots", content: "noindex" }],
  }),
  component: BillingSuccess,
});

type ConfirmedPurchase = { product: string; resume_id: string | null; status: string };

function BillingSuccess() {
  const { user, loading } = useAuth();
  const [purchase, setPurchase] = useState<ConfirmedPurchase | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!user) return;
    const sessionId = new URLSearchParams(window.location.search).get("session_id");
    if (!sessionId) {
      setTimedOut(true);
      return;
    }

    let cancelled = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = async () => {
      attempts += 1;
      const { data } = await supabase
        .from("billing_purchases")
        .select("product, resume_id, status")
        .eq("stripe_checkout_session_id", sessionId)
        .maybeSingle();
      if (cancelled) return;
      if (data && ["paid", "active", "past_due"].includes(data.status)) {
        setPurchase(data);
        if (data.product === "pro") trackEvent("subscription_started", { product: "pro" });
        return;
      }
      if (attempts >= 12) {
        setTimedOut(true);
        return;
      }
      timer = setTimeout(check, 2_000);
    };
    void check();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [user]);

  const destination = purchase?.resume_id ? `/builder/${purchase.resume_id}` : "/dashboard";
  return (
    <SiteLayout>
      <main className="mx-auto flex min-h-[60vh] max-w-xl items-center px-4 py-16">
        <section className="surface-card w-full p-8 text-center">
          {purchase ? (
            <CheckCircle2 className="mx-auto size-12 text-accent" />
          ) : (
            <LoaderCircle className="mx-auto size-12 animate-spin text-primary" />
          )}
          <h1 className="mt-5 text-2xl font-bold">
            {purchase ? "Payment confirmed" : "Confirming your payment…"}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {purchase
              ? "Your access is active. You can now continue with your CV."
              : timedOut
                ? "Stripe may still be confirming the payment. Check your dashboard in a moment; access is granted only after secure webhook confirmation."
                : "Please keep this page open while Stripe securely confirms your access."}
          </p>
          <div className="mt-7">
            {loading ? null : !user ? (
              <Button asChild>
                <Link to="/auth">Sign in to check access</Link>
              </Button>
            ) : purchase ? (
              <Button asChild>
                <a href={destination}>Continue</a>
              </Button>
            ) : timedOut ? (
              <Button asChild variant="outline">
                <a href="/dashboard">Open dashboard</a>
              </Button>
            ) : null}
          </div>
        </section>
      </main>
    </SiteLayout>
  );
}
