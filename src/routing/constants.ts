import { DEFAULT_DESTINATION, DEFAULT_ORIGIN } from '@/trip'

/** OSRM's public driving endpoint, no key. */
export const OSRM_ROUTE_URL = 'https://router.project-osrm.org/route/v1/driving'

/** The demo pair that can fall back to the cached corridor. */
export const DEMO_ROUTE_ORIGIN = DEFAULT_ORIGIN.coordinates
export const DEMO_ROUTE_DESTINATION = DEFAULT_DESTINATION.coordinates

/** How close a pair must be to the demo cities to use the cached route. */
export const DEMO_ROUTE_MATCH_MILES = 10

/** Give up on a slow routing request after this long. */
export const OSRM_TIMEOUT_MS = 15000
