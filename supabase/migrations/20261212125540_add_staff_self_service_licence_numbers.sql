/*
# Staff self-service licence numbers

1. New Functions
- `update_own_staff_licence_numbers(p_ac_licence_number text, p_uci_licence_number text)`.
  SECURITY DEFINER. Lets a signed-in staff member update ONLY the AC and UCI
  licence numbers on their own staff record, matched by their sign-in email —
  the staff counterpart of the rider self-service functions. Blank values are
  stored as NULL. All other staff fields stay admin-only.

2. Security
- EXECUTE granted to `authenticated`; revoked from `PUBLIC` and `anon`.
- The function resolves the caller from the JWT email, never from a parameter,
  and does nothing when no staff record matches.
*/

CREATE OR REPLACE FUNCTION public.update_own_staff_licence_numbers(
  p_ac_licence_number text,
  p_uci_licence_number text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_staff_id uuid;
BEGIN
  IF NOT is_app_user() THEN
    RAISE EXCEPTION 'You must be signed in to update your details.';
  END IF;

  SELECT id INTO v_staff_id
  FROM staff_members
  WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  LIMIT 1;

  IF v_staff_id IS NULL THEN
    RAISE EXCEPTION 'No staff record matches your sign-in email.';
  END IF;

  UPDATE staff_members
  SET ac_licence_number = nullif(trim(coalesce(p_ac_licence_number, '')), ''),
      uci_licence_number = nullif(trim(coalesce(p_uci_licence_number, '')), '')
  WHERE id = v_staff_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.update_own_staff_licence_numbers(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_own_staff_licence_numbers(text, text) TO authenticated;
