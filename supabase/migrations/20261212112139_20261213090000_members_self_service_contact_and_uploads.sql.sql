/*
# Let team members update their own contact details and upload licence files

1. Purpose
- Signed-in team members (riders) can update the phone number and email on their
  OWN roster record, and upload licence attachments to their own record.
- They still cannot change anyone else's record, their name, age category,
  gender, licence number, or PSL flag. Admins keep full control as before.

2. How "own record" is identified
- A rider's sign-in email is matched against the roster record's email
  (same email-based model already used for admins via `admin_users`).

3. New function
- `update_own_contact_details(p_contact_number text, p_email text)`:
  SECURITY DEFINER; finds the caller's own roster row by sign-in email and
  updates ONLY contact_number and email. Validates that both values are
  present and the email looks valid. Raises a clear error if no roster row
  matches the caller's sign-in email.
- EXECUTE revoked from PUBLIC/anon, granted to authenticated only.
- Direct table UPDATE policies for members are intentionally NOT added, so
  members can never write other columns (row policies cannot restrict columns;
  the function is the only path for self-service edits).

4. Modified policies: team_member_licences
- New INSERT policy `members_insert_own_licences`: an authenticated user may
  add a licence row only if the parent team_members record is their own
  (matched by sign-in email). Admins keep the existing full-access policies.

5. Modified policies: storage (ac-licences bucket)
- The previous policies allowed ANY visitor (even signed-out) to read, upload,
  overwrite, and delete ANY file in the bucket. Replaced with:
  - SELECT: any signed-in user can read (needed for signed download links).
  - INSERT: signed-in users may upload only into the folder of their own roster
    record (path prefix = roster record id), admins may upload anywhere.
  - UPDATE / DELETE: admins only.
- This closes a serious gap: uploads and deletes were open to the anonymous
  internet.

6. Important notes
- Admin policies and grants on team_members / team_member_licences unchanged.
- No columns or tables were added or removed.
- Members who change their own email should use the email they sign in with;
  the self-service match relies on it.
*/

CREATE OR REPLACE FUNCTION update_own_contact_details(p_contact_number text, p_email text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_member_id uuid;
BEGIN
  IF p_contact_number IS NULL OR trim(p_contact_number) = '' THEN
    RAISE EXCEPTION 'Contact number is required.';
  END IF;
  IF p_email IS NULL OR position('@' in trim(p_email)) < 2 THEN
    RAISE EXCEPTION 'A valid email is required.';
  END IF;

  UPDATE team_members
  SET contact_number = trim(p_contact_number),
      email = trim(p_email)
  WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  RETURNING id INTO v_member_id;

  IF v_member_id IS NULL THEN
    RAISE EXCEPTION 'No team record matches your sign-in email.';
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION update_own_contact_details(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION update_own_contact_details(text, text) TO authenticated;

DROP POLICY IF EXISTS "members_insert_own_licences" ON team_member_licences;
CREATE POLICY "members_insert_own_licences"
ON team_member_licences FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM team_members
    WHERE team_members.id = team_member_licences.team_member_id
      AND lower(team_members.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
);

-- Storage: replace fully open bucket policies with scoped ones.
DROP POLICY IF EXISTS "anon_select_ac_licences" ON storage.objects;
DROP POLICY IF EXISTS "anon_insert_ac_licences" ON storage.objects;
DROP POLICY IF EXISTS "anon_update_ac_licences" ON storage.objects;
DROP POLICY IF EXISTS "anon_delete_ac_licences" ON storage.objects;

CREATE POLICY "authenticated_select_ac_licences"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'ac-licences');

CREATE POLICY "members_insert_own_folder_ac_licences"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'ac-licences'
  AND (
    is_admin()
    OR (storage.foldername(name))[1] IN (
      SELECT tm.id::text FROM team_members tm
      WHERE lower(tm.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  )
);

CREATE POLICY "admins_update_ac_licences"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'ac-licences' AND is_admin())
WITH CHECK (bucket_id = 'ac-licences' AND is_admin());

CREATE POLICY "admins_delete_ac_licences"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'ac-licences' AND is_admin());
