/*
# Add PSL column to team members

1. Table changes — `team_members`
- Add `psl` (boolean, NOT NULL, default false) — marks whether a rider holds a
  PSL (Paid/Sponsored Licence or similar program flag). Defaults to false so
  existing and new rows start unchecked.

2. Security
- No policy changes needed; the existing column-level table grant already covers
  the new column because team_members was granted at table level to
  anon + authenticated.

3. Important notes
- Non-destructive: only adds a column, no data is lost.
- Existing rows are backfilled to false by the column default.
*/

ALTER TABLE team_members ADD COLUMN IF NOT EXISTS psl boolean NOT NULL DEFAULT false;
