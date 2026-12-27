import { getLeaderboard } from '../repositories/leaderboardRepository.js';

export async function list(req, res, next) {
  const requested = Number(req.query.limit || 20);
  const limit = Number.isInteger(requested) ? Math.min(Math.max(requested, 1), 100) : 20;
  try { return res.json({ leaderboard: await getLeaderboard(limit) }); } catch (error) { return next(error); }
}
