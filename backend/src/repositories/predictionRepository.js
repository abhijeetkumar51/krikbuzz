import { pool } from '../config/db.js';

export async function upsertPrediction({ userId, matchId, cycleNumber, predictedTeam }) {
  const { rows } = await pool.query(
    `INSERT INTO predictions(user_id, match_id, cycle_number, predicted_team)
     SELECT $1, id, cycle_number, $4 FROM matches WHERE id=$2 AND cycle_number=$3 AND status='live' AND innings=1 AND NOT predictions_locked FOR SHARE
     ON CONFLICT(user_id, match_id, cycle_number)
     DO UPDATE SET predicted_team = EXCLUDED.predicted_team, updated_at = NOW()
     RETURNING *`,
    [userId, matchId, cycleNumber, predictedTeam],
  );
  return rows[0];
}
export async function findPrediction({ userId, matchId, cycleNumber }) {
  const { rows } = await pool.query('SELECT * FROM predictions WHERE user_id=$1 AND match_id=$2 AND cycle_number=$3', [userId, matchId, cycleNumber]);
  return rows[0] || null;
}
export async function scoreCyclePredictions(client, { matchId, cycleNumber, winner }) {
  await client.query('UPDATE predictions SET points = CASE WHEN predicted_team = $1 THEN 10 ELSE 0 END, updated_at = NOW() WHERE match_id = $2 AND cycle_number = $3', [winner, matchId, cycleNumber]);
}
