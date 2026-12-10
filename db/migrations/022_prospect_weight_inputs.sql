ALTER TABLE prospects
  ADD COLUMN IF NOT EXISTS engagements integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS positive_tones integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS neutral_tones integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS negative_tones integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS client_ideas integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS osai_ideas integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS client_projects integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS osai_projects integer NOT NULL DEFAULT 0;

ALTER TABLE prospects DROP CONSTRAINT IF EXISTS prospects_engagements_check;
ALTER TABLE prospects
  ADD CONSTRAINT prospects_engagements_check CHECK (engagements >= 0 AND engagements <= 10000);

ALTER TABLE prospects DROP CONSTRAINT IF EXISTS prospects_score_inputs_check;
ALTER TABLE prospects
  ADD CONSTRAINT prospects_score_inputs_check CHECK (
    positive_tones >= 0 AND positive_tones <= 10000 AND
    neutral_tones >= 0 AND neutral_tones <= 10000 AND
    negative_tones >= 0 AND negative_tones <= 10000 AND
    client_ideas >= 0 AND client_ideas <= 10000 AND
    osai_ideas >= 0 AND osai_ideas <= 10000 AND
    client_projects >= 0 AND client_projects <= 10000 AND
    osai_projects >= 0 AND osai_projects <= 10000
  );
