/** Geographic point used by the map and the corridor data. */
export interface Coordinates {
  readonly lat: number
  readonly lon: number
}

/** IANA zones the US highway planner can cross. */
export type TimeZoneId =
  | 'America/New_York'
  | 'America/Chicago'
  | 'America/Denver'
  | 'America/Los_Angeles'

/** A named place on the trip. */
export interface Place {
  readonly name: string
  readonly state: string
  readonly coordinates: Coordinates
  readonly timeZone: TimeZoneId
}

/** Which route variant the user picked. */
export type TollMode = 'tolls' | 'no-tolls'

/** A route option with its drive time, distance, and map path. */
export interface RouteOption {
  readonly id: TollMode
  readonly label: string
  readonly distanceMiles: number
  readonly durationMinutes: number
  readonly path: readonly Coordinates[]
}

/** A toll plaza or gantry detected on the active route. */
export interface DetectedToll {
  readonly id: string
  readonly roadName: string
  readonly highway: string
  readonly plazaName: string
  readonly operator: string
  readonly payUrl: string | null
  readonly coordinates: Coordinates
  readonly status: 'unpaid' | 'paid'
}

/** Weather buckets shared by the timeline, map pins, and callout. */
export type WeatherCondition = 'clear' | 'partly-cloudy' | 'rain' | 'storm'

/** Weather at one stop for one ETA. */
export interface WeatherReading {
  readonly tempF: number
  readonly condition: WeatherCondition
  readonly precipitationChance: number
}

/** A local-hour window when a corridor city sees rain or storms. */
export interface WeatherWindow {
  readonly startHour: number
  readonly endHour: number
  readonly condition: WeatherCondition
}

/** A city on the corridor that supplies a stop's name, zone, and weather. */
export interface CorridorAnchor {
  readonly id: string
  readonly name: string
  readonly state: string
  readonly atMile: number
  readonly coordinates: Coordinates
  readonly timeZone: TimeZoneId
  readonly baseTempF: number
  readonly weatherWindows: readonly WeatherWindow[]
}

/** Amenities a rest stop can offer. */
export type RestStopService = 'fuel' | 'food' | 'coffee' | 'restroom' | 'ev'

/**
 * Everything a stop can offer, including the crew-relevant tags that
 * OpenStreetMap records (changing tables, pet areas, playgrounds).
 */
export type StopAmenity =
  | 'fuel'
  | 'ev'
  | 'food'
  | 'coffee'
  | 'restroom'
  | 'changing_table'
  | 'pet_area'
  | 'playground'
  | 'picnic'

/** Where a rest-stop candidate came from. */
export type RestStopSource = 'overpass' | 'fallback'

/** A rest stop located along the corridor. */
export interface RestStopSeed {
  readonly id: string
  readonly name: string
  readonly atMile: number
  readonly services: readonly RestStopService[]
  readonly amenities: readonly StopAmenity[]
}

/** A rest stop the route search found, pinned to a mile marker. */
export interface RestStopCandidate {
  readonly id: string
  readonly name: string
  readonly coordinates: Coordinates
  readonly atMile: number
  readonly amenities: readonly StopAmenity[]
  readonly source: RestStopSource
}

/** A candidate chosen for one pacing slot. */
export interface PlannedRestStop {
  readonly candidate: RestStopCandidate
  readonly targetMinutes: number
  readonly matchedAmenities: readonly StopAmenity[]
}

/** Where a stop sits in the itinerary. */
export type StopKind = 'origin' | 'via' | 'rest' | 'destination'

/** A fully resolved stop: ETA, local clock label, weather, and nearby services. */
export interface TripStop {
  readonly id: string
  readonly name: string
  readonly state: string
  readonly kind: StopKind
  readonly timeZone: TimeZoneId
  readonly coordinates: Coordinates
  readonly atMile: number
  readonly driveMinutesFromStart: number
  readonly etaMinutes: number
  readonly localEtaLabel: string
  readonly weather: WeatherReading
  readonly nearbyRestStops: readonly RestStopSeed[]
}

/** One colored span of the departure dial's weather track. */
export interface WeatherTrackSegment {
  readonly startMinutes: number
  readonly endMinutes: number
  readonly condition: WeatherCondition
}

/** The smart weather suggestion shown above the timeline. */
export interface WeatherCallout {
  readonly message: string
  readonly actionLabel: string
  readonly suggestedDepartureMinutes: number
}

/** Toll route versus no-toll route, pre-computed for the comparison popover. */
export interface TollComparison {
  readonly tolls: RouteOption
  readonly noTolls: RouteOption
  readonly extraMinutes: number
  readonly extraMiles: number
}

/** A quick departure choice on the scrubber. */
export interface DeparturePreset {
  readonly label: string
  readonly minutes: number
}

/** Allowed automatic rest-stop pacing, in hours. */
export type RestPaceHours = 2 | 2.5 | 3

/** Argument object for building a full trip plan. */
export interface BuildTripPlanArgs {
  readonly departureMinutes: number
  readonly tollMode: TollMode
  readonly paceHours: RestPaceHours
}

/** Everything the planner UI needs for one render. */
export interface TripPlan {
  readonly departureMinutes: number
  readonly departureLabel: string
  readonly tollMode: TollMode
  readonly route: RouteOption
  readonly stops: readonly TripStop[]
  readonly arrivalMinutes: number
  readonly arrivalLabel: string
  readonly weatherTrack: readonly WeatherTrackSegment[]
  readonly callout: WeatherCallout | null
  readonly detectedTolls: readonly DetectedToll[]
}
