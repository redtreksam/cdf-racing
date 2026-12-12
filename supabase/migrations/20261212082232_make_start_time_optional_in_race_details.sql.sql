/*
# Make start time optional in race details

1. Modified Tables
- `race_details`: the `start_time` column changed from NOT NULL to nullable. Existing
  start times are kept; new category rows may now omit a start time.

2. Security
- No changes. Row level security, policies, and grants on `race_details` are unchanged.

3. Notes
- The admin editor will now allow saving a category schedule row without a start time.
- Public schedule tables display a dash (`–`) when a category has no start time, matching
  how missing distance and elevation values are shown.
*/

ALTER TABLE race_details ALTER COLUMN start_time DROP NOT NULL;
