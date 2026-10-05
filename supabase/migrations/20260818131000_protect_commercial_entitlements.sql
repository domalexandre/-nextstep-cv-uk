-- Paid-plan fields are controlled by trusted backend processes only.
REVOKE INSERT, UPDATE, DELETE ON TABLE public.profiles FROM authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (first_name, last_name) ON TABLE public.profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.enforce_resume_plan_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  account_plan text;
  resume_count integer;
BEGIN
  IF auth.role() = 'service_role' THEN
    RETURN NEW;
  END IF;

  SELECT plan INTO account_plan
  FROM public.profiles
  WHERE id = NEW.user_id;

  IF COALESCE(account_plan, 'free') = 'free' THEN
    -- Serialise concurrent inserts for the same account so parallel requests
    -- cannot bypass the one-CV Free plan limit.
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text, 0));

    SELECT count(*) INTO resume_count
    FROM public.resumes
    WHERE user_id = NEW.user_id;

    IF resume_count >= 1 THEN
      RAISE EXCEPTION 'The Free plan includes one saved CV. Upgrade to create more.'
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_resume_plan_limit() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enforce_resume_plan_limit() TO service_role;

DROP TRIGGER IF EXISTS enforce_resume_plan_limit_before_insert ON public.resumes;
CREATE TRIGGER enforce_resume_plan_limit_before_insert
BEFORE INSERT ON public.resumes
FOR EACH ROW
EXECUTE FUNCTION public.enforce_resume_plan_limit();
