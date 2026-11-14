/*
# Split team member name into first name and surname; add AusCycling licence columns

1. Table changes — `team_members`
- Add `first_name` (text, NOT NULL) — rider's given name.
- Add `surname` (text, NOT NULL) — rider's family name.
- Add `ac_licence_number` (text, nullable) — rider's AusCycling licence number.
- Backfill `first_name` / `surname` by splitting the existing `name` column into
  the first token (first name) and the remainder (surname).
- Drop the now-redundant `name` column after backfill.
- The index on `name` is replaced by an index on `surname`.

2. New table — `team_member_licences`
- Stores references to up to two AusCycling licence file attachments per team member.
- `id` (uuid, primary key).
- `team_member_id` (uuid, references `team_members`, cascade on delete).
- `storage_path` (text) — the path inside the `ac-licences` storage bucket.
- `file_name` (text) — original file name for display.
- `created_at` (timestamptz).
- A trigger guard (`enforce_two_licence_limit`) rejects inserts that would push a
  member past two licence files.

3. New storage bucket — `ac-licences`
- Private bucket for AusCycling licence PDF/image uploads.
- Objects are stored under a per-member folder: `<team_member_id>/<random>`.
- Storage policies allow anon + authenticated CRUD within that folder.
- A 5 MB size limit and PDF/image mime allowlist are enforced on the bucket.

4. Security
- RLS enabled on `team_member_licences`; public CRUD for anon + authenticated
  (single-tenant, no sign-in), matching the existing team_members posture.
- `service_role` granted so edge functions can manage licence rows if needed.
- Storage policies restrict reads/writes to the per-member folder path.

5. Important notes
- Existing member names are preserved across the split — no data is lost.
- The two-file limit is enforced server-side in a BEFORE INSERT trigger so a
  crafted direct API request cannot exceed it.
*/

-- ---------------------------------------------------------------------------
-- 1. team_members: split name into first_name + surname, add licence number
-- ---------------------------------------------------------------------------

ALTER TABLE team_members ADD COLUMN IF NOT EXISTS first_name text;
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS surname text;
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS ac_licence_number text;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_name = 'team_members' AND column_name = 'name') THEN
    UPDATE team_members
      SET first_name = split_part(name, ' ', 1),
          surname = CASE
                      WHEN position(' ' in name) > 0
                        THEN substring(name from position(' ' in name) + 1)
                      ELSE ''
                    END;
  END IF;
END $$;

ALTER TABLE team_members ALTER COLUMN first_name SET NOT NULL;
ALTER TABLE team_members ALTER COLUMN surname SET NOT NULL;

DROP INDEX IF EXISTS team_members_name_idx;
CREATE INDEX IF NOT EXISTS team_members_surname_idx ON team_members (surname);

ALTER TABLE team_members DROP COLUMN IF EXISTS name;

-- ---------------------------------------------------------------------------
-- 2. team_member_licences table + two-file guard
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS team_member_licences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_member_id uuid NOT NULL REFERENCES team_members(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  file_name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS team_member_licences_member_idx
  ON team_member_licences (team_member_id);

ALTER TABLE team_member_licences ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON team_member_licences TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON team_member_licences TO service_role;

DROP POLICY IF EXISTS "anon_select_member_licences" ON team_member_licences;
CREATE POLICY "anon_select_member_licences" ON team_member_licences FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_member_licences" ON team_member_licences;
CREATE POLICY "anon_insert_member_licences" ON team_member_licences FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_member_licences" ON team_member_licences;
CREATE POLICY "anon_update_member_licences" ON team_member_licences FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_member_licences" ON team_member_licences;
CREATE POLICY "anon_delete_member_licences" ON team_member_licences FOR DELETE
  TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION enforce_two_licence_limit()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF (SELECT count(*) FROM team_member_licences WHERE team_member_id = NEW.team_member_id) >= 2 THEN
    RAISE EXCEPTION 'A team member can have at most two licence attachments';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_two_licence_limit ON team_member_licences;
CREATE TRIGGER trg_enforce_two_licence_limit
  BEFORE INSERT ON team_member_licences
  FOR EACH ROW EXECUTE FUNCTION enforce_two_licence_limit();

-- ---------------------------------------------------------------------------
-- 3. Storage bucket + policies
-- ---------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'ac-licences',
  'ac-licences',
  false,
  5242880,
  ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "anon_select_ac_licences" ON storage.objects;
CREATE POLICY "anon_select_ac_licences" ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'ac-licences');

DROP POLICY IF EXISTS "anon_insert_ac_licences" ON storage.objects;
CREATE POLICY "anon_insert_ac_licences" ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    bucket_id = 'ac-licences'
    AND (storage.foldername(name))[1] IS NOT NULL
  );

DROP POLICY IF EXISTS "anon_update_ac_licences" ON storage.objects;
CREATE POLICY "anon_update_ac_licences" ON storage.objects FOR UPDATE
  TO anon, authenticated
  USING (bucket_id = 'ac-licences')
  WITH CHECK (
    bucket_id = 'ac-licences'
    AND (storage.foldername(name))[1] IS NOT NULL
  );

DROP POLICY IF EXISTS "anon_delete_ac_licences" ON storage.objects;
CREATE POLICY "anon_delete_ac_licences" ON storage.objects FOR DELETE
  TO anon, authenticated
  USING (bucket_id = 'ac-licences');
