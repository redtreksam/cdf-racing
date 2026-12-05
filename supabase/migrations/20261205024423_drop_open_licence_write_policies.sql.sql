/*
# Remove leftover open write policies on team_member_licences

1. Security changes
- Drops the older permissive INSERT/UPDATE/DELETE policies
  (`anon_insert_member_licences`, `anon_update_member_licences`,
  `anon_delete_member_licences`) that still allowed anyone to write licence
  rows, which would have bypassed the admin-only restriction.
- The admin-only policies from the previous migration remain the only write
  path. Public SELECT is unchanged.
*/

DROP POLICY IF EXISTS "anon_insert_member_licences" ON team_member_licences;
DROP POLICY IF EXISTS "anon_update_member_licences" ON team_member_licences;
DROP POLICY IF EXISTS "anon_delete_member_licences" ON team_member_licences;
