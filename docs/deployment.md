# Deployment

Run the PowerShell commands from the project root. Use Node.js 24 and Docker Compose.

## Before you start

- Run `node scripts/preflight.mjs` and review the staged files for secrets.
- Check that [CI](../.github/workflows/ci.yml) passed for the revision you're deploying. It runs tests, audits dependencies and builds the containers. Deployment is manual.
- Back up the database before upgrading. Use a fresh shell so local test variables don't override production settings.

## Production setup

Copy `.env.production.example` to `.env.production` on the host for the first deployment. Keep it out of Git.

| Setting | Value |
| --- | --- |
| `POSTGRES_PASSWORD`, `JWT_SECRET` | Separate random hex strings of at least 32 characters each |
| `CORS_ORIGIN` | Public HTTPS origin without a trailing slash |
| `HTTP_PORT` | Local Nginx port, default 8080 |
| `WS_IP_LIMIT` | Connections per IP per backend, default 40 |
| `LOG_LEVEL` | Defaults to info |

Groq is optional. Keep `GROQ_API_KEY` on the backend. Set `GROQ_MODERATION_ENABLED=true` to send chat messages for moderation. Production sessions use one-hour bearer tokens stored in the browser.

```powershell
node scripts/preflight.mjs --env .env.production
if ($LASTEXITCODE -ne 0) { throw 'Fix production settings before continuing' }
function Invoke-KrikbuzzCompose { docker compose --env-file .env.production -p krikbuzzprod -f docker-compose.prod.yml @args }
Invoke-KrikbuzzCompose config --quiet
if ($LASTEXITCODE -ne 0) { throw 'Invalid Compose configuration' }
Invoke-KrikbuzzCompose up --build --wait --scale backend=2
Invoke-KrikbuzzCompose exec -T --index 1 backend npm run migrate:status
Invoke-RestMethod http://127.0.0.1:8080/api/health
Invoke-RestMethod http://127.0.0.1:8080/api/ready
Invoke-KrikbuzzCompose exec -T --index 1 backend wget -qO- http://127.0.0.1:5000/metrics
```

## Proxy and monitoring

Nginx binds to loopback. Terminate TLS on the VM using a certificate for the configured domain, redirect HTTP to HTTPS, and forward to port 8080 using HTTP/1.1 with Upgrade and Connection headers and at least a 90 second idle timeout. For a host proxy configure nginx real_ip_header and set_real_ip_from for only its trusted address so per-IP limits distinguish clients. Confirm the browser uses wss://your-domain.example/ws.

PostgreSQL and Redis have no published ports. Scrape each backend internally on /metrics. Health indicates liveness. Readiness returns 503 on database failure or degraded Redis. JSON logs contain event and request IDs. Metrics include HTTP duration and count, active sockets, nonzero cursor connections as a reconnect estimate, delivery and broadcast timings, database, simulator and Redis errors.

## Matches

Admin bearer tokens authorize POST /api/admin/matches with JSON `{"id":"cup-01","teamA":"North","teamB":"South"}`. New matches are paused. Use POST with the same match ID and one of `start`, `pause`, `resume`, `complete`, `simulator/start` or `simulator/stop`. Start enables simulation. Manual completion ends simulation. Natural completion starts another cycle on the next tick. Successful administrative changes write audit_logs in the same transaction. Match changes also write operational_events. Fans can use /?match=cup-01 or select one of the first 100 listed matches. List additional pages via the API.

PostgreSQL row locks and a persisted next_tick coordinate writers. Each replica forwards local commits immediately and publishes to match:<id>:balls or the corresponding chat, commentary or match_status channel. Redis subscribers ignore self-echoes. Clients connect at /ws?matchId=cup-01&since=0 and receive a synced frame after replay. Send chat JWTs in the chat payload over WSS. Heartbeats expire inactive clients and the hub limits payloads to 4096 bytes. On Redis loss, local broadcasts and scoring continue. Limits become local and other replicas can miss transient chat and commentary. Sequence gaps trigger reconnect and REST recovery. PostgreSQL remains authoritative.

## Backup and rollback

Use the PowerShell function from Production setup. Keep encrypted copies off the VM. These commands use binary-safe Docker copies and restore into a fresh database.

```powershell
$stamp=Get-Date -Format yyyyMMddHHmmss
Invoke-KrikbuzzCompose exec -T postgres pg_dump -U postgres -Fc -f /tmp/kb.dump krikbuzz
Invoke-KrikbuzzCompose cp postgres:/tmp/kb.dump "./kb-$stamp.dump"
Invoke-KrikbuzzCompose cp "./kb-$stamp.dump" postgres:/tmp/restore.dump
Invoke-KrikbuzzCompose exec -T postgres createdb -U postgres "restore_$stamp"
Invoke-KrikbuzzCompose exec -T postgres pg_restore --exit-on-error -U postgres -d "restore_$stamp" /tmp/restore.dump
```

Before rollout record image digests, test the restore, check migration state and verify CI. Confirm health, readiness, private DB ports, metrics, WSS replay, audit rows and persistence after restart. To roll back, rebuild the previous known-good revision with the same project and volumes if schema compatible. Otherwise stop writers, preserve the current database and verify the restored copy before switching DATABASE_URL to it. Never remove live volumes.

## Troubleshooting

If readiness fails, inspect service health and backend logs. For 403 check the origin and role. For connection closures check the proxy timeout and WS_IP_LIMIT (40 per production replica). For EADDRINUSE use the existing listener or select another port.

## Integration and load tests

Use a disposable Compose project and a free port 18088. The checks create test accounts and restart Redis and PostgreSQL. On Windows, install Chrome. On Linux, run `npx playwright install --with-deps chromium` in `frontend` first.

```powershell
$env:POSTGRES_PASSWORD=[guid]::NewGuid().ToString('N')
$env:JWT_SECRET=[guid]::NewGuid().ToString('N')
$env:CORS_ORIGIN='http://127.0.0.1:18088'
$env:HTTP_PORT='18088'
$env:WS_IP_LIMIT='600'
docker compose -p kbverify88 -f docker-compose.prod.yml up --wait --build --scale backend=2
$env:API_URL=$env:CORS_ORIGIN
$env:WS_URL='ws://127.0.0.1:18088/ws?matchId=demo'
$env:RUN_INTEGRATION='1'
npm --prefix backend test
npm --prefix frontend run test:ui
node scripts/load500.mjs
node scripts/verify-stack.mjs kbverify88
docker compose -p kbverify88 -f docker-compose.prod.yml down
```

Latest local Docker Desktop verification through Nginx with two backend replicas passed 31 backend tests with zero skipped and 8 browser tests. With the single-IP test allowance raised to 600, 500/500 clients connected and 500/500 recovered after deliberate disconnection. Zero connection errors, missing, duplicate or out-of-order deliveries. For 2,301 live samples, latency from database timestamp to receipt averaged 39.21 ms and peaked at 67 ms. Client process RSS was 81,801,216 bytes. CPU was not sampled. This short run measures local performance only.
