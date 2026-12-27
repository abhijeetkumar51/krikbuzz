INSERT INTO matches (id, team_a, team_b, batting_team, bowling_team)
VALUES ('demo', 'India', 'Australia', 'India', 'Australia')
ON CONFLICT (id) DO NOTHING;
