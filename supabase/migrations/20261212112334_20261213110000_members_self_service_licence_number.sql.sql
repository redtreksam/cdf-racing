/*
# Let team members also set their own AC licence number

1. Purpose
- Extends the rider self-service function so a signed-in rider can also set or
  clear the AC licence number on their OWN roster record, alongside the phone
  number and email they can already edit.
- Admins keep full control of all fields, including the PSL toggle.

2. Modified function
- `update_own_contact_details(p_contact_number text, p_email text, p_ac_licence_number text)`:
  same behaviour as before plus the licence number. Passing an empty value
  clears the licence number. Still updates ONLY contact_number, email, and
  ac_licence_number on the caller's own row (matched by sign-in email).

3. Security
- EXECUTE remains revoked from PUBLIC/anon and granted to authenticated only.
- No table, column, or policy changes.
*/

CREATE OR REPLACE FUNCTION update_own_contact_details(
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
BEGIN
  IF p_contact_number IS NULL OR trim(p_contact_number) = '' THEN
    RAISE EXCEPTION 'Contact number is required.';
  END IF;
  IF p_email IS NULL OR position('@' in trim(p_email)) < 2 THEN
    RAISE EXCEPTION 'A valid email is required.';
  END IF;

  UPDATE team_members
  SET contact_number = trim(p_contact_number),
      email = trim(p_email),
      ac_licence_number = nullif(trim(coalesce(p_ac_licence_number, '')), '')
  WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  RETURNING id INTO v_member_id;

  IF v_member_id IS NULL THEN
    RAISE EXCEPTION 'No team record matches your sign-in email.';
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION update_own_contact_details(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION update_own_contact_details(text, text, text) TO authenticated;
