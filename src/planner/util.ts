import { timeZoneForCoordinates, type PlaceSuggestion } from '@/places'
import type { DrivingRoute } from '@/routing'
import {
  coordinatesAtFraction,
  DEPARTURE_MINUTES_MAX,
  DEPARTURE_MINUTES_MIN,
  DEPARTURE_STEP_MINUTES,
  isWetCondition,
  mileAtCoordinates,
  MIN_LEG_MINUTES,
  normalizeMinutes,
  servicesForAmenities,
  TIME_ZONE_LABELS,
  TIME_ZONE_OFFSET_MINUTES,
  WEATHER_CONDITION_LABELS,
  worstCondition,
  type PlannedRestStop,
  type RestPaceHours,
  type RestStopSeed,
  type RouteOption,
  type StopKind,
  type TimeZoneId,
  type TripPlan,
  type TripStop,
  type WeatherCallout,
  type WeatherCondition,
  type WeatherTrackSegment,
} from '@/trip'
import { FALLBACK_WEATHER, FORECAST_POINT_MINUTES } from './constants'
import type {
  BuildLivePlanArgs,
  ForecastPoint,
  ForecastSeries,
  LiveRoute,
  StopSeed,
  StopWeather,
} from './types'

/** Minutes between two zones, positive when `timeZone` is east of the origin. */
export function offsetDifference(args: {
  readonly timeZone: TimeZoneId
  readonly originTimeZone: TimeZoneId
}): number {
  return (
    TIME_ZONE_OFFSET_MINUTES[args.timeZone] -
    TIME_ZONE_OFFSET_MINUTES[args.originTimeZone]
  )
}

export function formatLocalClock(args: {
  readonly minutes: number
  readonly timeZone: TimeZoneId
  readonly originTimeZone: TimeZoneId
}): string {
  const local = normalizeMinutes(
    args.minutes +
      offsetDifference({ timeZone: args.timeZone, originTimeZone: args.originTimeZone }),
  )
  const hours24 = Math.floor(local / 60)
  const minutes = local % 60
  const period = hours24 >= 12 ? 'PM' : 'AM'
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12
  return `${hours12}:${minutes.toString().padStart(2, '0')} ${period}`
}

export function formatLocalEta(args: {
  readonly minutes: number
  readonly timeZone: TimeZoneId
  readonly originTimeZone: TimeZoneId
}): string {
  return `${formatLocalClock(args)} ${TIME_ZONE_LABELS[args.timeZone]}`
}

/** Origin, ranked rest stops (or paced fallbacks), and destination. */
export function stopSeedsFor(args: {
  readonly route: DrivingRoute
  readonly origin: PlaceSuggestion
  readonly destination: PlaceSuggestion
  readonly via?: PlaceSuggestion | null
  readonly departureMinutes: number
  readonly paceHours: RestPaceHours
  readonly restStops?: readonly PlannedRestStop[]
}): readonly StopSeed[] {
  function seedFor(input: {
    readonly driveMinutes: number
    readonly index: number
    readonly kind: StopKind
    readonly name?: string
    readonly nearbyRestStops?: readonly RestStopSeed[]
  }): StopSeed {
    const fraction =
      args.route.durationMinutes === 0
        ? 0
        : input.driveMinutes / args.route.durationMinutes
    const atMile = fraction * args.route.distanceMiles
    const coordinates = coordinatesAtFraction({ path: args.route.path, fraction })
    const timeZone =
      input.kind === 'origin'
        ? args.origin.timeZone
        : input.kind === 'destination'
          ? args.destination.timeZone
          : timeZoneForCoordinates(coordinates)
    const etaMinutes = args.departureMinutes + input.driveMinutes
    return {
      id: `${input.kind}-${input.index}`,
      name:
        input.name ??
        (input.kind === 'origin'
          ? args.origin.name
          : input.kind === 'via'
            ? (args.via?.name ?? 'Stop')
            : input.kind === 'destination'
              ? args.destination.name
              : `Rest stop at mile ${Math.round(atMile)}`),
      state:
        input.kind === 'origin'
          ? args.origin.state
          : input.kind === 'via'
            ? (args.via?.state ?? '')
            : input.kind === 'destination'
              ? args.destination.state
              : '',
      kind: input.kind,
      coordinates,
      timeZone,
      atMile,
      driveMinutesFromStart: input.driveMinutes,
      etaMinutes,
      localEtaLabel: formatLocalEta({
        minutes: etaMinutes,
        timeZone,
        originTimeZone: args.origin.timeZone,
      }),
      nearbyRestStops: input.nearbyRestStops ?? [],
    }
  }

  const seeds: StopSeed[] = [seedFor({ driveMinutes: 0, index: 0, kind: 'origin' })]
  let index = 1
  if (args.via) {
    const atMile = mileAtCoordinates({
      path: args.route.path,
      point: args.via.coordinates,
      distanceMiles: args.route.distanceMiles,
    })
    const driveMinutes =
      args.route.durationMinutes === 0
        ? 0
        : (atMile / Math.max(args.route.distanceMiles, 1)) * args.route.durationMinutes
    seeds.push(seedFor({ driveMinutes, index, kind: 'via' }))
    index += 1
  }
  if (args.restStops && args.restStops.length > 0) {
    for (const planned of args.restStops) {
      const driveMinutes =
        args.route.durationMinutes === 0
          ? 0
          : (planned.candidate.atMile / Math.max(args.route.distanceMiles, 1)) *
            args.route.durationMinutes
      seeds.push(
        seedFor({
          driveMinutes,
          index,
          kind: 'rest',
          name: planned.candidate.name,
          nearbyRestStops: [
            {
              id: planned.candidate.id,
              name: planned.candidate.name,
              atMile: planned.candidate.atMile,
              services: servicesForAmenities(planned.candidate.amenities),
              amenities: planned.candidate.amenities,
            },
          ],
        }),
      )
      index += 1
    }
  } else {
    const interval = args.paceHours * 60
    for (
      let drive = interval;
      drive <= args.route.durationMinutes - MIN_LEG_MINUTES;
      drive += interval
    ) {
      seeds.push(seedFor({ driveMinutes: drive, index, kind: 'rest' }))
      index += 1
    }
  }
  seeds.push(
    seedFor({ driveMinutes: args.route.durationMinutes, index, kind: 'destination' }),
  )
  return [...seeds].sort((a, b) => a.driveMinutesFromStart - b.driveMinutesFromStart)
}

/** One forecast point per hour of driving, plus the destination. */
export function forecastPointsFor(args: {
  readonly route: DrivingRoute
  readonly destinationTimeZone: TimeZoneId
}): readonly ForecastPoint[] {
  const points: ForecastPoint[] = []
  for (
    let drive = 0;
    drive < args.route.durationMinutes;
    drive += FORECAST_POINT_MINUTES
  ) {
    const fraction = drive / args.route.durationMinutes
    const coordinates = coordinatesAtFraction({ path: args.route.path, fraction })
    points.push({
      id: `forecast-${drive}`,
      coordinates,
      timeZone: timeZoneForCoordinates(coordinates),
      driveMinutesFromStart: drive,
    })
  }
  const end = coordinatesAtFraction({ path: args.route.path, fraction: 1 })
  points.push({
    id: 'forecast-destination',
    coordinates: end,
    timeZone: args.destinationTimeZone,
    driveMinutesFromStart: args.route.durationMinutes,
  })
  return points
}

export function nearestForecastSeries(args: {
  readonly forecasts: readonly ForecastSeries[]
  readonly driveMinutesFromStart: number
}): ForecastSeries | null {
  let best: ForecastSeries | null = null
  for (const series of args.forecasts) {
    if (
      !best ||
      Math.abs(series.driveMinutesFromStart - args.driveMinutesFromStart) <
        Math.abs(best.driveMinutesFromStart - args.driveMinutesFromStart)
    ) {
      best = series
    }
  }
  return best
}

const FORECAST_HOUR_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/

export function parseForecastHour(value: string): number | null {
  const match = FORECAST_HOUR_PATTERN.exec(value)
  if (!match) return null
  const year = match[1]
  const month = match[2]
  const day = match[3]
  const hour = match[4]
  const minute = match[5]
  if (!year || !month || !day || !hour || !minute) return null
  return Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
  )
}

const RAIN_CODES = [
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86,
] as const

/** Open-Meteo WMO codes mapped onto the app's four conditions. */
export function conditionForWeatherCode(code: number): WeatherCondition {
  if (code >= 95) return 'storm'
  if (RAIN_CODES.some((rainCode) => rainCode === code)) return 'rain'
  if (code >= 1) return 'partly-cloudy'
  return 'clear'
}

export function forecastAt(args: {
  readonly series: ForecastSeries
  readonly etaMinutes: number
  readonly stopTimeZone: TimeZoneId
  readonly originTimeZone: TimeZoneId
  readonly forecastDate: string
}): StopWeather {
  const [year, month, day] = args.forecastDate.split('-').map(Number)
  // etaMinutes is origin-local, so adding the zone difference keeps day rollovers.
  const localAbsoluteMinutes =
    args.etaMinutes +
    offsetDifference({
      timeZone: args.stopTimeZone,
      originTimeZone: args.originTimeZone,
    })
  const target = Date.UTC(
    year ?? 1970,
    (month ?? 1) - 1,
    day ?? 1,
    0,
    localAbsoluteMinutes,
  )
  let bestIndex = -1
  let bestDistance = Number.POSITIVE_INFINITY
  args.series.times.forEach((time, index) => {
    const parsed = parseForecastHour(time)
    if (parsed === null) return
    const distance = Math.abs(parsed - target)
    if (distance < bestDistance) {
      bestDistance = distance
      bestIndex = index
    }
  })
  const temperature = args.series.temperaturesF[bestIndex]
  const precipitation = args.series.precipitationChance[bestIndex]
  const code = args.series.weatherCodes[bestIndex]
  return {
    tempF: Math.round(temperature ?? FALLBACK_WEATHER.tempF),
    condition: conditionForWeatherCode(code ?? 0),
    precipitationChance: Math.round(precipitation ?? FALLBACK_WEATHER.precipitationChance),
  }
}

/** Weather at one stop, read from the nearest cached forecast point. */
export function liveWeatherForSeed(args: {
  readonly liveRoute: LiveRoute
  readonly seed: StopSeed
}): StopWeather {
  const series = nearestForecastSeries({
    forecasts: args.liveRoute.forecasts,
    driveMinutesFromStart: args.seed.driveMinutesFromStart,
  })
  if (!series) return { ...FALLBACK_WEATHER }
  return forecastAt({
    series,
    etaMinutes: args.seed.etaMinutes,
    stopTimeZone: args.seed.timeZone,
    originTimeZone: args.liveRoute.origin.timeZone,
    forecastDate: args.liveRoute.forecastDate,
  })
}

/** The dial's weather track, evaluated at every departure step. */
export function buildLiveWeatherTrack(args: {
  readonly liveRoute: LiveRoute
  readonly paceHours: RestPaceHours
}): readonly WeatherTrackSegment[] {
  const segments: WeatherTrackSegment[] = []
  for (
    let start = DEPARTURE_MINUTES_MIN;
    start < DEPARTURE_MINUTES_MAX;
    start += DEPARTURE_STEP_MINUTES
  ) {
    const seeds = stopSeedsFor({
      route: args.liveRoute.route,
      origin: args.liveRoute.origin,
      destination: args.liveRoute.destination,
      via: args.liveRoute.via,
      departureMinutes: start,
      paceHours: args.paceHours,
    })
    const condition = worstCondition(
      seeds.map(
        (seed) =>
          liveWeatherForSeed({ liveRoute: args.liveRoute, seed }).condition,
      ),
    )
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

const liveTrackCache = new WeakMap<
  LiveRoute,
  Map<number, readonly WeatherTrackSegment[]>
>()

/** The track depends on the route and pace, not the selected departure. */
export function cachedLiveWeatherTrack(args: {
  readonly liveRoute: LiveRoute
  readonly paceHours: RestPaceHours
}): readonly WeatherTrackSegment[] {
  const byPace =
    liveTrackCache.get(args.liveRoute) ??
    new Map<number, readonly WeatherTrackSegment[]>()
  liveTrackCache.set(args.liveRoute, byPace)
  const cached = byPace.get(args.paceHours)
  if (cached) return cached
  const track = buildLiveWeatherTrack(args)
  byPace.set(args.paceHours, track)
  return track
}

/** Suggest an earlier departure that avoids the first wet stop, if one exists. */
export function buildLiveCallout(args: {
  readonly liveRoute: LiveRoute
  readonly paceHours: RestPaceHours
  readonly departureMinutes: number
}): WeatherCallout | null {
  function seedsAt(departure: number): readonly StopSeed[] {
    return stopSeedsFor({
      route: args.liveRoute.route,
      origin: args.liveRoute.origin,
      destination: args.liveRoute.destination,
      via: args.liveRoute.via,
      departureMinutes: departure,
      paceHours: args.paceHours,
    })
  }

  const current = seedsAt(args.departureMinutes)
  const wetSeed = current.find((seed) =>
    isWetCondition(liveWeatherForSeed({ liveRoute: args.liveRoute, seed }).condition),
  )
  if (!wetSeed) return null
  const wetWeather = liveWeatherForSeed({ liveRoute: args.liveRoute, seed: wetSeed })

  for (
    let shift = 60;
    shift >= DEPARTURE_STEP_MINUTES;
    shift -= DEPARTURE_STEP_MINUTES
  ) {
    const candidate = args.departureMinutes - shift
    if (candidate < DEPARTURE_MINUTES_MIN) continue
    const stillWet = seedsAt(candidate).some((seed) =>
      isWetCondition(liveWeatherForSeed({ liveRoute: args.liveRoute, seed }).condition),
    )
    if (stillWet) continue
    const shiftLabel = shift === 60 ? '1 hour' : `${shift} minutes`
    return {
      message: `Leave ${shiftLabel} earlier to skip ${WEATHER_CONDITION_LABELS[wetWeather.condition]} near ${wetSeed.name}`,
      actionLabel: `Shift to ${formatLocalClock({
        minutes: candidate,
        timeZone: args.liveRoute.origin.timeZone,
        originTimeZone: args.liveRoute.origin.timeZone,
      })}`,
      suggestedDepartureMinutes: candidate,
    }
  }
  return null
}

/** Build a planner-shaped plan from a live route and its cached forecasts. */
export function buildLivePlan(args: BuildLivePlanArgs): TripPlan {
  const { liveRoute } = args
  const seeds = stopSeedsFor({
    route: liveRoute.route,
    origin: liveRoute.origin,
    destination: liveRoute.destination,
    via: liveRoute.via,
    departureMinutes: args.departureMinutes,
    paceHours: args.paceHours,
    restStops: args.restStops,
  })
  const stops: TripStop[] = seeds.map((seed) => ({
    ...seed,
    weather: liveWeatherForSeed({ liveRoute, seed }),
  }))
  const destination = stops[stops.length - 1]
  if (!destination) throw new Error('Live plan needs a destination stop')
  const route: RouteOption = {
    id: args.tollMode,
    label: args.tollMode === 'tolls' ? 'Fastest route' : 'No tolls',
    distanceMiles: Math.round(liveRoute.route.distanceMiles),
    durationMinutes: liveRoute.route.durationMinutes,
    path: liveRoute.route.path,
  }
  return {
    departureMinutes: args.departureMinutes,
    departureLabel: formatLocalClock({
      minutes: args.departureMinutes,
      timeZone: liveRoute.origin.timeZone,
      originTimeZone: liveRoute.origin.timeZone,
    }),
    tollMode: args.tollMode,
    route,
    stops,
    arrivalMinutes: destination.etaMinutes,
    arrivalLabel: formatLocalEta({
      minutes: destination.etaMinutes,
      timeZone: destination.timeZone,
      originTimeZone: liveRoute.origin.timeZone,
    }),
    weatherTrack: cachedLiveWeatherTrack({
      liveRoute,
      paceHours: args.paceHours,
    }),
    callout: buildLiveCallout({
      liveRoute,
      paceHours: args.paceHours,
      departureMinutes: args.departureMinutes,
    }),
    detectedTolls: liveRoute.detectedTolls,
  }
}
