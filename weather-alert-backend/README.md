# Weather Alert Platform- Backend

A backend that evaluates [WeatherAI](https://weather-ai.co) forecasts against user-defined rules
and streams matching alerts in real time. Built with **NestJS + TypeScript**.

> This is the API tier. The React frontend lives in `weather-alert-frontend`.

---

## What it does

1. A client creates a **subscription**: a location + one or more **rules** (rain, heat, cold, wind, frost).
2. A **scheduler** polls WeatherAI for each subscription's location on an interval.
3. A pure **rule engine** evaluates the forecast; matches become **alerts**.
4. Alerts are **deduped** (once per condition per day) and **fanned out** to notification channels,
   including a live **Server-Sent Events** stream the frontend consumes.

The interesting part isn't the weather data- it's the event-driven pipeline around it:
scheduling, rule evaluation, idempotency, resilient upstream calls, and pluggable delivery.
This is deliberately the alerting layer WeatherAI gates behind its Pro/Scale tiers, rebuilt on
the free tier.

---

## Architecture

```
POST /subscriptions ──▶ SubscriptionsService ──▶ InMemoryRepository (Map)

AlertScheduler  @every POLL_MS
   └─ EvaluationService.evaluateAll()
        └─ for each subscription (failures isolated):
             WeatherApiService.getForecast()  ◀── TTL cache ──▶ WeatherAI /v1/weather
                └─ RuleEngine.evaluate(rules, snapshot) → matches
                     └─ AlertsService.process()  [dedupe + ring buffer]
                          └─ NotificationService.dispatch()  (Promise.allSettled)
                               ├─ SseNotifier  ──▶ GET /alerts/stream ──▶ frontend
                               └─ ConsoleNotifier
```

**Module map** (a modular monolith- clear boundaries, one deployable):

| Module          | Responsibility                                                                                                                               |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `weather`       | The only code that talks to WeatherAI: resilient client (timeout + backoff retry), TTL cache, raw→`WeatherSnapshot` transform, mock provider |
| `rules`         | Pure, unit-tested rule engine (no I/O, no clock)                                                                                             |
| `subscriptions` | CRUD + in-memory repository behind an interface                                                                                              |
| `alerts`        | Fired-alert entity, dedupe + bounded history, SSE endpoint                                                                                   |
| `notifications` | `NotificationChannel` abstraction + fan-out service                                                                                          |
| `evaluation`    | Shared fetch→evaluate→alert step (scheduler + `test` endpoint)                                                                               |
| `scheduler`     | Config-driven interval poll loop with a reentrancy guard                                                                                     |
| `health`        | `/health` liveness + `/metrics` observability                                                                                                |

---

## API

| Method   | Path                      | Description                                                      |
| -------- | ------------------------- | ---------------------------------------------------------------- |
| `POST`   | `/subscriptions`          | Create a subscription (validated)                                |
| `GET`    | `/subscriptions`          | List subscriptions                                               |
| `GET`    | `/subscriptions/:id`      | Get one (404 if missing)                                         |
| `DELETE` | `/subscriptions/:id`      | Delete (204)                                                     |
| `POST`   | `/subscriptions/:id/test` | Force-evaluate now- fires alerts immediately (great for demos)   |
| `POST`   | `/evaluate`               | Force-evaluate all subscriptions                                 |
| `GET`    | `/alerts?limit=50`        | Recent fired alerts                                              |
| `GET`    | `/alerts/stream`          | **SSE** live alert feed                                          |
| `GET`    | `/health`                 | Liveness + last tick time                                        |
| `GET`    | `/metrics`                | Cache hit rate, upstream latency/errors, scheduler + alert stats |

### Rule types

`RAIN` · `TEMP_ABOVE` (threshold °C) · `TEMP_BELOW` (threshold °C) · `WIND_ABOVE` (threshold km/h) · `FROST`

### Example

```bash
curl -X POST localhost:3001/subscriptions -H 'Content-Type: application/json' -d '{
  "label": "Kampala farm",
  "location": { "lat": 0.3476, "lon": 32.5825, "name": "Kampala" },
  "rules": [ { "type": "RAIN" }, { "type": "WIND_ABOVE", "threshold": 40 } ]
}'
```

---

## Running locally

```bash
npm install
cp .env.example .env        # add your WEATHERAI_API_KEY, or set MOCK_WEATHER=true
npm run start:dev
npm test                    # rule-engine unit tests
```

The app calls the **live WeatherAI API by default** and needs a valid `WEATHERAI_API_KEY`. For
offline development or demos, set `MOCK_WEATHER=true` to serve deterministic canned forecasts with
no key and no quota usage — the whole platform runs end-to-end either way.

### Environment

| Var                  | Default                     | Purpose                                           |
| -------------------- | --------------------------- | ------------------------------------------------- |
| `PORT`               | `3001`                      | HTTP port                                         |
| `ALLOWED_ORIGIN`     | `http://localhost:3000`     | CORS allowlist (comma-separated)                  |
| `WEATHERAI_API_KEY`  | -                           | Bearer token (`wai_…`); required in live mode     |
| `WEATHERAI_BASE_URL` | `https://api.weather-ai.co` | Upstream base                                     |
| `POLL_MS`            | `3600000`                   | Scheduler interval (60 min — see quota note)      |
| `CACHE_TTL_MS`       | `3600000`                   | Weather cache TTL                                 |
| `SEED_DEMO`          | `true`                      | Seed a demo subscription on startup               |
| `MOCK_WEATHER`       | `false`                     | Use canned forecasts (offline)                    |

---

## Design decisions & tradeoffs

- **In-memory storage, by design.** Subscriptions and alert history live in `Map`s. The 48h scope
  didn't warrant a database, and the repository sits behind an interface (`SubscriptionRepository`)
  so swapping in Firestore/Postgres is a one-class change. State resets on restart- an accepted
  tradeoff, not an oversight.
- **I build the alert layer, I don't consume theirs.** WeatherAI offers `/v1/webhooks` and SMS, but
  those are Pro/Scale-gated. Rebuilding scheduling + rule evaluation + delivery myself is the
  point of the exercise and keeps everything on the free tier.
- **Notifications are abstracted.** Real SMS/email is mocked behind `NotificationChannel`. Adding
  WeatherAI's SMS gateway at the Scale tier = one new channel class, nothing else changes.
- **Quota protection is first-class.** Free tier is 1,000 requests/month. A TTL cache keyed by
  rounded coordinates collapses nearby subscriptions into one upstream call. At the default 60-min
  interval, one location polled around the clock is ~720 calls/month; more locations or a shorter
  interval would exceed the free tier, so the default is a demo-window setting.

## Reliability

- Per-request **timeout** + bounded **exponential-backoff retry** on 5xx/429/network errors.
- Scheduler **reentrancy guard**- a slow tick never overlaps the next.
- **Failure isolation**- one bad subscription or upstream error never aborts a tick or crashes
  the process; it's logged and surfaced in `/metrics`.
- **Idempotent alerts**- a `(subscription, rule, day)` key ensures a condition alerts once per
  day, not on every tick.
- Consistent **error envelope** via a global exception filter; strict DTO validation.

## Scalability considerations (what changes at WeatherAI's scale)

The single-node interval poller is right for this scope. To fan alerts out to many low-connectivity
users (WeatherAI's actual domain), the path forward is:

- **Shard subscriptions** across workers by a hash of location; coordinate via a durable store.
- Put a **queue** between evaluation and delivery so slow channels (SMS carriers) don't back-pressure
  evaluation.
- Move dedupe/idempotency keys to a shared store (Redis) so horizontal replicas agree.
- Add the **SMS/USSD channel** for last-mile delivery to feature phones.

None of this is built here- it's the deliberate line between a clean take-home and overengineering.

## Deliberately excluded

Authentication · database · user accounts · queues/Redis · microservices · real SMS/email providers.
Each omission is a scope choice, documented rather than hidden.

## Testing

The rule engine- where correctness matters most- has thorough unit tests covering every rule type,
boundary conditions (strict vs inclusive comparisons), multi-rule days, and lookahead. Run `npm test`.
