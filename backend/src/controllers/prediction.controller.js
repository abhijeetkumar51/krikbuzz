import { getMatch } from '../services/matchService.js';
import { findPrediction, upsertPrediction } from '../repositories/predictionRepository.js';
import { predictionStatus, validatePredictedTeam } from '../services/predictionService.js';

const publicPrediction = (prediction) => prediction && ({ id: prediction.id, matchId: prediction.match_id, cycle: prediction.cycle_number, predictedTeam: prediction.predicted_team, points: prediction.points, createdAt: prediction.created_at, updatedAt: prediction.updated_at });

export async function getMine(req, res, next) {
  try {
    const match = await getMatch(req.params.id);
    if (!match) return res.status(404).json({ error: 'Match not found' });
    const prediction = await findPrediction({ userId: req.user.id, matchId: match.id, cycleNumber: match.cycle_number });
    return res.json({ prediction: publicPrediction(prediction), locked: predictionStatus(match).locked });
  } catch (error) { return next(error); }
}
export async function save(req, res, next) {
  try {
    const match = await getMatch(req.params.id);
    if (!match) return res.status(404).json({ error: 'Match not found' });
    const status = predictionStatus(match);
    if (status.locked) return res.status(423).json({ error: status.reason });
    if (!validatePredictedTeam(match, req.body.predictedTeam)) return res.status(400).json({ error: 'Choose one of the two match teams.' });
    const prediction = await upsertPrediction({ userId: req.user.id, matchId: match.id, cycleNumber: match.cycle_number, predictedTeam: req.body.predictedTeam });
    if(!prediction)return res.status(423).json({error:'Predictions have closed.'});
    return res.status(201).json({ prediction: publicPrediction(prediction), locked: false });
  } catch (error) { return next(error); }
}
