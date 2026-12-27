export const BALLS_PER_OVER = 6;
export function overs(legalBalls) { return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`; }
export function runRate(runs, legalBalls) { return legalBalls ? Number(((runs * 6) / legalBalls).toFixed(2)) : 0; }
export function startNewCycle(match) {
  return {
    ...match,
    batting_team: match.team_a,
    bowling_team: match.team_b,
    innings: 1,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    extras: 0,
    target: null,
    status: 'live',
    cycle_number: match.cycle_number + 1,
    predictions_locked: false,
    result_team: null,
  };
}
export function applyDelivery(state, delivery) {
  const legal = delivery.extraType !== 'wide' && delivery.extraType !== 'no-ball';
  const runs = delivery.runs + (delivery.extraRuns || 0);
  const wickets = state.wickets + (delivery.wicket && state.wickets < 10 ? 1 : 0);
  const legalBalls = state.legalBalls + (legal ? 1 : 0);
  const next = { ...state, runs: state.runs + runs, wickets, legalBalls, extras: state.extras + (delivery.extraRuns || 0) };
  const inningsOver = legalBalls >= 20 * BALLS_PER_OVER || wickets >= 10;
  if (state.innings === 2 && state.target && next.runs >= state.target) next.status = 'completed';
  else if (inningsOver && state.innings === 1) Object.assign(next, { innings: 2, batting_team: state.bowling_team, bowling_team: state.batting_team, runs: 0, wickets: 0, legalBalls: 0, extras: 0, target: state.runs + runs + 1 });
  else if (inningsOver) next.status = 'completed';
  return { state: next, isLegal: legal };
}
