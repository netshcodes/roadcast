import type { Coordinates } from '@/trip'

/** A drivable route returned by the routing service. */
export interface DrivingRoute {
  readonly path: readonly Coordinates[]
  readonly distanceMiles: number
  readonly durationMinutes: number
}

/** A route, or a plain error message for the UI. */
export type DrivingRouteResult =
  | { readonly route: DrivingRoute; readonly error: null }
  | { readonly route: null; readonly error: string }
