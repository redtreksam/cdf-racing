/*
# Keep rider emails unique and guard rider self-service updates

1. Why
   Nothing stopped a rider from changing their own contact email to another
   rider's address. Because roster records are matched to sign-in accounts by
   email, a duplicate address let one rider's record overlap another's,
   including the folder their licence uploads are allowed to write to.

2. New indexes
   - `team_members_email_lower_key` - unique on `lower(trim(email))` so two
     roster records can never differ only by case or spacing. All existing rows
     are already distinct, so nothing is rejected retroactively.

3. Modified functions
   - `public.update_own_contact_details(text, text)` and
     `public.update_own_contact_details(text, text, text)` now:
     a. require a real (non-anonymous) signed-in session,
     b. reject an email already used by a different roster record with a
        user-safe message,
     c. update exactly the caller's own record, as before.

4. Notes
   1. Riders can still change their own phone, email and AC licence number.
   2. Name, age category, gender and PSL remain administrator-only.
*/

CREATE UNIQUE INDEX IF NOT EXISTS team_members_email_lower_key
  ON team_members (lower(trim(email)));

CREATE OR REPLACE FUNCTION public.update_own_contact_details(
  p_contact_number text,
  p_email text,
  p_ac_licence_number text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_member_id uuid;
  v_new_email text;
BEGIN
  IF NOT is_app_user() THEN
    RAISE EXCEPTION 'You must be signed in to update your details.';
  END IF;

  IF p_contact_number IS NULL OR trim(p_contact_number) = '' THEN
    RAISE EXCEPTION 'Contact number is required.';
  END IF;

  IF p_email IS NULL OR position('@' in trim(p_email)) < 2 THEN
    RAISE EXCEPTION 'A valid email is required.';
  END IF;

  v_new_email := trim(p_email);

  SELECT id INTO v_member_id
  FROM team_members
  WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  LIMIT 1;

  IF v_member_id IS NULL THEN
    RAISE EXCEPTION 'No team record matches your sign-in email.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM team_members
    WHERE lower(trim(email)) = lower(v_new_email)
      AND id <> v_member_id
  ) THEN
    RAISE EXCEPTION 'That email address is already used by another team record.';
  END IF;

  UPDATE team_members
  SET contact_number = trim(p_contact_number),
      email = v_new_email,
      ac_licence_number = nullif(trim(coalesce(p_ac_licence_number, '')), '')
  WHERE id = v_member_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_own_contact_details(
  p_contact_number text,
  p_email text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_member_id uuid;
  v_new_email text;
BEGIN
  IF NOT is_app_user() THEN
    RAISE EXCEPTION 'You must be signed in to update your details.';
  END IF;

  IF p_contact_number IS NULL OR trim(p_contact_number) = '' THEN
    RAISE EXCEPTION 'Contact number is required.';
  END IF;

  IF p_email IS NULL OR position('@' in trim(p_email)) < 2 THEN
    RAISE EXCEPTION 'A valid email is required.';
  END IF;

  v_new_email := trim(p_email);

  SELECT id INTO v_member_id
  FROM team_members
  WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  LIMIT 1;

  IF v_member_id IS NULL THEN
    RAISE EXCEPTION 'No team record matches your sign-in email.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM team_members
    WHERE lower(trim(email)) = lower(v_new_email)
      AND id <> v_member_id
  ) THEN
    RAISE EXCEPTION 'That email address is already used by another team record.';
  END IF;

  UPDATE team_members
  SET contact_number = trim(p_contact_number),
      email = v_new_email
  WHERE id = v_member_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.update_own_contact_details(text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.update_own_contact_details(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_own_contact_details(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_own_contact_details(text, text, text) TO authenticated;
