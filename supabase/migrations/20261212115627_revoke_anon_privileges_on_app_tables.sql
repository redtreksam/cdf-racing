/*
# Remove data API privileges held by signed-out visitors

1. Why
   The `anon` role held SELECT, INSERT, UPDATE and DELETE on all nine
   application tables. Row level security denied every request because no policy
   targets `anon`, but the privileges left no second barrier if a policy were
   ever widened. The app requires sign-in before any query, so nothing depends
   on them.

2. Security changes
   - Revoke ALL privileges on races, race_details, race_flights, accommodations,
     documents, team_members, team_member_licences, staff_members and
     admin_users from `anon`.
   - `authenticated` privileges are untouched, so the signed-in app is unchanged.
*/

REVOKE ALL ON races FROM anon;
REVOKE ALL ON race_details FROM anon;
REVOKE ALL ON race_flights FROM anon;
REVOKE ALL ON accommodations FROM anon;
REVOKE ALL ON documents FROM anon;
REVOKE ALL ON team_members FROM anon;
REVOKE ALL ON team_member_licences FROM anon;
REVOKE ALL ON staff_members FROM anon;
REVOKE ALL ON admin_users FROM anon;
