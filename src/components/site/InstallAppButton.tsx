import { useEffect, useMemo, useState } from "react";
import { Download, Share, SquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator &&
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  );
}

export function InstallAppButton({ mobile = false }: { mobile?: boolean }) {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [installed, setInstalled] = useState(false);
  const isIos = useMemo(
    () => typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent),
    [],
  );

  useEffect(() => {
    setInstalled(isStandalone());

    const capturePrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const markInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", capturePrompt);
    window.addEventListener("appinstalled", markInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", capturePrompt);
      window.removeEventListener("appinstalled", markInstalled);
    };
  }, []);

  if (installed) return null;

  const install = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === "accepted") setInstallPrompt(null);
      return;
    }
    setInstructionsOpen(true);
  };

  return (
    <>
      <Button
        type="button"
        variant={mobile ? "outline" : "ghost"}
        size="sm"
        className={mobile ? "w-full justify-start" : undefined}
        onClick={install}
      >
        <Download className="size-4" />
        Install app
      </Button>

      <Dialog open={instructionsOpen} onOpenChange={setInstructionsOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Install NextStep CV UK</DialogTitle>
            <DialogDescription>
              Add the app to your home screen for quick access and a full-screen experience.
            </DialogDescription>
          </DialogHeader>
          {isIos ? (
            <ol className="space-y-4 text-sm text-foreground">
              <li className="flex gap-3">
                <Share className="mt-0.5 size-5 shrink-0 text-primary" />
                <span>
                  Tap the <strong>Share</strong> button in Safari.
                </span>
              </li>
              <li className="flex gap-3">
                <SquarePlus className="mt-0.5 size-5 shrink-0 text-primary" />
                <span>
                  Select <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                </span>
              </li>
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">
              Open this page in Chrome or Edge, then choose <strong>Install app</strong> from the
              browser menu.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
