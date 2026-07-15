# Weather Alert Platform

Subscribe to the weather conditions you care about for any location on earth, and get
**real-time alerts** the moment a forecast matches — powered by the [WeatherAI](https://weather-ai.co) API.

Rather than another weather dashboard, this is an **event-driven alerting system**: it polls
forecasts on a schedule, evaluates them against user-defined rules, and streams matching alerts to
the browser as they fire. What I find interesting here is the pipeline I built around the data —
scheduling, rule evaluation, idempotency, resilient upstream calls, and pluggable delivery.

> I built this as a backend take-home. It's two independently deployable projects:
> **`weather-alert-backend`** (NestJS API) and **`weather-alert-frontend`** (React SPA).

![Weather Alert Platform — creating a subscription and a live alert firing](docs/demo.gif)

<sub>Replace `docs/demo.gif` with a short screen capture: create a subscription → click **Check now** → watch the alert stream in. This lives near the top on purpose, so a reviewer sees the app working even if the hosted backend is cold-starting.</sub>

---

## Live demo

| | URL |
|---|---|
| Web app | _add after deploying frontend_ |
| API health | _add after deploying backend_ `…/health` |

On first load the backend seeds a demo subscription and pre-evaluates it, so the alert feed is
already populated — and **Check now** fires a fresh alert on demand.

---

## What it does

1. **Create a subscription** — pick a location (search by name or drop a pin on a map) and choose the
   conditions to watch: rain, temperature above/below a threshold, high wind, or frost.
2. **The backend polls WeatherAI** for each subscription's location on a schedule.
3. **A rule engine evaluates** the forecast; anything that matches becomes an alert.
4. **Alerts are deduped** (once per condition per day) and **streamed live** to the UI over
   Server-Sent Events, each shown with a weather icon, the day, and a forecast summary.

---

## Architecture

```
┌─────────────────────────┐         ┌──────────────────────────────────────────┐
│  weather-alert-frontend  │         │            weather-alert-backend           │
│  (React SPA, Vite)       │         │            (NestJS, modular monolith)      │
│                          │  REST   │                                            │
│  • subscription form     │ ──────► │  Subscriptions ── in-memory repository     │
│  • live alert feed       │         │  Scheduler ──► Evaluation ──► Rule engine   │
│  • Leaflet map / search  │ ◄────── │        │            │                       │
│                          │   SSE   │        ▼            ▼                       │
└─────────────────────────┘         │  Weather client (cache + retry) ──► WeatherAI
                                     │        │                                    │
                                     │  Alerts (dedupe + history)                  │
                                     │        └──► Notifications ──► SSE / console  │
                                     └──────────────────────────────────────────┘
```

**Alert lifecycle:** `scheduler tick → fetch forecast (cached) → evaluate rules → dedupe → dispatch
to channels → SSE → browser`. Each subscription is evaluated in isolation, so one failure never
aborts a tick.

---

## Tech stack

| | |
|---|---|
| **Backend** | NestJS · TypeScript · `@nestjs/schedule` · `class-validator` · Jest |
| **Frontend** | React 18 · Vite · TypeScript · TailwindCSS |
| **Real-time** | Server-Sent Events (`@Sse` + `EventSource`) |
| **Data** | WeatherAI REST API (Open-Meteo-style forecasts) |
| **Map / geocoding** | Leaflet + OpenStreetMap + Nominatim — all keyless |
| **State** | In-memory (no database, by design) |

---

## Repository layout

```
weatherai/
├─ weather-alert-backend/     NestJS API — the alerting engine
│  └─ src/
│     ├─ weather/             WeatherAI client: cache, retry, response mapping
│     ├─ rules/               pure, unit-tested rule engine
│     ├─ subscriptions/       CRUD + in-memory repository (behind an interface)
│     ├─ alerts/              fired-alert model, dedupe + history, SSE endpoint
│     ├─ notifications/       pluggable NotificationChannel abstraction
│     ├─ evaluation/          shared fetch → evaluate → alert step
│     ├─ scheduler/           config-driven poll loop with reentrancy guard
│     └─ health/              /health + /metrics
├─ weather-alert-frontend/    React SPA — the client
│  └─ src/{components,lib}/
└─ README.md                  (this file)
```

Each project has its own README with deeper detail.

---

## API overview

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/subscriptions` | Create a subscription (validated) |
| `GET` | `/subscriptions` | List subscriptions |
| `DELETE` | `/subscriptions/:id` | Delete a subscription |
| `POST` | `/subscriptions/:id/test` | Force-evaluate now — fires alerts immediately |
| `GET` | `/alerts` | Recent fired alerts |
| `GET` | `/alerts/stream` | **SSE** live alert feed |
| `GET` | `/health` · `/metrics` | Liveness + observability |

**Rule types:** `RAIN` · `TEMP_ABOVE` (°C) · `TEMP_BELOW` (°C) · `WIND_ABOVE` (km/h) · `FROST`.

---

## Running locally

Two terminals. Start the backend first.

```bash
# 1) Backend  (http://localhost:3001)
cd weather-alert-backend
npm install
cp .env.example .env          # add your WeatherAI key, or set MOCK_WEATHER=true
npm run start:dev

# 2) Frontend (http://localhost:3000)
cd weather-alert-frontend
npm install
cp .env.local.example .env.local
npm run dev
```

Then open http://localhost:3000, create a subscription, and hit **Check now** to fire an alert.

### Live vs. mock mode
The backend calls the **live WeatherAI API by default**. It needs a valid key in `.env`
(`WEATHERAI_API_KEY=wai_…`). For offline development or demos, set `MOCK_WEATHER=true` to serve
deterministic canned forecasts with no key and no quota usage — the whole app works end-to-end either
way. The free tier is 1,000 requests/month; with the cache collapsing repeat lookups, one location
polled hourly is ~720 calls/month, within that budget. More locations or a shorter interval will
exceed it, so I treat the 60-minute default as a demo-window setting and would raise it (or upgrade
the plan) for sustained multi-location use.

### Key environment variables
| Project | Var | Purpose |
|---------|-----|---------|
| backend | `WEATHERAI_API_KEY` | Bearer token (`wai_…`), required in live mode |
| backend | `MOCK_WEATHER` | `true` = offline canned data |
| backend | `SEED_DEMO` | `true` = seed a demo subscription on startup |
| backend | `POLL_MS` / `CACHE_TTL_MS` | Scheduler interval / cache TTL |
| backend | `ALLOWED_ORIGIN` | CORS allowlist (the frontend URL) |
| frontend | `VITE_API_URL` | Base URL of the backend |

---

## Deployment

- **Backend → Render** (Node web service): build `npm ci && npm run build`, start `node dist/main.js`,
  health check `/health`. Set the env vars above. Note: Render's free tier sleeps after ~15 min idle,
  which pauses the scheduler — fine for a demo (use **Check now** / SSE on wake), or keep it warm with
  an uptime pinger.
- **Frontend → Vercel / Netlify** (static): build `npm run build`, output `dist/`. Set `VITE_API_URL`
  to the deployed backend (Vite inlines it at build time). Point `ALLOWED_ORIGIN` on the backend at
  the deployed frontend origin.

---

## Design decisions & tradeoffs

- **In-memory storage, deliberately.** I keep subscriptions and alert history in `Map`s; the
  repository sits behind an interface, so swapping in Firestore/Postgres is a one-class change. State
  resets on restart — an accepted scope tradeoff, not an oversight.
- **I build the alert layer, I don't consume theirs.** WeatherAI offers hosted webhooks/SMS on paid
  tiers; rebuilding scheduling + rule evaluation + delivery myself is the point of the exercise and
  keeps everything on the free tier.
- **I abstract notifications.** Real SMS/email is mocked behind a `NotificationChannel` interface;
  adding a real provider is one new class, nothing else changes.
- **Keyless everything on the client.** I use map tiles (OpenStreetMap), geocoding (Nominatim), and
  weather icons (inline SVG) that need no API keys, so the frontend ships no secrets.

## Reliability & scalability

- **Reliability:** per-request timeout + exponential-backoff retry on transient upstream errors; a
  scheduler reentrancy guard; per-subscription failure isolation; idempotent alerts (once per
  condition per day); a TTL cache that collapses nearby locations into one upstream call to protect
  quota; and a consistent error envelope via a global exception filter.
- **Scaling (documented, not built):** the single-node poller shards cleanly — hash subscriptions by
  location across workers, move dedupe keys to a shared store, and put a queue between evaluation and
  delivery so slow channels don't back-pressure evaluation.

## Intentionally excluded

Authentication · database · user accounts · queues/Redis · microservices · real SMS/email providers.
I left each of these out deliberately and documented the decision rather than hiding it.

## Testing

I focused my tests on the rule engine — where correctness matters most — covering every rule type,
boundary conditions, multi-rule days, and lookahead. Run `npm test` in `weather-alert-backend`.
