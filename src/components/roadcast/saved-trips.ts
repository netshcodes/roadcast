import type { RestPaceHours, TollMode } from '@/trip'

export interface SavedTrip {
  readonly id: string
  readonly title: string
  readonly originLabel: string
  readonly destinationLabel: string
  readonly departureMinutes: number
  readonly tollMode: TollMode
  readonly paceHours: RestPaceHours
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
    typeof value.savedAt === 'string'
  )
}

export function loadSavedTrips(): readonly SavedTrip[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isSavedTrip)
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
