import { useState } from "react";
import { Download, FileText, Loader2, LockKeyhole, Printer } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ResumeData, ResumeSettings, TemplateId } from "@/lib/cv-types";
import type { DeliveryMethod } from "@/lib/export-shared";
import { getResumeEntitlements, type PlanId } from "@/config/plans";
import { useResumeEntitlement } from "@/hooks/useResumeEntitlement";
import { useAuth } from "@/hooks/useAuth";
import { BillingClientError, downloadResumeExport, startCheckout } from "@/lib/billing-client";

interface Props {
  data: ResumeData;
  settings: ResumeSettings;
  template: TemplateId;
  title: string;
  compact?: boolean;
  showPrint?: boolean;
  plan?: PlanId;
  planLoading?: boolean;
  resumeId?: string | undefined;
}

type ExportKind = "pdf" | "docx";

function successMessage(format: "PDF" | "Word", method: DeliveryMethod) {
  if (method === "shared") return `${format} ready — choose Save to Files or another app`;
  return `${format} downloaded to your device`;
}

export function ResumeExportButtons({
  compact = false,
  showPrint = true,
  plan = "free",
  planLoading = false,
  resumeId,
}: Props) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [exporting, setExporting] = useState<ExportKind | null>(null);
  const resumeEntitlement = useResumeEntitlement(resumeId, plan);
  const entitlements = getResumeEntitlements(plan, resumeEntitlement.singleCvPassActive);
  const accessLoading = planLoading || resumeEntitlement.loading;

  async function exportFile(kind: ExportKind) {
    if (!resumeId || !user) {
      toast.info(user ? "Save this CV before downloading it." : "Sign in and save your CV first.");
      navigate({ to: user ? "/builder" : "/auth" });
      return;
    }
    if (kind === "docx" && !entitlements.wordDownload) {
      setExporting(kind);
      try {
        await startCheckout("single_cv", resumeId);
      } catch (error) {
        if (error instanceof BillingClientError && error.status === 409) {
          toast.info(error.message);
          window.location.reload();
        } else {
          toast.error(error instanceof Error ? error.message : "Could not start secure checkout");
        }
        setExporting(null);
      }
      return;
    }
    setExporting(kind);
    try {
      const method = await downloadResumeExport(resumeId, kind);

      if (method !== "cancelled") {
        toast.success(successMessage(kind === "pdf" ? "PDF" : "Word", method));
      }
    } catch (error) {
      console.error(error);
      if (error instanceof BillingClientError && error.status === 402) {
        toast.info(error.message);
        navigate({ to: "/pricing" });
      } else {
        toast.error(
          error instanceof Error
            ? error.message
            : `Could not create the ${kind === "pdf" ? "PDF" : "Word file"}. Please try again.`,
        );
      }
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="CV download options">
      <Button
        type="button"
        size="sm"
        onClick={() => exportFile("pdf")}
        disabled={exporting !== null || accessLoading}
        title={entitlements.cleanPdf ? "Download a clean PDF" : "Includes Free plan branding"}
      >
        {exporting === "pdf" ? (
          <Loader2 className="mr-1 size-4 animate-spin" />
        ) : (
          <Download className="mr-1 size-4" />
        )}
        {compact ? (entitlements.cleanPdf ? "PDF" : "Free PDF") : "Download PDF"}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => exportFile("docx")}
        disabled={exporting !== null || accessLoading}
        title={entitlements.wordDownload ? "Download an editable Word file" : "Upgrade to unlock"}
      >
        {exporting === "docx" ? (
          <Loader2 className="mr-1 size-4 animate-spin" />
        ) : entitlements.wordDownload ? (
          <FileText className="mr-1 size-4" />
        ) : (
          <LockKeyhole className="mr-1 size-4" />
        )}
        {entitlements.wordDownload ? (compact ? "Word" : "Download Word") : "Unlock Word"}
      </Button>
      {showPrint && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => window.print()}
          disabled={exporting !== null || accessLoading}
        >
          <Printer className="mr-1 size-4" />
          {compact ? "Print" : "Print CV"}
        </Button>
      )}
    </div>
  );
}
