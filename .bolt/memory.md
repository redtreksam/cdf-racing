# Project memory

## Product intent & audience

- Cycling team app showing race schedules, dates, course maps, accommodation details, and links to relevant documents.
- Races have categories; each category row shows either distance (km) or duration + laps (criterium discipline).
- Access is private: only registered, signed-in users (riders/staff) can see any team data.

## Brand personality & voice

- Production-grade, polished UI; avoids generic/template aesthetics.

## Visual design & UX direction

- Schedule data rendered in tables with per-category columns; race detail views use tabs (e.g. "Staff Flights").
- Missing values display a dash (`–`) — consistently for distance, elevation, start time.
- Distance formatting: at most one decimal place via shared helper. Duration + laps: e.g. "60 min + 1 lap".
- Flights list sorted by date then departure time; friendly empty-state message when no flights exist.
- Auth UX: full-app sign-in gate with 6-digit code entry; top bar shows user email, Admin badge when applicable, Sign out button. Admin-only "Users" tab in top menu.
- Admin panel layout: Races management table at the top, category schedule editor below under a "Category schedule" heading.
- Race form fields: name, discipline, start/end date (end optional), status, location, description, total distance, total elevation, course map link, and map embed URL (Google Maps "Embed a map" share link → interactive map on race page).
- Delete actions use confirmation warnings, especially for races (cascades to schedule, flights, accommodation, documents) and riders (licence files cleaned from storage).
- Team List admin UX: "Add rider" form (first name, surname, age category, gender, contact number, email, optional AC licence number); per-row Edit turns contact fields editable with Save/Cancel. Non-admins see read-only lists.
- Staff tab admin UX (complete): "Add staff" form (name, role, phone, email); per-row Edit with Save/Cancel; delete requires confirmation. Non-admins read-only.
- Category schedule editor (complete): full-row edit — category (dropdown), race date (picker), start time (picker), distance, time + laps, elevation. List re-sorts on save. Same validation as add (date required; distance vs time+laps rules).
- Tailwind CSS + Lucide React icons; `@/` path alias imports (per `.bolt/prompt`).

## Decisions, constraints & rationale

- Stack: Vite + React, Supabase backend (auth, DB, edge functions); existing `admin_users` table / `claim_admin` pattern retained.
- Auth: sign-in required app-wide; RLS locks all reads. Passwordless email OTP (6-digit code, fresh per sign-in); app UI is already code-first. Admin account is OTP-only.
- Self-signup closed; accounts created only by admins via Users tab (email only, no starting password). User creation/deletion via server-side edge function. OTP codes only sent to admin-registered addresses.
- Known email issue (user-reported): Supabase's default "Magic Link" email template sends a clickable link instead of the 6-digit code the UI expects. Fix is a dashboard-side template change (use `{{ .Token }}` in the Magic Link template), not an app change.
- Supabase built-in mailer: 2 emails/hour; custom SMTP (e.g. Resend) raises it. Bolt-managed DB restriction: mailer only delivers to addresses on the owner's own Supabase/Bolt team account; email settings hidden until DB is claimed. SMTP settings require claiming the DB into the user's own Supabase account.
- Agreed migration path: claim DB → verify domain `cyclingdevelopment.org.au` in Resend → dedicated API key → custom SMTP in Supabase (smtp.resend.com, port 465) → test. Magic Link → code template change should be done in the same dashboard visit.
- Diagnostic heuristic: if admin's own address gets emails but others don't, it's the delivery restriction, not a bug.
- Database-first workflow: schema changes applied before UI work; confirmed against live database.
- Criterium categories: distance OR (time + laps), never both; time+laps fields only for criterium discipline in admin editor.
- Multiple rows per category per race allowed; duplicate-category rows ordered by race date in admin and public tables.
- Race flights feature (complete): `race_flights` table linked per race; admin CRUD with required-field validation; public tab on race detail.
- Race deletion cascades to child rows (schedule, flights, accommodation, documents) — verified safe.
- Known disciplines in DB: Road Race, Stage Race, Criterium, Time Trial (one blank). Admin race form offers these plus Gravel and Cyclocross.
- Admin UI coverage complete: races management, category schedule CRUD, staff flights CRUD, team members and staff full management. All writes flow through existing admin-only DB rules; no schema changes needed.
- No extra UI/icon/theme packages beyond template defaults unless explicitly requested.

## Open questions & assumptions

- Email delivery blocked until user completes SMTP migration (claim DB, verify domain in Resend, configure custom SMTP) — then confirm sign-in code emails arrive for all users.
- After the Magic Link → code template change, verify sign-in emails now show the 6-digit code (not a link) and the app's code entry flow works end-to-end.
- Whether to add an automatic invite email when an admin adds a user — pending user decision.
- Australian Criterium Championships still has time+laps NULL — awaiting user-provided minutes/laps per category.
- Duplicate-category rows distinguishable only by race date — offered to add a label field (e.g. "Day 2"), pending user decision.
- Whether elevation should be shown at race-level summary (it is editable via the race form).
- Account recovery relies on admin-managed access if a user loses their mailbox.