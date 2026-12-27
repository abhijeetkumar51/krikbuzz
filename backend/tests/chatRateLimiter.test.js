import test from 'node:test';
import assert from 'node:assert/strict';
import { createChatRateLimiter } from '../src/services/chatRateLimiter.js';

test('chat limiter permits messages within its configured limit', () => {
  let time = 1_000;
  const limiter = createChatRateLimiter({ limit: 2, windowMs: 1_000, now: () => time });
  assert.equal(limiter.consume('fan-a').allowed, true);
  assert.equal(limiter.consume('fan-a').allowed, true);
  assert.equal(limiter.consume('fan-b').allowed, true);
});

test('chat limiter rejects excess messages and provides retry time', () => {
  let time = 1_000;
  const limiter = createChatRateLimiter({ limit: 2, windowMs: 1_000, now: () => time });
  limiter.consume('fan-a'); limiter.consume('fan-a');
  time += 250;
  const result = limiter.consume('fan-a');
  assert.equal(result.allowed, false);
  assert.equal(result.retryAfterMs, 750);
  time += 750;
  assert.equal(limiter.consume('fan-a').allowed, true);
});
