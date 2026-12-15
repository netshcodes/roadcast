import type { Coordinates, DetectedToll } from '@/trip'
import type { TollStatus } from '@/travel'
import { SHARE_SLUG_ALPHABET, SHARE_SLUG_LENGTH } from './constants'
import type {
  AuthUser,
  NewTrip,
  NewTripStop,
  RestStopCategory,
  TripInsert,
  TripRow,
  TripStopInsert,
  TripStopRow,
} from './types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean'
}

function isNullableString(value: unknown): value is string | null {
  return value === null || isString(value)
}

const REST_STOP_CATEGORIES = [
  'coffee',
  'fuel',
  'food',
  'ev',
  'rest',
] satisfies readonly RestStopCategory[]

function isRestStopCategory(value: unknown): value is RestStopCategory {
  return REST_STOP_CATEGORIES.some((category) => category === value)
}

const TOLL_STATUSES = ['none', 'unpaid', 'paid'] satisfies readonly TollStatus[]

function isTollStatus(value: unknown): value is TollStatus {
  return TOLL_STATUSES.some((status) => status === value)
}

function isCoordinates(value: unknown): value is Coordinates {
  if (!isRecord(value)) return false
  return isNumber(value.lat) && isNumber(value.lon)
}

function isDetectedToll(value: unknown): value is DetectedToll {
  if (!isRecord(value)) return false
  return (
    isString(value.id) &&
    isString(value.roadName) &&
    isString(value.highway) &&
    isString(value.plazaName) &&
    isString(value.operator) &&
    isNullableString(value.payUrl) &&
    isCoordinates(value.coordinates) &&
    (value.status === 'unpaid' || value.status === 'paid')
  )
}

export function isTripRow(value: unknown): value is TripRow {
  if (!isRecord(value)) return false
  return (
    isString(value.id) &&
    isString(value.user_id) &&
    isString(value.title) &&
    isString(value.origin_label) &&
    isNumber(value.origin_lat) &&
    isNumber(value.origin_lng) &&
    isString(value.dest_label) &&
    isNumber(value.dest_lat) &&
    isNumber(value.dest_lng) &&
    isNumber(value.departure_mins) &&
    isBoolean(value.avoid_tolls) &&
    isNumber(value.stop_interval_hrs) &&
    isString(value.trip_date) &&
    isBoolean(value.toll_reminder_enabled) &&
    isTollStatus(value.toll_status) &&
    Array.isArray(value.detected_tolls) &&
    value.detected_tolls.every(isDetectedToll) &&
    isBoolean(value.is_public) &&
    isNullableString(value.share_slug) &&
    isString(value.created_at) &&
    isString(value.updated_at)
  )
}

export function isTripStopRow(value: unknown): value is TripStopRow {
  if (!isRecord(value)) return false
  return (
    isString(value.id) &&
    isString(value.trip_id) &&
    isString(value.user_id) &&
    isNumber(value.stop_order) &&
    isString(value.name) &&
    isNullableString(value.highway) &&
    isRestStopCategory(value.category) &&
    isNumber(value.lat) &&
    isNumber(value.lng) &&
    isNumber(value.drive_offset_mins) &&
    isBoolean(value.is_skipped)
  )
}

export function toTripInsert(trip: NewTrip): TripInsert {
  return {
    title: trip.title,
    origin_label: trip.originLabel,
    origin_lat: trip.originLat,
    origin_lng: trip.originLng,
    dest_label: trip.destinationLabel,
    dest_lat: trip.destinationLat,
    dest_lng: trip.destinationLng,
    departure_mins: trip.departureMinutes,
    avoid_tolls: trip.avoidTolls,
    stop_interval_hrs: trip.stopIntervalHours,
    trip_date: trip.tripDate,
    toll_reminder_enabled: trip.tollReminderEnabled,
    toll_status: trip.tollStatus,
    detected_tolls: trip.detectedTolls,
  }
}

export function toTripStopInsert(args: {
  readonly tripId: string
  readonly stop: NewTripStop
}): TripStopInsert {
  return {
    trip_id: args.tripId,
    stop_order: args.stop.stopOrder,
    name: args.stop.name,
    highway: args.stop.highway,
    category: args.stop.category,
    lat: args.stop.lat,
    lng: args.stop.lng,
    drive_offset_mins: args.stop.driveOffsetMins,
  }
}

export function createShareSlug(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(SHARE_SLUG_LENGTH))
  return Array.from(bytes, (byte) => {
    const index = byte % SHARE_SLUG_ALPHABET.length
    return SHARE_SLUG_ALPHABET[index] ?? 'x'
  }).join('')
}

export function buildShareUrl(args: { readonly slug: string; readonly origin: string }): string {
  return `${args.origin}/trip/${args.slug}`
}

export function toAuthUser(user: {
  readonly id: string
  readonly email?: string | null
  readonly name?: string | null
}): AuthUser {
  return {
    id: user.id,
    email: user.email ?? null,
    name: user.name ?? null,
  }
}
