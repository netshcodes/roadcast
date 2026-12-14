import { REST_STOP_SEEDS } from '@/trip'
import {
  AMENITY_OPTIONS,
  CREW_AMENITIES_BY_STOP,
  MAX_CREW_PER_MEMBER,
} from './constants'
import type {
  CrewCounts,
  CrewMemberKey,
  CrewSummary,
  MatchedRestStop,
  StopAmenities,
  StopAmenityKey,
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

export function amenitiesForRestStop(restStopId: string): readonly StopAmenityKey[] {
  const entries: readonly (readonly [string, readonly StopAmenityKey[]])[] =
    Object.entries(CREW_AMENITIES_BY_STOP)
  return entries.find(([id]) => id === restStopId)?.[1] ?? []
}

export function matchedAmenitiesForStop(args: {
  readonly restStopId: string
  readonly amenities: StopAmenities
}): readonly StopAmenityKey[] {
  const available = amenitiesForRestStop(args.restStopId)
  return activeAmenityKeys(args.amenities).filter((key) => available.includes(key))
}

export function matchRestStops(args: {
  readonly amenities: StopAmenities
}): readonly MatchedRestStop[] {
  const active = activeAmenityKeys(args.amenities)
  if (active.length === 0) return []
  return REST_STOP_SEEDS.map((seed) => {
    const available = amenitiesForRestStop(seed.id)
    return {
      id: seed.id,
      name: seed.name,
      atMile: seed.atMile,
      matchedAmenities: active.filter((key) => available.includes(key)),
    }
  })
    .filter((stop) => stop.matchedAmenities.length > 0)
    .sort((a, b) => b.matchedAmenities.length - a.matchedAmenities.length)
}
