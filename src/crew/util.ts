import {
  REST_STOP_AMENITY_WEIGHT,
  REST_STOP_CANDIDATE_LIMIT,
  REST_STOP_SEARCH_WINDOW_MINUTES,
  REST_STOP_SEEDS,
  type PlannedRestStop,
  type RestPaceHours,
  type RestStopCandidate,
  type RestStopSeed,
  type StopAmenity,
} from '@/trip'
import { AMENITY_OPTIONS, EV_CHARGING_WEIGHT, MAX_CREW_PER_MEMBER } from './constants'
import type {
  CrewCounts,
  CrewMemberKey,
  CrewPreferences,
  CrewSummary,
  MatchedRestStop,
  StopAmenities,
  StopAmenityKey,
  VehicleKey,
} from './types'

export function clampCrewCount(value: number): number {
  return Math.min(MAX_CREW_PER_MEMBER, Math.max(0, value))
}

export function adjustCrewCount(args: {
  readonly crew: CrewCounts
  readonly key: CrewMemberKey
  readonly delta: number
}): CrewCounts {
  const next = clampCrewCount(args.crew[args.key] + args.delta)
  switch (args.key) {
    case 'baby':
      return { ...args.crew, baby: next }
    case 'child':
      return { ...args.crew, child: next }
    case 'dog':
      return { ...args.crew, dog: next }
  }
}

export function syncAmenitiesFromCrew(crew: CrewCounts): StopAmenities {
  return {
    familyRestroom: crew.baby > 0 || crew.child > 0,
    changingStation: crew.baby > 0,
    petArea: crew.dog > 0,
    playground: crew.child > 0,
    evCharging: false,
  }
}

/** Choose the vehicle and keep the charging priority in step with it. */
export function selectVehicle(args: {
  readonly preferences: CrewPreferences
  readonly vehicle: VehicleKey
}): CrewPreferences {
  return {
    ...args.preferences,
    vehicle: args.vehicle,
    amenities: {
      ...args.preferences.amenities,
      evCharging: args.vehicle !== 'gas',
    },
  }
}

export function toggleAmenity(args: {
  readonly amenities: StopAmenities
  readonly key: StopAmenityKey
}): StopAmenities {
  switch (args.key) {
    case 'familyRestroom':
      return { ...args.amenities, familyRestroom: !args.amenities.familyRestroom }
    case 'changingStation':
      return { ...args.amenities, changingStation: !args.amenities.changingStation }
    case 'petArea':
      return { ...args.amenities, petArea: !args.amenities.petArea }
    case 'playground':
      return { ...args.amenities, playground: !args.amenities.playground }
    case 'evCharging':
      return { ...args.amenities, evCharging: !args.amenities.evCharging }
  }
}

export function describeCrew(crew: CrewCounts): CrewSummary {
  const longParts: string[] = []
  const shortParts: string[] = []
  if (crew.baby > 0) {
    longParts.push(`${crew.baby} baby`)
    shortParts.push('Baby')
  }
  if (crew.child > 0) {
    longParts.push(`${crew.child} child`)
    shortParts.push('Child')
  }
  if (crew.dog > 0) {
    longParts.push(`${crew.dog} dog`)
    shortParts.push('Dog')
  }
  const total = crew.baby + crew.child + crew.dog
  return {
    label: longParts.length > 0 ? longParts.join(' · ') : 'Solo / adults',
    shortLabel: shortParts.length > 0 ? shortParts.join(' · ') : 'Solo / adults',
    total,
    hasCrew: total > 0,
  }
}

export function activeAmenityKeys(amenities: StopAmenities): readonly StopAmenityKey[] {
  return AMENITY_OPTIONS.filter((option) => amenities[option.key]).map((option) => option.key)
}

export function amenityLabel(key: StopAmenityKey): string {
  return AMENITY_OPTIONS.find((option) => option.key === key)?.shortLabel ?? ''
}

/** Map an OpenStreetMap amenity onto the crew toggle it satisfies. */
export function crewAmenityForStopAmenity(amenity: StopAmenity): StopAmenityKey | null {
  switch (amenity) {
    case 'restroom':
      return 'familyRestroom'
    case 'changing_table':
      return 'changingStation'
    case 'pet_area':
      return 'petArea'
    case 'playground':
      return 'playground'
    case 'ev':
      return 'evCharging'
    default:
      return null
  }
}

/** Amenities at a stop that match the crew's active priorities. */
export function matchedAmenitiesForStop(args: {
  readonly stop: RestStopSeed
  readonly amenities: StopAmenities
}): readonly StopAmenityKey[] {
  const available = args.stop.amenities
    .map(crewAmenityForStopAmenity)
    .filter((key): key is StopAmenityKey => key !== null)
  return activeAmenityKeys(args.amenities).filter((key) => available.includes(key))
}

export function matchRestStops(args: {
  readonly amenities: StopAmenities
}): readonly MatchedRestStop[] {
  const active = activeAmenityKeys(args.amenities)
  if (active.length === 0) return []
  return REST_STOP_SEEDS.map((seed) => ({
    id: seed.id,
    name: seed.name,
    atMile: seed.atMile,
    matchedAmenities: matchedAmenitiesForStop({ stop: seed, amenities: args.amenities }),
  }))
    .filter((stop) => stop.matchedAmenities.length > 0)
    .sort((a, b) => b.matchedAmenities.length - a.matchedAmenities.length)
}

/** Which of a candidate's amenities satisfy the active crew priorities. */
export function matchedStopAmenities(args: {
  readonly available: readonly StopAmenity[]
  readonly amenities: StopAmenities
}): readonly StopAmenity[] {
  const active = activeAmenityKeys(args.amenities)
  return args.available.filter((amenity) => {
    const key = crewAmenityForStopAmenity(amenity)
    return key !== null && active.includes(key)
  })
}

/**
 * Choose one rest stop per pacing slot. Crew matches win, then proximity to
 * the target interval, so the timeline stays uncluttered.
 */
export function rankRestStopsForCrew(args: {
  readonly candidates: readonly RestStopCandidate[]
  readonly amenities: StopAmenities
  readonly distanceMiles: number
  readonly durationMinutes: number
  readonly intervalHours: RestPaceHours
  readonly windowMinutes?: number
  readonly limit?: number
}): readonly PlannedRestStop[] {
  if (args.candidates.length === 0) return []
  const window = args.windowMinutes ?? REST_STOP_SEARCH_WINDOW_MINUTES
  const limit = args.limit ?? REST_STOP_CANDIDATE_LIMIT
  const interval = args.intervalHours * 60
  const distance = Math.max(args.distanceMiles, 1)
  const used = new Set<string>()
  const planned: PlannedRestStop[] = []

  for (let target = interval; target <= args.durationMinutes - 30; target += interval) {
    let best: RestStopCandidate | null = null
    let bestScore = Number.NEGATIVE_INFINITY
    let bestMatched: readonly StopAmenity[] = []
    for (const candidate of args.candidates) {
      if (used.has(candidate.id)) continue
      const candidateMinutes = (candidate.atMile / distance) * args.durationMinutes
      const delta = Math.abs(candidateMinutes - target)
      if (delta > window) continue
      const matched = matchedStopAmenities({
        available: candidate.amenities,
        amenities: args.amenities,
      })
      const evBonus =
        args.amenities.evCharging && matched.includes('ev') ? EV_CHARGING_WEIGHT : 0
      const score = matched.length * REST_STOP_AMENITY_WEIGHT + evBonus - delta
      if (score > bestScore) {
        bestScore = score
        best = candidate
        bestMatched = matched
      }
    }
    if (best) {
      used.add(best.id)
      planned.push({
        candidate: best,
        targetMinutes: target,
        matchedAmenities: bestMatched,
      })
    }
    if (planned.length >= limit) break
  }
  return planned
}
