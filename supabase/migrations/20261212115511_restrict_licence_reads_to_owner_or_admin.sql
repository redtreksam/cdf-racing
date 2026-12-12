/*
# Restrict licence file downloads to the owning rider or an administrator

1. Why
   The storage read policy allowed any session with the `authenticated` role to
   read every object in the `ac-licences` bucket, so one rider could download
   another rider's licence document (and an anonymous session could read all of
   them).

2. Security changes
   - `authenticated_select_ac_licences` is replaced: a caller may read an object
     only when the first folder of its path is one of their own team member ids
     (matched on the session email), or when the caller is an administrator.
     Anonymous sessions are excluded via `is_app_user()`.
   - Upload, update and delete policies are unchanged.

3. Notes
   1. Uploads already write to `<team_member_id>/<uuid>.<ext>`, so riders keep
      access to their own files and administrators keep access to all files.
*/

DROP POLICY IF EXISTS "authenticated_select_ac_licences" ON storage.objects;

CREATE POLICY "members_select_own_ac_licences" ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'ac-licences'
  AND public.is_app_user()
  AND (
    public.is_admin()
    OR (storage.foldername(name))[1] IN (
      SELECT tm.id::text
      FROM public.team_members tm
      WHERE lower(tm.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  )
);
