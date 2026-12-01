/*
# Add elevation to race_details

1. Modified Tables
- `race_details`: new optional `elevation_m` (numeric) column — the category-specific
  course elevation in metres. Nullable, so existing rows stay valid until an
  elevation is entered. Constrained to positive values, matching `distance_km`.

2. Security
- No changes: row level security, policies, and the existing table-level grants
  (which automatically cover the new column) are untouched.

3. Notes
- Existing race detail rows are untouched; elevation can be filled in per category.
*/

ALTER TABLE race_details
  ADD COLUMN IF NOT EXISTS elevation_m numeric CHECK (elevation_m > 0);
