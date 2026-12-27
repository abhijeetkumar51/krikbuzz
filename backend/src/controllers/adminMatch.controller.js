import { createMatch, updateMatchOperation } from '../repositories/adminMatchRepository.js';
import { viewMatch } from '../services/matchService.js';
import { publishRealtime } from '../services/realtimeBus.js';

const validId = /^[a-z0-9][a-z0-9-]{1,48}$/;

export async function create(req, res, next) {
  try {
    const id = typeof req.body.id === 'string' ? req.body.id.trim().toLowerCase() : '';
    const teamA = typeof req.body.teamA === 'string' ? req.body.teamA.trim() : '';
    const teamB = typeof req.body.teamB === 'string' ? req.body.teamB.trim() : '';
    if (!validId.test(id) || !teamA || !teamB || teamA.length>80 || teamB.length>80 || teamA.toLowerCase() === teamB.toLowerCase()) return res.status(400).json({ error: 'Provide a unique lowercase match id and two different teams.' });
    const match = await createMatch({ id, teamA, teamB });
    return res.status(201).json({ match: viewMatch(match) });
  } catch (error) { if (error.code === '23505') return res.status(409).json({ error: 'Match id already exists.' }); return next(error); }
}
export function operation(operation) {
  return async (req, res, next) => {
    try {
      const match = await updateMatchOperation(req.params.id, operation);
      if (!match) return res.status(404).json({ error: 'Match not found' });
      
      const payload = { type: 'match_status', match:viewMatch(match), matchId: match.id, status: match.status, simulatorEnabled: match.simulator_enabled, innings: match.innings, cycle: match.cycle_number };
      await publishRealtime(payload);
      return res.json({ match: viewMatch(match) });
    } catch (error) { return next(error); }
  };
}
