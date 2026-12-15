import type {
  AmenityOption,
  CrewCounts,
  CrewMemberOption,
  StopAmenities,
  VehicleKey,
  VehicleOption,
} from './types'

/** Upper bound for each crew stepper. */
export const MAX_CREW_PER_MEMBER = 4

/** Extra score for a stop that charges an EV, so chargers beat generic rest areas. */
export const EV_CHARGING_WEIGHT = 60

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
  evCharging: false,
} satisfies StopAmenities

/** Vehicle the crew rides in by default. */
export const DEFAULT_VEHICLE = 'gas' satisfies VehicleKey

export const VEHICLE_OPTIONS = [
  {
    key: 'gas',
    label: 'Gas',
    description: 'Fuel stops and rest areas',
  },
  {
    key: 'ev',
    label: 'EV',
    description: 'Prioritize EV charging',
  },
] satisfies readonly VehicleOption[]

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
  {
    key: 'evCharging',
    label: 'EV charging',
    shortLabel: 'EV charger',
  },
] satisfies readonly AmenityOption[]
