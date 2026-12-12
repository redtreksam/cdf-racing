# Project memory

## Product intent & audience

- Cycling team app showing race schedules, dates, course maps, accommodation details, and links to relevant documents.
- Races have categories; each category row shows either distance (km) or duration + laps (criterium discipline).

## Brand personality & voice

- Production-grade, polished UI; avoids generic/template aesthetics.

## Visual design & UX direction

- Schedule data rendered in tables with per-category columns; race detail views use tabs (e.g. a "Staff Flights" tab).
- Missing values display as a dash (`–`) rather than blank or zero — consistently for distance, elevation, and start time.
- Distance formatting: at most one decimal place (269 km, 28.8 km) via a shared helper used consistently across views.
- Duration + laps format: e.g. "60 min + 1 lap".
- Flights list sorted by date then departure time; friendly empty-state message when no flights exist.
- Tailwind CSS + Lucide React icons; `@/` path alias imports (per `.bolt/prompt`).

## Decisions, constraints & rationale

- Elevation column in schedule; units metres, optional per category.
- Start time is optional per category: DB column nullable, admin form validation relaxed, public table shows dash when absent.
- Database-first workflow: schema changes applied before UI work; local DB changes confirmed against live database.
- Criterium categories: distance OR (time + laps), never both; time+laps fields only appear for criterium discipline in admin editor.
- Multiple rows per category per race are now allowed: the unique `race_details_race_id_category_key` constraint was removed so e.g. Grafton to Inverell Day 2 can have separate men's and women's rows for the same category. Admin category dropdown no longer hides already-used categories; duplicate-category rows are ordered by race date in both admin and public schedule tables.
- Race flights feature (complete & verified): `race_flights` table (date, flight number, departure/arrival time and airport) linked per race. Signed-in admins can add/edit/remove flights; all users can view. Public tab on race detail + admin panel section with per-race table, full CRUD, and required-field validation.
- No extra UI/icon/theme packages beyond template defaults unless explicitly requested.

## Open questions & assumptions

- Database type/schema location not yet confirmed.
- Whether elevation should be editable via UI form or only at DB layer; whether it's needed at race-level summary too.
- Units: metres only for elevation (no ft conversion); distance in km.
- Australian Criterium Championships still has time+laps NULL — awaiting user-provided minutes/laps per category.
- Whether the either/or distance vs time+laps rule should be validated in the admin editor.
- Duplicate-category rows are distinguishable only by race date — no label field (e.g. "Day 2"); offered to add one, pending user decision.
- Offered to seed sample flight data for an upcoming race — pending user decision.