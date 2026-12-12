/*
# Block anonymous sessions from reading team data

1. Why
   Anonymous sign-ins produce a JWT with the `authenticated` role but no email.
   Every read policy was `USING (true)` for `authenticated`, so an anonymous
   visitor could read the whole roster, staff list, races, accommodation and
   documents through the data API.

2. New functions
   - `public.is_app_user()` - true only for a real signed-in account: the session
     must not be anonymous and must carry an email address.

3. Security changes
   - All eight SELECT policies now require `is_app_user()` instead of `true`.
   - No change for legitimate users: every account created by an administrator
     signs in with an email, so `is_app_user()` is true for them.

4. Notes
   1. Write policies are unchanged; they already require `is_admin()`.
   2. Anonymous sign-ins should also be disabled in the dashboard.
*/

CREATE OR REPLACE FUNCTION public.is_app_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'true'
     AND nullif(trim(coalesce(auth.jwt() ->> 'email', '')), '') IS NOT NULL;
$$;

REVOKE EXECUTE ON FUNCTION public.is_app_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_app_user() TO authenticated;

DROP POLICY IF EXISTS "authenticated_select_races" ON races;
CREATE POLICY "authenticated_select_races" ON races FOR SELECT
TO authenticated USING (is_app_user());

DROP POLICY IF EXISTS "authenticated_select_race_details" ON race_details;
CREATE POLICY "authenticated_select_race_details" ON race_details FOR SELECT
TO authenticated USING (is_app_user());

DROP POLICY IF EXISTS "authenticated_select_race_flights" ON race_flights;
CREATE POLICY "authenticated_select_race_flights" ON race_flights FOR SELECT
TO authenticated USING (is_app_user());

DROP POLICY IF EXISTS "authenticated_select_accommodations" ON accommodations;
CREATE POLICY "authenticated_select_accommodations" ON accommodations FOR SELECT
TO authenticated USING (is_app_user());

DROP POLICY IF EXISTS "authenticated_select_documents" ON documents;
CREATE POLICY "authenticated_select_documents" ON documents FOR SELECT
TO authenticated USING (is_app_user());

DROP POLICY IF EXISTS "authenticated_select_team_members" ON team_members;
CREATE POLICY "authenticated_select_team_members" ON team_members FOR SELECT
TO authenticated USING (is_app_user());

DROP POLICY IF EXISTS "authenticated_select_member_licences" ON team_member_licences;
CREATE POLICY "authenticated_select_member_licences" ON team_member_licences FOR SELECT
TO authenticated USING (is_app_user());

DROP POLICY IF EXISTS "authenticated_select_staff_members" ON staff_members;
CREATE POLICY "authenticated_select_staff_members" ON staff_members FOR SELECT
TO authenticated USING (is_app_user());
