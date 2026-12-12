/*
# Staff licence numbers and AC licence files

1. Modified Tables
- `staff_members`: adds two optional text columns, `ac_licence_number` and
  `uci_licence_number`, matching the rider list.

2. New Tables
- `staff_member_licences`: one row per uploaded AC Licence file for a staff
  member. Mirrors `team_member_licences`:
  - `id` (uuid, primary key)
  - `staff_member_id` (uuid, not null, foreign key to `staff_members`, deleted
    along with the staff member)
  - `storage_path` (text, not null, path inside the `ac-licences` bucket)
  - `file_name` (text, not null, original file name shown in the UI)
  - `created_at` (timestamp)
  An index on `staff_member_id` keeps the per-member file listing fast.

3. Security
- RLS enabled on `staff_member_licences`; SELECT granted to signed-in app
  users (same gate as all other tables), INSERT/UPDATE/DELETE admin-only,
  plus one INSERT policy allowing a signed-in staff member to add files to
  their OWN folder (`<staff_member_id>/...` in the `ac-licences` bucket),
  exactly mirroring the rider `members_insert_own_licences` policy.
- Full CRUD privileges granted to `authenticated` (RLS still decides rows).
- Storage (`storage.objects`) gains two policies for the existing private
  `ac-licences` bucket: staff members may SELECT and INSERT objects whose
  first path folder is their own staff id (admins were already allowed by
  the existing rider policies; delete/update stay admin-only).

4. Notes
- No data is removed or changed; the new columns start as NULL.
- Uploads stay capped at 2 files per staff member by the app, same as riders.
*/

-- 1. New licence number columns on staff_members
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'staff_members' AND column_name = 'ac_licence_number'
  ) THEN
    ALTER TABLE staff_members ADD COLUMN ac_licence_number text;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'staff_members' AND column_name = 'uci_licence_number'
  ) THEN
    ALTER TABLE staff_members ADD COLUMN uci_licence_number text;
  END IF;
END $$;

-- 2. Licence file table for staff
CREATE TABLE IF NOT EXISTS staff_member_licences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_member_id uuid NOT NULL REFERENCES staff_members(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  file_name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_member_licences_member
  ON staff_member_licences(staff_member_id);

ALTER TABLE staff_member_licences ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON staff_member_licences TO authenticated;

-- 3. Row policies (mirrors team_member_licences)
DROP POLICY IF EXISTS "authenticated_select_staff_member_licences" ON staff_member_licences;
CREATE POLICY "authenticated_select_staff_member_licences"
ON staff_member_licences FOR SELECT
TO authenticated
USING (is_app_user());

DROP POLICY IF EXISTS "admins_insert_staff_member_licences" ON staff_member_licences;
CREATE POLICY "admins_insert_staff_member_licences"
ON staff_member_licences FOR INSERT
TO authenticated
WITH CHECK (is_admin());

DROP POLICY IF EXISTS "admins_update_staff_member_licences" ON staff_member_licences;
CREATE POLICY "admins_update_staff_member_licences"
ON staff_member_licences FOR UPDATE
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

DROP POLICY IF EXISTS "admins_delete_staff_member_licences" ON staff_member_licences;
CREATE POLICY "admins_delete_staff_member_licences"
ON staff_member_licences FOR DELETE
TO authenticated
USING (is_admin());

-- Signed-in staff members may attach files to their own record only; the
-- storage path must start with their own staff id.
DROP POLICY IF EXISTS "staff_insert_own_licences" ON staff_member_licences;
CREATE POLICY "staff_insert_own_licences"
ON staff_member_licences FOR INSERT
TO authenticated
WITH CHECK (
  is_app_user()
  AND split_part(storage_path, '/', 1) = staff_member_id::text
  AND EXISTS (
    SELECT 1 FROM staff_members sm
    WHERE sm.id = staff_member_licences.staff_member_id
      AND lower(sm.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
);

-- 4. Storage policies for staff folders in the ac-licences bucket
DROP POLICY IF EXISTS "staff_select_own_ac_licences" ON storage.objects;
CREATE POLICY "staff_select_own_ac_licences"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'ac-licences'
  AND is_app_user()
  AND (
    is_admin()
    OR (storage.foldername(name))[1] IN (
      SELECT sm.id::text FROM staff_members sm
      WHERE lower(sm.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  )
);

DROP POLICY IF EXISTS "staff_insert_own_folder_ac_licences" ON storage.objects;
CREATE POLICY "staff_insert_own_folder_ac_licences"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'ac-licences'
  AND (
    is_admin()
    OR (storage.foldername(name))[1] IN (
      SELECT sm.id::text FROM staff_members sm
      WHERE lower(sm.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  )
);
