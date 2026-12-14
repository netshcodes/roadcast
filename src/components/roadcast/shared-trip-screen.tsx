import {
  ArrowRight,
  Coffee,
  ExternalLink,
  Fuel,
  LoaderCircle,
  MapPin,
  Route,
  Trees,
  TriangleAlert,
  UtensilsCrossed,
  Zap,
} from 'lucide-react'
import type { SharedTrip } from '@/backend'
import { timeZoneForCoordinates } from '@/places'
import { formatLocalClock, formatLocalEta } from '@/planner'
import { formatDuration } from '@/trip'
import { cn } from '@/lib/utils'

const CATEGORY_ICONS = {
  coffee: Coffee,
  fuel: Fuel,
  food: UtensilsCrossed,
  ev: Zap,
  rest: Trees,
} as const

interface SharedTripScreenProps {
  readonly sharedTrip: SharedTrip | null
  readonly error: string | null
  readonly onOpenInPlanner: () => void
  readonly onExit: () => void
}

export function SharedTripScreen({
  sharedTrip,
  error,
  onOpenInPlanner,
  onExit,
}: SharedTripScreenProps) {
  if (error !== null) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-atlas-canvas p-4">
        <section className="flex w-full max-w-md flex-col items-center gap-3 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-6 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-storm-crimson-container text-storm-crimson">
            <TriangleAlert className="size-5" aria-hidden="true" />
          </span>
          <h1 className="font-headline text-headline-md text-ink-primary">
            This shared trip is unavailable
          </h1>
          <p className="text-body-sm text-ink-secondary">{error}</p>
          <button
            type="button"
            onClick={onExit}
            className="mt-1 inline-flex min-h-[44px] items-center justify-center rounded-lg border-[1.5px] border-highway-green bg-highway-green px-4 font-label text-label-md text-white transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green focus-visible:ring-offset-2"
          >
            Back to RoadCast
          </button>
        </section>
      </main>
    )
  }

  if (sharedTrip === null) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-atlas-canvas p-4">
        <p className="inline-flex items-center gap-2 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-4 py-3 font-label text-label-md text-ink-secondary">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading shared trip…
        </p>
      </main>
    )
  }

  const { trip, stops } = sharedTrip
  const originZone = timeZoneForCoordinates({
    lat: trip.origin_lat,
    lon: trip.origin_lng,
  })
  const departure = formatLocalClock({
    minutes: trip.departure_mins,
    timeZone: originZone,
    originTimeZone: originZone,
  })

  return (
    <main className="min-h-dvh bg-atlas-canvas px-3 py-4 lg:px-6 lg:py-8">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-9 items-center justify-center rounded-lg bg-highway-green text-white">
              <Route className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-headline text-headline-md text-ink-primary">RoadCast</p>
              <p className="font-label text-label-sm text-ink-secondary">Shared trip</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-4 font-label text-label-md text-ink-primary transition-colors duration-120 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
          >
            Plan your own trip
          </button>
        </header>

        <section
          aria-label="Shared trip summary"
          className="overflow-hidden rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface"
        >
          <div className="border-b-[1.5px] border-dashed border-crisp-border p-4 lg:p-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-highway-green-container px-2.5 py-0.5 font-label text-label-sm text-on-highway-green-container">
              <MapPin className="size-3.5" aria-hidden="true" />
              Public trip
            </span>
            <h1 className="mt-2 font-headline text-headline-md text-ink-primary">
              {trip.origin_label}
              <ArrowRight className="mx-1.5 inline size-4 text-signal-coral" aria-hidden="true" />
              {trip.dest_label}
            </h1>
            <p className="mt-1 font-label text-label-md tabular-nums text-ink-secondary">
              Depart {departure} · {trip.avoid_tolls ? 'No tolls' : 'Tolls OK'} · Stop every{' '}
              {trip.stop_interval_hrs} hrs
            </p>
          </div>

          <ol className="flex flex-col divide-y divide-crisp-border/70">
            {stops.length === 0 ? (
              <li className="p-4 text-body-sm text-ink-secondary">
                This trip has no pinned stops.
              </li>
            ) : (
              stops.map((stop) => {
                const Icon = CATEGORY_ICONS[stop.category]
                const zone = timeZoneForCoordinates({ lat: stop.lat, lon: stop.lng })
                const eta = formatLocalEta({
                  minutes: trip.departure_mins + stop.drive_offset_mins,
                  timeZone: zone,
                  originTimeZone: originZone,
                })
                return (
                  <li
                    key={stop.id}
                    className="flex items-center justify-between gap-3 p-3.5 lg:px-5"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          'flex size-9 shrink-0 items-center justify-center rounded-lg',
                          stop.is_skipped
                            ? 'bg-atlas-canvas text-ink-secondary'
                            : 'bg-rest-marigold-container text-on-rest-marigold-container',
                        )}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-title text-title-sm text-ink-primary">
                          {stop.name}
                          {stop.highway ? ` (${stop.highway})` : ''}
                        </span>
                        <span className="block font-label text-label-sm tabular-nums text-ink-secondary">
                          ETA {eta} · {formatDuration(stop.drive_offset_mins)} from start
                          {stop.is_skipped ? ' · Skipped' : ''}
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 font-label text-label-sm tabular-nums text-ink-secondary">
                      stop {stop.stop_order + 1}
                    </span>
                  </li>
                )
              })
            )}
          </ol>

          <div className="flex flex-col gap-2 border-t-[1.5px] border-dashed border-crisp-border p-4 sm:flex-row sm:items-center sm:justify-between lg:px-5">
            <p className="font-label text-label-sm text-ink-secondary">
              Saved {new Date(trip.created_at).toLocaleDateString()}
            </p>
            <button
              type="button"
              onClick={onOpenInPlanner}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border-[1.5px] border-highway-green bg-highway-green px-5 font-label text-label-md text-white transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green focus-visible:ring-offset-2"
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              Open in the planner
            </button>
          </div>
        </section>
      </div>
    </main>
  )
}
