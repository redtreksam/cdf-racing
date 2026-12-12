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
- Auth UX: full-app sign-in gate before any data; top bar shows user email, an Admin badge when applicable, and a Sign out button. Admin-only "Users" tab in the top menu for account management.
- Tailwind CSS + Lucide React icons; `@/` path alias imports (per `.bolt/prompt`).

## Decisions, constraints & rationale

- Stack: Vite + React, Supabase backend (auth, DB, edge functions); existing `admin_users` table / `claim_admin` pattern retained.
- Auth model: sign-in required for the entire app; DB reads locked down via RLS so signed-out visitors get no data (verified server-side).
- **Sign-in is now passwordless (email OTP)**: user enters email, Supabase `signInWithOtp` sends a 6-digit code, fresh per sign-in. No passwords to manage or forget.
- Self-signup closed. Accounts created only by admins via Users tab — email only, no starting password.
- User creation/deletion handled by a server-side edge function (registered in config) so account management is safe from the client.
- OTP codes only sent to email addresses an admin has registered — unlisted addresses can't get in.
- Pre-existing password accounts (e.g. the admin's own account) continue to work; conversion to OTP optional.
- Known constraint: Supabase's built-in mailer has hourly send limits; a custom email sender is the remedy if many users sign in simultaneously (e.g. race day).
- Old standalone AdminLogin component removed; single sign-in flow gates the app.
- Elevation column in schedule; units metres, optional per category. Start time optional per category (nullable column, relaxed admin validation, dash when absent).
- Database-first workflow: schema changes applied before UI work; local DB changes confirmed against live database.
- Criterium categories: distance OR (time + laps), never both; time+laps fields only appear for criterium discipline in admin editor.
- Multiple rows per category per race allowed; duplicate-category rows ordered by race date in admin and public tables.
- Race flights feature (complete & verified): `race_flights` table (date, flight number, departure/arrival time and airport) linked per race; admin CRUD with required-field validation; public tab on race detail.
- No extra UI/icon/theme packages beyond template defaults unless explicitly requested.

## Open questions & assumptions

- Whether the admin's own password account should be converted to email-code sign-in — awaiting user decision.
- Whether Supabase mailer rate limits are acceptable, or a custom email sender is needed for high-volume sign-ins.
- Whether elevation should be editable via UI form or only at DB layer; whether it's needed at race-level summary too.
- Australian Criterium Championships still has time+laps NULL — awaiting user-provided minutes/laps per category.
- Whether the either/or distance vs time+laps rule should be validated in the admin editor.
- Duplicate-category rows distinguishable only by race date — offered to add a label field (e.g. "Day 2"), pending user decision.
- Offered to seed sample flight data for an upcoming race — pending user decision.
- Password reset/expiry no longer relevant for OTP users, but legacy password accounts' reset flow is undefined.