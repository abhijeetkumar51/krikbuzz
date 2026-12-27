# Krikbuzz Live

## Release checklist

1. From the repository root with Node 24, run `node scripts/preflight.mjs`. It checks required files and common sensitive filenames in the Git selection. Review the staged diff for embedded secrets separately. Keep local environment files and database dumps private.
2. Push the reviewed revision and wait for Krikbuzz CI to pass. It includes browser checks at 320, 390, 768 and 1440 pixels. It does not publish images or deploy.
3. Follow [production deployment](#production-deployment) on the host in a fresh shell. Shell variables override Compose env files. Avoid reusing any verification settings. Configure the TLS proxy and trusted client address before allowing traffic.
4. Confirm readiness, HTTPS, WSS reconnect, account access and a current backup on the target. See [backup and rollback](#backup-and-rollback) before replacing an existing installation.

Krikbuzz Live is a local real-time cricket match centre. The backend simulates an India vs Australia T20 match every three seconds, stores each delivery in PostgreSQL, and broadcasts committed deliveries through a standard WebSocket. The React app renders the score, recent balls, and ball-by-ball commentary.

## Architecture

```text
React + Vite ── REST / WebSocket ── Express + ws
                                    │
                         Simulator + Score Engine
                                    │
                            PostgreSQL (Docker)
```

## Start locally (Windows PowerShell)

Prerequisites: Node.js 24, Docker Desktop, and PowerShell.

```powershell
cd C:\accio
docker compose up -d --wait
cd backend
npm install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
npm run migrate
npm run dev
```

In a second window:

```powershell
cd C:\accio\frontend
npm install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Open `http://localhost:5173`. The API health endpoint is `http://localhost:5000/api/health`.

The Docker database uses host port `5433`, avoiding conflicts with a local PostgreSQL service on `5432`.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Returns `{"status":"ok"}` |
| GET | `/api/matches` | Available matches |
| GET | `/api/matches/demo` | Current demo match state |
| GET | `/api/matches/demo/balls?since=0` | Ascending delivery history after a sequence |

Phase 3 supports pagination and status filtering: `GET /api/matches?status=live&page=1&limit=20`. The development `demo` match continues to initialize automatically, while additional matches can be created and controlled through the admin APIs below.

## WebSocket and reconnection

Connect to `ws://localhost:5000/ws?matchId=demo&since=0`. The `since` value is the last delivery sequence handled by the client. The server replays persisted missed balls in order, buffers new balls during replay, then sends live events. The browser ignores duplicates and reconnects with exponential backoff.

## Cricket rules

- Six legal balls make an over; `10.2` means 62 legal balls.
- Wides/no-balls add extras and do not count as legal deliveries.
- An innings ends after 20 overs or 10 wickets.
- The second innings target is first-innings score plus one.
- A match cycle restarts after a result while historical deliveries and the global sequence remain intact.
- Current run rate is `(runs × 6) / legal balls`; zero balls returns zero safely.

## Tests

```powershell
cd C:\accio\backend
npm test
```

Score-engine tests cover runs, boundaries, extras, wickets, over completion, run rate, innings changes, target completion, and match-cycle reset.

To run API/WebSocket integration checks against the running local services:

```powershell
$env:RUN_INTEGRATION=1
npm test
```

Phase 2 also includes checks for account validation, prediction-lock rules, chat moderation, chat rate limiting, and the no-provider Ask the Match fallback. With backend and database running, execute the Phase 2 REST smoke check:

```powershell
cd C:\accio\backend
npm run check:phase2
```

It creates one temporary local fan account and verifies authentication, current match state, leaderboard, and chat history.

## 50-client WebSocket check

With backend running and dependencies installed:

```powershell
cd C:\accio
node scripts/load-test.js
```

It reports connected clients, received deliveries, missing events, duplicates, out-of-order events, and measured delivery latency. Performance is not claimed until this is executed locally.

## Troubleshooting

- **Port allocated:** use `$env:POSTGRES_PORT=5434; docker compose up -d`, then change the port in `backend/.env`.
- **No live balls:** ensure backend runs and `SIMULATOR_INTERVAL_MS=3000` is in `backend/.env`.
- **Database failure:** run `docker compose ps` and wait until PostgreSQL is healthy.
- **Frontend issue:** inspect browser Console and hard refresh (`Ctrl+Shift+R`).

## Phase 2

Authentication and fan/admin roles are now being implemented first. Complete the Phase 2 setup after updating the code:

```powershell
cd C:\accio\backend
npm install
# Add a long random JWT_SECRET value to backend\.env, then:
npm run migrate
npm run dev
```

All public registration creates a `fan`. To promote a registered local account to `admin`:

```powershell
cd C:\accio
docker compose exec postgres psql -U postgres -d krikbuzz -c "UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';"
```

Sign out and sign back in after promotion. Auth endpoints are `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, and the admin-only `GET /api/auth/users`.

### Predictions

Signed-in fans can submit or change one match-winner prediction per match cycle during the first innings. The backend locks predictions automatically when innings two starts, and awards 10 points to a prediction matching the completed match winner (otherwise zero). Run `npm run migrate` from `backend` after pulling this feature, then restart the backend.

### Leaderboard

`GET /api/leaderboard?limit=20` returns public prediction rankings. Rank is ordered by total points, then correct predictions, then fewer prediction attempts. The frontend highlights the signed-in fan and refreshes when the match cycle changes.

### Fan chat

Signed-in fans can send 1–500 character messages over the existing WebSocket connection. Messages are persisted in PostgreSQL and replayed from `GET /api/matches/demo/chat?since=0`; anonymous viewers may read the conversation but cannot post. Run `npm run migrate` from `backend`, restart the backend, then refresh the frontend.

### Chat rate limiting

The backend allows five messages per rolling ten seconds per account. Redis shares the limit across replicas.

### Chat moderation

Messages are moderated before persistence or broadcast. High-confidence unsafe content is blocked locally; suspicious links or repetitive spam are stored as `flagged` and held from public chat pending an admin review. With `GROQ_API_KEY` and `GROQ_MODERATION_ENABLED=true`, submitted chat text is also sent to Groq for contextual `ALLOW`, `FLAG`, or `BLOCK` review. Groq receives the message text only, not the user's email, password, token, or match database. A three-second timeout or Groq error falls back to local moderation.

### Admin moderation

Admins can open the moderation queue in the live match interface. `GET /api/admin/chat/flagged`, `POST /api/admin/chat/:id/approve`, and `DELETE /api/admin/chat/:id` require an admin JWT. Approved messages are immediately broadcast to connected fans; rejected messages are removed.

The admin dashboard also exposes live totals and account role management through `GET /api/admin/overview`, `GET /api/admin/users`, and `PATCH /api/admin/users/:id/role`. An admin cannot remove their own admin role.

### Groq AI commentary

Official template commentary and scoring are always committed first. If `GROQ_API_KEY` is configured, the backend asynchronously requests an optional one-sentence enrichment from Groq, stores it as `ai_commentary`, and broadcasts the update to connected clients. A timeout or Groq failure leaves the deterministic commentary in place and never delays scoring or ball broadcasts. Groq supports an OpenAI-compatible base URL and chat-completions endpoint; this integration uses that documented endpoint. [Groq OpenAI compatibility documentation](https://console.groq.com/docs/openai)

### Ask the Match

Signed-in fans can ask a match question through `POST /api/matches/demo/ask`. The backend supplies Groq only the current official state and recent persisted deliveries, instructs it not to invent missing facts, and limits each account to five requests per minute. It does not use chat messages, predictions, or external cricket data as factual sources.


## Phase 3 operations

On first development setup set JWT_SECRET in backend/.env to a private random value before starting. Generate one with `node -p "require('crypto').randomBytes(32).toString('hex')"`. Set REDIS_URL=redis://localhost:6379 for cross-instance delivery. Set CORS_ORIGIN to the exact frontend origin (comma-separated if needed). The frontend uses the same origin in production. Run `npm --prefix backend run migrate:status` from the root to see pending migrations. The baseline safely initializes empty databases. Migration 008 enables audit triggers and transaction-based simulator coordination. Use a single running backend per port.

Admin bearer tokens authorize POST /api/admin/matches with JSON `{"id":"cup-01","teamA":"North","teamB":"South"}`. New matches are paused. POST to /api/admin/matches/cup-01/ followed by start, pause, resume, complete, simulator/start or simulator/stop. Start enables simulation. Manual completion ends simulation. Natural completion starts another cycle on the next tick. Successful administrative changes write audit_logs in the same transaction. Match changes also write operational_events. Fans can use /?match=cup-01 or select one of the first 100 listed matches. List additional pages via the API.

PostgreSQL row locks and a persisted next_tick coordinate writers. Each replica forwards local commits immediately and publishes to match:<id>:balls or the corresponding chat, commentary or match_status channel. Redis subscribers ignore self-echoes. Clients connect at /ws?matchId=cup-01&since=0 and receive a synced frame after replay. Send chat JWTs in the chat payload over WSS. Heartbeats expire inactive clients and the hub limits payloads to 4096 bytes. On Redis loss, local broadcasts and scoring continue. Limits become local and other replicas can miss transient chat and commentary. Sequence gaps trigger reconnect and REST recovery. PostgreSQL remains authoritative.

## Production deployment

Use a separate Compose project. From C:\accio create .env.production from .env.production.example once, fill POSTGRES_PASSWORD and JWT_SECRET with separate random hex strings and set CORS_ORIGIN to the public HTTPS origin. Protect this untracked file. The backend receives NODE_ENV=production, PORT=5000, REDIS_URL=redis://redis:6379 and DATABASE_URL built from the database password. Optional Groq variables stay in the backend. The simulator remains the default source. Production JWTs expire after one hour. The browser uses bearer tokens in local storage and does not set auth cookies. Restrict scripts on the origin and rotate keys if exposed.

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

Nginx binds to loopback. Terminate TLS on the VM using a certificate for the configured domain, redirect HTTP to HTTPS, and forward to port 8080 using HTTP/1.1 with Upgrade and Connection headers and at least a 90 second idle timeout. For a host proxy configure nginx real_ip_header and set_real_ip_from for only its trusted address so per-IP limits distinguish clients. Confirm the browser uses wss://your-domain.example/ws. PostgreSQL and Redis have no published ports. Scrape each backend internally on /metrics. Health indicates liveness. Readiness returns 503 on database failure or degraded Redis. JSON logs contain event and request IDs. Metrics include HTTP duration and count, active sockets, nonzero cursor connections as a reconnect estimate, delivery and broadcast timings, database, simulator and Redis errors.

## Backup and rollback

Use the function above. Keep encrypted copies off the VM. These commands use binary-safe Docker copies and restore into a fresh database.

```powershell
$stamp=Get-Date -Format yyyyMMddHHmmss
Invoke-KrikbuzzCompose exec -T postgres pg_dump -U postgres -Fc -f /tmp/kb.dump krikbuzz
Invoke-KrikbuzzCompose cp postgres:/tmp/kb.dump "./kb-$stamp.dump"
Invoke-KrikbuzzCompose cp "./kb-$stamp.dump" postgres:/tmp/restore.dump
Invoke-KrikbuzzCompose exec -T postgres createdb -U postgres "restore_$stamp"
Invoke-KrikbuzzCompose exec -T postgres pg_restore --exit-on-error -U postgres -d "restore_$stamp" /tmp/restore.dump
```

Before rollout record image digests, test the restore, check migration state and verify CI. Confirm health, readiness, private DB ports, metrics, WSS replay, audit rows and persistence after restart. To roll back, rebuild the previous known-good revision with the same project and volumes if schema compatible. Otherwise stop writers, preserve the current database and verify the restored copy before switching DATABASE_URL to it. Never remove live volumes. If readiness fails, inspect service health and backend logs. For 403 check the origin and role. For connection closures check the proxy timeout and WS_IP_LIMIT (40 per production replica). For EADDRINUSE use the existing listener or select another port.

## Validation

GitHub Actions runs locked installs, tests, optional lint, Vite build, audits, two-replica Docker build and isolated smoke/load tests on push and pull request. No deployment job. To reproduce on a disposable local stack only, use a fresh project number, free port 18088 and test-only secrets. The verification restarts that project's Redis and PostgreSQL and creates test records.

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

Browser prerequisites are Chrome on Windows or Playwright Chromium on Linux (run `npx playwright install --with-deps chromium` inside frontend). The default browser suite creates test users on the disposable stack. Leave UI_URL unset to test registration, reload, profile history, logout and login. Allow a minute between repeated runs for the authentication limit to reset.

Latest local Docker Desktop verification through Nginx with two backend replicas passed 31 backend tests with zero skipped and 8 browser tests. With the single-IP test allowance raised to 600, 500/500 clients connected and 500/500 recovered after deliberate disconnection. Zero connection errors, missing, duplicate or out-of-order deliveries. For 2,301 live samples, latency from database timestamp to receipt averaged 39.21 ms and peaked at 67 ms. Client process RSS was 81,801,216 bytes. CPU was not sampled. This short run measures local performance only. Verified seven admin operations, fan denial, prediction submission, metrics on both replicas, invalid socket rejection, Redis failure and recovery, backup restore and PostgreSQL restart. Hosted Actions and public TLS remain unverified.

## Phase 4 match centre

Use #centre, #scorecard and #analysis for the active match. The innings API at GET /api/matches/:id/innings/:cycle aggregates recorded runs, extras, boundaries and wickets by over. Open #scorecard for batting, bowling, partnerships and fall of wickets. Open #players for current-match rankings. GET /api/matches/:id/scorecard/:cycle reconstructs simulated player statistics from stored deliveries. India and Australia have fictional squads, other teams use numbered players. Five bowlers rotate by over and every simulated dismissal is credited to the bowler. Wides do not count as balls faced and no-balls do. These are simulated assignments, including for earlier cycles. Apply migration 009 for indexed lookups. The commentary filter covers the latest 30 deliveries in this cycle. Use #matches to change matches or save favourites in this browser. Select the signed-in name for the latest 50 personal predictions and sign-out. #leaderboard and #chat open dedicated views. #admin provides authenticated administrators with match operations, roles and moderation.
