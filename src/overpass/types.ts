import type { Coordinates, RestStopCandidate } from '@/trip'

/** One Overpass corridor search for the active route. */
export interface OverpassSearchArgs {
  readonly path: readonly Coordinates[]
  readonly distanceMiles: number
  readonly signal?: AbortSignal
}

/** Rest-stop candidates, or an empty fallback the planner fills in. */
export interface OverpassSearchResult {
  readonly candidates: readonly RestStopCandidate[]
  readonly source: 'overpass' | 'fallback'
  readonly error: string | null
}
