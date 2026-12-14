import {
  DEMO_PLACES,
  NOMINATIM_RESULT_LIMIT,
  NOMINATIM_SEARCH_URL,
} from './constants'
import { isNominatimResult, toPlaceSuggestion } from './util'
import type { PlaceSearchResult, PlaceSuggestion } from './types'

export * from './types'
export * from './constants'
export * from './util'

const searchCache = new Map<string, readonly PlaceSuggestion[]>()

/** Nominatim allows one request per second; queue calls instead of hammering it. */
const NOMINATIM_INTERVAL_MS = 1100
let lastRequestAt = 0
let requestQueue: Promise<void> = Promise.resolve()

function throttleNominatim(): Promise<void> {
  const run = requestQueue.then(async () => {
    const wait = Math.max(0, NOMINATIM_INTERVAL_MS - (Date.now() - lastRequestAt))
    if (wait > 0) await new Promise<void>((resolve) => setTimeout(resolve, wait))
    lastRequestAt = Date.now()
  })
  requestQueue = run.catch(() => {})
  return run
}

function localMatches(query: string): readonly PlaceSuggestion[] {
  const lowered = query.toLowerCase()
  return DEMO_PLACES.filter(
    (place) =>
      place.label.toLowerCase().includes(lowered) ||
      place.shortLabel.toLowerCase().includes(lowered),
  )
}

/** Search US places by name, falling back to the local demo set. */
export async function searchPlaces(args: {
  readonly query: string
  readonly signal?: AbortSignal
}): Promise<PlaceSearchResult> {
  const query = args.query.trim()
  if (query.length < 2) {
    return { suggestions: [], error: null }
  }
  const cached = searchCache.get(query.toLowerCase())
  if (cached) return { suggestions: cached, error: null }

  const url = new URL(NOMINATIM_SEARCH_URL)
  url.searchParams.set('q', query)
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('addressdetails', '1')
  url.searchParams.set('limit', String(NOMINATIM_RESULT_LIMIT))
  url.searchParams.set('countrycodes', 'us')

  try {
    await throttleNominatim()
    const response = await fetch(url, {
      signal: args.signal,
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) throw new Error(`Nominatim answered ${response.status}`)
    const payload: unknown = await response.json()
    if (!Array.isArray(payload)) throw new Error('Nominatim returned an unexpected payload')
    const suggestions = payload.filter(isNominatimResult).map(toPlaceSuggestion)
    if (suggestions.length === 0) {
      const local = localMatches(query)
      return { suggestions: local, error: null }
    }
    searchCache.set(query.toLowerCase(), suggestions)
    return { suggestions, error: null }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { suggestions: [], error: null }
    }
    const local = localMatches(query)
    return {
      suggestions: local,
      error: local.length === 0 ? 'Could not reach the location service.' : null,
    }
  }
}
