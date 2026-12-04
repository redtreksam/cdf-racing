/*
# Add staff flights per race

1. New Tables
- `race_flights`: one row per staff flight for a race. Multiple flights are
  allowed per race.
  - `id` (uuid, primary key)
  - `race_id` (uuid, foreign key to races; flights are removed if the race is removed)
  - `flight_date` (date, not null) — date of the flight.
  - `flight_number` (text, not null) — e.g. "QF1234".
  - `departure_time` (time, not null) — scheduled departure time.
  - `departure_airport` (text, not null) — departure airport name/code.
  - `arrival_time` (time, not null) — scheduled arrival time.
  - `arrival_airport` (text, not null) — arrival airport name/code.
  - `created_at` (timestamptz) — creation timestamp.
- Index on `race_id` to support loading flights by race.

2. Security
- Enable RLS on `race_flights`.
- Grant SELECT, INSERT, UPDATE, DELETE to `anon` and `authenticated` (matching
  the existing tables), with policies:
  - Public read for all signed-in and anonymous visitors (single-tenant hub).
  - INSERT, UPDATE, and DELETE restricted to signed-in administrators via
    `is_admin()`, matching the race_details write rules.

3. Notes
- All fields are compulsory (NOT NULL). No seed data; flights are added by admins.
*/

CREATE TABLE IF NOT EXISTS race_flights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  race_id uuid NOT NULL REFERENCES races(id) ON DELETE CASCADE,
  flight_date date NOT NULL,
  flight_number text NOT NULL,
  departure_time time NOT NULL,
  departure_airport text NOT NULL,
  arrival_time time NOT NULL,
  arrival_airport text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS race_flights_race_id_idx ON race_flights (race_id);

ALTER TABLE race_flights ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON race_flights TO anon, authenticated;

DROP POLICY IF EXISTS "public_select_race_flights" ON race_flights;
CREATE POLICY "public_select_race_flights" ON race_flights FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "admins_insert_race_flights" ON race_flights;
CREATE POLICY "admins_insert_race_flights" ON race_flights FOR INSERT
  TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_update_race_flights" ON race_flights;
CREATE POLICY "admins_update_race_flights" ON race_flights FOR UPDATE
  TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_delete_race_flights" ON race_flights;
CREATE POLICY "admins_delete_race_flights" ON race_flights FOR DELETE
  TO authenticated USING (public.is_admin());
