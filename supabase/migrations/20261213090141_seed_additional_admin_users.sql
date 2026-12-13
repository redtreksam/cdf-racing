/*
# Add three additional administrators

1. Purpose
- Promote three existing app accounts to administrators by adding their email
  addresses to the `admin_users` allowlist. `is_admin()` checks this table, so a
  row here is what unlocks admin-only features (race editing, Users tab,
  document uploads, team selection, accommodation editor, etc.).

2. Modified Tables
- `admin_users`: inserts up to three rows (idempotent — re-running adds
  nothing new). Emails are stored lowercase to match the `lower(email)`
  comparisons used by `is_admin()` and the manage-users edge function.
  - bh@exerciseinstitute.com.au
  - ha@exerciseinstitute.com.au
  - coordinator@cyclingdevelopment.org.au

3. Security
- No policy, grant, or function changes. `admin_users` remains locked down:
  each authenticated user can still only read their own admin row, and only
  the service role (used by the manage-users edge function) can write.
  Granting/revokeing admin stays a server-side operation.

4. Important Notes
- The accounts must already exist in auth (created via the Users tab). If an
  email here has no account yet, the row is harmless — admin rights only
  apply once that person can sign in.
*/

INSERT INTO admin_users (email)
VALUES
  ('bh@exerciseinstitute.com.au'),
  ('ha@exerciseinstitute.com.au'),
  ('coordinator@cyclingdevelopment.org.au')
ON CONFLICT (email) DO NOTHING;