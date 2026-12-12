/*
# Pin the lookup path of the licence limit trigger

1. Why
   `enforce_two_licence_limit()` ran without a fixed `search_path`, so a caller
   who changes their session search path could make the two-file check read a
   different relation and bypass the limit.

2. Modified functions
   - `public.enforce_two_licence_limit()` now sets `search_path = public`.
     Behaviour is otherwise identical.
*/

CREATE OR REPLACE FUNCTION public.enforce_two_licence_limit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF (SELECT count(*) FROM team_member_licences WHERE team_member_id = NEW.team_member_id) >= 2 THEN
    RAISE EXCEPTION 'A team member can have at most two licence attachments';
  END IF;
  RETURN NEW;
END;
$$;
