import {
  CONDITION_SEVERITY,
  CORRIDOR_ANCHORS,
  DEFAULT_ORIGIN,
  DEPARTURE_DEFAULT_MINUTES,
  DEPARTURE_MINUTES_MAX,
  DEPARTURE_MINUTES_MIN,
  DEPARTURE_STEP_MINUTES,
  MIN_LEG_MINUTES,
  NEARBY_REST_STOP_RADIUS_MILES,
  NO_TOLL_ROUTE,
  REST_STOP_SEEDS,
  ROUTE_OPTIONS,
  TIME_ZONE_LABELS,
  TIME_ZONE_OFFSET_MINUTES,
  TOLL_ROUTE,
  WEATHER_CONDITION_LABELS,
} from './constants'
import type {
  BuildTripPlanArgs,
  Coordinates,
  CorridorAnchor,
  RestPaceHours,
  RestStopSeed,
  RestStopService,
  RouteOption,
  StopAmenity,
  TimeZoneId,
  TollComparison,
  TollMode,
  TripPlan,
  TripStop,
  WeatherCallout,
  WeatherCondition,
  WeatherReading,
  WeatherTrackSegment,
} from './types'

const MINUTES_PER_DAY = 24 * 60

/** Constrain a number to an inclusive range. */
export function clamp(args: {
  readonly value: number
  readonly min: number
  readonly max: number
}): number {
  return Math.min(args.max, Math.max(args.min, args.value))
}

/** Wrap minutes into a single 24-hour day. */
export function normalizeMinutes(minutes: number): number {
  return ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
}

/** Clamp to the dial range and snap to the 15-minute step. */
export function snapDepartureMinutes(minutes: number): number {
  const stepped = Math.round(minutes / DEPARTURE_STEP_MINUTES) * DEPARTURE_STEP_MINUTES
  return clamp({
    value: stepped,
    min: DEPARTURE_MINUTES_MIN,
    max: DEPARTURE_MINUTES_MAX,
  })
}

/** Format minutes as a 12-hour clock in the given zone, e.g. `7:00 AM`. */
export function formatClockTime(args: {
  readonly minutes: number
  readonly timeZone: TimeZoneId
}): string {
  const localMinutes = normalizeMinutes(
    args.minutes + TIME_ZONE_OFFSET_MINUTES[args.timeZone],
  )
  const hours24 = Math.floor(localMinutes / 60)
  const minutes = localMinutes % 60
  const period = hours24 >= 12 ? 'PM' : 'AM'
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12
  return `${hours12}:${minutes.toString().padStart(2, '0')} ${period}`
}

/** Clock plus zone label, e.g. `5:40 PM CT`. */
export function formatEtaLabel(args: {
  readonly minutes: number
  readonly timeZone: TimeZoneId
}): string {
  return `${formatClockTime(args)} ${TIME_ZONE_LABELS[args.timeZone]}`
}

/** Human drive time, e.g. `11h 40m`. */
export function formatDuration(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes))
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  if (hours === 0) return `${remainder}m`
  if (remainder === 0) return `${hours}h`
  return `${hours}h ${remainder}m`
}

/** USD with two decimals, e.g. `$18.50`. */
export function formatMoney(usd: number): string {
  return `$${usd.toFixed(2)}`
}

/** Whole miles, e.g. `755 mi`. */
export function formatMiles(miles: number): string {
  return `${Math.round(miles)} mi`
}

/** Ticket summary, e.g. `$18.50 · 11h 40m · 755 mi`. */
export function formatRouteSummary(route: RouteOption): string {
  return `${formatMoney(route.tollCostUsd)} · ${formatDuration(route.durationMinutes)} · ${formatMiles(route.distanceMiles)}`
}

/** The legacy service list implied by an amenity list. */
export function servicesForAmenities(
  amenities: readonly StopAmenity[],
): readonly RestStopService[] {
  const services: RestStopService[] = []
  if (amenities.includes('fuel')) services.push('fuel')
  if (amenities.includes('food')) services.push('food')
  if (amenities.includes('coffee')) services.push('coffee')
  if (amenities.includes('restroom')) services.push('restroom')
  if (amenities.includes('ev')) services.push('ev')
  return services
}

/** Look up a route variant, throwing on an unknown mode. */
export function getRouteOption(tollMode: TollMode): RouteOption {
  const route = ROUTE_OPTIONS.find((option) => option.id === tollMode)
  if (!route) throw new Error(`Unknown toll mode: ${tollMode}`)
  return route
}

/** Toll versus no-toll savings and penalties. */
export function compareRoutes(): TollComparison {
  return {
    tolls: TOLL_ROUTE,
    noTolls: NO_TOLL_ROUTE,
    savingsUsd: TOLL_ROUTE.tollCostUsd - NO_TOLL_ROUTE.tollCostUsd,
    extraMinutes: NO_TOLL_ROUTE.durationMinutes - TOLL_ROUTE.durationMinutes,
    extraMiles: NO_TOLL_ROUTE.distanceMiles - TOLL_ROUTE.distanceMiles,
  }
}

/** True when weather should show a rain or storm warning. */
export function isWetCondition(condition: WeatherCondition): boolean {
  return condition === 'rain' || condition === 'storm'
}

/** Most severe condition in a list, defaulting to clear. */
export function worstCondition(conditions: readonly WeatherCondition[]): WeatherCondition {
  return conditions.reduce<WeatherCondition>(
    (worst, condition) =>
      CONDITION_SEVERITY[condition] > CONDITION_SEVERITY[worst] ? condition : worst,
    'clear',
  )
}

/** Closest corridor city to a mile marker. */
export function findNearestAnchor(atMile: number): CorridorAnchor {
  const first = CORRIDOR_ANCHORS[0]
  if (!first) throw new Error('No corridor anchors configured')
  return CORRIDOR_ANCHORS.reduce(
    (best, anchor) =>
      Math.abs(anchor.atMile - atMile) < Math.abs(best.atMile - atMile) ? anchor : best,
    first,
  )
}

/** Straight-line miles between two coordinates, good enough for path interpolation. */
function distanceMiles(args: {
  readonly from: Coordinates
  readonly to: Coordinates
}): number {
  const midLat = ((args.from.lat + args.to.lat) / 2) * (Math.PI / 180)
  const latMiles = (args.to.lat - args.from.lat) * 69.05
  const lonMiles = (args.to.lon - args.from.lon) * 69.05 * Math.cos(midLat)
  return Math.hypot(latMiles, lonMiles)
}

/** Interpolate a point at a distance fraction along the route path. */
export function coordinatesAtFraction(args: {
  readonly path: readonly Coordinates[]
  readonly fraction: number
}): Coordinates {
  const first = args.path[0]
  if (!first) throw new Error('Route path is empty')
  if (args.path.length === 1) return first
  const clamped = clamp({ value: args.fraction, min: 0, max: 1 })
  const segments = args.path.slice(1).map((point, index) => {
    const start = args.path[index] ?? first
    return { start, end: point, miles: distanceMiles({ from: start, to: point }) }
  })
  const totalMiles = segments.reduce((total, segment) => total + segment.miles, 0)
  const targetMiles = clamped * totalMiles
  let traveled = 0
  for (const segment of segments) {
    if (traveled + segment.miles >= targetMiles) {
      const progress =
        segment.miles === 0 ? 0 : (targetMiles - traveled) / segment.miles
      return {
        lat: segment.start.lat + (segment.end.lat - segment.start.lat) * progress,
        lon: segment.start.lon + (segment.end.lon - segment.start.lon) * progress,
      }
    }
    traveled += segment.miles
  }
  return args.path[args.path.length - 1] ?? first
}

/** Mile marker of the nearest point on the path to a coordinate. */
export function mileAtCoordinates(args: {
  readonly path: readonly Coordinates[]
  readonly point: Coordinates
  readonly distanceMiles: number
}): number {
  const first = args.path[0]
  if (!first) return 0
  let traveled = 0
  let bestDistance = Number.POSITIVE_INFINITY
  let bestMile = 0
  for (let index = 0; index < args.path.length; index += 1) {
    const point = args.path[index]
    if (!point) continue
    if (index > 0) {
      const previous = args.path[index - 1]
      if (previous) traveled += distanceMiles({ from: previous, to: point })
    }
    const distance = distanceMiles({ from: args.point, to: point })
    if (distance < bestDistance) {
      bestDistance = distance
      bestMile = traveled
    }
  }
  return traveled > 0 ? (bestMile / traveled) * args.distanceMiles : 0
}

/** Closest rest stops to a mile marker, nearest first. */
export function findNearbyRestStops(args: {
  readonly atMile: number
  readonly limit?: number
}): readonly RestStopSeed[] {
  const limit = args.limit ?? 3
  return [...REST_STOP_SEEDS]
    .filter((seed) => Math.abs(seed.atMile - args.atMile) <= NEARBY_REST_STOP_RADIUS_MILES)
    .sort((a, b) => Math.abs(a.atMile - args.atMile) - Math.abs(b.atMile - args.atMile))
    .slice(0, limit)
}

/** Weather at a corridor city for one ETA. */
export function weatherAt(args: {
  readonly anchor: CorridorAnchor
  readonly etaMinutes: number
  readonly departureMinutes: number
}): WeatherReading {
  const localMinutes = normalizeMinutes(
    args.etaMinutes + TIME_ZONE_OFFSET_MINUTES[args.anchor.timeZone],
  )
  const localHour = Math.floor(localMinutes / 60)
  const activeWindow = args.anchor.weatherWindows.find(
    (window) => localHour >= window.startHour && localHour < window.endHour,
  )
  const tempShift = clamp({
    value: Math.round((args.departureMinutes - DEPARTURE_DEFAULT_MINUTES) / 60),
    min: -4,
    max: 5,
  })
  if (activeWindow) {
    return {
      tempF: args.anchor.baseTempF + tempShift - 2,
      condition: activeWindow.condition,
      precipitationChance: activeWindow.condition === 'storm' ? 80 : 65,
    }
  }
  return {
    tempF: args.anchor.baseTempF + tempShift,
    condition: localHour < 7 || localHour >= 19 ? 'partly-cloudy' : 'clear',
    precipitationChance: localHour < 7 ? 10 : 0,
  }
}

function buildStop(args: {
  readonly route: RouteOption
  readonly index: number
  readonly driveMinutes: number
  readonly departureMinutes: number
  readonly kind: 'origin' | 'rest' | 'destination'
}): TripStop {
  const fraction = args.driveMinutes / args.route.durationMinutes
  const atMile = fraction * args.route.distanceMiles
  const anchor = findNearestAnchor(atMile)
  const etaMinutes = args.departureMinutes + args.driveMinutes
  return {
    id: `${args.kind}-${args.index}`,
    name: anchor.name,
    state: anchor.state,
    kind: args.kind,
    timeZone: anchor.timeZone,
    coordinates: coordinatesAtFraction({ path: args.route.path, fraction }),
    atMile,
    driveMinutesFromStart: args.driveMinutes,
    etaMinutes,
    localEtaLabel: formatEtaLabel({ minutes: etaMinutes, timeZone: anchor.timeZone }),
    weather: weatherAt({ anchor, etaMinutes, departureMinutes: args.departureMinutes }),
    nearbyRestStops: findNearbyRestStops({ atMile }),
  }
}

/** Origin, automatically paced rest stops, and destination for a route. */
export function buildStops(args: {
  readonly route: RouteOption
  readonly departureMinutes: number
  readonly paceHours: RestPaceHours
}): readonly TripStop[] {
  const stops: TripStop[] = [
    buildStop({
      route: args.route,
      index: 0,
      driveMinutes: 0,
      departureMinutes: args.departureMinutes,
      kind: 'origin',
    }),
  ]
  const intervalMinutes = args.paceHours * 60
  let index = 1
  for (
    let driveMinutes = intervalMinutes;
    driveMinutes <= args.route.durationMinutes - MIN_LEG_MINUTES;
    driveMinutes += intervalMinutes
  ) {
    stops.push(
      buildStop({
        route: args.route,
        index,
        driveMinutes,
        departureMinutes: args.departureMinutes,
        kind: 'rest',
      }),
    )
    index += 1
  }
  stops.push(
    buildStop({
      route: args.route,
      index,
      driveMinutes: args.route.durationMinutes,
      departureMinutes: args.departureMinutes,
      kind: 'destination',
    }),
  )
  return stops
}

/** Merged marigold/crimson spans for the dial's weather track. */
export function buildWeatherTrack(args: {
  readonly route: RouteOption
  readonly paceHours: RestPaceHours
}): readonly WeatherTrackSegment[] {
  const segments: WeatherTrackSegment[] = []
  for (
    let start = DEPARTURE_MINUTES_MIN;
    start < DEPARTURE_MINUTES_MAX;
    start += DEPARTURE_STEP_MINUTES
  ) {
    const stops = buildStops({
      route: args.route,
      departureMinutes: start,
      paceHours: args.paceHours,
    })
    const condition = worstCondition(stops.map((stop) => stop.weather.condition))
    const last = segments.at(-1)
    if (last && last.condition === condition) {
      segments[segments.length - 1] = {
        ...last,
        endMinutes: start + DEPARTURE_STEP_MINUTES,
      }
    } else {
      segments.push({
        startMinutes: start,
        endMinutes: start + DEPARTURE_STEP_MINUTES,
        condition,
      })
    }
  }
  return segments
}

/** Suggest an earlier departure that avoids the first wet stop, if one exists. */
export function buildWeatherCallout(args: {
  readonly route: RouteOption
  readonly paceHours: RestPaceHours
  readonly departureMinutes: number
}): WeatherCallout | null {
  const currentStops = buildStops(args)
  const wetStop = currentStops.find((stop) => isWetCondition(stop.weather.condition))
  if (!wetStop) return null
  for (
    let shift = 60;
    shift >= DEPARTURE_STEP_MINUTES;
    shift -= DEPARTURE_STEP_MINUTES
  ) {
    const candidateMinutes = args.departureMinutes - shift
    if (candidateMinutes < DEPARTURE_MINUTES_MIN) continue
    const candidateStops = buildStops({ ...args, departureMinutes: candidateMinutes })
    if (candidateStops.some((stop) => isWetCondition(stop.weather.condition))) continue
    const shiftLabel = shift === 60 ? '1 hour' : `${shift} minutes`
    return {
      message: `Leave ${shiftLabel} earlier to skip ${WEATHER_CONDITION_LABELS[wetStop.weather.condition]} near ${wetStop.name}`,
      actionLabel: `Shift to ${formatClockTime({
        minutes: candidateMinutes,
        timeZone: DEFAULT_ORIGIN.timeZone,
      })}`,
      suggestedDepartureMinutes: candidateMinutes,
    }
  }
  return null
}

/** Assemble the full plan for one departure, toll mode, and pacing. */
export function buildTripPlan(args: BuildTripPlanArgs): TripPlan {
  const departureMinutes = snapDepartureMinutes(args.departureMinutes)
  const route = getRouteOption(args.tollMode)
  const stops = buildStops({
    route,
    departureMinutes,
    paceHours: args.paceHours,
  })
  const destination = stops.at(-1)
  if (!destination) throw new Error('Trip plan needs a destination stop')
  return {
    departureMinutes,
    departureLabel: formatClockTime({
      minutes: departureMinutes,
      timeZone: DEFAULT_ORIGIN.timeZone,
    }),
    tollMode: args.tollMode,
    route,
    stops,
    arrivalMinutes: destination.etaMinutes,
    arrivalLabel: formatEtaLabel({
      minutes: destination.etaMinutes,
      timeZone: destination.timeZone,
    }),
    weatherTrack: buildWeatherTrack({ route, paceHours: args.paceHours }),
    callout: buildWeatherCallout({
      route,
      paceHours: args.paceHours,
      departureMinutes,
    }),
  }
}
