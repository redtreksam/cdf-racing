/*
# Require licence rows to point at the rider's own storage folder

1. Why
   The rider self-upload policy checked only that the licence row belonged to the
   rider's own record; the `storage_path` value came straight from the request,
   so a rider could register a row pointing at another rider's file.

2. Security changes
   - `members_insert_own_licences` now additionally requires the first path
     segment of `storage_path` to equal the row's `team_member_id`, matching the
     `<team_member_id>/<uuid>.<ext>` layout the app already uploads to.
   - Anonymous sessions are excluded via `is_app_user()`.
   - Administrator insert/update/delete policies are unchanged.
*/

DROP POLICY IF EXISTS "members_insert_own_licences" ON team_member_licences;

CREATE POLICY "members_insert_own_licences" ON team_member_licences FOR INSERT
TO authenticated
WITH CHECK (
  is_app_user()
  AND split_part(storage_path, '/', 1) = team_member_id::text
  AND EXISTS (
    SELECT 1 FROM team_members
    WHERE team_members.id = team_member_licences.team_member_id
      AND lower(team_members.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
);
