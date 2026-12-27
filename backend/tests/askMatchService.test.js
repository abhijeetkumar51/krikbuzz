import test from 'node:test';
import assert from 'node:assert/strict';
import { isAskMatchConfigured } from '../src/services/askMatchService.js';

test('Ask the Match configuration check is explicit', () => {
  assert.equal(isAskMatchConfigured(''), false);
  assert.equal(isAskMatchConfigured(null), false);
  assert.equal(isAskMatchConfigured('groq-test-key'), true);
});
