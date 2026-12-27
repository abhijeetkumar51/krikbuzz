ALTER TABLE matches ADD COLUMN IF NOT EXISTS predictions_locked BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS result_team TEXT;

CREATE TABLE IF NOT EXISTS predictions (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  cycle_number INTEGER NOT NULL,
  predicted_team TEXT NOT NULL,
  points INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, match_id, cycle_number)
);
CREATE INDEX IF NOT EXISTS predictions_match_cycle_idx ON predictions(match_id, cycle_number);
