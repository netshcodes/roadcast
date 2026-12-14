import type { Coordinates, TimeZoneId } from '@/trip'

/** A geocoded place the route editor can select. */
export interface PlaceSuggestion {
  readonly id: string
  readonly label: string
  readonly shortLabel: string
  readonly name: string
  readonly state: string
  readonly coordinates: Coordinates
  readonly timeZone: TimeZoneId
}

/** What a location search returns to the UI. */
export interface PlaceSearchResult {
  readonly suggestions: readonly PlaceSuggestion[]
  readonly error: string | null
}
