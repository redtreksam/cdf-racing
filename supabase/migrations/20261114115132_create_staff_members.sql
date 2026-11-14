/*
# Create staff members table

1. New Table
- `staff_members`: public staff roster displayed in the Staff tab.
- `id` (uuid, primary key) — unique staff member identifier.
- `name` (text) — staff member's full name.
- `role` (text) — staff member's role/position (e.g. Coach, Manager, Mechanic).
- `phone_number` (text) — staff member's contact phone number.
- `email` (text) — staff member's email address.
- `created_at` (timestamptz) — creation timestamp.

2. Constraints and Indexes
- Name, role, phone number, and email are required.
- An index supports alphabetical staff display.

3. Security
- Enable RLS on `staff_members`.
- Grant CRUD access to `anon` and `authenticated`, matching the existing single-tenant public team hub.
- Add separate public SELECT, INSERT, UPDATE, and DELETE policies.

4. Important Notes
- No sample records are inserted. The roster remains empty until actual staff details are added.
*/

CREATE TABLE IF NOT EXISTS staff_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text NOT NULL,
  phone_number text NOT NULL,
  email text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS staff_members_name_idx ON staff_members (name);

ALTER TABLE staff_members ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON staff_members TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_staff_members" ON staff_members;
CREATE POLICY "anon_select_staff_members" ON staff_members FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_staff_members" ON staff_members;
CREATE POLICY "anon_insert_staff_members" ON staff_members FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_staff_members" ON staff_members;
CREATE POLICY "anon_update_staff_members" ON staff_members FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_staff_members" ON staff_members;
CREATE POLICY "anon_delete_staff_members" ON staff_members FOR DELETE
  TO anon, authenticated USING (true);
