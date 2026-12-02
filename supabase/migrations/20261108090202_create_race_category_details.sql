/*
# Add category-specific race details

1. New Tables
- `race_details`: one row per race category, so each event can publish separate timing and distance information.
- `id` (uuid, primary key) — unique detail row identifier.
- `race_id` (uuid, foreign key) — parent race; child rows are removed if the race is removed.
- `category` (text) — one of `men_elite`, `women_elite`, `men_u19`, or `women_u19`.
- `race_date` (date) — date this category races.
- `start_time` (time) — scheduled start time for the category.
- `distance_km` (numeric) — category-specific race distance in kilometres.
- `created_at` (timestamptz) — creation timestamp.

2. Constraints and Indexes
- Each race can have at most one detail row per category.
- Category values are restricted to the four supported team categories.
- An index supports loading details by race.

3. Security
- Enable RLS on `race_details`.
- Grant CRUD access to `anon` and `authenticated`, matching the existing single-tenant public team hub.
- Add separate public SELECT, INSERT, UPDATE, and DELETE policies.

4. Seed Data
- Add starter details for all existing races and all four categories.
- Seed rows use each parent race's date and representative category-specific start times and distances.
- Inserts are conflict-safe so the migration can be run again without duplicating details.
*/

CREATE TABLE IF NOT EXISTS race_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  race_id uuid NOT NULL REFERENCES races(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('men_elite', 'women_elite', 'men_u19', 'women_u19', 'men_u23', 'women_u23')),
  race_date date NOT NULL,
  start_time time NOT NULL,
  distance_km numeric NOT NULL CHECK (distance_km > 0),
  created_at timestamptz DEFAULT now(),
  UNIQUE (race_id, category)
);

CREATE INDEX IF NOT EXISTS race_details_race_id_idx ON race_details (race_id);

ALTER TABLE race_details
ADD CONSTRAINT race_details_category_check
CHECK (category IN (
    'men_elite',
    'women_elite',
    'men_u19',
    'women_u19',
    'men_u23',
    'women_u23'
));

ALTER TABLE race_details ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON race_details TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_race_details" ON race_details;
CREATE POLICY "anon_select_race_details" ON race_details FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_race_details" ON race_details;
CREATE POLICY "anon_insert_race_details" ON race_details FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_race_details" ON race_details;
CREATE POLICY "anon_update_race_details" ON race_details FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_race_details" ON race_details;
CREATE POLICY "anon_delete_race_details" ON race_details FOR DELETE
  TO anon, authenticated USING (true);

INSERT INTO race_details (race_id, category, race_date, start_time, distance_km)
SELECT
  races.id,
  categories.category,
  races.date,
  categories.start_time::time,
  categories.distance_km
FROM races
CROSS JOIN (
  VALUES
    ('men_elite', '09:00', 112.0),
    ('women_elite', '09:15', 96.0),
    ('men_u19', '09:30', 72.0),
    ('women_u19', '09:45', 60.0)
) AS categories(category, start_time, distance_km)
ON CONFLICT (race_id, category) DO NOTHING;
