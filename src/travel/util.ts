import type { DetectedToll } from '@/trip'
import type { PastTrip, TollPlaza, TollStatus, TollSummary } from './types'

/** Today as an ISO date (`YYYY-MM-DD`) in the traveler's own time zone. */
export function todayIsoDate(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/** Move an ISO date by whole days, staying in local time. */
export function shiftIsoDate(args: {
  readonly isoDate: string
  readonly days: number
}): string {
  const [year, month, day] = args.isoDate.split('-').map(Number)
  if (year === undefined || month === undefined || day === undefined) return args.isoDate
  const date = new Date(year, month - 1, day + args.days)
  const nextMonth = String(date.getMonth() + 1).padStart(2, '0')
  const nextDay = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${nextMonth}-${nextDay}`
}

/** `Dec 10, 2026` without the UTC shift of `new Date('2026-12-10')`. */
export function formatTripDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  if (year === undefined || month === undefined || day === undefined) return isoDate
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/** A trip is upcoming on or after today. */
export function isUpcomingTrip(args: {
  readonly trip: PastTrip
  readonly today?: string
}): boolean {
  return args.trip.tripDate >= (args.today ?? todayIsoDate())
}

/** Settled status for a list of toll plazas. */
export function tollStatusForPlazas(
  plazas: readonly { readonly paid: boolean }[],
): TollStatus {
  if (plazas.length === 0) return 'none'
  return plazas.some((plaza) => !plaza.paid) ? 'unpaid' : 'paid'
}

/** Settled status for the tolls detected on a route. */
export function tollStatusForDetected(tolls: readonly DetectedToll[]): TollStatus {
  return tollStatusForPlazas(tolls.map((toll) => ({ paid: toll.status === 'paid' })))
}

/** The plazas a saved trip shows in past travel, from its detected tolls. */
export function tollPlazasFromDetected(
  tolls: readonly DetectedToll[],
): readonly TollPlaza[] {
  return tolls.map((toll) => ({
    id: toll.id,
    name: toll.roadName,
    highway: toll.highway,
    passedAtLabel: `${toll.plazaName} · ${toll.operator}`,
    payUrl: toll.payUrl,
    paid: toll.status === 'paid',
  }))
}

/** Carry paid state from the past-travel list back into the stored detected tolls. */
export function detectedTollsWithPlazaState(args: {
  readonly tolls: readonly DetectedToll[]
  readonly plazas: readonly TollPlaza[]
}): readonly DetectedToll[] {
  return args.tolls.map((toll) => {
    const plaza = args.plazas.find((item) => item.id === toll.id)
    if (!plaza) return toll
    return { ...toll, status: plaza.paid ? 'paid' : 'unpaid' }
  })
}

export function unpaidCountForTrip(trip: PastTrip): number {
  return trip.plazas.filter((plaza) => !plaza.paid).length
}

/** `1 toll` or `2 tolls`, used in badges and banners. */
export function tollCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'toll' : 'tolls'}`
}

export function summarizeUnpaid(trips: readonly PastTrip[]): TollSummary {
  const unpaid = trips.filter((trip) => trip.tollStatus === 'unpaid')
  return {
    unpaidPlazaCount: unpaid.reduce(
      (count, trip) => count + unpaidCountForTrip(trip),
      0,
    ),
    unpaidTripCount: unpaid.length,
  }
}

export function tollStatusLabel(trip: PastTrip): string {
  const count = trip.plazas.length
  switch (trip.tollStatus) {
    case 'none':
      return 'No tolls'
    case 'unpaid':
      return `Unpaid · ${tollCountLabel(count)}`
    case 'paid':
      return trip.tollPass ? `Paid via ${trip.tollPass}` : `Paid · ${tollCountLabel(count)}`
  }
}

function withPlazas(trip: PastTrip, plazas: readonly TollPlaza[]): PastTrip {
  return { ...trip, plazas, tollStatus: tollStatusForPlazas(plazas) }
}

export function setPlazaPaid(args: {
  readonly trip: PastTrip
  readonly plazaId: string
  readonly paid: boolean
}): PastTrip {
  return withPlazas(
    args.trip,
    args.trip.plazas.map((plaza) =>
      plaza.id === args.plazaId ? { ...plaza, paid: args.paid } : plaza,
    ),
  )
}

export function markTripPaid(trip: PastTrip): PastTrip {
  return withPlazas(
    trip,
    trip.plazas.map((plaza) => ({ ...plaza, paid: true })),
  )
}

export function toggleTollPass(args: {
  readonly passes: readonly string[]
  readonly passId: string
}): readonly string[] {
  if (args.passId === 'Pay by plate') return ['Pay by plate']
  const withoutPlate = args.passes.filter((pass) => pass !== 'Pay by plate')
  if (withoutPlate.includes(args.passId)) {
    const next = withoutPlate.filter((pass) => pass !== args.passId)
    return next.length > 0 ? next : ['Pay by plate']
  }
  return [...withoutPlate, args.passId]
}

export function describeTollPasses(passes: readonly string[]): string {
  const active = passes.filter((pass) => pass !== 'Pay by plate')
  if (active.length === 0) {
    return 'Pay by plate selected · We will remind you after every toll trip.'
  }
  return `${active.join(', ')} selected · Auto-matches compatible toll plazas.`
}

export function passCount(passes: readonly string[]): number {
  return passes.filter((pass) => pass !== 'Pay by plate').length
}
