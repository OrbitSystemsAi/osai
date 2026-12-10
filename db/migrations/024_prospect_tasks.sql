CREATE TABLE IF NOT EXISTS prospect_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  due_date date,
  owner_auth_user_id text REFERENCES user_profiles(auth_user_id) ON DELETE SET NULL,
  task_name text NOT NULL,
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'on_hold', 'cancelled', 'completed')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  stage text NOT NULL DEFAULT 'discovery' CHECK (stage IN ('discovery', 'qualification', 'solution', 'proposal', 'negotiation', 'closed')),
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  created_by text NOT NULL REFERENCES user_profiles(auth_user_id),
  updated_by text NOT NULL REFERENCES user_profiles(auth_user_id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS prospect_tasks_due_date_idx ON prospect_tasks (due_date, priority);
CREATE INDEX IF NOT EXISTS prospect_tasks_owner_idx ON prospect_tasks (owner_auth_user_id);
CREATE INDEX IF NOT EXISTS prospect_tasks_project_idx ON prospect_tasks (project_id);
