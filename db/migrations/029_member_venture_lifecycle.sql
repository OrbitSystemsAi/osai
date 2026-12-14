CREATE TABLE IF NOT EXISTS member_ideas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_auth_user_id text NOT NULL REFERENCES user_profiles(auth_user_id) ON DELETE RESTRICT,
  title text NOT NULL,
  brief text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  lifecycle_stage text NOT NULL DEFAULT 'idea' CHECK (lifecycle_stage IN ('idea', 'project')),
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public_requested', 'public', 'public_declined')),
  partnership_status text NOT NULL DEFAULT 'closed' CHECK (partnership_status IN ('closed', 'open')),
  investment_readiness text NOT NULL DEFAULT 'not_ready' CHECK (investment_readiness IN ('not_ready', 'review_requested', 'ready', 'declined')),
  investment_path text NOT NULL DEFAULT 'undecided' CHECK (investment_path IN ('undecided', 'crowdfunding', 'accredited_vc', 'both')),
  accepts_nonbinding_interest boolean NOT NULL DEFAULT false,
  business_plan jsonb NOT NULL DEFAULT '{}'::jsonb,
  financial_plan jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by text NOT NULL REFERENCES user_profiles(auth_user_id),
  updated_by text NOT NULL REFERENCES user_profiles(auth_user_id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS member_ideas_owner_idx ON member_ideas (owner_auth_user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS member_ideas_public_idx ON member_ideas (visibility, updated_at DESC);

CREATE TABLE IF NOT EXISTS member_idea_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid NOT NULL REFERENCES member_ideas(id) ON DELETE CASCADE,
  request_type text NOT NULL CHECK (request_type IN ('public_visibility', 'project_conversion', 'investment_readiness')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined', 'cancelled')),
  requested_by text NOT NULL REFERENCES user_profiles(auth_user_id),
  request_note text NOT NULL DEFAULT '',
  decided_by text REFERENCES user_profiles(auth_user_id),
  decision_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS member_idea_requests_one_pending_idx
  ON member_idea_requests (idea_id, request_type) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS member_idea_requests_admin_idx ON member_idea_requests (status, created_at);

CREATE TABLE IF NOT EXISTS member_idea_participation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid NOT NULL REFERENCES member_ideas(id) ON DELETE CASCADE,
  requester_auth_user_id text NOT NULL REFERENCES user_profiles(auth_user_id) ON DELETE CASCADE,
  requested_role text NOT NULL DEFAULT 'venture_partner',
  offer text NOT NULL,
  experience text NOT NULL DEFAULT '',
  availability text NOT NULL DEFAULT '',
  ownership_expectation text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending_owner' CHECK (status IN ('pending_owner', 'pending_admin', 'approved', 'declined', 'withdrawn')),
  owner_note text NOT NULL DEFAULT '',
  owner_decided_at timestamptz,
  admin_note text NOT NULL DEFAULT '',
  admin_decided_by text REFERENCES user_profiles(auth_user_id),
  admin_decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (idea_id, requester_auth_user_id)
);

CREATE INDEX IF NOT EXISTS member_idea_participation_admin_idx ON member_idea_participation_requests (status, updated_at);

CREATE TABLE IF NOT EXISTS member_idea_interest_expressions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid NOT NULL REFERENCES member_ideas(id) ON DELETE CASCADE,
  requester_auth_user_id text NOT NULL REFERENCES user_profiles(auth_user_id) ON DELETE CASCADE,
  investor_type text NOT NULL CHECK (investor_type IN ('crowdfunding', 'accredited', 'vc', 'unsure')),
  amount_range text NOT NULL DEFAULT '',
  timeframe text NOT NULL DEFAULT '',
  questions text NOT NULL DEFAULT '',
  acknowledgement_version text NOT NULL DEFAULT 'nonbinding-v1',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'withdrawn', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (idea_id, requester_auth_user_id)
);

ALTER TABLE venture_teams DROP CONSTRAINT IF EXISTS venture_teams_source_type_check;
ALTER TABLE venture_teams DROP CONSTRAINT IF EXISTS venture_teams_check;
ALTER TABLE venture_teams DROP CONSTRAINT IF EXISTS venture_teams_source_check;
ALTER TABLE venture_teams ADD COLUMN IF NOT EXISTS member_idea_id uuid REFERENCES member_ideas(id) ON DELETE CASCADE;
ALTER TABLE venture_teams ADD CONSTRAINT venture_teams_source_type_check CHECK (source_type IN ('idea', 'project', 'member_idea'));
ALTER TABLE venture_teams ADD CONSTRAINT venture_teams_source_check CHECK (
  (source_type = 'idea' AND prospect_id IS NOT NULL AND opportunity_id IS NOT NULL AND project_id IS NULL AND member_idea_id IS NULL)
  OR (source_type = 'project' AND project_id IS NOT NULL AND member_idea_id IS NULL)
  OR (source_type = 'member_idea' AND member_idea_id IS NOT NULL AND prospect_id IS NULL AND opportunity_id IS NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS venture_teams_member_idea_source_idx ON venture_teams (member_idea_id) WHERE source_type = 'member_idea';
