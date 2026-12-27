import { pool } from '../config/db.js';

export async function getLeaderboard(limit = 50) {
  const { rows } = await pool.query(
    `WITH stats AS (
      SELECT u.id, u.name, u.role, u.created_at,
        COUNT(p.id)::int AS predictions,
        COUNT(*) FILTER (WHERE p.points = 10)::int AS correct_predictions,
        COALESCE(SUM(COALESCE(p.points, 0)), 0)::int AS points
      FROM users u
      LEFT JOIN predictions p ON p.user_id = u.id
      GROUP BY u.id
    )
    SELECT id, name, role, predictions, correct_predictions, points,
      RANK() OVER (ORDER BY points DESC, correct_predictions DESC, predictions ASC, created_at ASC)::int AS rank
    FROM stats
    ORDER BY rank, name
    LIMIT $1`,
    [limit],
  );
  return rows.map((row) => ({ ...row, rank: Number(row.rank), predictions: Number(row.predictions), correct_predictions: Number(row.correct_predictions), points: Number(row.points) }));
}
