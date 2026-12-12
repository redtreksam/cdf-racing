/*
# Extend rider self-service to include the UCI licence number

1. Modified Functions
- `update_own_contact_details` (both overloads)
  - The 3-arg overload gains an optional `p_uci_licence_number` parameter and
    stores it (empty string becomes NULL) alongside contact number, email, and
    AC licence number.
  - The 2-arg overload keeps its signature and now leaves the UCI licence
    number untouched.
  - Both keep every existing guard: caller must be a real signed-in user
    (email session, not anonymous), the rider record is resolved from the
    session email, and the new email must not belong to another team record.

2. Security
- Unchanged grants: authenticated keeps EXECUTE; anon/PUBLIC remain revoked.
- The UCI number is only writable through this caller-scoped function or by
  administrators, matching the AC licence number's treatment.
*/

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

CREATE OR REPLACE FUNCTION public.update_own_contact_details(
  p_contact_number text,
  p_email text,
  p_ac_licence_number text,
  p_uci_licence_number text DEFAULT NULL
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
ac_licence_number = nullif(trim(coalesce(p_ac_licence_number, '')), ''),
uci_licence_number = nullif(trim(coalesce(p_uci_licence_number, '')), '')
WHERE id = v_member_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.update_own_contact_details(text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.update_own_contact_details(text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_own_contact_details(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_own_contact_details(text, text, text, text) TO authenticated;
