import { pool } from '../config/db.js';

const statuses = new Set(['live', 'paused', 'completed']);
export async function listMatches({ status, page, limit }) {
  const where = status ? 'WHERE status = $1' : ''; const values = status ? [status] : [];
  const count = await pool.query(`SELECT COUNT(*)::int AS total FROM matches ${where}`, values);
  const offset = (page - 1) * limit;
  const rows = await pool.query(`SELECT * FROM matches ${where} ORDER BY updated_at DESC, id ASC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`, [...values, limit, offset]);
  return { matches: rows.rows, total: count.rows[0].total };
}
export function validateListQuery(query) {
  const status = query.status; const page = Number(query.page || 1); const limit = Number(query.limit || 20);
  if (status && !statuses.has(status)) return { error: 'status must be live, paused, or completed' };
  if (page>1000000 || !Number.isInteger(page) || page < 1) return { error: 'page must be a positive integer' };
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) return { error: 'limit must be an integer between 1 and 100' };
  return { status, page, limit };
}
