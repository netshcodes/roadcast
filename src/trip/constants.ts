import type {
  Coordinates,
  CorridorAnchor,
  DeparturePreset,
  Place,
  RestPaceHours,
  RestStopSeed,
  RouteOption,
  TimeZoneId,
  WeatherCondition,
} from './types'

/** Demo origin, loaded before the user signs in. */
export const DEFAULT_ORIGIN = {
  name: 'Charlotte',
  state: 'NC',
  coordinates: { lat: 35.2271, lon: -80.8431 },
  timeZone: 'America/New_York',
} satisfies Place

/** Demo destination, loaded before the user signs in. */
export const DEFAULT_DESTINATION = {
  name: 'Chicago',
  state: 'IL',
  coordinates: { lat: 41.8781, lon: -87.6298 },
  timeZone: 'America/Chicago',
} satisfies Place

/** Corridor polyline for the toll route (Charlotte → Chicago). */
export const ROUTE_PATH = [
  { lat: 35.2271, lon: -80.8431 },
  { lat: 35.7826, lon: -80.8873 },
  { lat: 36.5015, lon: -80.818 },
  { lat: 36.9485, lon: -81.0848 },
  { lat: 37.7782, lon: -81.1882 },
  { lat: 38.3498, lon: -81.6326 },
  { lat: 38.4192, lon: -82.4452 },
  { lat: 38.0406, lon: -84.5037 },
  { lat: 38.2527, lon: -85.7585 },
  { lat: 39.7684, lon: -86.1581 },
  { lat: 40.4167, lon: -86.8753 },
  { lat: 41.5934, lon: -87.3464 },
  { lat: 41.8781, lon: -87.6298 },
] satisfies readonly Coordinates[]

/** Slightly west alternate polyline for the no-toll route. */
export const NO_TOLL_PATH = [
  { lat: 35.2271, lon: -80.8431 },
  { lat: 35.7826, lon: -80.8873 },
  { lat: 36.5015, lon: -80.818 },
  { lat: 36.9485, lon: -81.0848 },
  { lat: 37.7782, lon: -81.1882 },
  { lat: 38.3498, lon: -81.6326 },
  { lat: 38.4192, lon: -82.4452 },
  { lat: 38.0406, lon: -84.5037 },
  { lat: 38.2527, lon: -85.7585 },
  { lat: 39.104, lon: -86.24 },
  { lat: 39.7684, lon: -86.1581 },
  { lat: 40.4167, lon: -86.8753 },
  { lat: 41.5934, lon: -87.3464 },
  { lat: 41.8781, lon: -87.6298 },
] satisfies readonly Coordinates[]

/** Fastest route: tolls cost money but save time and miles. */
export const TOLL_ROUTE = {
  id: 'tolls',
  label: 'Tolls OK',
  distanceMiles: 755,
  durationMinutes: 700,
  tollCostUsd: 18.5,
  path: ROUTE_PATH,
} satisfies RouteOption

/** Free route: no tolls, about 35 minutes slower and 17 miles longer. */
export const NO_TOLL_ROUTE = {
  id: 'no-tolls',
  label: 'No tolls',
  distanceMiles: 772,
  durationMinutes: 735,
  tollCostUsd: 0,
  path: NO_TOLL_PATH,
} satisfies RouteOption

/** Both route variants, in display order. */
export const ROUTE_OPTIONS = [TOLL_ROUTE, NO_TOLL_ROUTE] satisfies readonly RouteOption[]

/** Earliest departure on the dial: 4:00 AM. */
export const DEPARTURE_MINUTES_MIN = 4 * 60

/** Latest departure on the dial: 4:00 PM. */
export const DEPARTURE_MINUTES_MAX = 16 * 60

/** Dial granularity: 15 minutes. */
export const DEPARTURE_STEP_MINUTES = 15

/** Initial departure: 7:00 AM. */
export const DEPARTURE_DEFAULT_MINUTES = 7 * 60

/** One-tap departure choices. */
export const DEPARTURE_PRESETS = [
  { label: '6:00 AM', minutes: 6 * 60 },
  { label: '9:00 AM', minutes: 9 * 60 },
  { label: 'Noon', minutes: 12 * 60 },
] satisfies readonly DeparturePreset[]

/** Automatic rest-stop pacing choices. */
export const REST_PACE_OPTIONS = [2, 2.5, 3] satisfies readonly RestPaceHours[]

/** Default pacing: a stop every 2.5 hours. */
export const DEFAULT_REST_PACE_HOURS = 2.5 satisfies RestPaceHours

/** Keep at least this much driving after the final rest stop. */
export const MIN_LEG_MINUTES = 30

/** A rest stop is "nearby" within this many miles of an itinerary stop. */
export const NEARBY_REST_STOP_RADIUS_MILES = 40

/** Corridor cities that name stops and supply local weather. */
export const CORRIDOR_ANCHORS = [
  {
    id: 'charlotte',
    name: 'Charlotte',
    state: 'NC',
    atMile: 0,
    coordinates: { lat: 35.2271, lon: -80.8431 },
    timeZone: 'America/New_York',
    baseTempF: 62,
    weatherWindows: [],
  },
  {
    id: 'wytheville',
    name: 'Wytheville',
    state: 'VA',
    atMile: 146,
    coordinates: { lat: 36.9485, lon: -81.0848 },
    timeZone: 'America/New_York',
    baseTempF: 58,
    weatherWindows: [],
  },
  {
    id: 'charleston',
    name: 'Charleston',
    state: 'WV',
    atMile: 307,
    coordinates: { lat: 38.3498, lon: -81.6326 },
    timeZone: 'America/New_York',
    baseTempF: 66,
    weatherWindows: [],
  },
  {
    id: 'indianapolis',
    name: 'Indianapolis',
    state: 'IN',
    atMile: 507,
    coordinates: { lat: 39.7684, lon: -86.1581 },
    timeZone: 'America/New_York',
    baseTempF: 61,
    weatherWindows: [{ startHour: 14, endHour: 16, condition: 'rain' }],
  },
  {
    id: 'chicago',
    name: 'Chicago',
    state: 'IL',
    atMile: 755,
    coordinates: { lat: 41.8781, lon: -87.6298 },
    timeZone: 'America/Chicago',
    baseTempF: 57,
    weatherWindows: [],
  },
] satisfies readonly CorridorAnchor[]

/** Offset from the origin's wall clock, in minutes. */
export const TIME_ZONE_OFFSET_MINUTES = {
  'America/New_York': 0,
  'America/Chicago': -60,
} satisfies Record<TimeZoneId, number>

/** Short zone labels used next to ETAs. */
export const TIME_ZONE_LABELS = {
  'America/New_York': 'ET',
  'America/Chicago': 'CT',
} satisfies Record<TimeZoneId, string>

/** Severity order for merging weather into the dial track. */
export const CONDITION_SEVERITY = {
  clear: 0,
  'partly-cloudy': 1,
  rain: 2,
  storm: 3,
} satisfies Record<WeatherCondition, number>

/** Lowercase labels for prose and timeline chips. */
export const WEATHER_CONDITION_LABELS = {
  clear: 'clear',
  'partly-cloudy': 'partly cloudy',
  rain: 'light rain',
  storm: 'storms',
} satisfies Record<WeatherCondition, string>

/** Rest-stop services along the corridor. */
export const REST_STOP_SEEDS = [
  {
    id: 'statesville',
    name: 'Statesville Travel Center',
    atMile: 45,
    services: ['fuel', 'food', 'restroom'],
  },
  {
    id: 'wytheville',
    name: 'Wytheville Rest Area',
    atMile: 146,
    services: ['fuel', 'coffee', 'restroom'],
  },
  {
    id: 'charleston',
    name: 'Kanawha Valley Plaza',
    atMile: 307,
    services: ['fuel', 'food', 'ev'],
  },
  {
    id: 'louisville',
    name: 'Louisville Oasis',
    atMile: 420,
    services: ['food', 'coffee', 'restroom'],
  },
  {
    id: 'indianapolis',
    name: 'Indy Travel Plaza',
    atMile: 507,
    services: ['fuel', 'food', 'ev'],
  },
  {
    id: 'lafayette',
    name: 'Lafayette Farm Stop',
    atMile: 600,
    services: ['food', 'restroom'],
  },
  {
    id: 'gary',
    name: 'Gary Metro Fuel',
    atMile: 690,
    services: ['fuel', 'coffee'],
  },
] satisfies readonly RestStopSeed[]
