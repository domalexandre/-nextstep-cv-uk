import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CreditCard, Download, LoaderCircle, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { openBillingPortal } from "@/lib/billing-client";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Account and privacy | NextStep CV UK" },
      {
        name: "description",
        content: "Manage your NextStep CV UK account and UK GDPR data rights.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

function downloadJson(data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `nextstep-cv-uk-data-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

function AccountPage() {
  const { user, loading, plan, signOut } = useAuth();
  const navigate = useNavigate();
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [hasBilling, setHasBilling] = useState(false);
  const [openingBilling, setOpeningBilling] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    supabase
      .from("billing_customers")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setHasBilling(Boolean(data));
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  async function exportMyData() {
    if (!user) return;
    setExporting(true);
    try {
      const [
        profile,
        resumes,
        resumeEntitlements,
        coverLetters,
        applications,
        billingCustomers,
        billingPurchases,
      ] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("resumes").select("*").order("created_at", { ascending: true }),
        supabase.from("resume_entitlements").select("*").order("purchased_at", { ascending: true }),
        supabase.from("cover_letters").select("*").order("created_at", { ascending: true }),
        supabase.from("job_applications").select("*").order("created_at", { ascending: true }),
        supabase.from("billing_customers").select("*").maybeSingle(),
        supabase.from("billing_purchases").select("*").order("created_at", { ascending: true }),
      ]);

      const firstError = [
        profile.error,
        resumes.error,
        resumeEntitlements.error,
        coverLetters.error,
        applications.error,
        billingCustomers.error,
        billingPurchases.error,
      ].find(Boolean);
      if (firstError) throw firstError;

      downloadJson({
        export_version: 3,
        exported_at: new Date().toISOString(),
        account: {
          id: user.id,
          email: user.email ?? null,
          phone: user.phone ?? null,
          created_at: user.created_at,
          updated_at: user.updated_at,
          last_sign_in_at: user.last_sign_in_at ?? null,
          user_metadata: user.user_metadata,
        },
        profile: profile.data,
        resumes: resumes.data ?? [],
        resume_entitlements: resumeEntitlements.data ?? [],
        billing_customer: billingCustomers.data,
        billing_purchases: billingPurchases.data ?? [],
        cover_letters: coverLetters.data ?? [],
        job_applications: applications.data ?? [],
      });
      toast.success("Your data export is ready");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not export your data");
    } finally {
      setExporting(false);
    }
  }

  async function manageBilling() {
    setOpeningBilling(true);
    try {
      await openBillingPortal();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open billing");
      setOpeningBilling(false);
    }
  }

  async function deleteMyAccount() {
    if (!user || confirmation !== "DELETE") return;
    setDeleting(true);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session has expired. Sign in again.");

      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: "{}",
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "Could not delete your account");
      }

      await signOut();
      setDeleteDialogOpen(false);
      toast.success("Your account and data have been deleted");
      navigate({ to: "/" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete your account");
    } finally {
      setDeleting(false);
    }
  }

  if (loading || !user) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-4xl px-4 py-20 text-sm text-muted-foreground">
          Loading your account…
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:py-16">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UserRound className="size-5" />
          </span>
          <div>
            <h1 className="text-3xl font-bold">Account and privacy</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your account and exercise your UK GDPR data rights.
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-5">
          <section className="surface-card p-6">
            <h2 className="font-semibold">Account details</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="mt-1 font-medium">{user.email ?? "Not provided"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Member since</dt>
                <dd className="mt-1 font-medium">
                  {new Date(user.created_at).toLocaleDateString("en-GB")}
                </dd>
              </div>
            </dl>
          </section>

          {hasBilling && (
            <section className="surface-card p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <CreditCard className="size-4 text-accent" />
                    <h2 className="font-semibold">Billing and receipts</h2>
                  </div>
                  <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                    Your current access is <strong>{plan === "free" ? "Free" : plan}</strong>. Open
                    Stripe's secure portal to view receipts or manage a Pro subscription.
                  </p>
                </div>
                <Button variant="outline" onClick={manageBilling} disabled={openingBilling}>
                  {openingBilling && <LoaderCircle className="size-4 animate-spin" />}
                  {openingBilling ? "Opening…" : "Manage billing"}
                </Button>
              </div>
            </section>
          )}

          <section className="surface-card p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-accent" />
                  <h2 className="font-semibold">Download My Data</h2>
                </div>
                <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                  Download a JSON copy of your account, CVs, cover letters and job applications. The
                  file is created in your browser and downloaded directly to your device.
                </p>
              </div>
              <Button variant="outline" onClick={exportMyData} disabled={exporting}>
                {exporting ? (
                  <LoaderCircle className="animate-spin" />
                ) : (
                  <Download className="size-4" />
                )}
                {exporting ? "Preparing…" : "Download My Data"}
              </Button>
            </div>
          </section>

          <section className="rounded-xl border border-destructive/30 bg-destructive/5 p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <Trash2 className="size-4 text-destructive" />
                  <h2 className="font-semibold">Delete My Account</h2>
                </div>
                <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                  Permanently delete your account and all associated CVs, cover letters and job
                  applications. This action cannot be undone.
                </p>
              </div>
              <AlertDialog
                open={deleteDialogOpen}
                onOpenChange={(open) => {
                  setDeleteDialogOpen(open);
                  if (!open) setConfirmation("");
                }}
              >
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">Delete My Account</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete your account permanently?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently remove your CVs, cover letters and applications. Export
                      your data first if you want to keep a copy.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <div className="space-y-2 py-1">
                    <Label htmlFor="delete-confirmation">
                      Type <strong>DELETE</strong> to confirm
                    </Label>
                    <Input
                      id="delete-confirmation"
                      autoComplete="off"
                      value={confirmation}
                      onChange={(event) => setConfirmation(event.target.value)}
                    />
                  </div>
                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      className={buttonVariants({ variant: "destructive" })}
                      disabled={confirmation !== "DELETE" || deleting}
                      onClick={(event) => {
                        event.preventDefault();
                        void deleteMyAccount();
                      }}
                    >
                      {deleting && <LoaderCircle className="animate-spin" />}
                      {deleting ? "Deleting…" : "Delete permanently"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </section>
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          Learn more in our{" "}
          <Link to="/privacy" className="underline">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link to="/cookies" className="underline">
            Cookie Policy
          </Link>
          .
        </p>
      </div>
    </SiteLayout>
  );
}
