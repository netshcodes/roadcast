import {
  Accessibility,
  Baby,
  Dog,
  Play,
  UserRound,
  X,
  Zap,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  AMENITY_OPTIONS,
  CREW_MEMBER_OPTIONS,
  amenityLabel,
  describeCrew,
  matchRestStops,
  VEHICLE_OPTIONS,
  type CrewMemberKey,
  type CrewPreferences,
  type StopAmenityKey,
  type VehicleKey,
} from '@/crew'
import type { TripStop } from '@/trip'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'

const CREW_ICONS = {
  baby: Baby,
  child: UserRound,
  dog: Dog,
} satisfies Record<CrewMemberKey, typeof Baby>

const AMENITY_ICONS = {
  familyRestroom: Accessibility,
  changingStation: Baby,
  petArea: Dog,
  playground: Play,
  evCharging: Zap,
} satisfies Record<StopAmenityKey, typeof Baby>

interface CrewPanelProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly preferences: CrewPreferences
  readonly stops: readonly TripStop[]
  readonly onCrewDelta: (args: { readonly key: CrewMemberKey; readonly delta: number }) => void
  readonly onAmenityToggle: (key: StopAmenityKey) => void
  readonly onVehicleChange: (vehicle: VehicleKey) => void
  readonly onReset: () => void
}

function nearestEta(args: {
  readonly atMile: number
  readonly stops: readonly TripStop[]
}): string {
  const first = args.stops[0]
  if (!first) return ''
  return args.stops.reduce(
    (best, stop) =>
      Math.abs(stop.atMile - args.atMile) < Math.abs(best.atMile - args.atMile) ? stop : best,
    first,
  ).localEtaLabel
}

export function CrewPanel({
  open,
  onOpenChange,
  preferences,
  stops,
  onCrewDelta,
  onAmenityToggle,
  onVehicleChange,
  onReset,
}: CrewPanelProps) {
  const summary = describeCrew(preferences.crew)
  const matchedStops = matchRestStops({ amenities: preferences.amenities }).slice(0, 2)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[85dvh] w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-t-xl rounded-b-none border-[1.5px] border-b-0 border-crisp-border bg-ticket-surface p-0 text-ink-primary sm:max-w-none lg:inset-x-auto lg:bottom-auto lg:left-[420px] lg:top-16 lg:max-h-[min(70vh,34rem)] lg:w-[460px] lg:rounded-lg lg:border-b-[1.5px]"
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b-[1.5px] border-dashed border-crisp-border px-5 py-4">
          <div>
            <DialogTitle className="font-headline text-headline-md text-ink-primary">
              Who&apos;s riding along?
            </DialogTitle>
            <DialogDescription className="mt-0.5 text-body-sm text-ink-secondary">
              Add babies, kids, or pets so we prioritize matching rest stops.
            </DialogDescription>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close travel crew panel"
            className="-mr-2 -mt-1 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-secondary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>

        <div className="rc-scroll flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
          <section aria-label="Travel crew">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="font-title text-title-sm text-ink-primary">Travel crew</h2>
              <span className="font-label text-label-sm tabular-nums text-ink-secondary">
                {summary.label}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {CREW_MEMBER_OPTIONS.map((option) => {
                const Icon = CREW_ICONS[option.key]
                const count = preferences.crew[option.key]
                return (
                  <div
                    key={option.key}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-lg border-[1.5px] p-3',
                      count > 0
                        ? 'border-highway-green bg-highway-green-container/35'
                        : 'border-crisp-border bg-atlas-canvas',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          'inline-flex size-10 shrink-0 items-center justify-center rounded-lg',
                          count > 0
                            ? 'bg-highway-green text-white'
                            : 'border-[1.5px] border-crisp-border bg-ticket-surface text-ink-secondary',
                        )}
                      >
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-title text-title-sm text-ink-primary">{option.label}</p>
                        <p className="text-label-sm text-ink-secondary">{option.description}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onCrewDelta({ key: option.key, delta: -1 })}
                        aria-label={`Decrease ${option.label}`}
                        className="inline-flex size-11 items-center justify-center rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface font-headline text-title-md text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
                      >
                        <span aria-hidden="true">−</span>
                      </button>
                      <span className="w-6 text-center font-headline text-title-md tabular-nums text-ink-primary">
                        {count}
                      </span>
                      <button
                        type="button"
                        onClick={() => onCrewDelta({ key: option.key, delta: 1 })}
                        aria-label={`Increase ${option.label}`}
                        className="inline-flex size-11 items-center justify-center rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface font-headline text-title-md text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
                      >
                        <span aria-hidden="true">+</span>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section
            aria-label="Vehicle"
            className="border-t-[1.5px] border-dashed border-crisp-border pt-3"
          >
            <h2 className="mb-2 font-title text-title-sm text-ink-primary">Vehicle</h2>
            <div role="group" aria-label="Vehicle type" className="grid grid-cols-3 gap-1.5">
              {VEHICLE_OPTIONS.map((option) => {
                const active = preferences.vehicle === option.key
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => onVehicleChange(option.key)}
                    aria-pressed={active}
                    className={cn(
                      'inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border-[1.5px] px-2 font-label text-label-md transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green',
                      active
                        ? 'border-highway-green bg-highway-green-container text-on-highway-green-container'
                        : 'border-crisp-border bg-atlas-canvas text-ink-primary hover:bg-surface-container',
                    )}
                  >
                    {option.key !== 'gas' && <Zap className="size-3.5" aria-hidden="true" />}
                    {option.label}
                  </button>
                )
              })}
            </div>
            <p className="mt-1.5 font-label text-label-sm text-ink-secondary">
              {VEHICLE_OPTIONS.find((option) => option.key === preferences.vehicle)?.description}
            </p>
          </section>

          <section aria-label="Stop amenities to prioritize" className="border-t-[1.5px] border-dashed border-crisp-border pt-3">
            <h2 className="mb-2 font-title text-title-sm text-ink-primary">
              Stop amenities to prioritize
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {AMENITY_OPTIONS.map((option) => {
                const Icon = AMENITY_ICONS[option.key]
                const active = preferences.amenities[option.key]
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => onAmenityToggle(option.key)}
                    aria-pressed={active}
                    className={cn(
                      'inline-flex min-h-[44px] items-center gap-2 rounded-lg border-[1.5px] px-3 py-2 text-left font-label text-label-md transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green',
                      active
                        ? 'border-highway-green bg-highway-green-container text-on-highway-green-container'
                        : 'border-crisp-border bg-atlas-canvas text-ink-primary hover:bg-surface-container',
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    {option.label}
                  </button>
                )
              })}
            </div>
          </section>

          <section aria-label="Recommended stops" className="border-t-[1.5px] border-dashed border-crisp-border pt-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="font-title text-title-sm text-ink-primary">
                Tailored stops on your route
              </h2>
              <span className="font-label text-label-sm text-highway-green">Matched to crew</span>
            </div>
            {matchedStops.length === 0 ? (
              <p className="rounded-lg border-[1.5px] border-dashed border-crisp-border p-3 text-body-sm text-ink-secondary">
                Turn on an amenity to see matching rest stops.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {matchedStops.map((stop) => (
                  <li
                    key={stop.id}
                    className="rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-title text-title-sm text-ink-primary">
                        {stop.name}
                      </span>
                      <span className="shrink-0 font-label text-label-sm tabular-nums text-ink-secondary">
                        ETA {nearestEta({ atMile: stop.atMile, stops })}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {stop.matchedAmenities.map((key) => (
                        <span
                          key={key}
                          className="inline-flex items-center rounded-full bg-highway-green-container px-2 py-0.5 font-label text-label-sm text-on-highway-green-container"
                        >
                          {amenityLabel(key)}
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-2.5 border-t-[1.5px] border-dashed border-crisp-border bg-ticket-surface px-5 py-3.5">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas px-4 py-2 font-label text-label-md text-ink-primary transition-colors duration-120 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-highway-green bg-highway-green px-5 py-2 font-label text-label-lg text-white transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green focus-visible:ring-offset-2"
          >
            Apply crew to route
          </button>
        </footer>
      </DialogContent>
    </Dialog>
  )
}
