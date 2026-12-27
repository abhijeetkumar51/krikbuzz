import { listChat, chatView } from '../repositories/chatRepository.js';
import { getMatch } from '../services/matchService.js';

export async function history(req, res, next) {
  try {
    const since = Number(req.query.since || 0);
    if (!Number.isInteger(since) || since < 0) return res.status(400).json({ error: 'since must be a non-negative integer' });
    if (!await getMatch(req.params.id)) return res.status(404).json({ error: 'Match not found' });
    return res.json({ messages: (await listChat(req.params.id, since)).map(chatView) });
  } catch (error) { return next(error); }
}
