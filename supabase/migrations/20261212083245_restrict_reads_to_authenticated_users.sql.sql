/*
# Restrict data reads to signed-in users

1. Security changes
- The app now requires sign-in before anything is visible. All public read policies
  that allowed anonymous (not signed-in) visitors to read data are replaced with
  policies that require an authenticated (signed-in) session.
- Affected tables: races, accommodations, documents, race_details, race_flights,
  staff_members, team_members, team_member_licences.
  - Dropped: `anon_select_<table>` policies (allowed anyone to read).
  - Created: `authenticated_select_<table>` policies (signed-in users only).
- Write rules are unchanged: only administrators can add, update, or delete data.

2. Grants
- `service_role` granted SELECT on `admin_users` so the new user-management edge
  function can verify whether a caller is an administrator.

3. Notes
- Anonymous visitors now see zero rows from every table; they must sign in first.
- The administrator allowlist (`admin_users`) and its policies are unchanged.
*/

DROP POLICY IF EXISTS "anon_select_races" ON races;
CREATE POLICY "authenticated_select_races" ON races FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_accommodations" ON accommodations;
CREATE POLICY "authenticated_select_accommodations" ON accommodations FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_documents" ON documents;
CREATE POLICY "authenticated_select_documents" ON documents FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_race_details" ON race_details;
CREATE POLICY "authenticated_select_race_details" ON race_details FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "public_select_race_flights" ON race_flights;
CREATE POLICY "authenticated_select_race_flights" ON race_flights FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_staff_members" ON staff_members;
CREATE POLICY "authenticated_select_staff_members" ON staff_members FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_team_members" ON team_members;
CREATE POLICY "authenticated_select_team_members" ON team_members FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_member_licences" ON team_member_licences;
CREATE POLICY "authenticated_select_member_licences" ON team_member_licences FOR SELECT
  TO authenticated USING (true);

GRANT SELECT ON admin_users TO service_role;
