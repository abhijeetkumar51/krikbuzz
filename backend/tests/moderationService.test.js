import test from 'node:test';
import assert from 'node:assert/strict';
import { moderateChat, moderateChatWithAi } from '../src/services/moderationService.js';

test('moderation allows ordinary match chat', () => {
  assert.deepEqual(moderateChat('What a brilliant cover drive!'), { action: 'approve', reason: null });
});
test('moderation blocks high-confidence unsafe content', () => {
  assert.deepEqual(moderateChat('kys'), { action: 'block', reason: 'unsafe_content' });
});
test('moderation flags links and repetitive spam for review', () => {
  assert.equal(moderateChat('Visit https://example.com now').action, 'flag');
  assert.equal(moderateChat('aaaaaaaaaaa').action, 'flag');
});
test('AI moderation retains immediate local blocks before any provider request', async () => {
  assert.deepEqual(await moderateChatWithAi('kill yourself'), { action: 'block', reason: 'unsafe_content' });
});
