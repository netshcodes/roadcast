import { TOLL_ROUTE, type Coordinates } from '@/trip'
import {
  DEMO_ROUTE_DESTINATION,
  DEMO_ROUTE_MATCH_MILES,
  DEMO_ROUTE_ORIGIN,
  OSRM_ROUTE_URL,
  OSRM_TIMEOUT_MS,
} from './constants'
import { distanceBetweenMiles, isOsrmResponse, toDrivingRoute } from './util'
import type { DrivingRoute, DrivingRouteResult } from './types'

export * from './types'
export * from './constants'
export * from './util'

function isDemoPair(args: {
  readonly origin: Coordinates
  readonly destination: Coordinates
}): boolean {
  return (
    distanceBetweenMiles({ from: args.origin, to: DEMO_ROUTE_ORIGIN }) <=
      DEMO_ROUTE_MATCH_MILES &&
    distanceBetweenMiles({ from: args.destination, to: DEMO_ROUTE_DESTINATION }) <=
      DEMO_ROUTE_MATCH_MILES
  )
}

function cachedDemoRoute(): DrivingRoute {
  return {
    path: TOLL_ROUTE.path,
    distanceMiles: TOLL_ROUTE.distanceMiles,
    durationMinutes: TOLL_ROUTE.durationMinutes,
  }
}

/** Fetch a driving route from OSRM, with the cached demo corridor as fallback. */
export async function fetchDrivingRoute(args: {
  readonly origin: Coordinates
  readonly destination: Coordinates
  /** One deliberate stop between origin and destination. */
  readonly via?: Coordinates | null
  readonly signal?: AbortSignal
}): Promise<DrivingRouteResult> {
  // A detour is never the demo pair: falling back would draw a different route.
  const demo = !args.via && isDemoPair(args)
  const ordered = args.via
    ? [args.origin, args.via, args.destination]
    : [args.origin, args.destination]
  const pair = ordered.map((point) => `${point.lon},${point.lat}`).join(';')
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS)
  const signal = args.signal
    ? AbortSignal.any([args.signal, controller.signal])
    : controller.signal

  try {
    const response = await fetch(
      `${OSRM_ROUTE_URL}/${pair}?overview=full&geometries=geojson`,
      { signal },
    )
    if (!response.ok) throw new Error(`OSRM answered ${response.status}`)
    const payload: unknown = await response.json()
    if (!isOsrmResponse(payload) || payload.code !== 'Ok' || !payload.routes?.[0]) {
      throw new Error('OSRM returned no route')
    }
    const route = toDrivingRoute(payload.routes[0])
    if (route.path.length < 2 || route.distanceMiles <= 0) {
      throw new Error('OSRM returned an empty route')
    }
    return { route, error: null }
  } catch (error) {
    if (demo) return { route: cachedDemoRoute(), error: null }
    const timedOut = error instanceof Error && error.name === 'AbortError'
    return {
      route: null,
      error: timedOut
        ? 'The route request timed out.'
        : 'Could not reach the routing service.',
    }
  } finally {
    clearTimeout(timeout)
  }
}
