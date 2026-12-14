CREATE TABLE IF NOT EXISTS member_idea_watches (
  idea_id uuid NOT NULL REFERENCES member_ideas(id) ON DELETE CASCADE,
  auth_user_id text NOT NULL REFERENCES user_profiles(auth_user_id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (idea_id, auth_user_id)
);

CREATE INDEX IF NOT EXISTS member_idea_watches_user_idx
  ON member_idea_watches (auth_user_id, created_at DESC);
