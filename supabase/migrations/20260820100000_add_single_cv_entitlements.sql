-- A Single CV purchase unlocks only the resume selected at checkout. Account
-- plans remain in profiles.plan; document-level purchases live in this table.
ALTER TABLE public.resumes
ADD CONSTRAINT resumes_id_user_id_unique UNIQUE (id, user_id);

CREATE TABLE public.resume_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resume_id uuid NOT NULL,
  product text NOT NULL DEFAULT 'single_cv' CHECK (product = 'single_cv'),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'expired', 'refunded', 'revoked')),
  access_expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  ats_checks_remaining integer NOT NULL DEFAULT 1 CHECK (ats_checks_remaining >= 0),
  stripe_checkout_session_id text UNIQUE,
  stripe_payment_intent_id text UNIQUE,
  purchased_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT resume_entitlements_resume_owner_fkey
    FOREIGN KEY (resume_id, user_id)
    REFERENCES public.resumes(id, user_id)
    ON DELETE CASCADE,
  CONSTRAINT resume_entitlements_resume_product_unique UNIQUE (resume_id, product)
);

CREATE INDEX resume_entitlements_user_status_idx
ON public.resume_entitlements (user_id, status, access_expires_at DESC);

CREATE TRIGGER resume_entitlements_updated
BEFORE UPDATE ON public.resume_entitlements
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.resume_entitlements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.resume_entitlements FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.resume_entitlements TO authenticated;
GRANT ALL ON TABLE public.resume_entitlements TO service_role;

CREATE POLICY "read own resume entitlements"
ON public.resume_entitlements
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

COMMENT ON TABLE public.resume_entitlements IS
  'Server-managed access for one-time, resume-specific purchases.';
