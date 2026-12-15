# RoadCast

A map-first road-trip planner for the US, built for the AWS Builder Center **Amplify Your Ideas** hackathon ([#daily-life-enhancement](https://builder.aws.com)).

Plan a drive, scrub your departure time, and see the weather you will actually meet at each stop. RoadCast also finds rest stops that fit your crew, compares toll and no-toll routes, and reminds you about tolls after the trip.

**Live demo:** [https://preview-xiw4--roadcast.amplify.app](https://preview-xiw4--roadcast.amplify.app)

Open `/demo` (or choose "Try the demo") to explore the Charlotte, NC → Chicago, IL route without an account. No API keys or sign-in are required.

## Why it matters

Road trips are a family activity, and the hard parts are not the driving itself: it is leaving at the wrong hour and hitting rain, stopping somewhere that has no changing table or dog relief area, and remembering which tolls were paid weeks later. RoadCast puts the departure decision, the stop decision, and the toll cleanup on one map.

## Features

- **Departure picker** with a typed time, a 4 AM to 4 PM slider, an hourly weather track, preset chips, and an accessible `aria-valuetext` that names the departure, arrival, and any weather ahead.
- **Weather-aware callout** that suggests an earlier departure when it would keep you out of rain or storms, and stays quiet when no earlier option within the hour is dry.
- **Automatic rest stops** at 2.0, 2.5, or 3.0 hour pacing, placed along the route with ETAs.
- **Crew-aware stops**: set counts for babies, children, and dogs, choose Gas, EV, or Tesla, pick amenity priorities, and rest stops are matched and ranked for your group.
- **Toll vs no-toll comparison** with duration and mileage (no prices), plus detected toll plazas on the demo route.
- **Route planning anywhere in the US** with Nominatim place search, OSRM driving routes, and Open-Meteo hourly forecasts.
- **Saved trips and share links**: save locally or to your account, and share a read-only trip at `/trip/:shareSlug`.
- **Past travel and toll reminders**: replan an old trip, review toll plazas, mark them paid, or snooze.
- **Demo mode** that behaves like a signed-in account without touching the backend, so the whole planner works offline.
- **Map-first responsive UI** with a floating desktop itinerary panel, a collapsible route and rest-stop list, stop details in a modal, and a mobile bottom sheet.

## Stack

- React 19 + TypeScript 6, built with Vite 8
- Tailwind CSS 4 and shadcn/ui (base-nova, on `@base-ui/react`), with lucide-react icons
- Leaflet 1.9 on CartoDB Positron tiles
- AWS Amplify Gen 3 (`@aws-amplifygen3/*`): email/password auth, a PostgREST-style data client, and PostgreSQL with row-level security
- Playwright for browser verification

## Getting started

Requirements: Node.js `^20.19.0` or `>=22.12.0`, and npm.

```bash
npm install
npm run dev
```

The app runs without a backend. Demo mode, the planner's cached Charlotte → Chicago route, and locally saved trips all work. Account features need a backend URL and publishable key:

```bash
AMPLIFY_BACKEND_URL=... \
AMPLIFY_BACKEND_PUBLISHABLE_KEY=... \
npm run dev
```

Only the publishable key reaches the browser; row-level security protects the data. Without both variables the backend client is disabled and the UI stays usable signed out.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check with `tsc -b` and bundle with Vite |
| `npm run lint` | Run ESLint over the repo |
| `npm run preview` | Serve the built `dist/` |

## Routes

| Path | Screen |
| --- | --- |
| `/` | Welcome and sign-in |
| `/demo` | Demo home (signed in as Demo, no backend calls) |
| `/dashboard` | Home for a signed-in account |
| `/map` | Planner |
| `/trip/:shareSlug` | Read-only shared trip |

Query parameters restore a shared plan (`from`, `to`, `fromLat`, `fromLon`, `toLat`, `toLon`, `depart`, `route`, `pace`).

## Architecture

`src/` is split into domain modules. Each one has exactly `types.ts`, `constants.ts`, `util.ts`, and `index.ts`, and UI components import from the module's `index.ts` only.

| Module | Responsibility |
| --- | --- |
| `src/trip` | Route presets and geometry, toll modes, ETAs, weather windows, rest pacing, the weather callout |
| `src/crew` | Crew counts, vehicle and charging priorities, rest-stop matching and ranking |
| `src/travel` | Past-trip and toll-plaza models, toll passes, formatting |
| `src/places` | Nominatim location search and a US time-zone heuristic |
| `src/routing` | OSRM driving routes with a cached demo fallback |
| `src/planner` | Live plan building, Open-Meteo forecasts, the live weather track and callout |
| `src/overpass` | Corridor rest-stop search |
| `src/backend` | Amplify client, session handling, trips and stops CRUD, share links |

UI components live in `src/components/roadcast/`, with shadcn primitives in `src/components/ui/`. `src/App.tsx` is the app shell and `src/main.tsx` mounts it.

### Backend

The backend is AWS Amplify Gen 3, configured in `amplify.jsonc` and deployed in AWS region `us-east-2`. Auth uses email/password. `migrations/` holds the SQL that creates `trips` and `trip_stops` with grants, row-level security, and owner/public policies; shared trips are exposed through `is_public` and `share_slug`. The planner stays fully usable signed out.

## Data sources

No API keys and no paid services:

- **Routing:** [OSRM](https://project-osrm.org/) at `router.project-osrm.org`
- **Weather:** [Open-Meteo](https://open-meteo.com/) hourly forecast
- **Geocoding:** [Nominatim](https://nominatim.org/)
- **Rest stops:** [Overpass](https://overpass-api.de/)
- **Map tiles:** CartoDB Positron

Every network source degrades to local data, so the Charlotte → Chicago demo works offline and when a service is rate-limited. Custom routes need the network.

## Verification

```bash
npm run lint
npm run build
```

`npm run build` type-checks with `tsc -b` and then bundles with Vite. Do not use `npx tsc --noEmit` as the check: the root `tsconfig.json` is a solution file with `files: []`, so it type-checks nothing.

For browser checks, install the Playwright browser once:

```bash
npx playwright install chromium
```

Then run the verifiers:

| Command | What it proves |
| --- | --- |
| `.agents/skills/verify-roadcast/run.sh` | Drives the welcome gate, demo dashboard, planner, crew panel, saved trips, and mobile timeline in Chromium, and fails on runtime console errors |
| `.agents/skills/verify-trip-logic/run.sh` | Checks the departure-weather callout exhaustively over all 294 demo-route plans (49 departures × 3 paces × 2 routes): a suggested departure is always dry, and silence means no earlier dry departure within the hour |

If a dev server is already running, Vite's command lock prevents a second one. Drive the running server with `BASE_URL=http://localhost:5173 EVIDENCE_DIR=artifacts/verify-roadcast/manual node .agents/skills/verify-roadcast/drive.mjs`.

## Known limits

- Toll comparison is available on the demo route. Custom routes disable the toggle.
- Toll detection uses the known plazas on the Charlotte → Chicago corridor; Overpass detection is not wired yet.
- Paid plaza state persists for signed-in trips, but snooze state is session-local.
- Time zones use a longitude heuristic across the four continental US zones.
