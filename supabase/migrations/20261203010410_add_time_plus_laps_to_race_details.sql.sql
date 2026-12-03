/*
# Add time + laps option to race_details and make distance optional

1. Modified Tables
- `race_details`:
  - New optional `time_minutes` (numeric, > 0) — race duration in minutes for
    criterium races.
  - New optional `laps` (numeric, >= 0) — extra laps after the time expires.
    Displayed together as "60 + 1" (minutes + laps).
  - `distance_km` is now optional: a category row has either a distance OR a
    time + laps value, never both. Enforced by a new check constraint.
  - `laps` can only be set together with `time_minutes`.

2. New Functions
- `enforce_timelaps_criterium()` trigger: time + laps values can only be
  entered when the parent race's discipline is exactly "Criterium".

3. Security
- No changes: row level security, policies, and grants are untouched. The new
  columns are covered by the existing table-level grants.

4. Notes
- Existing rows all have distances and remain valid.
- The `races` table's `distance_km` is already optional, so no change was
  needed there for the either/or rule.
*/

ALTER TABLE race_details
  ADD COLUMN IF NOT EXISTS time_minutes numeric CHECK (time_minutes > 0);

ALTER TABLE race_details
  ADD COLUMN IF NOT EXISTS laps numeric CHECK (laps >= 0);

ALTER TABLE race_details
  ALTER COLUMN distance_km DROP NOT NULL;

ALTER TABLE race_details
  DROP CONSTRAINT IF EXISTS race_details_distance_xor_timelaps;

ALTER TABLE race_details
  ADD CONSTRAINT race_details_distance_xor_timelaps
  CHECK (
    (distance_km IS NOT NULL AND time_minutes IS NULL)
    OR (distance_km IS NULL AND time_minutes IS NOT NULL)
  ),
  ADD CONSTRAINT race_details_laps_requires_time
  CHECK (laps IS NULL OR time_minutes IS NOT NULL);

CREATE OR REPLACE FUNCTION public.enforce_timelaps_criterium()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  parent_discipline text;
BEGIN
  IF NEW.time_minutes IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT discipline INTO parent_discipline FROM races WHERE id = NEW.race_id;
  IF parent_discipline IS DISTINCT FROM 'Criterium' THEN
    RAISE EXCEPTION 'Time + laps can only be used for Criterium races';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS race_details_timelaps_criterium_trigger ON race_details;

CREATE TRIGGER race_details_timelaps_criterium_trigger
BEFORE INSERT OR UPDATE ON race_details
FOR EACH ROW EXECUTE FUNCTION public.enforce_timelaps_criterium();
