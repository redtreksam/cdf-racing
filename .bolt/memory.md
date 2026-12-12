# Project memory

## Product intent & audience

- Cycling team app showing race schedules, dates, course maps, accommodation details, and links to relevant documents.
- Races have categories; each category row shows either distance (km) or duration + laps (criterium discipline).
- Access is private: only registered, signed-in users (riders/staff) can see any team data.

## Brand personality & voice

- Production-grade, polished UI; avoids generic/template aesthetics.

## Visual design & UX direction

- Schedule data in tables with per-category columns; race detail views use tabs (e.g. "Staff Flights", "Teams").
- Missing values display a dash (`–`); distance at most one decimal via shared helper; duration + laps e.g. "60 min + 1 lap".
- Flights list sorted by date then departure time; friendly empty-state when none.
- Auth UX: full-app sign-in gate with 6-digit code entry; top bar shows user email, Admin badge, Sign out. Admin-only "Users" tab; quick-switch bar (Manage races / Team List / Staff) under header for admins.
- Admin panel is its own dedicated tab; races management table on top, "Category schedule" editor below.
- Race form fields: name, discipline, start/end date, status, location, description, total distance/elevation, course map link, Google Maps embed URL (interactive map on race page).
- Delete actions use confirmations, especially for cascading deletes (races → schedule/flights/accommodation/documents/team selections; riders → licence files, team spots).
- Teams tab on race detail: side-by-side Men's Team / Women's Team sections, 8 spots + 2 reserves each; admins pick riders from Team List dropdown (alphabetical by surname) or "— Empty —" to clear; non-admins read-only. A rider occupies one spot per race — selecting them elsewhere clears their old spot. Running count shown (e.g. "5/8 riders · 1/2 reserves"); instant save with spinner, selections retained on save failure.
- Team List: "Add rider" form (first name, surname, age category, gender, contact number, email, optional AC licence number); per-row Edit with Save/Cancel. Staff tab similar (name, role, phone, email). Non-admins read-only, except self-service edits.
- Riders see "Edit my details" on their own row (matched by sign-in email); admins retain Edit/Remove on all rows.
- Admin PSL toggle: on/off switch in each rider's PSL column; riders cannot change PSL.
- Category schedule editor: full-row edit (category dropdown, race date, start time, distance, time + laps, elevation); re-sorts on save; validation — date required, distance vs time+laps rules.
- Flight forms: departure/arrival airports are shared dropdown components (add form and inline edit) with fixed airport list — Adelaide (ADL), Brisbane (BNE), Canberra (CBR), Launceston (LSN), Melbourne (MEL), Perth (PER), Sydney (SYD) — plus an "Other…" option revealing a free-text input; existing values outside the list open into the free-text box.
- Tailwind CSS + Lucide React icons; `@/` path alias imports (per `.bolt/prompt`).

## Decisions, constraints & rationale

- Stack: Vite + React, Supabase backend (auth, DB, edge functions); existing `admin_users` table / `claim_admin` pattern retained.
- Auth: sign-in required app-wide; RLS locks all reads. Passwordless email OTP (6-digit code). Admin account is OTP-only. Self-signup closed; accounts created by admins via Users tab; user create/delete via edge function.
- Rider self-service: riders can update only their own phone, email, and AC licence number via a secure server-side function (identity matched by current sign-in email); cannot touch name, age category, gender, PSL status, or other riders' records.
- Rider licence uploads: storage bucket fixed to signed-in read, uploads restricted to each rider's own folder, deletion admin-only. Upload button enabled on rider's own row.
- Note to riders: changing own email means signing in with the new address afterwards.
- Known email issue: Supabase default Magic Link template sends a link instead of the code; fix is dashboard-side (`{{ .Token }}`).
- Built-in mailer limits (2 emails/hour, owner-only delivery until DB claimed); agreed path: claim DB → verify domain in Resend → API key → custom SMTP (smtp.resend.com, port 465).
- Database-first workflow: schema changes applied before UI work.
- Team selections stored in a dedicated per-race DB table; race deletion and rider removal cascade to team entries automatically.
- Airport dropdowns are form-only change (airport fields remain free text in DB, no migration); shared reusable component used in both add and edit contexts.
- Criterium categories: distance OR (time + laps), never both; time+laps fields only for criterium discipline.
- Multiple rows per category per race allowed; duplicates ordered by race date.
- `race_flights` table per race with admin CRUD and public tab; race deletion cascades to child rows.
- Disciplines in DB: Road Race, Stage Race, Criterium, Time Trial (one blank); race form also offers Gravel and Cyclocross.
- Admin UI coverage complete (races, schedule, flights, teams, team/staff lists); no schema changes needed beyond teams table.

## Open questions & assumptions

- Email delivery pending SMTP migration; then verify code emails arrive for all users (code, not link).
- Whether adding a user should trigger an automatic invite email — pending user decision.
- Australian Criterium Championships time+laps still NULL — awaiting user-provided values.
- Duplicate-category rows distinguishable only by race date — label field (e.g. "Day 2") offered, pending decision.
- Whether elevation should appear at race-level summary (already editable in race form).
- Account recovery relies on admin-managed access if a user loses their mailbox.
- Rider self-email change implications (sign-in address sync) not yet stress-tested across flows.
- Airport list is fixed in the dropdown component; new airports require code edits unless moved to a lookup table.
- Team sizes fixed at 8 + 2 reserves; no age-category or PSL-based filtering on team selection dropdowns yet — may need rules if user requests.