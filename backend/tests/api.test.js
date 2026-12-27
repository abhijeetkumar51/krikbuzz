import test from 'node:test';
import assert from 'node:assert/strict';

const enabled = process.env.RUN_INTEGRATION === '1';
const base = process.env.API_URL || 'http://localhost:5000';

test('health, match details, history filtering, and invalid parameters', { skip: !enabled }, async () => {
  const health = await fetch(`${base}/api/health`);
  assert.deepEqual(await health.json(), { status: 'ok' });

  const matches = await fetch(`${base}/api/matches`);
  assert.ok((await matches.json()).matches.some((match) => match.id === 'demo'));

  const detail = await fetch(`${base}/api/matches/demo`);
  const match = await detail.json();
  assert.equal(match.id, 'demo');

  const history = await fetch(`${base}/api/matches/demo/balls?since=${match.latestSeq}`);
  const data=await history.json();
  data.balls.forEach((b,i)=>assert.equal(b.seq,match.latestSeq+i+1));

  assert.equal((await fetch(`${base}/api/matches/missing`)).status, 404);
  assert.equal((await fetch(`${base}/api/matches/demo/balls?since=-1`)).status, 400);
});
