import { pool } from '../config/db.js';
import { overs, runRate } from './scoreEngine.js';
export function viewMatch(row) { return { ...row, overs: overs(row.legal_balls), runRate: runRate(row.runs, row.legal_balls), cycle: row.cycle_number, latestSeq: Number(row.last_seq), predictionsLocked: row.status!=='live'|| row.predictions_locked || row.innings !== 1 }; }
export async function getMatch(id) { const { rows } = await pool.query('SELECT * FROM matches WHERE id=$1', [id]); return rows[0] ? viewMatch(rows[0]) : null; }
export async function getBalls(id, since,limit=null) { const { rows } = await pool.query('SELECT * FROM balls WHERE match_id=$1 AND seq>$2 ORDER BY seq ASC LIMIT $3', [id, since,limit]); return rows.map(ballView); }
export function ballView(b) { return { type:'ball', matchId:b.match_id, seq:Number(b.seq), cycle:b.cycle_number, innings:b.innings, over:b.over_number, ball:b.ball_number, runs:b.runs, extraRuns:b.extra_runs, extraType:b.extra_type, wicket:b.wicket, isLegal:b.is_legal, totalRuns:b.total_runs, totalWickets:b.total_wickets, legalBalls:b.legal_balls, commentary:b.ai_commentary || b.commentary, templateCommentary:b.commentary, createdAt:b.created_at }; }
