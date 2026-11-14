/*
# Add gender column to team members

1. Table changes — `team_members`
- Add `gender` (text, NOT NULL, default 'Male') — rider's gender, used to
  distinguish men's and women's categories in the team list.
- Backfill existing rows with 'Male' so the NOT NULL constraint succeeds.
- Add a CHECK constraint restricting values to 'Male' or 'Female'.

2. Security
- No policy changes; the existing CRUD policies already cover the new column
  via the table-level grant.

3. Important notes
- Existing rows are preserved and given a default value of 'Male'.
- The constraint ensures only 'Male' or 'Female' can be stored.
*/

ALTER TABLE team_members ADD COLUMN IF NOT EXISTS gender text NOT NULL DEFAULT 'Male';

UPDATE team_members SET gender = 'Male' WHERE gender IS NULL;

ALTER TABLE team_members DROP CONSTRAINT IF EXISTS team_members_gender_check;
ALTER TABLE team_members ADD CONSTRAINT team_members_gender_check
  CHECK (gender IN ('Male', 'Female'));
