/*
# Allow U23 categories in race_details

1. Modified Tables
- `race_details`: the `category` check now also accepts `men_u23` (Men's U23) and
  `women_u23` (Women's U23), alongside the existing elite and U19 categories.

2. Security
- No changes: row level security, policies, and grants are untouched.

3. Notes
- The existing starter rows for every race and category are untouched; U23
  categories can be added per race with their own date, start time, and distance.
- Uses `men_u23` (not `men_23`) to match the category labels used by the app.
*/

ALTER TABLE race_details
  DROP CONSTRAINT race_details_category_check;

ALTER TABLE race_details
  ADD CONSTRAINT race_details_category_check
  CHECK (category IN ('men_elite', 'women_elite', 'men_u19', 'women_u19', 'men_u23', 'women_u23'));
