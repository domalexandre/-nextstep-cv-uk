import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout } from "@/components/site/SiteLayout";

export const Route = createFileRoute("/billing/cancelled")({
  head: () => ({
    meta: [
      { title: "Checkout cancelled | NextStep CV UK" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BillingCancelled,
});

function BillingCancelled() {
  return (
    <SiteLayout>
      <main className="mx-auto flex min-h-[60vh] max-w-xl items-center px-4 py-16">
        <section className="surface-card w-full p-8 text-center">
          <CreditCard className="mx-auto size-11 text-muted-foreground" />
          <h1 className="mt-5 text-2xl font-bold">Checkout cancelled</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            No payment was taken and your current plan has not changed. You can return whenever you
            are ready.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            <Button asChild variant="outline">
              <Link to="/dashboard">
                <ArrowLeft className="size-4" /> Dashboard
              </Link>
            </Button>
            <Button asChild>
              <Link to="/pricing">View pricing</Link>
            </Button>
          </div>
        </section>
      </main>
    </SiteLayout>
  );
}
