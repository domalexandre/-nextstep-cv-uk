import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SiteLayout } from "@/components/site/SiteLayout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password | NextStep CV UK" },
      {
        name: "description",
        content: "Securely choose a new password for your NextStep CV UK account.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

const passwordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters").max(72),
    confirmPassword: z.string().max(72),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RecoveryStatus = "checking" | "ready" | "invalid" | "complete";

function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState<RecoveryStatus>("checking");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || session) setStatus("ready");
    });

    supabase.auth.getSession().then(({ data: current, error }) => {
      if (!active) return;
      if (error || !current.session) setStatus("invalid");
      else setStatus("ready");
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const values = passwordSchema.parse({ password, confirmPassword });
      const { error } = await supabase.auth.updateUser({ password: values.password });
      if (error) throw error;
      await supabase.auth.signOut();
      setPassword("");
      setConfirmPassword("");
      setStatus("complete");
      toast.success("Your password has been updated");
    } catch (error) {
      const message =
        error instanceof z.ZodError
          ? (error.issues[0]?.message ?? "Please check your password")
          : error instanceof Error
            ? error.message
            : "Could not update your password";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <SiteLayout>
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="surface-card p-7">
          {status === "checking" && (
            <div className="py-8 text-center">
              <Loader2 className="mx-auto size-7 animate-spin text-accent" />
              <p className="mt-3 text-sm text-muted-foreground">Checking your secure link…</p>
            </div>
          )}

          {status === "invalid" && (
            <div className="text-center">
              <KeyRound className="mx-auto size-9 text-muted-foreground" />
              <h1 className="mt-4 text-2xl font-bold">This reset link has expired</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Request a new password reset email to continue securely.
              </p>
              <Button className="mt-6" asChild>
                <Link to="/auth">Request a new link</Link>
              </Button>
            </div>
          )}

          {status === "complete" && (
            <div className="text-center">
              <CheckCircle2 className="mx-auto size-10 text-accent" />
              <h1 className="mt-4 text-2xl font-bold">Password updated</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                You can now log in using your new password.
              </p>
              <Button className="mt-6" asChild>
                <Link to="/auth">Go to login</Link>
              </Button>
            </div>
          )}

          {status === "ready" && (
            <>
              <KeyRound className="size-8 text-accent" />
              <h1 className="mt-4 text-2xl font-bold">Choose a new password</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Use at least eight characters and keep it unique to this account.
              </p>
              <form onSubmit={submit} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="new-password">New password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={72}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirm-password">Confirm new password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={72}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={saving}>
                  {saving && <Loader2 className="mr-1 size-4 animate-spin" />}
                  Update password
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </SiteLayout>
  );
}
