-- Account deletion now runs through the authenticated server endpoint
-- /api/account/delete. Browser roles must not execute this SECURITY DEFINER
-- function directly.
REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO service_role;
