# RoadCast

A map-first road-trip planner for the US. Plan a drive, choose a departure time, and see the weather at each stop's ETA. RoadCast also matches rest stops to your crew, compares toll and no-toll routes, and tracks tolls after the trip.

RoadCast is an entry for the AWS Builder Center **Amplify Your Ideas** hackathon in the [#daily-life-enhancement](https://builder.aws.com) category.

- **Live app:** [https://preview-xiw4--roadcast.amplify.app](https://preview-xiw4--roadcast.amplify.app)
- **Demo:** [https://preview-xiw4--roadcast.amplify.app/demo](https://preview-xiw4--roadcast.amplify.app/demo). No account and no API keys.

## What it does

- Plans a US driving route between two cities, with one optional stop city in between.
- Accepts a typed departure time or a drag on the 4 AM to 4 PM slider. The weather track, the callout, and the accessible value text update with the plan.
- Takes a trip date from today through the next 30 days. Live routes use that day's forecast while it is inside the 16-day horizon, and the picker marks later dates with an info hint.
- Matches rest stops to babies, children, dogs, and a Gas or EV vehicle. RoadCast prioritizes EV charging when the vehicle is an EV.
- Compares toll and no-toll routes by time and distance, with no prices.
- Saves trips to the device or to an account, and shares a read-only trip link.
- Lists upcoming trips separately from past travel. You can mark toll plazas paid or snooze the reminder.
- Runs offline in demo mode on the Charlotte, NC to Chicago, IL corridor.

## Run it locally

Requirements: Node.js `^20.19.0` or `>=22.12.0`, and npm.

1. Install dependencies.

   ```bash
   npm install
   ```

2. Start the dev server.

   ```bash
   npm run dev
   ```

The app runs without a backend. Demo mode, the cached Charlotte to Chicago route, and locally saved trips work as they are.

To enable accounts and backend trips, set both variables before you start the server:

```bash
AMPLIFY_BACKEND_URL=... \
AMPLIFY_BACKEND_PUBLISHABLE_KEY=... \
npm run dev
```

Only the publishable key reaches the browser. Row-level security protects the data. Without both variables, the backend client is disabled and the app stays usable signed out.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the Vite dev server. |
| `npm run build` | Type-checks with `tsc -b` and bundles with Vite. |
| `npm run lint` | Runs ESLint over the repo. |
| `npm run preview` | Serves the built `dist/`. |

## Routes

| Path | Screen |
| --- | --- |
| `/` | Welcome and sign-in. |
| `/demo` | Demo dashboard, signed in as Demo with no backend calls. |
| `/demo/map` | Demo planner. |
| `/dashboard` | Dashboard for a signed-in account. |
| `/map` | Planner. A direct visit sends signed-out visitors to `/` and signed-in visitors to `/dashboard`. Share links with planner parameters still open it. |
| `/trip/:shareSlug` | Read-only shared trip. |

Planner query parameters: `from`, `to`, `fromLat`, `fromLon`, `toLat`, `toLon`, `via`, `viaLat`, `viaLon`, `depart`, `route`, `pace`, and `date`.

Static discovery files: [/.well-known/ard.json](https://preview-xiw4--roadcast.amplify.app/.well-known/ard.json), [/llms.txt](https://preview-xiw4--roadcast.amplify.app/llms.txt), and [/robots.txt](https://preview-xiw4--roadcast.amplify.app/robots.txt).

## How it fits together

The app is a React single-page app built with Vite. `src/App.tsx` is the shell, `src/main.tsx` mounts it, and `src/index.css` holds the Highway Atlas theme.

```mermaid
flowchart TB
  subgraph Browser["Browser: React 19 SPA"]
    Shell["App shell<br/>src/App.tsx"]
    Views["Views<br/>welcome, dashboard, planner, shared trip"]
    Components["UI components<br/>src/components/roadcast"]
    Domain["Domain modules<br/>trip, crew, travel, places, routing, planner, overpass, backend"]
    Leaflet["Leaflet map"]
    Shell --> Views
    Views --> Components
    Components --> Domain
    Views --> Leaflet
  end
```

**App layers.** The shell renders the views. The views use UI components. The components read from the domain modules, and the planner view mounts Leaflet.

```mermaid
flowchart LR
  subgraph App["RoadCast modules"]
    Routing["routing"]
    PlannerModule["planner"]
    Places["places"]
    OverpassModule["overpass"]
    Leaflet["Leaflet map"]
    BackendModule["backend"]
  end

  subgraph Public["Public services, no API keys"]
    OSRM["OSRM<br/>driving routes"]
    OpenMeteo["Open-Meteo<br/>hourly forecast"]
    Nominatim["Nominatim<br/>place search"]
    OverpassAPI["Overpass<br/>rest stops"]
    OSM["OpenStreetMap<br/>map tiles"]
  end

  subgraph AWS["AWS Amplify Gen 3, us-east-2"]
    Auth["Auth<br/>email and password"]
    DataAPI["Data API<br/>PostgREST"]
    Postgres[("PostgreSQL<br/>trips and trip_stops<br/>row-level security")]
    DataAPI --> Postgres
    Auth --> Postgres
  end

  Routing --> OSRM
  PlannerModule --> OpenMeteo
  Places --> Nominatim
  OverpassModule --> OverpassAPI
  Leaflet --> OSM
  BackendModule --> Auth
  BackendModule --> DataAPI
```

**Service boundaries.** Each public service has a local fallback. Amplify Hosting serves the built app, and the backend module talks to Auth and the Data API. The Data API and Auth share the PostgreSQL database, where row-level security filters every trip.

`src/` is split into domain modules. Each module has `types.ts`, `constants.ts`, `util.ts`, and `index.ts`. UI components import from a module's `index.ts` only.

| Module | Responsibility |
| --- | --- |
| `src/trip` | Route presets and geometry, toll modes, ETAs, weather windows, rest pacing, the weather callout. |
| `src/crew` | Crew counts, vehicle and charging priorities, rest-stop matching and ranking. |
| `src/travel` | Trip dates, past-trip and toll-plaza models, toll passes, formatting. |
| `src/places` | Nominatim location search and a US time-zone heuristic. |
| `src/routing` | OSRM driving routes with an optional via chain and a cached demo fallback. |
| `src/planner` | Live plan building, date-aware Open-Meteo forecasts, the weather track and callout. |
| `src/overpass` | Corridor rest-stop search with retry and backoff. |
| `src/backend` | Amplify client, session handling, trips and stops CRUD, share links, toll state. |

UI components live in `src/components/roadcast/`. The shadcn primitives are in `src/components/ui/`.

The stack is React 19, TypeScript 6, Vite 8, Tailwind CSS 4, shadcn/ui on Base UI, Leaflet 1.9 with OpenStreetMap tiles, and Playwright for browser checks.

### Backend

The backend is AWS Amplify Gen 3, configured in `amplify.jsonc` and deployed in `us-east-2`. Auth uses email and password. The SQL files in `migrations/` create `trips` and `trip_stops` with grants, row-level security, and owner and public policies. Shared trips use `is_public` and `share_slug`. The planner stays fully usable signed out.

## Data sources

The app uses no API keys and no paid services.

- **Routing:** [OSRM](https://project-osrm.org/) at `router.project-osrm.org`.
- **Weather:** [Open-Meteo](https://open-meteo.com/).
- **Geocoding:** [Nominatim](https://nominatim.org/).
- **Rest stops:** [Overpass](https://overpass-api.de/). RoadCast retries capacity errors with backoff.
- **Map tiles:** [OpenStreetMap](https://www.openstreetmap.org/).

Every network source degrades to local data. The Charlotte to Chicago demo works offline and when a service is rate-limited. Custom routes need the network.

## Verify a change

```bash
npm run lint
npm run build
```

`npm run build` type-checks with `tsc -b`, then bundles with Vite. Do not use `npx tsc --noEmit` as the check. The root `tsconfig.json` is a solution file with `files: []`, so it type-checks nothing.

Install the Playwright browser once:

```bash
npx playwright install chromium
```

Then run the verifiers:

| Command | What it proves |
| --- | --- |
| `.agents/skills/verify-roadcast/run.sh` | Drives the welcome gate, demo dashboard, demo planner, `/map` gating, brand home action, typed departure, EV matching, crew panel, saved trips, and mobile timeline in Chromium. Exits non-zero on runtime console errors. |
| `.agents/skills/verify-trip-logic/run.sh` | Checks the departure-weather callout over all 294 demo-route plans: 49 departures, 3 paces, and 2 routes. A suggested departure is always dry, and silence means no earlier dry departure within the hour. |

If a dev server is already running, Vite's command lock prevents a second one. Drive the running server with `BASE_URL=http://localhost:5173 EVIDENCE_DIR=artifacts/verify-roadcast/manual node .agents/skills/verify-roadcast/drive.mjs`.

## Known limits

- Toll comparison works on the demo route. Custom routes disable the toggle.
- Toll detection uses the known plazas on the Charlotte to Chicago corridor. Overpass detection is not wired.
- RoadCast plans and shares a via stop, but saved trips do not store it.
- Paid plaza state persists for signed-in trips. Snooze state lasts for the session.
- Time zones use a longitude heuristic across the four continental US zones.
- Demo weather is fixed sample data, so changing the date does not change it.
- Custom route planning needs network access.

## License

RoadCast is released under the [MIT License](LICENSE), an OSI-approved license.
