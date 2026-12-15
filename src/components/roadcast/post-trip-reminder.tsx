import { lazy, Suspense, useMemo, useState } from 'react'
import { CheckCircle2, ExternalLink, Flag, ReceiptText, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { unpaidCountForTrip, type PastTrip } from '@/travel'
import type { CompletedRouteMarker } from './completed-route-map'

/** The completed-trip map pulls in Leaflet, so load it only when the reminder opens. */
const CompletedRouteMap = lazy(() =>
  import('./completed-route-map').then((module) => ({
    default: module.CompletedRouteMap,
  })),
)

const SNOOZE_OPTIONS = ['Tonight 8 PM', 'Tomorrow 9 AM', 'In 3 days'] as const

interface PostTripReminderProps {
  readonly trip: PastTrip | null
  readonly onClose: () => void
  readonly onTogglePlaza: (args: { readonly tripId: string; readonly plazaId: string }) => void
  readonly onMarkAllPaid: (tripId: string) => void
  readonly onSnooze: (label: string) => void
}

export function PostTripReminder({
  trip,
  onClose,
  onTogglePlaza,
  onMarkAllPaid,
  onSnooze,
}: PostTripReminderProps) {
  const [snooze, setSnooze] = useState<string>(SNOOZE_OPTIONS[0])
  const markers = useMemo<readonly CompletedRouteMarker[]>(() => {
    if (!trip) return []
    return trip.plazas.map((plaza, index) => ({
      id: plaza.id,
      label: `${plaza.name} · ${plaza.highway}`,
      fraction:
        trip.plazas.length === 1 ? 0.5 : 0.3 + (index / (trip.plazas.length - 1)) * 0.5,
    }))
  }, [trip])

  if (!trip) return null
  const unpaidCount = unpaidCountForTrip(trip)

  return (
    <Dialog
      open={trip !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="max-h-[88dvh] overflow-y-auto border-[1.5px] border-crisp-border bg-ticket-surface p-0 sm:max-w-2xl"
      >
        <header className="relative flex flex-col gap-2 border-b-[1.5px] border-dashed border-crisp-border p-5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <div className="min-w-0">
            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-highway-green-container px-2.5 py-0.5 font-label text-label-sm text-on-highway-green-container">
              <Flag className="size-3.5" aria-hidden="true" />
              Trip completed
            </span>
            <DialogTitle className="font-headline text-headline-md text-ink-primary">
              Toll payment reminder
            </DialogTitle>
            <DialogDescription className="mt-0.5 text-body-sm text-ink-secondary">
              {trip.routeLabel} · {trip.distanceMiles} miles · {trip.plazas.length} toll plazas
              passed
            </DialogDescription>
          </div>
          <div className="shrink-0 pr-8 text-left sm:text-right">
            <span className="block font-label text-label-sm text-ink-secondary">
              {trip.plazas.length} toll plazas
            </span>
            <span className="font-headline text-headline-lg tabular-nums text-on-signal-coral-container">
              {unpaidCount === 0 ? 'Paid' : `${unpaidCount} unpaid`}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close toll reminder"
            className="absolute right-3 top-3 inline-flex size-11 items-center justify-center rounded-lg text-ink-secondary transition-colors duration-120 hover:bg-atlas-canvas hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex flex-col gap-4 p-5">
          <Suspense
            fallback={
              <div className="h-48 w-full rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas" />
            }
          >
            <CompletedRouteMap markers={markers} />
          </Suspense>

          <div className="flex items-start gap-2.5 rounded-lg border-[1.5px] border-rest-marigold/35 bg-rest-marigold-container/70 p-3">
            <ReceiptText
              className="mt-0.5 size-4.5 shrink-0 text-on-rest-marigold-container"
              aria-hidden="true"
            />
            <p className="text-body-sm text-pretty text-on-rest-marigold-container">
              You drove the toll route and passed {trip.plazas.length} toll plazas. Mark each
              toll paid once settled.
            </p>
          </div>

          <ul className="flex flex-col gap-2">
            {trip.plazas.map((plaza) => (
              <li
                key={plaza.id}
                className="flex flex-col gap-2 rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-title text-title-sm text-ink-primary">
                    {plaza.name}{' '}
                    <span className="font-normal text-ink-secondary">({plaza.highway})</span>
                  </p>
                  <p className="font-label text-label-sm tabular-nums text-ink-secondary">
                    {plaza.passedAtLabel}
                  </p>
                </div>
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0">
                  {plaza.payUrl && (
                    <a
                      href={plaza.payUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-2.5 font-label text-label-sm text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green sm:flex-none"
                    >
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                      Pay online
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onTogglePlaza({ tripId: trip.id, plazaId: plaza.id })}
                    aria-pressed={plaza.paid}
                    className={cn(
                      'inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border-[1.5px] px-3.5 font-label text-label-md transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green sm:flex-none',
                      plaza.paid
                        ? 'border-highway-green bg-highway-green text-white'
                        : 'border-highway-green bg-highway-green-container text-on-highway-green-container',
                    )}
                  >
                    {plaza.paid ? 'Paid' : 'Mark paid'}
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="border-t-[1.5px] border-dashed border-crisp-border pt-3">
            <h2 className="mb-2 font-title text-title-sm text-ink-primary">
              Remind me again if unpaid
            </h2>
            <div
              role="group"
              aria-label="Reminder snooze options"
              className="grid grid-cols-3 gap-2"
            >
              {SNOOZE_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSnooze(option)}
                  aria-pressed={snooze === option}
                  className={cn(
                    'min-h-[44px] rounded-lg border-[1.5px] px-2.5 py-1.5 font-label text-label-sm tabular-nums transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green',
                    snooze === option
                      ? 'border-highway-green bg-highway-green-container text-on-highway-green-container'
                      : 'border-crisp-border bg-atlas-canvas text-ink-primary hover:bg-surface-container',
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>

        <footer className="flex items-center gap-2.5 border-t-[1.5px] border-dashed border-crisp-border bg-ticket-surface p-4">
          <button
            type="button"
            onClick={() => {
              onSnooze(snooze)
              onClose()
            }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas px-4 py-2 font-label text-label-md text-ink-primary transition-colors duration-120 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
          >
            Snooze
          </button>
          <button
            type="button"
            onClick={() => onMarkAllPaid(trip.id)}
            disabled={unpaidCount === 0}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-highway-green bg-highway-green px-5 py-2 font-label text-label-lg text-white transition-opacity duration-120 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green focus-visible:ring-offset-2"
          >
            <CheckCircle2 className="size-4" aria-hidden="true" />
            {unpaidCount === 0 ? 'All tolls paid' : 'Mark all tolls paid'}
          </button>
        </footer>
      </DialogContent>
    </Dialog>
  )
}
