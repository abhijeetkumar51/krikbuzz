import { pool } from '../config/db.js';

const select = `SELECT c.id, c.match_id, c.cycle_number, c.message, c.created_at, u.id AS user_id, u.name AS user_name, u.role AS user_role FROM chat_messages c JOIN users u ON u.id=c.user_id`;
export async function listChat(matchId, since = 0) {
  const { rows } = await pool.query(`${select} WHERE c.match_id=$1 AND c.id>$2 AND c.moderation_status='approved' ORDER BY c.id ASC LIMIT 100`, [matchId, since]);
  return rows;
}
export async function createChat({ matchId, cycleNumber, userId, message, moderationStatus = 'approved', moderationReason = null }) {
  const { rows } = await pool.query(
    `WITH created AS (INSERT INTO chat_messages(match_id, user_id, cycle_number, message, moderation_status, moderation_reason) VALUES($1,$2,$3,$4,$5,$6) RETURNING *)
     ${select.replace('FROM chat_messages c', 'FROM created c')} WHERE c.id = (SELECT id FROM created)`,
    [matchId, userId, cycleNumber, message, moderationStatus, moderationReason],
  );
  return rows[0];
}
export function chatView(row) { return { type: 'chat', id: Number(row.id), matchId: row.match_id, cycle: row.cycle_number, message: row.message, createdAt: row.created_at, user: { id: row.user_id, name: row.user_name, role: row.user_role } }; }
export async function listFlaggedChat() {
  const { rows } = await pool.query(`SELECT c.id, c.match_id, c.cycle_number, c.message, c.created_at, c.moderation_reason, u.id AS user_id, u.name AS user_name, u.role AS user_role FROM chat_messages c JOIN users u ON u.id=c.user_id WHERE c.moderation_status='flagged' ORDER BY c.created_at ASC LIMIT 100`);
  return rows;
}
export async function approveChat(id) {
  const { rows } = await pool.query(
    `WITH changed AS (UPDATE chat_messages SET moderation_status='approved', moderation_reason=NULL WHERE id=$1 AND moderation_status='flagged' RETURNING *)
     ${select.replace('FROM chat_messages c', 'FROM changed c')} WHERE c.id=(SELECT id FROM changed)`,
    [id],
  );
  return rows[0] || null;
}
export async function removeChat(id) {
  const { rows } = await pool.query('DELETE FROM chat_messages WHERE id=$1 AND moderation_status=\'flagged\' RETURNING id', [id]);
  return rows[0] || null;
}
export async function chatCounts() {
  const { rows } = await pool.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE moderation_status='flagged')::int AS flagged FROM chat_messages`);
  return rows[0];
}
