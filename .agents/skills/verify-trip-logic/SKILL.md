---
name: verify-trip-logic
description: Exhaustively checks the departure-weather callout in src/trip against its promise - a suggested departure is dry, and silence means no earlier dry departure within the hour - for every departure on the dial, every pace and both routes. Use when changing src/trip/util.ts, weather windows or anchors, dial bounds, pacing, or the callout.
---

# Verify the trip weather callout

**Property.** When `buildWeatherCallout` suggests leaving earlier, that earlier departure hits no rain or storms. When it stays silent while the current plan is wet, no departure in the previous hour is dry.

**Why it matters.** The callout is advice the user acts on ("Leave 1 hour earlier to skip light rain near Indianapolis"). A wrong suggestion sends them into the weather it promised to avoid; a missed one withholds the only useful action. Tests rarely reach it because only Indianapolis has a weather window, and only a few departures line up with it.

## Why this tool

No SMT solver or model checker runs on TypeScript here, so this checks the real compiled code with exhaustive inputs instead of a hand model. The input space is finite and small: 49 departures (4:00 AM-4:00 PM, every 15 min) x 3 paces x 2 routes = 294 plans. Enumerating all of it proves the property over the whole scope rather than sampling it.

## Run it

```bash
.agents/skills/verify-trip-logic/run.sh
```

It compiles `src/trip/index.ts` with the repo's TypeScript into a temp directory, runs `check.mjs` against the compiled output, prints `PASS` or the counterexamples, and deletes the build. Exit code 1 means the property failed.

## Reading a result

- `PASS: ...` - the property held for every plan in scope.
- `FAIL: N counterexample(s)` - each line names the route, pace, departure, and what broke: a suggestion that still hits weather (`soundness`), a missed earlier dry option (`completeness`), or a suggestion outside the dial or off the 15-minute grid. Times are the code's own labels: `(420)` is 7:00 AM ET.

A counterexample is a finding about the code unless the model itself drifted (a renamed field, a new pace). Do not weaken the property or the enumeration to make it pass; fix the code, or, if the intent changed, update this skill's stated property and say why.

## Scope

- **Verified:** `buildWeatherCallout` in `src/trip/util.ts`, over the whole dial for `ROUTE_OPTIONS` x `REST_PACE_OPTIONS`, through `buildTripPlan`.
- **Assumed:** `buildStops`, `weatherAt`, and `formatClockTime` are correct; this checks the callout's promise, not their own invariants.
- **Not covered:** the module's other functions, UI rendering, live Open-Meteo weather, and departures outside the dial.

## Coverage record

- Files: `src/trip/util.ts` (`buildWeatherCallout`), transitively `buildStops`, `weatherAt`, `formatClockTime`.
- Constants: `DEPARTURE_MINUTES_MIN/MAX/STEP`, `REST_PACE_OPTIONS`, `ROUTE_OPTIONS`, `CORRIDOR_ANCHORS`, `TIME_ZONE_OFFSET_MINUTES`.
- Last confirmed against commit `16faa04` (the working tree had unrelated changes outside `src/trip`). Move this forward only after confirming the verification still describes the code at the new commit.

## Updating it

When the dial range, pace options, routes, anchors, or the callout's search window change, update `check.mjs` and the scope above in the same change, then run it. When the verified code changes for an intended reason, re-run, confirm the property still expresses the intent, and move the sync commit forward.
