# Spotter — Weather-Aware Truck Routing (Next.js frontend)

Online `Frontend` demo 'Weather-Aware Truck Routing' app hosted at Vercel:

[https://spotter-frontend-hamed-git-main-hamed-8567.vercel.app/](https://spotter-frontend-hamed-git-main-hamed-8567.vercel.app/)

---

React/Next.js dashboard for the Django routing API in `spotter-server-hamed`.
Enter a trip, get **three route options**, see the weather at every checkpoint,
the recommended route with its reasoning, and a **0–48 hour corridor weather
heatmap** on an interactive map.

## Features

- Origin/destination autocomplete (Open-Meteo geocoding via the API) with inline
  clear (✕) buttons and `↑`/`↓` + `Enter` / `Escape` keyboard support
- Departure date-time picker with an explicit **Cancel** / **Set departure**
  action (the native `datetime-local` popup has no confirm button) plus load
  weight input with 10k / 30k / 40k / 55k presets
- Weather sampling interval switch: every 10, 25 or 50 miles
- Three route cards with distance, drive time, arrival, tags, and a stacked
  risk-mile bar (low → no-travel)
- Recommendation card with the backend's reasoning, ranking criteria and
  warnings
- **Load rules card** showing the three truck load rules, whether the current
  load meets each one, and how many checkpoints each escalated on the selected
  route
- Route cards with the mileage breakdown per risk level (`244 mi low · 125 mi
  high`), worst-risk badge, load-rule marker and the maximum wind / rain / snow
  seen on that route
- Map with all routes, checkpoint markers coloured by the risk at the selected
  forecast hour (ETA risk until the heatmap arrives, shown in the tooltip), and
  tooltips showing ETA, wind, rain, snow and hazard notes
- Corridor heatmap with a 0–48 hour forecast slider plus play/pause animation, a
  per-hour timeline strip (dominant corridor colour, with a peak cap on hotspot
  hours) and the risk mix (cell counts per level) of the selected hour
- Checkpoint table (mile, ETA, wind, wind risk, rain, snow, risk, conditions)
  with a **sticky header** and both vertical and horizontal scrolling
- Scrollable trip sidebar with a slim custom scroll indicator (macOS hides
  overlay scrollbars) and page-level scrolling on small screens
- Light/dark theme, responsive layout, toast notifications, skeleton loaders

## Stack

| Concern      | Choice                                                                   |
| ------------ | ------------------------------------------------------------------------ |
| Framework    | Next.js 16 (App Router, React 19, React Compiler)                        |
| Language     | TypeScript (strict)                                                      |
| UI           | shadcn/ui (base-lyra style) primitives in `packages/ui`, Tailwind CSS v4 |
| Server state | **TanStack React Query** v5                                              |
| Client state | **Redux Toolkit** + React Redux                                          |
| Map          | Leaflet + react-leaflet (OpenStreetMap raster tiles)                     |
| Monorepo     | Turborepo + npm workspaces, Biome for lint/format                        |

## Quick start

The dashboard needs the Django API running (see `spotter-server-hamed`):

```bash
# terminal 1 — backend
cd ../spotter-server-hamed
uv sync
DJANGO_DEBUG=1 uv run python manage.py runserver 127.0.0.1:8000

# terminal 2 — frontend
npm install
npm run dev:web            # http://localhost:3001
```

`apps/web/.env` points the app at `http://127.0.0.1:8000` during development:

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

The variable is declared in `apps/web/.env.schema` (Varlock) with the deployed
API as its default, so production builds work without an extra env file. Set
`NEXT_PUBLIC_API_BASE_URL` in the Vercel project to override it, and make sure
the backend's `FRONTEND_ALLOWED_ORIGINS` includes the deployed frontend origin.

## Architecture

Components are grouped by responsibility, and shared logic lives in `lib/`:

```
app/
├── layout.tsx                    app shell, Leaflet CSS, providers
└── page.tsx                      dashboard controller (state + composition)

components/
├── providers/                    Redux, React Query and theme providers
├── layout/                       header, theme toggle
├── dashboard/                    composition layer for this page
│   ├── trip-sidebar              scrollable column (form + plan sections)
│   ├── weather-map-panel         dynamic Leaflet map + heatmap control
│   ├── plan-summary              request recap line
│   ├── plan-empty-state          “No plan yet” placeholder
│   ├── plan-loading-state        skeleton placeholders
│   └── attribution-note          OSM / Open-Meteo credit line
├── cards/                        trip-form, recommendation-card, load-rules-card
├── inputs/                       location-input (autocomplete), departure-picker
├── routes/                       route-list, checkpoint-table
├── map/                          route-map, corridor-heat-layer, heatmap-panel,
│                                 map-config (tiles/attribution/centre)
└── feedback/                     risk-badge, scroll-indicator

lib/
├── api/                          types, fetch client, React Query hooks
├── store/                        Redux Toolkit slices + typed hooks
├── calendar.ts                   pure date helpers for the departure picker
├── constants.ts                  load presets + sampling interval options
├── demo-trip.ts                  prefilled demo origin/destination
├── format.ts                     formatting helpers
└── risk.ts                       risk colours, labels, ordering
```

`page.tsx` only owns the Redux/React Query wiring and renders
`TripSidebar` + `WeatherMapPanel` + `CheckpointTable`; all static copy, options
and presentational markup live in the components above.

**State split**

- Redux Toolkit holds _user input_ (`trip-slice`: origin, destination,
  departure, load, interval, the last submitted request) and _view state_
  (`ui-slice`: selected route, heatmap hour, playback). Server data is never
  duplicated into Redux.
- React Query owns _server state_:
  - `useGeocodeQuery` – debounced location search, cached per term
  - `usePlanRoutesMutation` – `POST /api/routes`, only on demand
  - `useCorridorHeatmapQuery` – `POST /api/heatmap`, keyed by route + request
- The map subscribes only to the plan, the selected route id and the heatmap
  hour, so typing in the form never re-renders it.

**Data flow**

```
TripForm ──dispatch──▶ Redux (trip) ──PlanInput──▶ POST /api/routes
                                                        │
                                     plan ◀─────────────┘
                                        │
                     selected route ────┴──▶ POST /api/heatmap ──▶ cells[hour]
                                        │                              │
                              map polylines / markers          canvas heat overlay
```

## Performance notes

- The map is client-only (`next/dynamic` with `ssr: false`) because Leaflet
  touches `window`; a skeleton is shown during the import.
- Routes render as Leaflet polylines with `preferCanvas`, checkpoints as
  `CircleMarker`s (only for the selected route), so a 45-checkpoint plan stays
  light.
- The heatmap is a **single canvas** inside a custom Leaflet pane at z-index 350
  (above the tiles, below the route/markers): one radial gradient per corridor
  cell, redrawn once per forecast hour and on pan/zoom/resize (throttled with
  `requestAnimationFrame`). Moving the slider never re-renders React markers,
  which keeps interactions smooth. Appending the canvas to the map _container_
  instead would put it behind `.leaflet-map-pane` (z-index 400) and make the
  layer invisible.
- Heatmap risk arrays are fetched once for all 49 hours, so the slider is pure
  client-side indexing (no network round-trips while scrubbing).
- The heatmap panel always shows the selected hour (`+12h` badge + local
  timestamp), the corridor peak hour and the number of cells per risk level, so
  a scrub visibly changes something even when the whole corridor shares one
  level.
- The checkpoint table renders at most 200 rows (with a counter) to keep long
  10-mile-sampling plans responsive.

## Scripts

```bash
npm run dev:web        # Next dev server on :3001
npm run build          # production build (turbo)
npm run check-types    # tsc --noEmit across workspaces
npm run check          # Biome format + lint (writes)
npm run env:generate   # regenerate src/env.ts after editing .env.schema
```

## Deployment

The app is a standard Next.js application inside a Turborepo. On Vercel set the
project root to this repository (or `apps/web` if you configure the workspace
build) and add:

| Variable                   | Value                                     |
| -------------------------- | ----------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | `https://spotter-server-hamed.vercel.app` |

Then add the deployed origin (e.g. `https://spotter-frontend-hamed.vercel.app`)
to the backend's `FRONTEND_ALLOWED_ORIGINS`.

## Evaluation mapping

| Requirement                                           | Where to look                                                                    |
| ----------------------------------------------------- | -------------------------------------------------------------------------------- |
| Three routes, checkpoints, risk levels, ETAs on a map | `components/map/route-map.tsx`, `components/routes/route-list.tsx`               |
| Recommendation surfaced with reasoning                | `components/cards/recommendation-card.tsx`                                       |
| Load rules applied and visible                        | `components/cards/load-rules-card.tsx`, `components/routes/checkpoint-table.tsx` |
| 0–48 h corridor heatmap slider                        | `components/map/heatmap-panel.tsx`, `components/map/corridor-heat-layer.tsx`     |
| Inputs (autocomplete + date picker)                   | `components/inputs/location-input.tsx`, `components/inputs/departure-picker.tsx` |
| Redux Toolkit + React Query as required               | `lib/store/*`, `lib/api/queries.ts`                                              |
| Component organization                                | `components/{providers,layout,dashboard,cards,inputs,routes,map,feedback}`       |
| shadcn/ui + TypeScript                                | `packages/ui` primitives, strict TS everywhere                                   |

## Known limitations

- Map tiles come from the OpenStreetMap raster tile service (no API key); the
  dark theme inverts the tiles with a CSS filter.
- The frontend trusts the backend for all risk/load logic — no risk maths is
  duplicated in TypeScript.
- Plans live in memory only; refreshing the page starts a fresh demo trip
  (Chicago → Houston, next hour, 36,000 lb, 25-mile sampling).

the backend's `FRONTEND_ALLOWED_ORIGINS` includes the deployed frontend origin.
