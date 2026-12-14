import type { Coordinates, TimeZoneId } from '@/trip'
import { TIME_ZONE_LONGITUDES } from './constants'
import type { PlaceSuggestion } from './types'

/** The subset of a Nominatim result the app trusts after validation. */
interface NominatimResult {
  readonly place_id: number
  readonly display_name: string
  readonly lat: string
  readonly lon: string
  readonly address?: Record<string, unknown>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isCoordinateString(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Number(value))
}

export function isNominatimResult(value: unknown): value is NominatimResult {
  if (!isRecord(value)) return false
  if (typeof value.place_id !== 'number') return false
  if (typeof value.display_name !== 'string') return false
  if (!isCoordinateString(value.lat) || !isCoordinateString(value.lon)) return false
  if (value.address !== undefined && !isRecord(value.address)) return false
  return true
}

export function timeZoneForCoordinates(coordinates: Coordinates): TimeZoneId {
  if (coordinates.lon >= TIME_ZONE_LONGITUDES.central) return 'America/New_York'
  if (coordinates.lon >= TIME_ZONE_LONGITUDES.mountain) return 'America/Chicago'
  if (coordinates.lon >= TIME_ZONE_LONGITUDES.pacific) return 'America/Denver'
  return 'America/Los_Angeles'
}

function firstString(record: Record<string, unknown>, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.length > 0) return value
  }
  return undefined
}

function stateCodeFor(address: Record<string, unknown>): string | undefined {
  const iso = address['ISO3166-2-lvl4']
  if (typeof iso === 'string' && iso.includes('-')) {
    const parts = iso.split('-')
    const code = parts[parts.length - 1]
    if (code) return code
  }
  const state = address.state
  return typeof state === 'string' ? state : undefined
}

export function placePartsFor(result: NominatimResult): {
  readonly name: string
  readonly state: string
} {
  const address = result.address ?? {}
  const name =
    firstString(address, ['city', 'town', 'village', 'hamlet', 'county']) ??
    result.display_name.split(',')[0]?.trim() ??
    result.display_name
  return { name, state: stateCodeFor(address) ?? '' }
}

export function shortLabelFor(result: NominatimResult): string {
  const parts = placePartsFor(result)
  return parts.state ? `${parts.name}, ${parts.state}` : parts.name
}

/** Rebuild a place from a saved label and coordinates, without a network lookup. */
export function placeFromLabel(args: {
  readonly label: string
  readonly coordinates: Coordinates
}): PlaceSuggestion {
  const parts = args.label.split(',').map((part) => part.trim())
  const name = parts[0] ?? args.label
  const state = parts[1] ?? ''
  return {
    id: `saved-${args.coordinates.lat.toFixed(4)}-${args.coordinates.lon.toFixed(4)}`,
    label: args.label,
    shortLabel: state ? `${name}, ${state}` : name,
    name,
    state,
    coordinates: args.coordinates,
    timeZone: timeZoneForCoordinates(args.coordinates),
  }
}

export function toPlaceSuggestion(result: NominatimResult): PlaceSuggestion {
  const coordinates = { lat: Number(result.lat), lon: Number(result.lon) }
  const parts = placePartsFor(result)
  return {
    id: `nominatim-${result.place_id}`,
    label: result.display_name,
    shortLabel: parts.state ? `${parts.name}, ${parts.state}` : parts.name,
    name: parts.name,
    state: parts.state,
    coordinates,
    timeZone: timeZoneForCoordinates(coordinates),
  }
}
