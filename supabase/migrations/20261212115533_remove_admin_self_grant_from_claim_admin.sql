/*
# Remove the administrator self-grant from claim_admin()

1. Why
   `claim_admin()` inserted the caller into `admin_users` whenever that table was
   empty. Any signed-in account calling the endpoint at such a moment would gain
   full administrator rights. The bootstrap is complete, so the insert is removed.

2. Modified functions
   - `public.claim_admin()` now only reports whether the caller's session email is
     already in `admin_users`. The app's admin detection is unchanged.

3. Security changes
   - Removes a privilege escalation path reachable by any signed-in account.
   - Requires a real (non-anonymous) session via `is_app_user()`.
*/

CREATE OR REPLACE FUNCTION public.claim_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_email text;
BEGIN
  IF NOT is_app_user() THEN
    RETURN false;
  END IF;

  caller_email := lower(coalesce(auth.jwt() ->> 'email', ''));

  RETURN EXISTS (
    SELECT 1 FROM admin_users WHERE lower(email) = caller_email
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_admin() TO authenticated;
