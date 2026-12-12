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
- Auth UX: full-app sign-in gate; passwordless via email link — user enters email, sees "check your inbox" confirmation, and clicking the email link signs them in (no code entry screen). Copy: "Send sign-in link" / "Enter your email and we'll send you a sign-in link" (user-preferred). "Use a different email" restarts without firing success. Top bar shows user email, Admin badge, Sign out. Admin-only "Users" tab; quick-switch bar (Manage races / Team List / Staff) under header for admins.
- Admin panel is its own dedicated tab; races management table on top, "Category schedule" editor below.
- Race form fields: name, discipline, start/end date, status, location, description, total distance/elevation, course map link, Google Maps embed URL (interactive map on race page).
- Delete actions use confirmations, especially for cascading deletes (races → schedule/flights/accommodation/documents/team selections; riders/staff → licence files, team spots).
- Teams tab on race detail: side-by-side Men's Team / Women's Team sections, 8 spots + 2 reserves each; admins pick riders from Team List dropdown (alphabetical by surname) or "— Empty —" to clear; non-admins read-only. A rider occupies one spot per race — selecting them elsewhere clears their old spot. Running count shown ("5/8 riders · 1/2 reserves"); instant save with spinner, selections retained on save failure.
- Team List: "Add rider" form (first name, surname, age category, gender, contact, email, optional AC/UCI licence numbers); per-row Edit with Save/Cancel; AC + UCI licence columns searchable; "AC Licence" column lists files with download buttons, "Upload AC Licence"/"Add another" buttons (PDF or image, max two docs per person). Staff tab mirrors all of this; both searchable. Non-admins read-only except self-service: riders and staff see "Edit my details" on their own row (matched by sign-in email).
- Admin PSL toggle per rider; riders cannot change PSL.
- Category schedule editor: full-row edit (category dropdown, race date, start time, distance, time + laps, elevation); re-sorts on save; validation — date required, distance vs time+laps rules.
- Flight forms: shared airport dropdown components (fixed list: ADL, BNE, CBR, LSN, MEL, PER, SYD) plus "Other…" free-text option; existing values outside the list open into the free-text box.
- Stage Races: admin schedule table gains a "Stage" column; "Add a stage row" form picks a stage (existing + one new option). Rows grouped stage by stage, movable between stages on edit. Public Race Details tab shows "Stage 1", "Stage 2"… sections with their own category tables; non-stage races unchanged.
- Team Documents tab: all signed-in users; documents grouped under category headings (Policy, Guide, General) with search box. Admins get "Add document" (name, category, file picker, max 25 MB) and delete with confirmation; everyone gets Download.
- Tailwind CSS + Lucide React icons; `@/` path alias imports (per `.bolt/prompt`).

## Decisions, constraints & rationale

- Stack: Vite + React, Supabase backend (auth, DB, edge functions); existing `admin_users` table / `claim_admin` pattern retained.
- Auth: sign-in required app-wide; RLS locks all reads. Passwordless magic-link flow — sign-in screen sends a link; no code entry step. Admin account is OTP-only. Self-signup closed; accounts created by admins via Users tab; user create/delete via edge function.
- Magic-link email must use `{{ .ConfirmationURL }}` in the Supabase template (not `{{ .Token }}`) and the Site URL must point at the app host so links return correctly — dashboard-side config, not app code.
- Rider/staff self-service: own phone/email/licence numbers only, via secure server-side function (identity matched by sign-in email); cannot touch name, age category, gender, PSL, or others' records. Staff self-service uses its own DB function mirroring the rider one.
- Rider licence uploads: storage bucket signed-in read, uploads restricted to owner's folder, deletion admin-only, max two documents (PDF/image). Staff has a parallel licence-file table and storage rules mirroring the rider pattern.
- Team documents: dedicated DB table + private storage bucket; RLS restricts reads to signed-in users, uploads/deletes admin-only. Downloads via secure, expiring signed links — files never publicly accessible.
- Email delivery: agreed path — claim DB → verify domain in Resend → API key → custom SMTP (smtp.resend.com, port 465). Built-in mailer limits (2 emails/hour, owner-only delivery until DB claimed).
- Database-first workflow: schema changes applied before UI work.
- Team selections in a dedicated per-race DB table; race deletion and rider removal cascade automatically.
- Airport dropdowns are form-only change (DB fields remain free text); shared reusable component.
- Criterium categories: distance OR (time + laps), never both; applies to stage rows too.
- Multiple rows per category per race allowed; duplicates ordered by race date.
- Disciplines in DB: Road Race, Stage Race, Criterium, Time Trial (one blank); race form also offers Gravel and Cyclocross.
- Stage race: schedule rows carry a `stage_number`, used only for Stage Races; legacy rows land in Stage 1.

## Open questions & assumptions

- Magic-link sign-in requires dashboard config (`{{ .ConfirmationURL }}` template + Site URL) to be verified against the live host; confirm end-to-end behavior after SMTP migration.
- Whether adding a user should trigger an automatic invite email — pending user decision.
- Australian Criterium Championships time+laps still NULL — awaiting user-provided values.
- Duplicate-category rows distinguishable only by race date — label field (e.g. "Day 2") offered, pending decision.
- Whether elevation should appear at race-level summary.
- Account recovery relies on admin-managed access if a user loses their mailbox.
- Rider/staff self-email change implications not yet stress-tested across flows.
- Airport list is fixed in the dropdown component; new airports require code edits unless moved to a lookup table.
- Team sizes fixed at 8 + 2 reserves; no age-category or PSL-based filtering on team selection dropdowns.
- Stage details (per-stage course maps, accommodation, documents) currently race-level only.
- Team Documents: categories are a fixed set (Policy, Guide, General); 25 MB per-file cap unconfirmed with user.