import {
  OVERPASS_MAX_SAMPLE_POINTS,
  OVERPASS_TIMEOUT_MS,
  REST_STOP_CANDIDATE_LIMIT,
  type RestStopCandidate,
} from '@/trip'
import {
  OVERPASS_ENDPOINT,
  OVERPASS_MAX_ATTEMPTS,
  OVERPASS_RETRY_BASE_MS,
  OVERPASS_RETRYABLE_STATUSES,
} from './constants'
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

function isRetryableStatus(status: number): boolean {
  return OVERPASS_RETRYABLE_STATUSES.some((retryable) => retryable === status)
}

function abortError(): Error {
  const error = new Error('Aborted')
  error.name = 'AbortError'
  return error
}

/** Exponential backoff that still gives up the moment the caller aborts. */
function waitForRetry(args: {
  readonly attempt: number
  readonly signal: AbortSignal
}): Promise<void> {
  return new Promise((resolve, reject) => {
    if (args.signal.aborted) {
      reject(abortError())
      return
    }
    const timer = setTimeout(() => {
      args.signal.removeEventListener('abort', handleAbort)
      resolve()
    }, OVERPASS_RETRY_BASE_MS * 2 ** args.attempt)
    function handleAbort(): void {
      clearTimeout(timer)
      reject(abortError())
    }
    args.signal.addEventListener('abort', handleAbort, { once: true })
  })
}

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
    let response: Response | null = null
    for (let attempt = 0; attempt < OVERPASS_MAX_ATTEMPTS; attempt += 1) {
      response = await fetch(OVERPASS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: new URLSearchParams({ data: query }),
        signal,
      })
      if (response.ok) break
      if (!isRetryableStatus(response.status)) {
        throw new Error(`Overpass answered ${response.status}`)
      }
      if (attempt === OVERPASS_MAX_ATTEMPTS - 1) {
        throw new Error('Overpass is busy')
      }
      // Drain the capacity page before backing off.
      await response.text().catch(() => undefined)
      await waitForRetry({ attempt, signal })
    }
    if (!response?.ok) throw new Error('Overpass did not answer')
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
      // A caller abort means a newer plan replaced this one; stay silent.
      if (args.signal?.aborted) {
        return { candidates: [], source: 'fallback', error: null }
      }
      return { candidates: [], source: 'fallback', error: 'Overpass did not respond.' }
    }
    return {
      candidates: [],
      source: 'fallback',
      error:
        error instanceof Error && error.message === 'Overpass is busy'
          ? 'Overpass is busy.'
          : 'Could not load rest stops.',
    }
  } finally {
    clearTimeout(timeout)
  }
}
