import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import type { PlanId } from "@/config/plans";

export function useResumeEntitlement(resumeId: string | undefined, plan: PlanId) {
  const { user } = useAuth();
  const shouldCheck = Boolean(user && resumeId && plan === "free");

  const query = useQuery({
    queryKey: ["resume-entitlement", user?.id, resumeId],
    enabled: shouldCheck,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("resume_entitlements")
        .select("id, access_expires_at, ats_checks_remaining")
        .eq("resume_id", resumeId!)
        .eq("product", "single_cv")
        .eq("status", "active")
        .gt("access_expires_at", new Date().toISOString())
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });

  return {
    singleCvPassActive: shouldCheck && Boolean(query.data),
    accessExpiresAt: query.data?.access_expires_at ?? null,
    atsChecksRemaining: query.data?.ats_checks_remaining ?? 0,
    loading: shouldCheck && query.isFetching,
  };
}
