ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS ai_assisted_estimate_hours numeric(10,2) NOT NULL DEFAULT 0 CHECK (ai_assisted_estimate_hours >= 0),
  ADD COLUMN IF NOT EXISTS billable_hours numeric(10,2) GENERATED ALWAYS AS (ai_assisted_estimate_hours * 4) STORED;
