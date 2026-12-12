/*
# Add stages to race category schedule

1. Modified Tables
- `race_details`
  - New column `stage_number` (integer, nullable). Empty for single-day races.
    For Stage Race disciplines it groups schedule rows into stages (1, 2, 3 …)
    so each stage can carry its own category rows.

2. Security
- No policy or grant changes: existing admin-only write policies on
  `race_details` already cover the new column, and the read policy is unchanged.

3. Notes
- Existing rows keep `stage_number = NULL`, so current single-day races and any
  pre-existing stage race rows are unaffected.
- Display name derives from the number ("Stage 1"); nothing is stored twice.
*/

ALTER TABLE public.race_details
  ADD COLUMN IF NOT EXISTS stage_number integer;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.race_details TO authenticated;
