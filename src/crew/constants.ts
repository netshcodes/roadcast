import { REST_STOP_SEEDS } from '@/trip'
import type {
  AmenityOption,
  CrewCounts,
  CrewMemberOption,
  StopAmenities,
  StopAmenityKey,
} from './types'

/** Upper bound for each crew stepper. */
export const MAX_CREW_PER_MEMBER = 4

/** Demo default, matching the Stitch crew screen. */
export const DEFAULT_CREW = {
  baby: 1,
  child: 0,
  dog: 1,
} satisfies CrewCounts

/** Priorities implied by the default crew. */
export const DEFAULT_AMENITIES = {
  familyRestroom: true,
  changingStation: true,
  petArea: true,
  playground: false,
} satisfies StopAmenities

export const CREW_MEMBER_OPTIONS = [
  {
    key: 'baby',
    label: 'Baby (0-2 yrs)',
    description: 'Family restrooms and changing tables',
  },
  {
    key: 'child',
    label: 'Child (3-12 yrs)',
    description: 'Playgrounds and stretch areas',
  },
  {
    key: 'dog',
    label: 'Dog / pet',
    description: 'Fenced pet areas and shaded grass',
  },
] satisfies readonly CrewMemberOption[]

export const AMENITY_OPTIONS = [
  {
    key: 'familyRestroom',
    label: 'Family restrooms',
    shortLabel: 'Family restroom',
  },
  {
    key: 'changingStation',
    label: 'Changing station',
    shortLabel: 'Changing table',
  },
  {
    key: 'petArea',
    label: 'Fenced pet area',
    shortLabel: 'Pet area',
  },
  {
    key: 'playground',
    label: 'Play & stretch area',
    shortLabel: 'Play area',
  },
] satisfies readonly AmenityOption[]

type RestStopId = (typeof REST_STOP_SEEDS)[number]['id']

/** Amenities available at each rest stop on the demo corridor. */
export const CREW_AMENITIES_BY_STOP = {
  statesville: ['familyRestroom', 'changingStation'],
  wytheville: ['familyRestroom', 'changingStation', 'petArea'],
  charleston: ['familyRestroom', 'changingStation', 'petArea', 'playground'],
  louisville: ['familyRestroom', 'changingStation', 'playground'],
  indianapolis: ['familyRestroom', 'petArea', 'playground'],
  lafayette: ['familyRestroom', 'playground'],
  gary: ['familyRestroom', 'petArea'],
} satisfies Record<RestStopId, readonly StopAmenityKey[]>
