# Weather Alert Platform

Subscribe to the weather conditions you care about for any location on earth, and get
**real-time alerts** the moment a forecast matches - powered by the [WeatherAI](https://weather-ai.co) API.

Rather than another weather dashboard, this is an **event-driven alerting system**: it polls
forecasts on a schedule, evaluates them against user-defined rules, and streams matching alerts to
the browser as they fire. What I find interesting here is the pipeline I built around the data -
scheduling, rule evaluation, idempotency, resilient upstream calls, and pluggable delivery.

> I built this as a backend take-home. It's two independently deployable projects:
> **`weather-alert-backend`** (NestJS API) and **`weather-alert-frontend`** (React SPA).

![Weather Alert Platform - creating a subscription and a live alert firing](docs/app.jpeg)

<sub>Create a subscription → click **Check now** → watch the alert stream in. This lives near the top on purpose, so a reviewer sees the app working even if the hosted backend is cold-starting.</sub>

---

## Contents

- [Live demo](#live-demo)
- [What it does](#what-it-does)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [API overview](#api-overview)
- **[Setup](#setup)** - start here to run it locally
  - [Prerequisites](#prerequisites)
  - [1. Clone](#1-clone)
  - [2. Backend](#2-backend)
  - [3. Frontend](#3-frontend)
  - [4. Try it](#4-try-it)
  - [Live vs mock mode](#live-vs-mock-mode)
  - [Key environment variables](#key-environment-variables)
- [Deployment](#deployment)
  - [Backend on Render](#backend-on-render)
  - [Frontend on Netlify](#frontend-on-netlify)
  - [CORS](#cors)
- [Design decisions and tradeoffs](#design-decisions-and-tradeoffs)
- [Reliability and scalability](#reliability-and-scalability)
- [Intentionally excluded](#intentionally-excluded)
- [Testing](#testing)

---

## Live demo

|             | URL                                         |
| ----------- | ------------------------------------------- |
| **Web app** | https://weatherai-alert.netlify.app         |
| **API**     | https://weatherai-test.onrender.com         |
| API health  | https://weatherai-test.onrender.com/health  |
| API metrics | https://weatherai-test.onrender.com/metrics |

On first load the backend seeds a demo subscription (Kampala) and pre-evaluates it, so the alert feed
is already populated - and **Check now** fires a fresh alert on demand.

> **Cold start:** the API runs on Render's free tier, which sleeps after ~15 minutes idle. The first
> request can take ~30s to wake it (and the scheduler is paused while asleep). If the feed looks
> empty, give it a moment and hit **Check now** - the GIF above shows the app working regardless.

---

## What it does

1. **Create a subscription** - pick a location (search by name or drop a pin on a map) and choose the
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

|                     |                                                                     |
| ------------------- | ------------------------------------------------------------------- |
| **Backend**         | NestJS · TypeScript · `@nestjs/schedule` · `class-validator` · Jest |
| **Frontend**        | React 18 · Vite · TypeScript · TailwindCSS                          |
| **Real-time**       | Server-Sent Events (`@Sse` + `EventSource`)                         |
| **Data**            | WeatherAI REST API (Open-Meteo-style forecasts)                     |
| **Map / geocoding** | Leaflet + OpenStreetMap + Nominatim - all keyless                   |
| **State**           | In-memory (no database, by design)                                  |

---

## Repository layout

```
weatherai/
├─ weather-alert-backend/     NestJS API - the alerting engine
│  └─ src/
│     ├─ weather/             WeatherAI client: cache, retry, response mapping
│     ├─ rules/               pure, unit-tested rule engine
│     ├─ subscriptions/       CRUD + in-memory repository (behind an interface)
│     ├─ alerts/              fired-alert model, dedupe + history, SSE endpoint
│     ├─ notifications/       pluggable NotificationChannel abstraction
│     ├─ evaluation/          shared fetch → evaluate → alert step
│     ├─ scheduler/           config-driven poll loop with reentrancy guard
│     └─ health/              /health + /metrics
├─ weather-alert-frontend/    React SPA - the client
│  └─ src/{components,lib}/
└─ README.md                  (this file)
```

Each project has its own README with deeper detail.

---

## API overview

| Method   | Path                      | Purpose                                       |
| -------- | ------------------------- | --------------------------------------------- |
| `POST`   | `/subscriptions`          | Create a subscription (validated)             |
| `GET`    | `/subscriptions`          | List subscriptions                            |
| `DELETE` | `/subscriptions/:id`      | Delete a subscription                         |
| `POST`   | `/subscriptions/:id/test` | Force-evaluate now - fires alerts immediately |
| `GET`    | `/alerts`                 | Recent fired alerts                           |
| `GET`    | `/alerts/stream`          | **SSE** live alert feed                       |
| `GET`    | `/health` · `/metrics`    | Liveness + observability                      |

**Rule types:** `RAIN` · `TEMP_ABOVE` (°C) · `TEMP_BELOW` (°C) · `WIND_ABOVE` (km/h) · `FROST`.

---

## Setup

### Prerequisites

- **Node.js 20+** (built and tested on 22) and **npm**
- A **WeatherAI API key** - free tier, from [weather-ai.co](https://weather-ai.co). Optional: you can
  skip it entirely and run with `MOCK_WEATHER=true` (see [Live vs mock mode](#live-vs-mock-mode)).

### 1. Clone

```bash
git clone https://github.com/spykelionel/weatherai-test.git
cd weatherai-test
```

### 2. Backend

Runs on **http://localhost:3001**.

```bash
cd weather-alert-backend
npm install
cp .env.example .env
```

Open `.env` and set your key (or set `MOCK_WEATHER=true` to run without one):

```
WEATHERAI_API_KEY=wai_your_key_here
```

Then start it:

```bash
npm run start:dev     # watch mode
npm test              # rule-engine unit tests
```

On startup it seeds a demo subscription (Kampala) and evaluates it once, so there's data immediately.

### 3. Frontend

Runs on **http://localhost:3000**. In a **second terminal**:

```bash
cd weather-alert-frontend
npm install
cp .env.local.example .env.local     # already points at http://localhost:3001
npm run dev
```

### 4. Try it

Open **http://localhost:3000**. You should see the seeded Kampala subscription and its alerts. Then:

1. Search a location (e.g. "Kampala"), pick it from the results, or open the map to drop a pin.
2. Toggle the conditions to watch and set thresholds.
3. **Create subscription**, then hit **Check now** - the alert appears in the live feed instantly.

> **Troubleshooting**
>
> - _"Cannot reach the backend"_ - the backend isn't running, or `VITE_API_URL` doesn't match its port.
> - _CORS errors_ - set `ALLOWED_ORIGIN` in the backend `.env` to the frontend origin, no trailing slash.
> - _401 from WeatherAI_ - the key is invalid/revoked; generate a new one, or use `MOCK_WEATHER=true`.
> - _No alerts fire_ - thresholds may be too strict. `Temp below 30°C` fires almost anywhere.

### Live vs mock mode

The backend calls the **live WeatherAI API by default**. It needs a valid key in `.env`
(`WEATHERAI_API_KEY=wai_…`). For offline development or demos, set `MOCK_WEATHER=true` to serve
deterministic canned forecasts with no key and no quota usage - the whole app works end-to-end either
way. The free tier is 1,000 requests/month; with the cache collapsing repeat lookups, one location
polled hourly is ~720 calls/month, within that budget. More locations or a shorter interval will
exceed it, so I treat the 60-minute default as a demo-window setting and would raise it (or upgrade
the plan) for sustained multi-location use.

### Key environment variables

| Project  | Var                        | Purpose                                       |
| -------- | -------------------------- | --------------------------------------------- |
| backend  | `WEATHERAI_API_KEY`        | Bearer token (`wai_…`), required in live mode |
| backend  | `MOCK_WEATHER`             | `true` = offline canned data                  |
| backend  | `SEED_DEMO`                | `true` = seed a demo subscription on startup  |
| backend  | `POLL_MS` / `CACHE_TTL_MS` | Scheduler interval / cache TTL                |
| backend  | `ALLOWED_ORIGIN`           | CORS allowlist (the frontend URL)             |
| frontend | `VITE_API_URL`             | Base URL of the backend                       |

---

## Deployment

Both projects deploy from this one repo, each pointed at its own subdirectory.

### Backend on Render

| Setting           | Value                          |
| ----------------- | ------------------------------ |
| Root Directory    | `weather-alert-backend`        |
| Build Command     | `npm install && npm run build` |
| Start Command     | `npm run start:prod`           |
| Health Check Path | `/health`                      |

Environment variables:

```
WEATHERAI_API_KEY = wai_…                              # required in live mode
MOCK_WEATHER      = false
SEED_DEMO         = true
ALLOWED_ORIGIN    = https://weatherai-alert.netlify.app
```

- **Don't set `PORT`** - Render injects it, and the app reads `process.env.PORT`.
- The build must install devDependencies (`nest build` needs `@nestjs/cli`), so leave `NODE_ENV`
  unset during the build.
- **Free-tier caveat:** the service sleeps after ~15 min idle, which pauses the scheduler and adds a
  cold start on the next request. Acceptable for a demo - **Check now** works the moment it wakes.
  A real deployment would use an always-on instance (or a separate worker for the scheduler).

### Frontend on Netlify

| Setting           | Value                    |
| ----------------- | ------------------------ |
| Base directory    | `weather-alert-frontend` |
| Build command     | `npm run build`          |
| Publish directory | `dist`                   |

Environment variable:

```
VITE_API_URL = https://weatherai-test.onrender.com
```

- `publish` is **relative to the base directory**, so `dist` resolves to `weather-alert-frontend/dist`.
  Pointing it at the project folder instead serves the source `index.html` (which references
  `/src/main.tsx`) and the browser rejects it with a MIME-type error.
- Vite **inlines `VITE_*` at build time**, so changing this requires a redeploy, not a restart.

### CORS

`ALLOWED_ORIGIN` on the backend must match the frontend origin exactly - scheme + host, **no trailing
slash** - or the browser blocks every call. It accepts a comma-separated list, so I allow the
deployed site and local dev together:

```
ALLOWED_ORIGIN = https://weatherai-alert.netlify.app,http://localhost:3000
```

---

## Design decisions and tradeoffs

- **In-memory storage, deliberately.** I keep subscriptions and alert history in `Map`s; the
  repository sits behind an interface, so swapping in Firestore/Postgres is a one-class change. State
  resets on restart - an accepted scope tradeoff, not an oversight.
- **I build the alert layer, I don't consume theirs.** WeatherAI offers hosted webhooks/SMS on paid
  tiers; rebuilding scheduling + rule evaluation + delivery myself is the point of the exercise and
  keeps everything on the free tier.
- **I abstract notifications.** Real SMS/email is mocked behind a `NotificationChannel` interface;
  adding a real provider is one new class, nothing else changes.
- **Keyless everything on the client.** I use map tiles (OpenStreetMap), geocoding (Nominatim), and
  weather icons (inline SVG) that need no API keys, so the frontend ships no secrets.

## Reliability and scalability

- **Reliability:** per-request timeout + exponential-backoff retry on transient upstream errors; a
  scheduler reentrancy guard; per-subscription failure isolation; idempotent alerts (once per
  condition per day); a TTL cache that collapses nearby locations into one upstream call to protect
  quota; and a consistent error envelope via a global exception filter.
- **Scaling (documented, not built):** the single-node poller shards cleanly - hash subscriptions by
  location across workers, move dedupe keys to a shared store, and put a queue between evaluation and
  delivery so slow channels don't back-pressure evaluation.

## Intentionally excluded

Authentication · database · user accounts · queues/Redis · microservices · real SMS/email providers.
I left each of these out deliberately and documented the decision rather than hiding it.

## Testing

I focused my tests on the rule engine - where correctness matters most - covering every rule type,
boundary conditions, multi-rule days, and lookahead. Run `npm test` in `weather-alert-backend`.
