import WebSocket from '../backend/node_modules/ws/wrapper.mjs';

const CLIENTS = Number(process.env.CLIENTS || 50);
const DURATION_MS = Number(process.env.DURATION_MS || 30_000);
const apiUrl = process.env.API_URL || 'http://localhost:5000';
const baseWsUrl = process.env.WS_URL || 'ws://localhost:5000/ws?matchId=demo';
const stats = { connected: 0, deliveries: 0, duplicates: 0, outOfOrder: 0, missing: 0, latencyTotal: 0, latencyCount: 0, latencyMin: Infinity, latencyMax: 0, clients: [] };

async function main() {
  const match = await fetch(`${apiUrl}/api/matches/demo`).then((response) => {
    if (!response.ok) throw new Error(`Could not load demo match (${response.status})`);
    return response.json();
  });
  const initialSeq = match.latestSeq;
  const url = new URL(baseWsUrl);
  url.searchParams.set('matchId', 'demo');
  url.searchParams.set('since', String(initialSeq));

  for (let i = 0; i < CLIENTS; i += 1) {
    const client = { last: initialSeq, count: 0 };
    stats.clients.push(client);
    const ws = new WebSocket(url);
    ws.on('open', () => { stats.connected += 1; });
    ws.on('message', (raw) => {
      const ball = JSON.parse(raw);
      if (ball.seq <= client.last) stats.duplicates += 1;
      else {
        if (ball.seq !== client.last + 1) { stats.outOfOrder += 1; stats.missing += ball.seq - client.last - 1; }
        client.last = ball.seq; client.count += 1; stats.deliveries += 1;
        const latency = Date.now() - new Date(ball.createdAt).getTime();
        if (Number.isFinite(latency) && latency >= 0) {
          stats.latencyTotal += latency; stats.latencyCount += 1;
          stats.latencyMin = Math.min(stats.latencyMin, latency); stats.latencyMax = Math.max(stats.latencyMax, latency);
        }
      }
    });
  }

  setTimeout(() => {
    console.table([{
      clientsRequested: CLIENTS,
      connected: stats.connected,
      deliveries: stats.deliveries,
      missing: stats.missing,
      duplicates: stats.duplicates,
      outOfOrder: stats.outOfOrder,
      averageLatencyMs: stats.latencyCount ? Math.round(stats.latencyTotal / stats.latencyCount) : 'n/a',
      minLatencyMs: stats.latencyCount ? stats.latencyMin : 'n/a',
      maxLatencyMs: stats.latencyCount ? stats.latencyMax : 'n/a',
    }]);
    process.exitCode = stats.connected === CLIENTS && !stats.missing && !stats.duplicates && !stats.outOfOrder ? 0 : 1;
  }, DURATION_MS);
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
