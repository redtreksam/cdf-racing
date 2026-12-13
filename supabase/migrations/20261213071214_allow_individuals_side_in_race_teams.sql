/*
# Add Individuals side to race teams

1. Modified Tables
- `race_teams`: the `team_side` column now also accepts `individuals`, used
  for riders entered as individuals rather than part of the men's or women's
  team. Individuals use `is_reserve = false` and slots 1-2 (the existing slot
  check already limits any non-reserve row to slots 1-8, so 1-2 works without
  change).

2. Security
- No policy changes: reads stay signed-in-users-only and writes stay
  admin-only, exactly as before.
*/

ALTER TABLE race_teams DROP CONSTRAINT IF EXISTS race_teams_team_side_check;

ALTER TABLE race_teams ADD CONSTRAINT race_teams_team_side_check
CHECK (team_side IN ('men', 'women', 'individuals'));
