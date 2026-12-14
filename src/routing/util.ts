import type { Coordinates } from '@/trip'
import type { DrivingRoute } from './types'

export interface OsrmGeometry {
  readonly coordinates: readonly (readonly [number, number])[]
}

export interface OsrmRoute {
  readonly distance: number
  readonly duration: number
  readonly geometry: OsrmGeometry
}

export interface OsrmResponse {
  readonly code: string
  readonly routes?: readonly OsrmRoute[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isCoordinatePair(value: unknown): value is readonly [number, number] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    typeof value[0] === 'number' &&
    typeof value[1] === 'number'
  )
}

function isOsrmRoute(value: unknown): value is OsrmRoute {
  if (!isRecord(value)) return false
  if (!isNumber(value.distance) || !isNumber(value.duration)) return false
  if (!isRecord(value.geometry)) return false
  const coordinates = value.geometry.coordinates
  return Array.isArray(coordinates) && coordinates.every(isCoordinatePair)
}

export function isOsrmResponse(value: unknown): value is OsrmResponse {
  if (!isRecord(value) || typeof value.code !== 'string') return false
  if (value.routes === undefined) return true
  return Array.isArray(value.routes) && value.routes.every(isOsrmRoute)
}

export function toDrivingRoute(route: OsrmRoute): DrivingRoute {
  return {
    path: route.geometry.coordinates.map(([lon, lat]) => ({ lat, lon })),
    distanceMiles: route.distance / 1609.344,
    durationMinutes: Math.round(route.duration / 60),
  }
}

/** Straight-line miles between two coordinates. */
export function distanceBetweenMiles(args: {
  readonly from: Coordinates
  readonly to: Coordinates
}): number {
  const midLat = ((args.from.lat + args.to.lat) / 2) * (Math.PI / 180)
  const latMiles = (args.to.lat - args.from.lat) * 69.05
  const lonMiles = (args.to.lon - args.from.lon) * 69.05 * Math.cos(midLat)
  return Math.hypot(latMiles, lonMiles)
}
