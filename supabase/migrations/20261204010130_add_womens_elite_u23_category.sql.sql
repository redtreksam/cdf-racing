/*
# Add combined Women's Elite & U23 category

1. Modified Tables
- `race_details`: the `category` check now also accepts `women_elite_u23`
  (Women's Elite & U23), alongside the existing categories.

2. Security
- No changes: row level security, policies, and grants are untouched.

3. Notes
- Existing rows are untouched; the new category can be added per race
  through the admin area.
*/

ALTER TABLE race_details
  DROP CONSTRAINT race_details_category_check;

ALTER TABLE race_details
  ADD CONSTRAINT race_details_category_check
  CHECK (category IN (
    'men_elite', 'women_elite', 'men_u19', 'women_u19', 'men_u23', 'women_u23',
    'women_elite_u23'
  ));
