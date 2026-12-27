import { pool } from '../config/db.js';

export async function createMatch({ id, teamA, teamB }) {
  const { rows } = await pool.query(`INSERT INTO matches(id,team_a,team_b,batting_team,bowling_team,status,simulator_enabled) VALUES($1,$2,$3,$2,$3,'paused',FALSE) RETURNING *`, [id, teamA, teamB]);
  return rows[0];
}
export async function updateMatchOperation(id, operation) {
  const updates = {
    start: `simulator_enabled=TRUE,status='live', started_at=COALESCE(started_at,NOW()), completed_at=NULL`,
    pause: `status='paused'`, resume: `status='live'`, complete: `status='completed', simulator_enabled=FALSE, completed_at=NOW()`,
    simulatorStart: `simulator_enabled=TRUE`, simulatorStop: `simulator_enabled=FALSE`,
  };
  const { rows } = await pool.query(`UPDATE matches SET ${updates[operation]}, updated_at=NOW() WHERE id=$1 AND status<>'completed' RETURNING *`, [id]);
  return rows[0] || null;
}
export async function activeSimulatorMatches() {
  const { rows } = await pool.query(`SELECT id FROM matches WHERE (next_tick IS NULL OR next_tick<=clock_timestamp()) AND simulator_enabled=TRUE AND status IN ('live','completed') ORDER BY id`);
  return rows;
}
