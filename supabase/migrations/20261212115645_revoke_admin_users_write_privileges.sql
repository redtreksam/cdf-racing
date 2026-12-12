/*
# Remove write privileges on the administrator list

1. Why
   The `authenticated` role held INSERT, UPDATE and DELETE on `admin_users`.
   Row level security denied those writes because the table has only a SELECT
   policy, but the privileges left a single missing policy between a normal
   account and administrator rights.

2. Security changes
   - Revoke INSERT, UPDATE and DELETE on `admin_users` from `authenticated`.
   - SELECT stays, so the existing "read my own admin row" policy and the
     `is_admin()` / `claim_admin()` checks keep working.
   - Administrator membership continues to be managed with the service role.
*/

REVOKE INSERT, UPDATE, DELETE ON admin_users FROM authenticated;
