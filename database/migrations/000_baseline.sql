CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY, team_a TEXT NOT NULL, team_b TEXT NOT NULL,
  batting_team TEXT NOT NULL, bowling_team TEXT NOT NULL, innings SMALLINT NOT NULL DEFAULT 1,
  runs INTEGER NOT NULL DEFAULT 0, wickets SMALLINT NOT NULL DEFAULT 0,
  legal_balls INTEGER NOT NULL DEFAULT 0, extras INTEGER NOT NULL DEFAULT 0,
  target INTEGER, status TEXT NOT NULL DEFAULT 'live', cycle_number INTEGER NOT NULL DEFAULT 1,
  last_seq BIGINT NOT NULL DEFAULT 0, predictions_locked BOOLEAN NOT NULL DEFAULT FALSE, result_team TEXT, simulator_enabled BOOLEAN NOT NULL DEFAULT TRUE, is_demo BOOLEAN NOT NULL DEFAULT FALSE, started_at TIMESTAMPTZ, completed_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'fan' CHECK (role IN ('fan', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS balls (
  id BIGSERIAL PRIMARY KEY, match_id TEXT NOT NULL REFERENCES matches(id), seq BIGINT NOT NULL,
  cycle_number INTEGER NOT NULL, innings SMALLINT NOT NULL, over_number INTEGER NOT NULL, ball_number INTEGER NOT NULL,
  runs INTEGER NOT NULL DEFAULT 0, extra_runs INTEGER NOT NULL DEFAULT 0, extra_type TEXT, wicket BOOLEAN NOT NULL DEFAULT FALSE,
  is_legal BOOLEAN NOT NULL, commentary TEXT NOT NULL, ai_commentary TEXT, total_runs INTEGER NOT NULL, total_wickets INTEGER NOT NULL,
  legal_balls INTEGER NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(match_id, seq)
);
CREATE INDEX IF NOT EXISTS balls_match_seq_idx ON balls(match_id, seq);
CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGSERIAL PRIMARY KEY, match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, cycle_number INTEGER NOT NULL,
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 1 AND 500), moderation_status TEXT NOT NULL DEFAULT 'approved' CHECK (moderation_status IN ('approved', 'flagged')), moderation_reason TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS chat_messages_match_id_idx ON chat_messages(match_id, id);
CREATE TABLE IF NOT EXISTS predictions (
  id BIGSERIAL PRIMARY KEY, user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE, cycle_number INTEGER NOT NULL,
  predicted_team TEXT NOT NULL, points INTEGER, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, match_id, cycle_number)
);
INSERT INTO matches(id,team_a,team_b,batting_team,bowling_team,is_demo) VALUES('demo','India','Australia','India','Australia',true) ON CONFLICT DO NOTHING;
