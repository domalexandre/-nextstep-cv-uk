-- Stripe billing records are written only by trusted server/webhook code. Users
-- may inspect their own billing state, but can never grant themselves access.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS stripe_subscription_id text,
  ADD COLUMN IF NOT EXISTS plan_status text NOT NULL DEFAULT 'inactive',
  ADD COLUMN IF NOT EXISTS plan_renews_at timestamptz,
  ADD COLUMN IF NOT EXISTS ai_actions_remaining integer NOT NULL DEFAULT 0;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_ai_actions_remaining_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_ai_actions_remaining_check
  CHECK (ai_actions_remaining >= 0);

CREATE UNIQUE INDEX IF NOT EXISTS profiles_stripe_subscription_id_unique
  ON public.profiles (stripe_subscription_id)
  WHERE stripe_subscription_id IS NOT NULL;

-- Reassert the narrow profile permissions after adding commercial columns.
REVOKE INSERT, UPDATE, DELETE ON TABLE public.profiles FROM authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (first_name, last_name) ON TABLE public.profiles TO authenticated;

CREATE TABLE IF NOT EXISTS public.billing_customers (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_mode text NOT NULL CHECK (stripe_mode IN ('test', 'live')),
  stripe_customer_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, stripe_mode),
  UNIQUE (stripe_mode, stripe_customer_id)
);

DROP TRIGGER IF EXISTS billing_customers_updated ON public.billing_customers;
CREATE TRIGGER billing_customers_updated
BEFORE UPDATE ON public.billing_customers
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.billing_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product text NOT NULL CHECK (product IN ('single_cv', 'pro', 'lifetime')),
  resume_id uuid,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'active', 'past_due', 'cancelled', 'failed', 'refunded', 'disputed')),
  amount_pence integer NOT NULL CHECK (amount_pence > 0),
  currency text NOT NULL DEFAULT 'gbp' CHECK (currency = 'gbp'),
  stripe_mode text NOT NULL CHECK (stripe_mode IN ('test', 'live')),
  stripe_checkout_session_id text UNIQUE,
  stripe_customer_id text,
  stripe_payment_intent_id text UNIQUE,
  stripe_subscription_id text UNIQUE,
  access_expires_at timestamptz,
  purchased_at timestamptz,
  refunded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT billing_purchases_resume_owner_fkey
    FOREIGN KEY (resume_id, user_id)
    REFERENCES public.resumes(id, user_id)
    ON DELETE CASCADE,
  CONSTRAINT billing_purchases_resume_scope_check
    CHECK ((product = 'single_cv' AND resume_id IS NOT NULL) OR (product <> 'single_cv' AND resume_id IS NULL))
);

CREATE INDEX IF NOT EXISTS billing_purchases_user_created_idx
  ON public.billing_purchases (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS billing_purchases_payment_intent_idx
  ON public.billing_purchases (stripe_payment_intent_id)
  WHERE stripe_payment_intent_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS billing_purchases_subscription_idx
  ON public.billing_purchases (stripe_subscription_id)
  WHERE stripe_subscription_id IS NOT NULL;

DROP TRIGGER IF EXISTS billing_purchases_updated ON public.billing_purchases;
CREATE TRIGGER billing_purchases_updated
BEFORE UPDATE ON public.billing_purchases
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.stripe_events (
  event_id text PRIMARY KEY,
  type text NOT NULL,
  status text NOT NULL DEFAULT 'processing'
    CHECK (status IN ('processing', 'succeeded', 'failed')),
  attempt_count integer NOT NULL DEFAULT 1 CHECK (attempt_count > 0),
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  last_error text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS stripe_events_status_updated_idx
  ON public.stripe_events (status, updated_at);

DROP TRIGGER IF EXISTS stripe_events_updated ON public.stripe_events;
CREATE TRIGGER stripe_events_updated
BEFORE UPDATE ON public.stripe_events
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.billing_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stripe_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.billing_customers FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.billing_purchases FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.stripe_events FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.billing_customers TO authenticated;
GRANT SELECT ON TABLE public.billing_purchases TO authenticated;
GRANT ALL ON TABLE public.billing_customers TO service_role;
GRANT ALL ON TABLE public.billing_purchases TO service_role;
GRANT ALL ON TABLE public.stripe_events TO service_role;

DROP POLICY IF EXISTS "read own billing customer" ON public.billing_customers;
CREATE POLICY "read own billing customer"
ON public.billing_customers FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "read own billing purchases" ON public.billing_purchases;
CREATE POLICY "read own billing purchases"
ON public.billing_purchases FOR SELECT TO authenticated
USING (auth.uid() = user_id);

COMMENT ON TABLE public.billing_customers IS
  'Server-managed mapping between Supabase users and Stripe customers.';
COMMENT ON TABLE public.billing_purchases IS
  'Authoritative Stripe Checkout purchase and subscription mapping.';
COMMENT ON TABLE public.stripe_events IS
  'Retry-safe Stripe webhook processing ledger; service role only.';
