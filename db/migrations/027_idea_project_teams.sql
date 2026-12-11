CREATE TABLE IF NOT EXISTS venture_teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type text NOT NULL CHECK (source_type IN ('idea', 'project')),
  prospect_id uuid REFERENCES prospects(id) ON DELETE CASCADE,
  opportunity_id text,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  title text NOT NULL,
  decision_structure text NOT NULL DEFAULT '',
  ownership_notes text NOT NULL DEFAULT '',
  ip_assignment_notes text NOT NULL DEFAULT '',
  legal_preparation_notes text NOT NULL DEFAULT '',
  created_by text NOT NULL REFERENCES user_profiles(auth_user_id),
  updated_by text NOT NULL REFERENCES user_profiles(auth_user_id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((source_type = 'idea' AND prospect_id IS NOT NULL AND opportunity_id IS NOT NULL AND project_id IS NULL) OR (source_type = 'project' AND project_id IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS venture_teams_idea_source_idx ON venture_teams (prospect_id, opportunity_id) WHERE source_type = 'idea';
CREATE UNIQUE INDEX IF NOT EXISTS venture_teams_project_source_idx ON venture_teams (project_id) WHERE source_type = 'project';

CREATE TABLE IF NOT EXISTS venture_team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES venture_teams(id) ON DELETE CASCADE,
  prospect_id uuid REFERENCES prospects(id) ON DELETE CASCADE,
  auth_user_id text REFERENCES user_profiles(auth_user_id) ON DELETE CASCADE,
  team_role text NOT NULL,
  hierarchy_rank integer NOT NULL DEFAULT 1 CHECK (hierarchy_rank BETWEEN 1 AND 100),
  decision_authority text NOT NULL CHECK (decision_authority IN ('final_approval', 'shared_approval', 'recommend', 'consult', 'inform')),
  participation_scope text NOT NULL DEFAULT '',
  proposed_ownership_percentage numeric(5,2) CHECK (proposed_ownership_percentage IS NULL OR (proposed_ownership_percentage >= 0 AND proposed_ownership_percentage <= 100)),
  proposed_ip_treatment text NOT NULL CHECK (proposed_ip_treatment IN ('to_be_determined', 'assignment_to_venture_proposed', 'joint_ownership_proposed', 'license_to_venture_proposed', 'retained_by_contributor_proposed', 'work_for_hire_review')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((prospect_id IS NOT NULL)::int + (auth_user_id IS NOT NULL)::int = 1)
);
CREATE UNIQUE INDEX IF NOT EXISTS venture_team_members_prospect_idx ON venture_team_members (team_id, prospect_id) WHERE prospect_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS venture_team_members_profile_idx ON venture_team_members (team_id, auth_user_id) WHERE auth_user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS venture_team_members_auth_user_idx ON venture_team_members (auth_user_id);
CREATE INDEX IF NOT EXISTS venture_team_members_team_idx ON venture_team_members (team_id);
