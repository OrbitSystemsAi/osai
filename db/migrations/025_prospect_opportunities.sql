ALTER TABLE prospects
  ADD COLUMN IF NOT EXISTS opportunity_entries jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE prospects DROP CONSTRAINT IF EXISTS prospects_opportunity_entries_array_check;
ALTER TABLE prospects
  ADD CONSTRAINT prospects_opportunity_entries_array_check
  CHECK (jsonb_typeof(opportunity_entries) = 'array');

UPDATE prospects p
SET opportunity_entries = CASE
  WHEN jsonb_array_length(p.idea_entries) > 0 OR jsonb_array_length(p.project_entries) > 0 THEN (
    SELECT jsonb_agg(jsonb_build_object(
      'id', COALESCE(NULLIF(p.idea_entries->entry_index->>'id', ''), gen_random_uuid()::text),
      'idea', COALESCE(p.idea_entries->entry_index->>'label', ''),
      'initiated', COALESCE(p.idea_entries->entry_index->>'initiated', 'osai'),
      'tone', COALESCE((p.idea_entries->entry_index->>'tone')::integer, 0),
      'project', COALESCE(p.project_entries->entry_index->>'label', ''),
      'projectTone', COALESCE((p.project_entries->entry_index->>'tone')::integer, 0),
      'engagements', CASE WHEN entry_index = 0 THEN (
        SELECT COALESCE(jsonb_agg(engagement.value || jsonb_build_object('date', to_char(p.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD'))), '[]'::jsonb)
        FROM jsonb_array_elements(p.engagement_entries) engagement(value)
      ) ELSE '[]'::jsonb END
    ) ORDER BY entry_index)
    FROM generate_series(0, GREATEST(jsonb_array_length(p.idea_entries), jsonb_array_length(p.project_entries)) - 1) entry_index
  )
  WHEN jsonb_array_length(p.engagement_entries) > 0 THEN
    jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid()::text,
      'idea', '',
      'initiated', 'osai',
      'tone', 0,
      'project', COALESCE(p.project_entries->0->>'label', ''),
      'projectTone', COALESCE((p.project_entries->0->>'tone')::integer, 0),
      'engagements', (SELECT COALESCE(jsonb_agg(engagement.value || jsonb_build_object('date', to_char(p.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD'))), '[]'::jsonb) FROM jsonb_array_elements(p.engagement_entries) engagement(value))
    ))
  ELSE '[]'::jsonb
END
WHERE p.opportunity_entries = '[]'::jsonb;
