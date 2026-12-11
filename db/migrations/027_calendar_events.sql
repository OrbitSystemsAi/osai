CREATE TABLE IF NOT EXISTS calendar_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL DEFAULT 'meeting' CHECK (event_type IN ('meeting', 'call', 'visit', 'follow_up', 'deadline', 'milestone', 'other')),
  title text NOT NULL,
  event_date date NOT NULL,
  start_time time,
  end_time time,
  all_day boolean NOT NULL DEFAULT false,
  owner_auth_user_id text REFERENCES user_profiles(auth_user_id) ON DELETE SET NULL,
  prospect_id uuid REFERENCES prospects(id) ON DELETE SET NULL,
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  opportunity_id text NOT NULL DEFAULT '',
  stage text NOT NULL DEFAULT 'discovery' CHECK (stage IN ('discovery', 'qualification', 'solution', 'proposal', 'negotiation', 'closed')),
  location text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  reminder_minutes integer CHECK (reminder_minutes IS NULL OR reminder_minutes BETWEEN 0 AND 10080),
  created_by text NOT NULL REFERENCES user_profiles(auth_user_id),
  updated_by text NOT NULL REFERENCES user_profiles(auth_user_id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_time IS NULL OR start_time IS NULL OR end_time >= start_time)
);

CREATE INDEX IF NOT EXISTS calendar_events_date_idx ON calendar_events (event_date, start_time);
CREATE INDEX IF NOT EXISTS calendar_events_owner_idx ON calendar_events (owner_auth_user_id);
CREATE INDEX IF NOT EXISTS calendar_events_prospect_idx ON calendar_events (prospect_id);
CREATE INDEX IF NOT EXISTS calendar_events_project_idx ON calendar_events (project_id);
