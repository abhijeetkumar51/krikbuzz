import { pool } from '../config/db.js';
import { applyDelivery, startNewCycle } from './scoreEngine.js';
import { commentary } from './commentary.js';
import { ballView,viewMatch } from './matchService.js';
import { scoreCyclePredictions } from '../repositories/predictionRepository.js';

const workingMatches = new Set();
function randomDelivery() { const n = Math.random(); if (n < 0.05) return { runs: 0, extraRuns: 1, extraType: 'wide', wicket: false }; if (n < 0.08) return { runs: 0, extraRuns: 1, extraType: 'no-ball', wicket: false }; if (n < 0.13) return { runs: 0, extraRuns: 0, extraType: null, wicket: true }; const x = Math.random(); return { runs: x < 0.27 ? 0 : x < 0.58 ? 1 : x < 0.72 ? 2 : x < 0.76 ? 3 : x < 0.91 ? 4 : 6, extraRuns: 0, extraType: null, wicket: false }; }

export async function generateBall(matchId,interval=3000) {
  if (workingMatches.has(matchId)) return null;
  workingMatches.add(matchId); let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    const { rows: [current] } = await client.query('SELECT * FROM matches WHERE id=$1 AND (next_tick IS NULL OR next_tick<=clock_timestamp()) FOR UPDATE SKIP LOCKED', [matchId]);
    if (!current || !current.simulator_enabled || !['live', 'completed'].includes(current.status)) { await client.query('ROLLBACK'); return null; }
    let state = { ...current, legalBalls: current.legal_balls };
    if (current.status === 'completed') state = startNewCycle(state);
    const delivery = randomDelivery(); const result = applyDelivery(state, delivery); const next = result.state;
    const seq = Number(current.last_seq) + 1; const over = Math.floor(state.legalBalls / 6); const ball = (state.legalBalls % 6) + 1;
    const predictionsLocked = next.innings !== 1;
    const winner = next.runs===next.target-1 ? null : next.status === 'completed' ? (next.target && next.runs >= next.target ? next.batting_team : next.bowling_team) : null;
    const updated=await client.query(`UPDATE matches SET next_tick=clock_timestamp()+$15*interval '1 millisecond', batting_team=$2,bowling_team=$3,innings=$4,runs=$5,wickets=$6,legal_balls=$7,extras=$8,target=$9,status=$10,cycle_number=$11,last_seq=$12,predictions_locked=$13,result_team=$14,started_at=COALESCE(started_at,NOW()),completed_at=CASE WHEN $10='completed' THEN NOW() ELSE NULL END,updated_at=NOW() WHERE id=$1 RETURNING *`, [matchId, next.batting_team, next.bowling_team, next.innings, next.runs, next.wickets, next.legalBalls, next.extras, next.target, next.status, next.cycle_number, seq, predictionsLocked, winner, interval]);
    if (next.status==='completed') await scoreCyclePredictions(client, { matchId, cycleNumber: state.cycle_number, winner });
    const { rows: [saved] } = await client.query(`INSERT INTO balls(match_id,seq,cycle_number,innings,over_number,ball_number,runs,extra_runs,extra_type,wicket,is_legal,commentary,total_runs,total_wickets,legal_balls) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`, [matchId, seq, state.cycle_number, state.innings, over, ball, delivery.runs, delivery.extraRuns, delivery.extraType, delivery.wicket, result.isLegal, commentary(delivery), state.runs+delivery.runs+delivery.extraRuns,state.wickets+Number(delivery.wicket),state.legalBalls+Number(result.isLegal)]);
    await client.query('COMMIT'); return {...ballView(saved),match:viewMatch(updated.rows[0])};
  } catch (error) { if (client) await client.query('ROLLBACK'); throw error; } finally { client?.release(); workingMatches.delete(matchId); }
}
