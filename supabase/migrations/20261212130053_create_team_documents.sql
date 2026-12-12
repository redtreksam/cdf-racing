/*
# Team documents library

1. New Tables
- `team_documents`: one row per uploaded team document (policies, guides, etc.).
  - `id` (uuid, primary key)
  - `title` (text, not null, name shown in the list)
  - `category` (text, not null, default 'general': general | policy | guide)
  - `storage_path` (text, not null, path inside the private `team-documents` bucket)
  - `file_name` (text, not null, original file name)
  - `uploaded_by` (text, email of the admin who uploaded it, from the session)
  - `created_at` (timestamp)

2. New Storage Bucket
- `team-documents`: private bucket (created if missing). Files are served only
  through short-lived signed URLs.

3. Security
- RLS enabled on `team_documents`.
- SELECT for signed-in app users (`is_app_user()`), same gate as every table.
- INSERT / UPDATE / DELETE restricted to admins (`is_admin()`).
- Full CRUD granted to `authenticated`; RLS decides which rows.
- Storage policies on the new bucket: signed-in app users may download
  (SELECT); only admins may upload (INSERT), replace (UPDATE) or delete.
*/

-- 1. Documents table
CREATE TABLE IF NOT EXISTS team_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  storage_path text NOT NULL,
  file_name text NOT NULL,
  uploaded_by text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE team_documents ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON team_documents TO authenticated;

DROP POLICY IF EXISTS "authenticated_select_team_documents" ON team_documents;
CREATE POLICY "authenticated_select_team_documents"
ON team_documents FOR SELECT
TO authenticated
USING (is_app_user());

DROP POLICY IF EXISTS "admins_insert_team_documents" ON team_documents;
CREATE POLICY "admins_insert_team_documents"
ON team_documents FOR INSERT
TO authenticated
WITH CHECK (is_admin());

DROP POLICY IF EXISTS "admins_update_team_documents" ON team_documents;
CREATE POLICY "admins_update_team_documents"
ON team_documents FOR UPDATE
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

DROP POLICY IF EXISTS "admins_delete_team_documents" ON team_documents;
CREATE POLICY "admins_delete_team_documents"
ON team_documents FOR DELETE
TO authenticated
USING (is_admin());

-- 2. Private storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('team-documents', 'team-documents', false)
ON CONFLICT (id) DO NOTHING;

-- 3. Storage policies
DROP POLICY IF EXISTS "app_users_select_team_documents" ON storage.objects;
CREATE POLICY "app_users_select_team_documents"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'team-documents' AND is_app_user());

DROP POLICY IF EXISTS "admins_insert_team_documents" ON storage.objects;
CREATE POLICY "admins_insert_team_documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'team-documents' AND is_admin());

DROP POLICY IF EXISTS "admins_update_team_documents" ON storage.objects;
CREATE POLICY "admins_update_team_documents"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'team-documents' AND is_admin())
WITH CHECK (bucket_id = 'team-documents' AND is_admin());

DROP POLICY IF EXISTS "admins_delete_team_documents" ON storage.objects;
CREATE POLICY "admins_delete_team_documents"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'team-documents' AND is_admin());
