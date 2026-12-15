/** Travelers and pets that change which rest-stop amenities matter. */
export type CrewMemberKey = 'baby' | 'child' | 'dog'

/** What the group is driving, which decides whether charging matters. */
export type VehicleKey = 'gas' | 'ev' | 'tesla'

/** Counts for each crew member type. */
export interface CrewCounts {
  readonly baby: number
  readonly child: number
  readonly dog: number
}

/** Amenities a stop can offer or a traveler can prioritize. */
export type StopAmenityKey =
  | 'familyRestroom'
  | 'changingStation'
  | 'petArea'
  | 'playground'
  | 'evCharging'

/** Which amenities are currently prioritized. */
export interface StopAmenities {
  readonly familyRestroom: boolean
  readonly changingStation: boolean
  readonly petArea: boolean
  readonly playground: boolean
  readonly evCharging: boolean
}

/** Crew counts, amenity priorities, and the vehicle they are riding in. */
export interface CrewPreferences {
  readonly crew: CrewCounts
  readonly amenities: StopAmenities
  readonly vehicle: VehicleKey
}

/** Display data for one vehicle choice. */
export interface VehicleOption {
  readonly key: VehicleKey
  readonly label: string
  readonly description: string
}

/** Display data for one crew stepper. */
export interface CrewMemberOption {
  readonly key: CrewMemberKey
  readonly label: string
  readonly description: string
}

/** Display data for one amenity toggle. */
export interface AmenityOption {
  readonly key: StopAmenityKey
  readonly label: string
  readonly shortLabel: string
}

/** A rest stop with the amenities that match the crew. */
export interface MatchedRestStop {
  readonly id: string
  readonly name: string
  readonly atMile: number
  readonly matchedAmenities: readonly StopAmenityKey[]
}

/** Short and long labels for the crew pills. */
export interface CrewSummary {
  readonly label: string
  readonly shortLabel: string
  readonly total: number
  readonly hasCrew: boolean
}
