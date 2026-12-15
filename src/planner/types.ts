import type { PlaceSuggestion } from '@/places'
import type { DrivingRoute } from '@/routing'
import type {
  Coordinates,
  DetectedToll,
  PlannedRestStop,
  RestPaceHours,
  RestStopCandidate,
  RestStopSeed,
  StopKind,
  TimeZoneId,
  TollMode,
  TripPlan,
  WeatherReading,
} from '@/trip'

/** A stop on a live route, before weather is attached. */
export interface StopSeed {
  readonly id: string
  readonly name: string
  readonly state: string
  readonly kind: StopKind
  readonly coordinates: Coordinates
  readonly timeZone: TimeZoneId
  readonly atMile: number
  readonly driveMinutesFromStart: number
  readonly etaMinutes: number
  readonly localEtaLabel: string
  readonly nearbyRestStops: readonly RestStopSeed[]
}

/** A point along the route that gets its own hourly forecast. */
export interface ForecastPoint {
  readonly id: string
  readonly coordinates: Coordinates
  readonly timeZone: TimeZoneId
  readonly driveMinutesFromStart: number
}

/** Open-Meteo's hourly series for one point, kept as parallel arrays. */
export interface ForecastSeries {
  readonly driveMinutesFromStart: number
  readonly timeZone: string
  readonly times: readonly string[]
  readonly temperaturesF: readonly number[]
  readonly precipitationChance: readonly number[]
  readonly weatherCodes: readonly number[]
}

/** Forecast series for every point, or a plain error. */
export interface ForecastResult {
  readonly forecasts: readonly ForecastSeries[]
  readonly error: string | null
}

/** Everything a live route needs to rebuild a plan as the dial moves. */
export interface LiveRoute {
  readonly origin: PlaceSuggestion
  readonly destination: PlaceSuggestion
  /** Optional deliberate stop between origin and destination. */
  readonly via: PlaceSuggestion | null
  /** ISO date the forecasts were fetched for. */
  readonly forecastDate: string
  readonly route: DrivingRoute
  readonly points: readonly ForecastPoint[]
  readonly forecasts: readonly ForecastSeries[]
  readonly restStops: readonly RestStopCandidate[]
  readonly detectedTolls: readonly DetectedToll[]
}

/** Arguments for one render of a live plan. */
export interface BuildLivePlanArgs {
  readonly liveRoute: LiveRoute
  readonly departureMinutes: number
  readonly paceHours: RestPaceHours
  readonly tollMode: TollMode
  readonly restStops?: readonly PlannedRestStop[]
}

/** A weather reading resolved for one stop and ETA. */
export type StopWeather = WeatherReading

/** The plan plus the pieces the app keeps between renders. */
export interface PlannedLiveTrip {
  readonly plan: TripPlan
  readonly liveRoute: LiveRoute
}
