ALTER TABLE member_ideas
  ADD COLUMN IF NOT EXISTS industries jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS categories jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS sub_categories jsonb NOT NULL DEFAULT '[]'::jsonb;

UPDATE member_ideas
SET industries = jsonb_build_array(trim(industry))
WHERE trim(industry) <> '' AND industries = '[]'::jsonb;

UPDATE member_ideas
SET categories = jsonb_build_array(trim(category))
WHERE trim(category) <> '' AND categories = '[]'::jsonb;

UPDATE member_ideas
SET sub_categories = jsonb_build_array(trim(sub_category))
WHERE trim(sub_category) <> '' AND sub_categories = '[]'::jsonb;
