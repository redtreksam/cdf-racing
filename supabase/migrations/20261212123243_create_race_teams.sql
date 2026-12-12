/*
# Race team selections

1. New Tables
- `race_teams` — one row per selected rider slot on a race's men's or women's team.
  - `id` (uuid, primary key)
  - `race_id` (uuid, references races; deleting a race removes its team selections)
  - `team_side` (text: 'men' or 'women')
  - `team_member_id` (uuid, references team_members; deleting a rider removes their selections)
  - `slot_number` (integer: 1–8 for riders, 1–2 for reserves)
  - `is_reserve` (boolean: false for the 8 rider spots, true for the 2 reserve spots)
  - `created_at` (timestamp)

2. Security
- Enable RLS on `race_teams`.
- Signed-in app users (real email sessions, not anonymous ones) can read selections.
- Only administrators can insert, update, or delete selections.
- Grants: SELECT/INSERT/UPDATE/DELETE to authenticated (policies gate writes to admins).

3. Notes
- A rider can only appear once per race (unique on race + member).
- Each side has at most one rider per slot (unique on race + side + reserve flag + slot number).
*/

CREATE TABLE IF NOT EXISTS public.race_teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  race_id uuid NOT NULL REFERENCES public.races(id) ON DELETE CASCADE,
  team_side text NOT NULL CHECK (team_side IN ('men', 'women')),
  team_member_id uuid NOT NULL REFERENCES public.team_members(id) ON DELETE CASCADE,
  slot_number integer NOT NULL CHECK (slot_number >= 1 AND (is_reserve = false AND slot_number <= 8 OR is_reserve = true AND slot_number <= 2)),
  is_reserve boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (race_id, team_side, is_reserve, slot_number),
  UNIQUE (race_id, team_member_id)
);

ALTER TABLE public.race_teams ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.race_teams TO authenticated;

DROP POLICY IF EXISTS "app_users_select_race_teams" ON public.race_teams;
CREATE POLICY "app_users_select_race_teams"
ON public.race_teams FOR SELECT
TO authenticated
USING (public.is_app_user());

DROP POLICY IF EXISTS "admins_insert_race_teams" ON public.race_teams;
CREATE POLICY "admins_insert_race_teams"
ON public.race_teams FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_update_race_teams" ON public.race_teams;
CREATE POLICY "admins_update_race_teams"
ON public.race_teams FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_delete_race_teams" ON public.race_teams;
CREATE POLICY "admins_delete_race_teams"
ON public.race_teams FOR DELETE
TO authenticated
USING (public.is_admin());
