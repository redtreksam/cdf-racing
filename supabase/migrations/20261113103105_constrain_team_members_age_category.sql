/*
# Constrain age category to U19, U23, or Elite

1. Table changes — `team_members`
- Normalize any existing age_category values outside the allowed set to the
  nearest valid option before adding the constraint. Currently "U26" maps to
  "Elite" (riders 23+ fall into Elite).
- Add a CHECK constraint restricting `age_category` to exactly one of
  'U19', 'U23', or 'Elite'. Only one value is allowed per rider.

2. Security
- No policy or grant changes; the existing table-level grants cover the column.

3. Important notes
- Non-destructive: no columns are dropped or renamed; existing rows are preserved
  and only the out-of-range value is corrected to a valid option.
*/

UPDATE team_members
  SET age_category = 'Elite'
  WHERE age_category NOT IN ('U19', 'U23', 'Elite');

ALTER TABLE team_members
  DROP CONSTRAINT IF EXISTS team_members_age_category_check;

ALTER TABLE team_members
  ADD CONSTRAINT team_members_age_category_check
  CHECK (age_category IN ('U19', 'U23', 'Elite'));
