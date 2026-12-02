/*
# Restrict race_details writes to admins and add an admin allowlist

1. New Tables
- `admin_users`: allowlist of administrator emails. One row per admin.
  The first authenticated user to call `claim_admin()` (right after the very
  first sign-in) becomes the initial admin; afterwards only existing admins
  can write race details.

2. New Functions
- `is_admin()` (security definer): true when the signed-in user's email is on
  the admin allowlist. Used by row level security policies.
- `claim_admin()` (security definer): claims the admin slot for the caller if
  the allowlist is still empty; otherwise simply reports whether the caller
  is already an admin.

3. Modified Tables
- `race_details`: INSERT, UPDATE, and DELETE are no longer open to everyone.
  They now require a signed-in admin. Public SELECT is unchanged, so all
  visitors can still view the category schedule.

4. Security
- RLS enabled on `admin_users`; each authenticated user can only see their
  own allowlist row.
- New admin-only INSERT/UPDATE/DELETE policies on `race_details`
  (separate policies per verb, scoped `TO authenticated`).
*/

CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON admin_users TO authenticated;

DROP POLICY IF EXISTS "admins_read_own_admin_row" ON admin_users;
CREATE POLICY "admins_read_own_admin_row" ON admin_users FOR SELECT
  TO authenticated
  USING (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM admin_users
    WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.claim_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_email text;
BEGIN
  caller_email := lower(coalesce(auth.jwt() ->> 'email', ''));
  IF caller_email = '' THEN
    RETURN false;
  END IF;
  IF (SELECT count(*) FROM admin_users) = 0 THEN
    INSERT INTO admin_users (email) VALUES (caller_email)
    ON CONFLICT (email) DO NOTHING;
  END IF;
  RETURN EXISTS (SELECT 1 FROM admin_users WHERE lower(email) = caller_email);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_admin() TO authenticated;

DROP POLICY IF EXISTS "anon_insert_race_details" ON race_details;
DROP POLICY IF EXISTS "anon_update_race_details" ON race_details;
DROP POLICY IF EXISTS "anon_delete_race_details" ON race_details;

DROP POLICY IF EXISTS "admins_insert_race_details" ON race_details;
CREATE POLICY "admins_insert_race_details" ON race_details FOR INSERT
  TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_update_race_details" ON race_details;
CREATE POLICY "admins_update_race_details" ON race_details FOR UPDATE
  TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_delete_race_details" ON race_details;
CREATE POLICY "admins_delete_race_details" ON race_details FOR DELETE
  TO authenticated USING (public.is_admin());
