import type { PastTrip, TollPlaza, TollStatus, TollSummary } from './types'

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
  const tollStatus: TollStatus =
    plazas.length === 0 ? 'none' : plazas.some((plaza) => !plaza.paid) ? 'unpaid' : 'paid'
  return { ...trip, plazas, tollStatus }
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
