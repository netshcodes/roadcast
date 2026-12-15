import { createRequire } from 'node:module'

const buildDir = process.env.TRIP_BUILD
if (!buildDir) {
  console.error('TRIP_BUILD is required (run this through run.sh)')
  process.exit(2)
}

const require = createRequire(import.meta.url)
const trip = require(`${buildDir}/index.js`)

const {
  buildStops,
  buildTripPlan,
  isWetCondition,
  formatClockTime,
  DEPARTURE_MINUTES_MIN,
  DEPARTURE_MINUTES_MAX,
  DEPARTURE_STEP_MINUTES,
  DEFAULT_ORIGIN,
  REST_PACE_OPTIONS,
  ROUTE_OPTIONS,
} = trip

const departures = []
for (let d = DEPARTURE_MINUTES_MIN; d <= DEPARTURE_MINUTES_MAX; d += DEPARTURE_STEP_MINUTES) {
  departures.push(d)
}

const failures = []
let cases = 0

for (const route of ROUTE_OPTIONS) {
  for (const pace of REST_PACE_OPTIONS) {
    for (const departure of departures) {
      cases += 1
      const plan = buildTripPlan({ departureMinutes: departure, tollMode: route.id, paceHours: pace })
      const callout = plan.callout
      const wetNow = plan.stops.filter((stop) => isWetCondition(stop.weather.condition))
      const where = `route=${route.id} pace=${pace}h departure=${formatClockTime({
        minutes: plan.departureMinutes,
        timeZone: DEFAULT_ORIGIN.timeZone,
      })} (${plan.departureMinutes})`

      if (callout === null) {
        if (wetNow.length === 0) continue
        // Completeness: silence is only allowed when no earlier departure in the hour is dry.
        for (let shift = 60; shift >= DEPARTURE_STEP_MINUTES; shift -= DEPARTURE_STEP_MINUTES) {
          const candidate = plan.departureMinutes - shift
          if (candidate < DEPARTURE_MINUTES_MIN) continue
          const alt = buildStops({ route, departureMinutes: candidate, paceHours: pace })
          const wetAlt = alt.filter((stop) => isWetCondition(stop.weather.condition))
          if (wetAlt.length === 0) {
            failures.push(
              `completeness: ${where}: no callout, but leaving ${shift} min earlier (${candidate}) is dry`,
            )
          }
        }
        continue
      }

      // Soundness: a suggestion is only allowed when it actually avoids wet weather.
      if (wetNow.length === 0) {
        failures.push(`soundness: ${where}: callout offered although the current plan is dry`)
      }
      const suggested = callout.suggestedDepartureMinutes
      if (suggested < DEPARTURE_MINUTES_MIN || suggested >= plan.departureMinutes) {
        failures.push(`range: ${where}: suggested ${suggested} is not earlier within the dial`)
      }
      if (suggested % DEPARTURE_STEP_MINUTES !== 0) {
        failures.push(`grid: ${where}: suggested ${suggested} is off the 15-min step`)
      }
      const alt = buildStops({ route, departureMinutes: suggested, paceHours: pace })
      const wetAlt = alt.filter((stop) => isWetCondition(stop.weather.condition))
      if (wetAlt.length > 0) {
        const first = wetAlt[0]
        failures.push(
          `soundness: ${where}: suggested ${suggested} still hits ${first.weather.condition} at ${first.name} (${first.localEtaLabel})`,
        )
      }
    }
  }
}

if (failures.length > 0) {
  console.error(`FAIL: ${failures.length} counterexample(s) over ${cases} plans`)
  for (const failure of failures.slice(0, 20)) console.error(`- ${failure}`)
  process.exit(1)
}

console.log(
  `PASS: weather-callout advice is sound and complete over ${cases} plans ` +
    `(${departures.length} departures x ${REST_PACE_OPTIONS.length} paces x ${ROUTE_OPTIONS.length} routes)`,
)
