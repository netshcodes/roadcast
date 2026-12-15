import {
  OVERPASS_MAX_SAMPLE_POINTS,
  OVERPASS_TIMEOUT_MS,
  REST_STOP_CANDIDATE_LIMIT,
  type RestStopCandidate,
} from '@/trip'
import { OVERPASS_ENDPOINT } from './constants'
import {
  buildOverpassQuery,
  dedupeCandidates,
  isOverpassResponse,
  sampleCorridor,
  toCandidate,
} from './util'
import type { OverpassSearchArgs, OverpassSearchResult } from './types'

export * from './types'
export * from './constants'
export * from './util'

/** Query Overpass along the route, degrading to an empty fallback on failure. */
export async function searchRestStops(
  args: OverpassSearchArgs,
): Promise<OverpassSearchResult> {
  if (args.path.length < 2) {
    return { candidates: [], source: 'fallback', error: null }
  }
  const samples = sampleCorridor({
    path: args.path,
    maxPoints: OVERPASS_MAX_SAMPLE_POINTS,
  })
  const query = buildOverpassQuery({ samples })
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), OVERPASS_TIMEOUT_MS)
  const signal = args.signal
    ? AbortSignal.any([args.signal, controller.signal])
    : controller.signal

  try {
    const response = await fetch(OVERPASS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: new URLSearchParams({ data: query }),
      signal,
    })
    if (!response.ok) throw new Error(`Overpass answered ${response.status}`)
    const payload: unknown = await response.json()
    if (!isOverpassResponse(payload)) {
      throw new Error('Overpass returned an unexpected payload')
    }
    const candidates = payload.elements
      .map((element) =>
        toCandidate({
          element,
          path: args.path,
          distanceMiles: args.distanceMiles,
        }),
      )
      .filter((candidate): candidate is RestStopCandidate => candidate !== null)
    const deduped = dedupeCandidates({
      candidates,
      limit: REST_STOP_CANDIDATE_LIMIT,
    })
    return {
      candidates: deduped,
      source: deduped.length > 0 ? 'overpass' : 'fallback',
      error: null,
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { candidates: [], source: 'fallback', error: null }
    }
    return {
      candidates: [],
      source: 'fallback',
      error: 'Could not load rest stops.',
    }
  } finally {
    clearTimeout(timeout)
  }
}
