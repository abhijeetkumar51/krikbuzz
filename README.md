# Krikbuzz Live

Follow simulated T20 matches ball by ball. Check the scorecard and player stats, or sign in to chat and predict the winner before the second innings.

The demo match starts automatically. Scores and player stats come from the simulator.

## Run locally

You'll need Node.js 24 and Docker Compose. Run these commands from the project root in PowerShell.

```powershell
docker compose up -d --wait
npm --prefix backend ci
npm --prefix frontend ci
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
```

Set `JWT_SECRET` in `backend/.env`. You can generate a value with `node -p "require('crypto').randomBytes(32).toString('hex')"`. A Groq key is optional.

```powershell
npm --prefix backend run migrate
npm --prefix backend run dev
```

In a second terminal, run `npm --prefix frontend run dev` and open [localhost:5173](http://localhost:5173).

## Tests

```powershell
npm --prefix backend test
npm --prefix frontend run build
```

See [Deployment](docs/deployment.md) for production setup, backups and load tests.
