import {
  mileAtCoordinates,
  OVERPASS_TIMEOUT_MS,
  REST_STOP_CORRIDOR_MILES,
  STOP_AMENITY_ORDER,
  type Coordinates,
  type RestStopCandidate,
  type StopAmenity,
} from '@/trip'

/** A single element from an Overpass JSON response. */
export interface OverpassElement {
  readonly type: string
  readonly id: number
  readonly lat?: number
  readonly lon?: number
  readonly center?: { readonly lat: number; readonly lon: number }
  readonly tags?: Record<string, unknown>
}

/** The validated shape of an Overpass JSON response. */
export interface OverpassResponse {
  readonly elements: readonly OverpassElement[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isCenter(value: unknown): value is { lat: number; lon: number } {
  return isRecord(value) && isNumber(value.lat) && isNumber(value.lon)
}

function isOverpassElement(value: unknown): value is OverpassElement {
  if (!isRecord(value)) return false
  if (typeof value.type !== 'string' || !isNumber(value.id)) return false
  if (value.lat !== undefined && !isNumber(value.lat)) return false
  if (value.lon !== undefined && !isNumber(value.lon)) return false
  if (value.center !== undefined && !isCenter(value.center)) return false
  if (value.tags !== undefined && !isRecord(value.tags)) return false
  return true
}

export function isOverpassResponse(value: unknown): value is OverpassResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.elements) &&
    value.elements.every(isOverpassElement)
  )
}

/** Thin the route down to a bounded set of corridor samples. */
export function sampleCorridor(args: {
  readonly path: readonly Coordinates[]
  readonly maxPoints: number
}): readonly Coordinates[] {
  if (args.path.length <= args.maxPoints) return args.path
  const step = (args.path.length - 1) / (args.maxPoints - 1)
  const samples: Coordinates[] = []
  for (let index = 0; index < args.maxPoints; index += 1) {
    const point = args.path[Math.round(index * step)]
    if (point) samples.push(point)
  }
  return samples
}

/** Overpass QL for rest areas, services, fuel, food, and crew amenities near a polyline. */
export function buildOverpassQuery(args: { readonly samples: readonly Coordinates[] }): string {
  const radius = Math.round(REST_STOP_CORRIDOR_MILES * 1609.344)
  const around = args.samples
    .map((point) => `${point.lat.toFixed(4)},${point.lon.toFixed(4)}`)
    .join(',')
  const timeoutSeconds = Math.max(1, Math.round(OVERPASS_TIMEOUT_MS / 1000))
  return `[out:json][timeout:${timeoutSeconds}];
(
  nwr["highway"~"^(rest_area|services)$"](around:${radius},${around});
  nwr["amenity"~"^(fuel|charging_station|restaurant|cafe|fast_food|toilets)$"](around:${radius},${around});
  nwr["leisure"~"^(playground|dog_park)$"](around:${radius},${around});
  nwr["tourism"="picnic_site"](around:${radius},${around});
  nwr["changing_table"="yes"](around:${radius},${around});
  nwr["dog"="yes"](around:${radius},${around});
);
out center tags;`
}

function tag(tags: Record<string, unknown>, key: string): string | undefined {
  const value = tags[key]
  return typeof value === 'string' ? value : undefined
}

/** Map OSM tags onto the app's amenity vocabulary. */
export function amenitiesFromTags(tags: Record<string, unknown>): readonly StopAmenity[] {
  const found = new Set<StopAmenity>()
  const amenity = tag(tags, 'amenity')
  const highway = tag(tags, 'highway')
  const leisure = tag(tags, 'leisure')
  if (amenity === 'fuel') found.add('fuel')
  if (amenity === 'charging_station') found.add('ev')
  if (amenity === 'restaurant' || amenity === 'fast_food') found.add('food')
  if (amenity === 'cafe') found.add('coffee')
  if (
    amenity === 'toilets' ||
    tag(tags, 'toilets') === 'yes' ||
    highway === 'rest_area' ||
    highway === 'services'
  ) {
    found.add('restroom')
  }
  if (tag(tags, 'changing_table') === 'yes') found.add('changing_table')
  if (tag(tags, 'dog') === 'yes' || tag(tags, 'leash') === 'yes' || leisure === 'dog_park') {
    found.add('pet_area')
  }
  if (leisure === 'playground') found.add('playground')
  if (tag(tags, 'tourism') === 'picnic_site') found.add('picnic')
  return STOP_AMENITY_ORDER.filter((item) => found.has(item))
}

function coordinatesForElement(element: OverpassElement): Coordinates | null {
  if (isNumber(element.lat) && isNumber(element.lon)) {
    return { lat: element.lat, lon: element.lon }
  }
  if (element.center) return { lat: element.center.lat, lon: element.center.lon }
  return null
}

/** Normalize one Overpass element into a candidate, or drop it. */
export function toCandidate(args: {
  readonly element: OverpassElement
  readonly path: readonly Coordinates[]
  readonly distanceMiles: number
}): RestStopCandidate | null {
  const coordinates = coordinatesForElement(args.element)
  if (!coordinates) return null
  const tags = args.element.tags ?? {}
  const amenities = amenitiesFromTags(tags)
  if (amenities.length === 0) return null
  const atMile = mileAtCoordinates({
    path: args.path,
    point: coordinates,
    distanceMiles: args.distanceMiles,
  })
  const name =
    tag(tags, 'name') ??
    tag(tags, 'brand') ??
    tag(tags, 'operator') ??
    `Rest stop at mile ${Math.round(atMile)}`
  return {
    id: `overpass-${args.element.type}-${args.element.id}`,
    name,
    coordinates,
    atMile,
    amenities,
    source: 'overpass',
  }
}

/** Collapse duplicates within roughly a tenth of a mile, keep the richest, cap the list. */
export function dedupeCandidates(args: {
  readonly candidates: readonly RestStopCandidate[]
  readonly limit: number
}): readonly RestStopCandidate[] {
  const byKey = new Map<string, RestStopCandidate>()
  for (const candidate of args.candidates) {
    const key = `${candidate.coordinates.lat.toFixed(3)},${candidate.coordinates.lon.toFixed(3)}`
    const existing = byKey.get(key)
    if (!existing || candidate.amenities.length > existing.amenities.length) {
      byKey.set(key, candidate)
    }
  }
  return [...byKey.values()].sort((a, b) => a.atMile - b.atMile).slice(0, args.limit)
}
