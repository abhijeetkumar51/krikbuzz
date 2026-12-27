const api = process.env.API_URL || 'http://localhost:5000';
const unique = `phase2-${Date.now()}@example.test`;

async function request(path, options = {}) {
  const response = await fetch(`${api}${path}`, { headers: { 'Content-Type': 'application/json', ...options.headers }, ...options });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(`${path} returned ${response.status}: ${body?.error || 'unknown error'}`);
  return body;
}

try {
  const account = await request('/api/auth/register', { method: 'POST', body: JSON.stringify({ name: 'Phase Two Check', email: unique, password: 'phase2-check-password' }) });
  const authorization = { Authorization: `Bearer ${account.token}` };
  const me = await request('/api/auth/me', { headers: authorization });
  const match = await request('/api/matches/demo');
  const leaderboard = await request('/api/leaderboard?limit=20');
  const chat = await request('/api/matches/demo/chat?since=0');
  console.table([{ accountRole: me.user.role, match: match.id, cycle: match.cycle, leaderboardEntries: leaderboard.leaderboard.length, chatMessages: chat.messages.length, predictionLocked: match.predictionsLocked }]);
  console.log('Phase 2 REST verification passed.');
} catch (error) { console.error(`Phase 2 verification failed: ${error.message}`); process.exitCode = 1; }
