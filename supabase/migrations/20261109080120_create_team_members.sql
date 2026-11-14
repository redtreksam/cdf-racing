/*
# Create the team members roster

1. New Table
- `team_members`: public roster records displayed in the Team List tab.
- `id` (uuid, primary key) — unique team member identifier.
- `name` (text) — rider's full name.
- `contact_number` (text) — rider's contact telephone number.
- `email` (text) — rider's email address.
- `age_category` (text) — rider's age category, such as Elite or U19.
- `created_at` (timestamptz) — creation timestamp.

2. Constraints and Indexes
- Names, contact numbers, email addresses, and age categories are required.
- An index supports alphabetical roster display.

3. Security
- Enable RLS on `team_members`.
- Grant CRUD access to `anon` and `authenticated`, matching the existing single-tenant public team hub.
- Add separate public SELECT, INSERT, UPDATE, and DELETE policies.

4. Important Notes
- No sample personal records are inserted. The roster remains empty until the team's actual member details are added.
*/

CREATE TABLE IF NOT EXISTS team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact_number text NOT NULL,
  email text NOT NULL,
  age_category text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS team_members_name_idx ON team_members (name);

ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON team_members TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_team_members" ON team_members;
CREATE POLICY "anon_select_team_members" ON team_members FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_team_members" ON team_members;
CREATE POLICY "anon_insert_team_members" ON team_members FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_team_members" ON team_members;
CREATE POLICY "anon_update_team_members" ON team_members FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_team_members" ON team_members;
CREATE POLICY "anon_delete_team_members" ON team_members FOR DELETE
  TO anon, authenticated USING (true);
