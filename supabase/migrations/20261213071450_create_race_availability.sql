/*
# Rider availability per race

1. New Tables
- `race_availability`: each rider's availability status for one race.
  - `id` (uuid, primary key)
  - `race_id` (uuid, not null, foreign key to `races`, deleted with the race)
  - `team_member_id` (uuid, not null, foreign key to `team_members`, deleted
    with the rider)
  - `status` (text, not null, 'available' or 'unavailable')
  - `updated_at` (timestamp, refreshed on every change)
  - One row per rider per race (unique on race_id + team_member_id).

2. Security
- RLS enabled. SELECT: signed-in app users (everyone can see who is ready).
- INSERT / UPDATE / DELETE: admins only, plus each rider may add or change
  ONLY their own row — the row's team_member_id must belong to the team
  member matching the caller's sign-in email.
- Full CRUD granted to `authenticated`; RLS decides which rows.
- No status row means "not responded yet" — shown as such in the app.
*/

CREATE TABLE IF NOT EXISTS race_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  race_id uuid NOT NULL REFERENCES races(id) ON DELETE CASCADE,
  team_member_id uuid NOT NULL REFERENCES team_members(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('available', 'unavailable')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS race_availability_race_member_key
  ON race_availability(race_id, team_member_id);

ALTER TABLE race_availability ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON race_availability TO authenticated;

DROP POLICY IF EXISTS "authenticated_select_race_availability" ON race_availability;
CREATE POLICY "authenticated_select_race_availability"
ON race_availability FOR SELECT
TO authenticated
USING (is_app_user());

DROP POLICY IF EXISTS "admins_insert_race_availability" ON race_availability;
CREATE POLICY "admins_insert_race_availability"
ON race_availability FOR INSERT
TO authenticated
WITH CHECK (is_admin());

DROP POLICY IF EXISTS "members_insert_own_availability" ON race_availability;
CREATE POLICY "members_insert_own_availability"
ON race_availability FOR INSERT
TO authenticated
WITH CHECK (
  is_app_user()
  AND EXISTS (
    SELECT 1 FROM team_members tm
    WHERE tm.id = team_member_id
      AND lower(tm.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
);

DROP POLICY IF EXISTS "admins_update_race_availability" ON race_availability;
CREATE POLICY "admins_update_race_availability"
ON race_availability FOR UPDATE
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

DROP POLICY IF EXISTS "members_update_own_availability" ON race_availability;
CREATE POLICY "members_update_own_availability"
ON race_availability FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM team_members tm
    WHERE tm.id = team_member_id
      AND lower(tm.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM team_members tm
    WHERE tm.id = team_member_id
      AND lower(tm.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
);

DROP POLICY IF EXISTS "admins_delete_race_availability" ON race_availability;
CREATE POLICY "admins_delete_race_availability"
ON race_availability FOR DELETE
TO authenticated
USING (is_admin());
