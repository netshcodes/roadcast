/** Where a completed trip stands on paying its tolls. */
export type TollStatus = 'none' | 'unpaid' | 'paid'

/** One toll plaza passed on a trip. */
export interface TollPlaza {
  readonly id: string
  readonly name: string
  readonly highway: string
  readonly amountCents: number
  readonly passedAtLabel: string
  readonly paid: boolean
}

/** A completed trip shown in past travel. */
export interface PastTrip {
  readonly id: string
  readonly routeLabel: string
  readonly dateLabel: string
  readonly distanceMiles: number
  readonly tollStatus: TollStatus
  readonly tollTotalCents: number
  readonly tollPass: string | null
  readonly tollMode: 'tolls' | 'no-tolls'
  readonly departureMinutes: number
  readonly paceHours: 2 | 2.5 | 3
  readonly plazas: readonly TollPlaza[]
}

/** A transponder or payment option a driver can carry. */
export interface TollPassOption {
  readonly id: string
  readonly label: string
}

/** Totals across every unpaid trip. */
export interface TollSummary {
  readonly unpaidTotalCents: number
  readonly unpaidPlazaCount: number
  readonly unpaidTripCount: number
}
