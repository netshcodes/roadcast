import { timeZoneForCoordinates, type PlaceSuggestion } from '@/places'
import type { DrivingRoute } from '@/routing'
import {
  coordinatesAtFraction,
  DEPARTURE_MINUTES_MAX,
  DEPARTURE_MINUTES_MIN,
  MIN_LEG_MINUTES,
  normalizeMinutes,
  TIME_ZONE_LABELS,
  TIME_ZONE_OFFSET_MINUTES,
  worstCondition,
  type RestPaceHours,
  type RouteOption,
  type StopKind,
  type TimeZoneId,
  type TripPlan,
  type TripStop,
  type WeatherCondition,
  type WeatherTrackSegment,
} from '@/trip'
import { FALLBACK_WEATHER, FORECAST_POINT_MINUTES } from './constants'
import type {
  BuildLivePlanArgs,
  ForecastPoint,
  ForecastSeries,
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

/** Origin, paced rest stops, and destination along a live route. */
export function stopSeedsFor(args: {
  readonly route: DrivingRoute
  readonly origin: PlaceSuggestion
  readonly destination: PlaceSuggestion
  readonly departureMinutes: number
  readonly paceHours: RestPaceHours
}): readonly StopSeed[] {
  function seedFor(driveMinutes: number, index: number, kind: StopKind): StopSeed {
    const fraction =
      args.route.durationMinutes === 0 ? 0 : driveMinutes / args.route.durationMinutes
    const atMile = fraction * args.route.distanceMiles
    const coordinates = coordinatesAtFraction({ path: args.route.path, fraction })
    const timeZone =
      kind === 'origin'
        ? args.origin.timeZone
        : kind === 'destination'
          ? args.destination.timeZone
          : timeZoneForCoordinates(coordinates)
    const etaMinutes = args.departureMinutes + driveMinutes
    return {
      id: `${kind}-${index}`,
      name:
        kind === 'origin'
          ? args.origin.name
          : kind === 'destination'
            ? args.destination.name
            : `Rest stop at mile ${Math.round(atMile)}`,
      state:
        kind === 'origin'
          ? args.origin.state
          : kind === 'destination'
            ? args.destination.state
            : '',
      kind,
      coordinates,
      timeZone,
      atMile,
      driveMinutesFromStart: driveMinutes,
      etaMinutes,
      localEtaLabel: formatLocalEta({
        minutes: etaMinutes,
        timeZone,
        originTimeZone: args.origin.timeZone,
      }),
    }
  }

  const seeds: StopSeed[] = [seedFor(0, 0, 'origin')]
  const interval = args.paceHours * 60
  let index = 1
  for (
    let drive = interval;
    drive <= args.route.durationMinutes - MIN_LEG_MINUTES;
    drive += interval
  ) {
    seeds.push(seedFor(drive, index, 'rest'))
    index += 1
  }
  seeds.push(seedFor(args.route.durationMinutes, index, 'destination'))
  return seeds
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
}): StopWeather {
  const today = new Date()
  // etaMinutes is origin-local, so adding the zone difference keeps day rollovers.
  const localAbsoluteMinutes =
    args.etaMinutes +
    offsetDifference({
      timeZone: args.stopTimeZone,
      originTimeZone: args.originTimeZone,
    })
  const target = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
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

export function weatherTrackForStops(
  stops: readonly TripStop[],
): readonly WeatherTrackSegment[] {
  return [
    {
      startMinutes: DEPARTURE_MINUTES_MIN,
      endMinutes: DEPARTURE_MINUTES_MAX,
      condition: worstCondition(stops.map((stop) => stop.weather.condition)),
    },
  ]
}

/** Build a planner-shaped plan from a live route and its cached forecasts. */
export function buildLivePlan(args: BuildLivePlanArgs): TripPlan {
  const { liveRoute } = args
  const seeds = stopSeedsFor({
    route: liveRoute.route,
    origin: liveRoute.origin,
    destination: liveRoute.destination,
    departureMinutes: args.departureMinutes,
    paceHours: args.paceHours,
  })
  const stops: TripStop[] = seeds.map((seed) => {
    const series = nearestForecastSeries({
      forecasts: liveRoute.forecasts,
      driveMinutesFromStart: seed.driveMinutesFromStart,
    })
    const weather = series
      ? forecastAt({
          series,
          etaMinutes: seed.etaMinutes,
          stopTimeZone: seed.timeZone,
          originTimeZone: liveRoute.origin.timeZone,
        })
      : { ...FALLBACK_WEATHER }
    return { ...seed, weather, nearbyRestStops: [] }
  })
  const destination = stops[stops.length - 1]
  if (!destination) throw new Error('Live plan needs a destination stop')
  const route: RouteOption = {
    id: args.tollMode,
    label: args.tollMode === 'tolls' ? 'Fastest route' : 'No tolls',
    distanceMiles: Math.round(liveRoute.route.distanceMiles),
    durationMinutes: liveRoute.route.durationMinutes,
    tollCostUsd: 0,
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
    weatherTrack: weatherTrackForStops(stops),
    callout: null,
  }
}
