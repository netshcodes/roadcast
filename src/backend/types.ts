import type { DetectedToll, RestPaceHours } from '@/trip'
import type { TollStatus } from '@/travel'

/** Amenity category stored on a pinned stop. */
export type RestStopCategory = 'coffee' | 'fuel' | 'food' | 'ev' | 'rest'

/** A `public.trips` row as the Data API returns it. */
export interface TripRow {
  readonly id: string
  readonly user_id: string
  readonly title: string
  readonly origin_label: string
  readonly origin_lat: number
  readonly origin_lng: number
  readonly dest_label: string
  readonly dest_lat: number
  readonly dest_lng: number
  readonly departure_mins: number
  readonly avoid_tolls: boolean
  readonly stop_interval_hrs: number
  readonly trip_date: string
  readonly toll_reminder_enabled: boolean
  readonly toll_status: TollStatus
  readonly detected_tolls: readonly DetectedToll[]
  readonly is_public: boolean
  readonly share_slug: string | null
  readonly created_at: string
  readonly updated_at: string
}

/** A `public.trip_stops` row as the Data API returns it. */
export interface TripStopRow {
  readonly id: string
  readonly trip_id: string
  readonly user_id: string
  readonly stop_order: number
  readonly name: string
  readonly highway: string | null
  readonly category: RestStopCategory
  readonly lat: number
  readonly lng: number
  readonly drive_offset_mins: number
  readonly is_skipped: boolean
}

/** Columns the app writes when it creates a trip. */
export type TripInsert = Pick<
  TripRow,
  | 'title'
  | 'origin_label'
  | 'origin_lat'
  | 'origin_lng'
  | 'dest_label'
  | 'dest_lat'
  | 'dest_lng'
  | 'departure_mins'
  | 'avoid_tolls'
  | 'stop_interval_hrs'
  | 'trip_date'
  | 'toll_reminder_enabled'
  | 'toll_status'
  | 'detected_tolls'
>

/** Columns the app writes for a pinned stop. */
export type TripStopInsert = Pick<
  TripStopRow,
  'trip_id' | 'stop_order' | 'name' | 'highway' | 'category' | 'lat' | 'lng' | 'drive_offset_mins'
>

/** A trip the user is about to save. */
export interface NewTrip {
  readonly title: string
  readonly originLabel: string
  readonly originLat: number
  readonly originLng: number
  readonly destinationLabel: string
  readonly destinationLat: number
  readonly destinationLng: number
  readonly departureMinutes: number
  readonly avoidTolls: boolean
  readonly stopIntervalHours: RestPaceHours
  readonly tripDate: string
  readonly tollReminderEnabled: boolean
  readonly tollStatus: TollStatus
  readonly detectedTolls: readonly DetectedToll[]
}

/** Toll state the app writes back to a saved trip. */
export interface TripTollUpdate {
  readonly tripId: string
  readonly tollStatus: TollStatus
  readonly detectedTolls: readonly DetectedToll[]
  readonly tollReminderEnabled?: boolean
}

/** A pinned stop the user is about to save. */
export interface NewTripStop {
  readonly stopOrder: number
  readonly name: string
  readonly highway: string | null
  readonly category: RestStopCategory
  readonly lat: number
  readonly lng: number
  readonly driveOffsetMins: number
}

/** A public trip and its stops, loaded from a share slug. */
export interface SharedTrip {
  readonly trip: TripRow
  readonly stops: readonly TripStopRow[]
}

/** A signed-in user, reduced to what the UI shows. */
export interface AuthUser {
  readonly id: string
  readonly email: string | null
  readonly name: string | null
}

/** Success or a plain error message the UI can render. */
export type BackendResult<T> =
  | { readonly data: T; readonly error: null }
  | { readonly data: null; readonly error: string }

export interface SignInArgs {
  readonly email: string
  readonly password: string
}

export interface SignUpArgs {
  readonly email: string
  readonly password: string
  readonly name: string
}
