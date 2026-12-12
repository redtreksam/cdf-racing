# Project memory

## Product intent & audience

- Cycling team app showing race schedules, dates, course maps, accommodation details, and links to relevant documents.
- Races have categories; each category row shows either distance (km) or duration + laps (criterium discipline).
- Access is private: only registered, signed-in users (riders/staff) can see any team data.

## Brand personality & voice

- Production-grade, polished UI; avoids generic/template aesthetics.

## Visual design & UX direction

- Schedule data rendered in tables with per-category columns; race detail views use tabs (e.g. a "Staff Flights" tab).
- Missing values display a dash (`–`) — consistently for distance, elevation, and start time.
- Distance formatting: at most one decimal place (269 km, 28.8 km) via shared helper. Duration + laps: e.g. "60 min + 1 lap".
- Flights list sorted by date then departure time; friendly empty-state message when no flights exist.
- Auth UX: full-app sign-in gate screen shown before any data; top bar shows user email, an Admin badge when applicable, and a Sign out button. Admin-only "Users" tab in the top menu for account management.
- Tailwind CSS + Lucide React icons; `@/` path alias imports (per `.bolt/prompt`).

## Decisions, constraints & rationale

- Stack: Vite + React, Supabase backend (auth, DB, edge functions); existing `admin_users` table / `claim_admin` pattern retained.
- Auth model (complete): sign-in required for the entire app; DB reads locked down via RLS so signed-out visitors get no data (verified server-side, not just UI-level).
- Self-signup is closed. Accounts are created only by admins via a Users tab: email + starting password, immediately usable (no email confirmation step). Admins can also remove users; self-deletion is blocked to prevent locking yourself out.
- User creation/deletion handled by a server-side edge function (registered in config) so account management is safe from the client.
- Old standalone AdminLogin component removed; a single sign-in flow now gates the app.
- Elevation column in schedule; units metres, optional per category. Start time optional per category (nullable column, relaxed admin validation, dash when absent).
- Database-first workflow: schema changes applied before UI work; local DB changes confirmed against live database.
- Criterium categories: distance OR (time + laps), never both; time+laps fields only appear for criterium discipline in admin editor.
- Multiple rows per category per race allowed: unique `race_details_race_id_category_key` constraint removed; duplicate-category rows ordered by race date in admin and public tables.
- Race flights feature (complete & verified): `race_flights` table (date, flight number, departure/arrival time and airport) linked per race; admin CRUD with required-field validation; public tab on race detail.
- No extra UI/icon/theme packages beyond template defaults unless explicitly requested.

## Open questions & assumptions

- Whether elevation should be editable via UI form or only at DB layer; whether it's needed at race-level summary too.
- Australian Criterium Championships still has time+laps NULL — awaiting user-provided minutes/laps per category.
- Whether the either/or distance vs time+laps rule should be validated in the admin editor.
- Duplicate-category rows distinguishable only by race date — offered to add a label field (e.g. "Day 2"), pending user decision.
- Offered to seed sample flight data for an upcoming race — pending user decision.
- Password policy for admin-created accounts (strength/expiry/reset flow) not yet discussed — currently admins set a starting password with no forced reset.