import test from 'node:test';
import assert from 'node:assert/strict';
import { predictionStatus, validatePredictedTeam } from '../src/services/predictionService.js';

const match = { team_a: 'India', team_b: 'Australia', status: 'live', innings: 1, predictions_locked: false };
test('first-innings predictions accept only match teams', () => {
  assert.equal(predictionStatus(match).locked, false);
  assert.equal(validatePredictedTeam(match, 'India'), true);
  assert.equal(validatePredictedTeam(match, 'Australia'), true);
  assert.equal(validatePredictedTeam(match, 'England'), false);
});
test('predictions lock on second innings or completed match', () => {
  assert.equal(predictionStatus({ ...match, innings: 2 }).locked, true);
  assert.equal(predictionStatus({ ...match, status: 'completed' }).locked, true);
});
