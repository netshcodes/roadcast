import type { RestPaceHours, TollMode } from '@/trip'
import { todayIsoDate } from '@/travel'

export interface SavedTrip {
  readonly id: string
  readonly title: string
  readonly originLabel: string
  readonly destinationLabel: string
  readonly departureMinutes: number
  readonly tollMode: TollMode
  readonly paceHours: RestPaceHours
  readonly tripDate: string
  readonly savedAt: string
}

const STORAGE_KEY = 'roadcast.saved-trips.v1'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function isSavedTrip(value: unknown): value is SavedTrip {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.originLabel === 'string' &&
    typeof value.destinationLabel === 'string' &&
    typeof value.departureMinutes === 'number' &&
    (value.tollMode === 'tolls' || value.tollMode === 'no-tolls') &&
    (value.paceHours === 2 || value.paceHours === 2.5 || value.paceHours === 3) &&
    typeof value.tripDate === 'string' &&
    typeof value.savedAt === 'string'
  )
}

/** Trips saved before the date field existed default to today. */
function withTripDate(value: unknown): SavedTrip | null {
  if (!isRecord(value)) return null
  const candidate = {
    ...value,
    tripDate: typeof value.tripDate === 'string' ? value.tripDate : todayIsoDate(),
  }
  return isSavedTrip(candidate) ? candidate : null
}

export function loadSavedTrips(): readonly SavedTrip[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map(withTripDate)
      .filter((trip): trip is SavedTrip => trip !== null)
  } catch {
    /* Storage is unavailable in some private modes. */
    return []
  }
}

export function persistSavedTrips(trips: readonly SavedTrip[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trips))
  } catch {
    /* Storage is unavailable in some private modes. */
  }
}
