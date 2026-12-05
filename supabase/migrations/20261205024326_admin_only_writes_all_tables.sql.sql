/*
# Restrict all writes to administrators

1. Modified Tables (write access changes only — public reading unchanged)
- `races`: INSERT/UPDATE/DELETE now require a signed-in admin.
- `accommodations`: INSERT/UPDATE/DELETE now require a signed-in admin.
- `documents`: INSERT/UPDATE/DELETE now require a signed-in admin.
- `team_members`: INSERT/UPDATE/DELETE now require a signed-in admin.
- `team_member_licences`: INSERT/UPDATE/DELETE now require a signed-in admin.
- `staff_members`: INSERT/UPDATE/DELETE now require a signed-in admin.
- `race_details` and `race_flights` were already admin-only.

2. Security
- Public SELECT policies remain in place on every table, so visitors can still
  view races, schedules, flights, documents, accommodation, the team roster,
  and staff.
- Each new policy is scoped `TO authenticated` and checks `is_admin()`.
- Separate policies per verb (INSERT / UPDATE / DELETE), never FOR ALL.

3. Notes
- Any previously open write policy on these tables is removed.
*/

-- races
DROP POLICY IF EXISTS "anon_insert_races" ON races;
DROP POLICY IF EXISTS "anon_update_races" ON races;
DROP POLICY IF EXISTS "anon_delete_races" ON races;
DROP POLICY IF EXISTS "public_insert_races" ON races;
DROP POLICY IF EXISTS "public_update_races" ON races;
DROP POLICY IF EXISTS "public_delete_races" ON races;

DROP POLICY IF EXISTS "admins_insert_races" ON races;
CREATE POLICY "admins_insert_races" ON races FOR INSERT
  TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_update_races" ON races;
CREATE POLICY "admins_update_races" ON races FOR UPDATE
  TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_delete_races" ON races;
CREATE POLICY "admins_delete_races" ON races FOR DELETE
  TO authenticated USING (public.is_admin());

-- accommodations
DROP POLICY IF EXISTS "anon_insert_accommodations" ON accommodations;
DROP POLICY IF EXISTS "anon_update_accommodations" ON accommodations;
DROP POLICY IF EXISTS "anon_delete_accommodations" ON accommodations;
DROP POLICY IF EXISTS "public_insert_accommodations" ON accommodations;
DROP POLICY IF EXISTS "public_update_accommodations" ON accommodations;
DROP POLICY IF EXISTS "public_delete_accommodations" ON accommodations;

DROP POLICY IF EXISTS "admins_insert_accommodations" ON accommodations;
CREATE POLICY "admins_insert_accommodations" ON accommodations FOR INSERT
  TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_update_accommodations" ON accommodations;
CREATE POLICY "admins_update_accommodations" ON accommodations FOR UPDATE
  TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_delete_accommodations" ON accommodations;
CREATE POLICY "admins_delete_accommodations" ON accommodations FOR DELETE
  TO authenticated USING (public.is_admin());

-- documents
DROP POLICY IF EXISTS "anon_insert_documents" ON documents;
DROP POLICY IF EXISTS "anon_update_documents" ON documents;
DROP POLICY IF EXISTS "anon_delete_documents" ON documents;
DROP POLICY IF EXISTS "public_insert_documents" ON documents;
DROP POLICY IF EXISTS "public_update_documents" ON documents;
DROP POLICY IF EXISTS "public_delete_documents" ON documents;

DROP POLICY IF EXISTS "admins_insert_documents" ON documents;
CREATE POLICY "admins_insert_documents" ON documents FOR INSERT
  TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_update_documents" ON documents;
CREATE POLICY "admins_update_documents" ON documents FOR UPDATE
  TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_delete_documents" ON documents;
CREATE POLICY "admins_delete_documents" ON documents FOR DELETE
  TO authenticated USING (public.is_admin());

-- team_members
DROP POLICY IF EXISTS "anon_insert_team_members" ON team_members;
DROP POLICY IF EXISTS "anon_update_team_members" ON team_members;
DROP POLICY IF EXISTS "anon_delete_team_members" ON team_members;
DROP POLICY IF EXISTS "public_insert_team_members" ON team_members;
DROP POLICY IF EXISTS "public_update_team_members" ON team_members;
DROP POLICY IF EXISTS "public_delete_team_members" ON team_members;
DROP POLICY IF EXISTS "team_members_insert" ON team_members;
DROP POLICY IF EXISTS "team_members_update" ON team_members;
DROP POLICY IF EXISTS "team_members_delete" ON team_members;

DROP POLICY IF EXISTS "admins_insert_team_members" ON team_members;
CREATE POLICY "admins_insert_team_members" ON team_members FOR INSERT
  TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_update_team_members" ON team_members;
CREATE POLICY "admins_update_team_members" ON team_members FOR UPDATE
  TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_delete_team_members" ON team_members;
CREATE POLICY "admins_delete_team_members" ON team_members FOR DELETE
  TO authenticated USING (public.is_admin());

-- team_member_licences
DROP POLICY IF EXISTS "anon_insert_team_member_licences" ON team_member_licences;
DROP POLICY IF EXISTS "anon_update_team_member_licences" ON team_member_licences;
DROP POLICY IF EXISTS "anon_delete_team_member_licences" ON team_member_licences;
DROP POLICY IF EXISTS "public_insert_team_member_licences" ON team_member_licences;
DROP POLICY IF EXISTS "public_update_team_member_licences" ON team_member_licences;
DROP POLICY IF EXISTS "public_delete_team_member_licences" ON team_member_licences;

DROP POLICY IF EXISTS "admins_insert_team_member_licences" ON team_member_licences;
CREATE POLICY "admins_insert_team_member_licences" ON team_member_licences FOR INSERT
  TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_update_team_member_licences" ON team_member_licences;
CREATE POLICY "admins_update_team_member_licences" ON team_member_licences FOR UPDATE
  TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_delete_team_member_licences" ON team_member_licences;
CREATE POLICY "admins_delete_team_member_licences" ON team_member_licences FOR DELETE
  TO authenticated USING (public.is_admin());

-- staff_members
DROP POLICY IF EXISTS "anon_insert_staff_members" ON staff_members;
DROP POLICY IF EXISTS "anon_update_staff_members" ON staff_members;
DROP POLICY IF EXISTS "anon_delete_staff_members" ON staff_members;
DROP POLICY IF EXISTS "public_insert_staff_members" ON staff_members;
DROP POLICY IF EXISTS "public_update_staff_members" ON staff_members;
DROP POLICY IF EXISTS "public_delete_staff_members" ON staff_members;

DROP POLICY IF EXISTS "admins_insert_staff_members" ON staff_members;
CREATE POLICY "admins_insert_staff_members" ON staff_members FOR INSERT
  TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_update_staff_members" ON staff_members;
CREATE POLICY "admins_update_staff_members" ON staff_members FOR UPDATE
  TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_delete_staff_members" ON staff_members;
CREATE POLICY "admins_delete_staff_members" ON staff_members FOR DELETE
  TO authenticated USING (public.is_admin());
