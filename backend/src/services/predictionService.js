export function predictionStatus(match) {
  const locked = match.status !== 'live' || Boolean(match.predictions_locked) || match.innings !== 1;
  return { locked, reason: locked ? 'Predictions are locked for this match cycle.' : null };
}
export function validatePredictedTeam(match, predictedTeam) {
  return [match.team_a, match.team_b].includes(predictedTeam);
}
