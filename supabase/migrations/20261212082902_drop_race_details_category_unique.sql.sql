/*
# Allow duplicate categories within one race's schedule

1. Modified Tables
- `race_details`: dropped the unique constraint `race_details_race_id_category_key`
  (race_id + category). A race may now have multiple schedule rows for the same
  category — e.g. multi-day events like Grafton to Inverell where Day 2 runs
  separate men's and women's races.

2. Security
- No changes. Row level security, policies, and grants on `race_details` are unchanged.

3. Notes
- Ordering of schedule rows still falls back to a fixed category order in the UI;
  rows within the same category are returned in no guaranteed order. Rows for the
  same category are distinguished by their race date.
*/

ALTER TABLE race_details DROP CONSTRAINT IF EXISTS race_details_race_id_category_key;
