/*
# Add UCI licence number to team members

1. Modified Tables
- `team_members`
  - New column `uci_licence_number` (text, nullable) — the rider's UCI licence
    number, optional, in the same shape as the existing `ac_licence_number`.

2. Security
- No policy or grant changes: existing admin-only write policies cover the new
  column for admin edits, and rider self-service goes through the
  `update_own_contact_details` function, which is extended in the follow-up
  migration to accept the new field.
*/

ALTER TABLE public.team_members
  ADD COLUMN IF NOT EXISTS uci_licence_number text;
