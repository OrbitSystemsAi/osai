UPDATE prospects AS prospect
SET opportunity_entries = (
  SELECT COALESCE(
    jsonb_agg(
      CASE
        WHEN COALESCE(opportunity.value->>'pipelineStage', '') = '' THEN
          opportunity.value || jsonb_build_object(
            'pipelineStage',
            CASE
              WHEN prospect.status IN ('qualified', 'qualification') THEN 'qualification'
              WHEN prospect.status = 'solution' THEN 'solution'
              WHEN prospect.status = 'proposal' THEN 'proposal'
              WHEN prospect.status = 'negotiation' THEN 'negotiation'
              WHEN prospect.status IN ('won', 'lost', 'closed') THEN 'closed'
              ELSE 'discovery'
            END
          )
        ELSE opportunity.value
      END
      ORDER BY opportunity.ordinality
    ),
    '[]'::jsonb
  )
  FROM jsonb_array_elements(prospect.opportunity_entries) WITH ORDINALITY AS opportunity(value, ordinality)
), updated_at = now()
WHERE jsonb_typeof(prospect.opportunity_entries) = 'array'
  AND EXISTS (
    SELECT 1
    FROM jsonb_array_elements(prospect.opportunity_entries) AS opportunity(value)
    WHERE COALESCE(opportunity.value->>'pipelineStage', '') = ''
  );
