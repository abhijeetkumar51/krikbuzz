import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEmail, validateRegistration } from '../src/services/authService.js';

test('registration validation accepts a valid fan account', () => {
  assert.equal(validateRegistration({ name: 'Asha', email: 'asha@example.com', password: 'safe-pass-123' }), null);
});
test('registration validation rejects malformed data', () => {
  assert.match(validateRegistration({ name: 'A', email: 'asha@example.com', password: 'safe-pass-123' }), /Name/);
  assert.match(validateRegistration({ name: 'Asha', email: 'invalid', password: 'safe-pass-123' }), /email/i);
  assert.match(validateRegistration({ name: 'Asha', email: 'asha@example.com', password: 'short' }), /Password/);
});
test('email normalization is stable', () => {
  assert.equal(normalizeEmail('  ASHA@Example.COM '), 'asha@example.com');
});
