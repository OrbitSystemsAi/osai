ALTER TABLE prospects
  ADD COLUMN IF NOT EXISTS engagement_entries jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS idea_entries jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS project_entries jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE prospects DROP CONSTRAINT IF EXISTS prospects_score_entries_arrays_check;
ALTER TABLE prospects
  ADD CONSTRAINT prospects_score_entries_arrays_check CHECK (
    jsonb_typeof(engagement_entries) = 'array' AND
    jsonb_typeof(idea_entries) = 'array' AND
    jsonb_typeof(project_entries) = 'array'
  );
