import test from 'node:test';
import assert from 'node:assert/strict';
import { applyDelivery, overs, runRate, startNewCycle } from '../src/services/scoreEngine.js';

const base = () => ({ team_a: 'India', team_b: 'Australia', batting_team: 'India', bowling_team: 'Australia', innings: 1, runs: 0, wickets: 0, legalBalls: 0, extras: 0, target: null, status: 'live', cycle_number: 1 });
const ball = (runs, extraType = null, wicket = false) => ({ runs, extraRuns: extraType ? 1 : 0, extraType, wicket });

test('adds normal runs and legal deliveries', () => {
  const r = applyDelivery(base(), ball(2));
  assert.equal(r.state.runs, 2); assert.equal(r.state.legalBalls, 1); assert.equal(r.isLegal, true);
});
test('counts boundaries as legal balls', () => {
  const r = applyDelivery(base(), ball(4));
  assert.equal(r.state.runs, 4); assert.equal(r.state.legalBalls, 1);
});
test('wide adds an extra but no legal ball', () => {
  const r = applyDelivery(base(), ball(0, 'wide'));
  assert.deepEqual([r.state.runs, r.state.extras, r.state.legalBalls, r.isLegal], [1, 1, 0, false]);
});
test('no-ball adds an extra but no legal ball', () => {
  const r = applyDelivery(base(), ball(4, 'no-ball'));
  assert.deepEqual([r.state.runs, r.state.extras, r.state.legalBalls, r.isLegal], [5, 1, 0, false]);
});
test('tenth wicket ends the first innings without exceeding ten', () => {
  const r = applyDelivery({ ...base(), wickets: 9, runs: 100 }, ball(0, null, true));
  assert.equal(r.state.innings, 2);
  assert.equal(r.state.target, 101);
  assert.equal(r.state.wickets, 0);
});
test('six legal balls complete an over', () => {
  let state = base(); for (let i = 0; i < 6; i += 1) state = applyDelivery(state, ball(0)).state;
  assert.equal(state.legalBalls, 6); assert.equal(overs(state.legalBalls), '1.0');
});
test('run rate handles legal balls and zero balls', () => {
  assert.equal(runRate(62, 62), 6); assert.equal(runRate(0, 0), 0); assert.equal(overs(62), '10.2');
});
test('first innings transitions after twenty overs', () => {
  const r = applyDelivery({ ...base(), runs: 140, legalBalls: 119 }, ball(1));
  assert.equal(r.state.innings, 2); assert.equal(r.state.target, 142); assert.equal(r.state.runs, 0);
});
test('second innings completes on target', () => {
  const r = applyDelivery({ ...base(), innings: 2, target: 10, runs: 9 }, ball(1));
  assert.equal(r.state.status, 'completed');
});
test('new match cycle resets score but increments cycle', () => {
  const next = startNewCycle({ ...base(), runs: 180, wickets: 7, legalBalls: 120, status: 'completed' });
  assert.deepEqual([next.cycle_number, next.runs, next.wickets, next.legalBalls, next.innings, next.status], [2, 0, 0, 0, 1, 'live']);
});
