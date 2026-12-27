import test from 'node:test';
import assert from 'node:assert/strict';
import { validateListQuery } from '../src/repositories/matchRepositoryV3.js';

test('multi-match list validation accepts pagination and live filter', () => {
  assert.deepEqual(validateListQuery({ status: 'live', page: '2', limit: '20' }), { status: 'live', page: 2, limit: 20 });
});
test('multi-match list validation rejects invalid filter values', () => {
  assert.match(validateListQuery({ status: 'unknown' }).error, /status/);
  assert.match(validateListQuery({ page: '0' }).error, /page/);
  assert.match(validateListQuery({ limit: '101' }).error, /limit/);
});
