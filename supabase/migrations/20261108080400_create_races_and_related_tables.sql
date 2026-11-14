/*
# Cycling Team Race Hub — schema + seed data

1. New Tables
- `races`: the team's races for the season
  - id (uuid, pk)
  - name (text, not null) — race name
  - date (date, not null) — race date
  - end_date (date, nullable) — for multi-day events
  - location (text, not null) — town / region
  - discipline (text, not null) — e.g. Road, Criterium, Time Trial, Cyclocross, Gravel
  - status (text, not null default 'upcoming') — upcoming / live / completed
  - description (text, nullable) — short overview
  - course_map_url (text, nullable) — URL to a course map image or external map
  - course_map_embed (text, nullable) — embeddable map URL (e.g. Google Maps embed, RideWithGPS)
  - distance_km (numeric, nullable) — total distance
  - elevation_m (integer, nullable) — total elevation gain
  - created_at (timestamptz)
- `accommodations`: where the team stays for each race
  - id (uuid, pk)
  - race_id (uuid, fk -> races, cascade delete)
  - name (text, not null) — hotel / lodging name
  - address (text, nullable)
  - check_in (date, nullable)
  - check_out (date, nullable)
  - phone (text, nullable)
  - booking_ref (text, nullable) — reservation reference
  - notes (text, nullable)
  - created_at (timestamptz)
- `documents`: links to documents (race regs, start lists, results, travel plans)
  - id (uuid, pk)
  - race_id (uuid, fk -> races, cascade delete)
  - title (text, not null)
  - url (text, not null) — external document link
  - category (text, not null default 'general') — general / regulations / start-list / results / travel / nutrition
  - created_at (timestamptz)

2. Security
- Single-tenant public app (no sign-in). Enable RLS on all tables.
- Grant CRUD to anon + authenticated so the anon-key frontend can read and manage data.
- Policies use USING (true) / WITH CHECK (true) because the data is intentionally shared/public across the team.

3. Seed Data
- Inserts several sample races across the season with accommodations and documents so the app is populated on first load. Uses explicit uuids referenced by child tables via foreign key.
*/

CREATE TABLE IF NOT EXISTS races (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  date date NOT NULL,
  end_date date,
  location text NOT NULL,
  discipline text NOT NULL,
  status text NOT NULL DEFAULT 'upcoming',
  description text,
  course_map_url text,
  course_map_embed text,
  distance_km numeric,
  elevation_m integer,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE races ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON races TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_races" ON races;
CREATE POLICY "anon_select_races" ON races FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_races" ON races;
CREATE POLICY "anon_insert_races" ON races FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_races" ON races;
CREATE POLICY "anon_update_races" ON races FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_races" ON races;
CREATE POLICY "anon_delete_races" ON races FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS accommodations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  race_id uuid NOT NULL REFERENCES races(id) ON DELETE CASCADE,
  name text NOT NULL,
  address text,
  check_in date,
  check_out date,
  phone text,
  booking_ref text,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE accommodations ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON accommodations TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_accommodations" ON accommodations;
CREATE POLICY "anon_select_accommodations" ON accommodations FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_accommodations" ON accommodations;
CREATE POLICY "anon_insert_accommodations" ON accommodations FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_accommodations" ON accommodations;
CREATE POLICY "anon_update_accommodations" ON accommodations FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_accommodations" ON accommodations;
CREATE POLICY "anon_delete_accommodations" ON accommodations FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  race_id uuid NOT NULL REFERENCES races(id) ON DELETE CASCADE,
  title text NOT NULL,
  url text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON documents TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_documents" ON documents;
CREATE POLICY "anon_select_documents" ON documents FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_documents" ON documents;
CREATE POLICY "anon_insert_documents" ON documents FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_documents" ON documents;
CREATE POLICY "anon_update_documents" ON documents FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_documents" ON documents;
CREATE POLICY "anon_delete_documents" ON documents FOR DELETE
  TO anon, authenticated USING (true);

-- Seed: races (explicit ids so child rows can reference them)
INSERT INTO races (id, name, date, end_date, location, discipline, status, description, course_map_url, course_map_embed, distance_km, elevation_m)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Spring Classic — Hilltop Circuit', '2026-03-14', NULL, 'Hilltop, OR', 'Road', 'upcoming', 'A punchy circuit with three climbs per lap. Expect selective racing in the final laps.', 'https://ridewithgps.com/routes/sample', 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d10000!2d-122.5!3d45.5!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNDXCsDMwJzAuMCJN!5e0!3m2!1sen!2sus!4v1000', 112.0, 1850),
  ('22222222-2222-2222-2222-222222222222', 'Riverside Criterium', '2026-04-05', NULL, 'Riverside, CA', 'Criterium', 'upcoming', 'Fast, flat, four-corner crit through downtown Riverside. Prime sprints every 5 laps.', NULL, 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d10000!2d-117.4!3d33.9!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMzPCsDU0JzAuMCJN!5e0!3m2!1sen!2sus!4v1000', 40.0, 120),
  ('33333333-3333-3333-3333-333333333333', 'Coastal Stage Race', '2026-05-16', '2026-05-18', 'Newport, OR', 'Road', 'upcoming', 'Three days of racing along the Oregon coast — a TT, a road stage, and a hilltop finish.', 'https://ridewithgps.com/routes/sample2', 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d10000!2d-124.1!3d44.6!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNDDCsDM2JzAuMCJN!5e0!3m2!1sen!2sus!4v1000', 285.0, 4200),
  ('44444444-4444-4444-4444-444444444444', 'Valley Time Trial', '2026-06-07', NULL, 'Willamette Valley, OR', 'Time Trial', 'upcoming', 'Flat and fast out-and-back along the river. Pure power course.', NULL, 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d10000!2d-123.1!3d44.9!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNDDCsDU0JzAuMCJN!5e0!3m2!1sen!2sus!4v1000', 20.0, 60),
  ('55555555-5555-5555-5555-555555555555', 'Autumn Gravel Grinder', '2026-09-19', NULL, 'Mount Hood, OR', 'Gravel', 'upcoming', 'Mixed gravel and fire roads beneath Mount Hood. Bring your climbing legs.', 'https://ridewithgps.com/routes/sample3', 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d10000!2d-121.7!3d45.3!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNDXCsDE4JzAuMCJN!5e0!3m2!1sen!2sus!4v1000', 95.0, 1600),
  ('66666666-6666-6666-6666-666666666666', 'Winter Cyclocross Series R1', '2026-11-08', NULL, 'Portland, OR', 'Cyclocross', 'upcoming', 'Round one of the local cross series — muddy, technical, and fast.', NULL, 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d10000!2d-122.6!3d45.5!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNDXCsDMwJzAuMCJN!5e0!3m2!1sen!2sus!4v1000', 8.0, 200)
ON CONFLICT (id) DO NOTHING;

-- Seed: accommodations
INSERT INTO accommodations (race_id, name, address, check_in, check_out, phone, booking_ref, notes)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Hilltop Lodge', '12 Summit Ave, Hilltop, OR', '2026-03-13', '2026-03-14', '+1-555-201-8842', 'HT-77321', 'Breakfast included. Bike storage in the back room.'),
  ('33333333-3333-3333-3333-333333333333', 'Newport Coast Inn', '88 Bay St, Newport, OR', '2026-05-15', '2026-05-18', '+1-555-440-1190', 'NC-22188', 'Three-night block reserved. Team dinner Sat night.'),
  ('33333333-3333-3333-3333-333333333333', 'Stage 2 Transition Hotel', '5 Lincoln City Rd, Lincoln City, OR', '2026-05-16', '2026-05-17', '+1-555-330-7712', 'LC-99210', 'One night between stages 1 and 2.'),
  ('55555555-5555-5555-5555-555555555555', 'Meadow Camp Cabins', 'Meadow Camp Rd, Mount Hood, OR', '2026-09-18', '2026-09-19', '+1-555-880-2233', 'MC-10201', 'Cabin block — 6 beds held. Bring sleeping bags as backup.'),
  ('66666666-6666-6666-6666-666666666666', 'Downtown Portland Hostel', '30 NW 2nd Ave, Portland, OR', '2026-11-08', '2026-11-08', '+1-555-110-4455', 'PT-44100', 'Day trip — no overnight needed, reservation held as backup.')
ON CONFLICT DO NOTHING;

-- Seed: documents
INSERT INTO documents (race_id, title, url, category)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Race Regulations — Spring Classic', 'https://example.com/docs/spring-classic-regs.pdf', 'regulations'),
  ('11111111-1111-1111-1111-111111111111', 'Start List — Spring Classic', 'https://example.com/docs/spring-classic-startlist.pdf', 'start-list'),
  ('11111111-1111-1111-1111-111111111111', 'Team Travel Plan — Spring Classic', 'https://example.com/docs/spring-classic-travel.pdf', 'travel'),
  ('22222222-2222-2222-2222-222222222222', 'Riverside Crit Tech Guide', 'https://example.com/docs/riverside-crit-guide.pdf', 'regulations'),
  ('22222222-2222-2222-2222-222222222222', 'Start List — Riverside Crit', 'https://example.com/docs/riverside-crit-startlist.pdf', 'start-list'),
  ('33333333-3333-3333-3333-333333333333', 'Stage Race Technical Guide', 'https://example.com/docs/coastal-stage-guide.pdf', 'regulations'),
  ('33333333-3333-3333-3333-333333333333', 'Stage 1 Time Trial Start Times', 'https://example.com/docs/coastal-tt-times.pdf', 'start-list'),
  ('33333333-3333-3333-3333-333333333333', 'Full Weekend Itinerary', 'https://example.com/docs/coastal-itinerary.pdf', 'travel'),
  ('33333333-3333-3333-3333-333333333333', 'Team Nutrition Plan — 3 Day', 'https://example.com/docs/coastal-nutrition.pdf', 'nutrition'),
  ('44444444-4444-4444-4444-444444444444', 'Valley TT Tech Guide', 'https://example.com/docs/valley-tt-guide.pdf', 'regulations'),
  ('55555555-5555-5555-5555-555555555555', 'Gravel Grinder Route & GPX', 'https://example.com/docs/gravel-gpx.zip', 'general'),
  ('55555555-5555-5555-5555-555555555555', 'Gravel Nutrition Checklist', 'https://example.com/docs/gravel-nutrition.pdf', 'nutrition'),
  ('66666666-6666-6666-6666-666666666666', 'Cross Series Round 1 Info', 'https://example.com/docs/cross-r1-info.pdf', 'general')
ON CONFLICT DO NOTHING;
