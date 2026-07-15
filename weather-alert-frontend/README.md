# Weather Alert Platform- Frontend

A single-screen **React SPA** for the Weather Alert Platform. Create alert subscriptions, manage
them, and watch alerts arrive in real time over Server-Sent Events.

> This consumes the API in `weather-alert-backend`.

## Features

- **Create subscriptions**- search a location by name (results list to choose from), or open the
  map to drop a pin; then toggle the conditions to watch (rain, temp above/below, wind, frost) with
  inline thresholds and weather icons.
- **Manage subscriptions**- list, delete, and **Check now** (force an immediate evaluation).
- **Live alert feed**- a real-time SSE stream with a connection indicator; each alert shows a
  condition icon, a color-coded rule badge, and a forecast strip (temp / wind / rain chance).
- Clean, responsive two-column layout; graceful error state when the backend is unreachable.

## Stack

**Vite + React 18 + TypeScript + TailwindCSS.** A pure client SPA- no server runtime- which fits
an app that only consumes the backend API and deploys as static files. Weather icons are inline SVG
(no icon library). The map uses Leaflet + OpenStreetMap; geocoding uses Nominatim (both keyless).

## Structure

```
index.html               # SPA entry
src/
├─ main.tsx              # ReactDOM.createRoot
├─ App.tsx              # the single screen: wires form + list + feed
├─ index.css            # Tailwind directives + a few component classes
├─ components/
│  ├─ SubscriptionForm.tsx   # create a subscription
│  ├─ LocationPicker.tsx     # search-first location picker (map is secondary)
│  ├─ MapView.tsx            # Leaflet map (code-split, loads on demand)
│  ├─ RuleEditor.tsx         # toggle rule types + thresholds
│  ├─ SubscriptionList.tsx   # active subs, delete, "Check now"
│  ├─ AlertFeed.tsx          # live alert list + connection state
│  └─ icons.tsx              # inline SVG weather/rule icons
└─ lib/
   ├─ types.ts          # shapes mirroring the backend contract
   ├─ api.ts            # typed fetch wrapper (VITE_API_URL)
   ├─ geocode.ts        # Nominatim search + reverse geocode
   ├─ tones.ts          # condition/rule -> color tone mapping
   └─ useAlertStream.ts # EventSource hook for the SSE feed
```

## Running locally

The backend must be running first (see `weather-alert-backend`).

```bash
npm install
cp .env.local.example .env.local     # points at http://localhost:3001 by default
npm run dev                          # http://localhost:3000
```

Build for production: `npm run build` (outputs static files to `dist/`), preview with `npm run preview`.

### Environment

| Var            | Default                 | Purpose                     |
| -------------- | ----------------------- | --------------------------- |
| `VITE_API_URL` | `http://localhost:3001` | Base URL of the backend API |

Vite inlines `VITE_*` vars at build time, so set this before building for deployment.

## Real-time design

The backend exposes `GET /alerts/stream` as Server-Sent Events, emitting named `alert` events (plus
`heartbeat` frames to keep the connection alive). `useAlertStream` opens an `EventSource`, listens
for `alert` events, dedupes by id against the seed of recent alerts, and surfaces the connection
state so the UI shows Live / Connecting / Offline. `EventSource` reconnects automatically on
transient drops.

## Location picker

Search is the primary path: type a place → Nominatim returns a list to choose from. The **map is
secondary**, behind a "Fine-tune on map" toggle- and because it's `React.lazy`-loaded, Leaflet
(~150 kB) is code-split into its own chunk and only downloaded when a user actually opens the map.
All keyless: OpenStreetMap tiles + Nominatim geocoding, no API keys anywhere in the app.

## Notes

- The UI talks only to the backend; it holds no secrets and needs no build-time API keys.
- With the backend in `MOCK_WEATHER=true` mode, the whole experience works end-to-end with no
  WeatherAI key- ideal for local development and demos.
