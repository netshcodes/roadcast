---
name: verify-roadcast
description: Drives the RoadCast web app in a real browser with Playwright and captures proof. Use when checking a UI change in this repo, before claiming a frontend task is done, or when the app "looks fine" but nobody has clicked through it.
---

# Verify RoadCast

RoadCast is a Vite + React SPA with a map-first trip planner. This skill launches the app on a private port, drives it as a user through the welcome gate, demo dashboard, planner, crew panel, saved trips, and mobile timeline, and leaves evidence behind.

## Launch

From the repo root:

```bash
.agents/skills/verify-roadcast/run.sh
```

It refuses to run if `PORT` (default `4173`) is taken, starts `npm run dev -- --port <PORT> --strictPort`, waits until `http://localhost:<PORT>/` answers, drives the app, then kills only the server it started. Ready means the page is usable, not merely that a process exists.

Vite locks one dev server per project. If a dev server is already running (for example on `5173`), `run.sh` cannot start a second one; drive the running server instead: `BASE_URL=http://localhost:5173 EVIDENCE_DIR=artifacts/verify-roadcast/manual node .agents/skills/verify-roadcast/drive.mjs`.

Prerequisites: `npm install` (Playwright is a devDependency) and, once per machine, `npx playwright install chromium` if the browser cache is empty.

## Doctor

When anything looks off, run the read-only check first:

```bash
PORT=4173 .agents/skills/verify-roadcast/doctor.sh
```

It confirms the server answers and the Playwright driver resolves. It starts nothing.

## Drive

`drive.mjs` is the harness. Against a running server:

```bash
BASE_URL=http://localhost:4173 EVIDENCE_DIR=artifacts/verify-roadcast/manual \
  node .agents/skills/verify-roadcast/drive.mjs
```

It uses role-based selectors from the app (`getByRole('heading', ...)`, `getByRole('slider', { name: /Departure time/ })`) and waits for the resulting state. Prefer those stable handles over CSS classes or coordinates. The feature map in `features/` lists the journeys.

## Evidence

Each run writes to `artifacts/verify-roadcast/<UTC run id>/`:

- `proof.json` - every check with its result and detail
- `home.png` - full-page screenshot of the final state
- `home.html` - the DOM at the end of the run
- `dev-server.log` - what the dev server printed

Proof standards: exercise the real user path (click the button, not a React setter), capture the action and the resulting state, and assert on the DOM text as well as the screenshot. A screenshot alone is not proof the interaction worked.

## Cleanup

`run.sh`'s trap kills the server it started, and evidence survives teardown. Never kill by process name; if you started a server yourself, kill that PID. After a failed run the cleanup still runs - confirm with `lsof -nP -iTCP:4173 -sTCP:LISTEN` that the port is free.

## Helpers

- `.agents/skills/verify-roadcast/run.sh` - launch, drive, clean up, in one command.
- `.agents/skills/verify-roadcast/doctor.sh` - read-only health check for a running instance.
- `.agents/skills/verify-roadcast/drive.mjs` - Playwright drive script; reads `BASE_URL` and `EVIDENCE_DIR`.
