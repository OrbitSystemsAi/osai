ALTER TABLE member_ideas
  ADD COLUMN IF NOT EXISTS image_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS industry varchar(80) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS category varchar(80) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS sub_category varchar(80) NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS member_ideas_classification_idx
  ON member_ideas (lower(trim(industry)), lower(trim(category)), lower(trim(sub_category)));
