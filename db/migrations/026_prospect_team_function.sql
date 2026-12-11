ALTER TABLE prospects
  ADD COLUMN IF NOT EXISTS team_function text NOT NULL DEFAULT '';

ALTER TABLE prospects DROP CONSTRAINT IF EXISTS prospects_team_function_check;
ALTER TABLE prospects
  ADD CONSTRAINT prospects_team_function_check
  CHECK (team_function IN ('', 'internal_team', 'sales_affiliate', 'venture_partner', 'advisor', 'delivery_partner', 'other'));

UPDATE prospects
SET team_function = 'sales_affiliate', updated_at = now()
WHERE team_function = ''
  AND (
    lower(display_name) = 'mauricio pardo'
    OR lower(display_name) = 'francesco'
    OR lower(display_name) LIKE 'francesco %'
  );
