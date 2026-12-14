import type { PastTrip, TollPlaza, TollStatus, TollSummary } from './types'

/** Cents as a dollar string, e.g. 1850 becomes `$18.50`. */
export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

export function unpaidTotalForTrip(trip: PastTrip): number {
  return trip.plazas
    .filter((plaza) => !plaza.paid)
    .reduce((total, plaza) => total + plaza.amountCents, 0)
}

export function summarizeUnpaid(trips: readonly PastTrip[]): TollSummary {
  const unpaid = trips.filter((trip) => trip.tollStatus === 'unpaid')
  return {
    unpaidTotalCents: unpaid.reduce((total, trip) => total + unpaidTotalForTrip(trip), 0),
    unpaidPlazaCount: unpaid.reduce(
      (count, trip) => count + trip.plazas.filter((plaza) => !plaza.paid).length,
      0,
    ),
    unpaidTripCount: unpaid.length,
  }
}

export function tollStatusLabel(trip: PastTrip): string {
  switch (trip.tollStatus) {
    case 'none':
      return 'No tolls · $0'
    case 'unpaid':
      return `Unpaid · ${formatCents(unpaidTotalForTrip(trip))}`
    case 'paid':
      return trip.tollPass
        ? `Paid via ${trip.tollPass} · ${formatCents(trip.tollTotalCents)}`
        : `Paid · ${formatCents(trip.tollTotalCents)}`
  }
}

function withPlazas(trip: PastTrip, plazas: readonly TollPlaza[]): PastTrip {
  const tollTotalCents = plazas.reduce((total, plaza) => total + plaza.amountCents, 0)
  const tollStatus: TollStatus =
    plazas.length === 0 ? 'none' : plazas.some((plaza) => !plaza.paid) ? 'unpaid' : 'paid'
  return { ...trip, plazas, tollTotalCents, tollStatus }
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
