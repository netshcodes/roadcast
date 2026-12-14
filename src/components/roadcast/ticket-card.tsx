import { ArrowUpDown, Coffee, MapPin, Route, UsersRound } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  DEFAULT_DESTINATION,
  DEFAULT_ORIGIN,
  formatDuration,
  formatMoney,
  type RestPaceHours,
  type TollComparison,
  type TollMode,
  type TripPlan,
} from '@/trip'

interface TicketCardProps {
  readonly plan: TripPlan
  readonly comparison: TollComparison
  readonly paceHours: RestPaceHours
  readonly crewLabel: string
  readonly onTollModeChange: (mode: TollMode) => void
  readonly onCyclePace: () => void
  readonly onOpenCrew: () => void
  readonly className?: string
}

function paceLabel(hours: RestPaceHours): string {
  return `Stop every ${hours} hrs`
}

export function TicketCard({
  plan,
  comparison,
  paceHours,
  crewLabel,
  onTollModeChange,
  onCyclePace,
  onOpenCrew,
  className,
}: TicketCardProps) {
  return (
    <section
      className={cn(
        'rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-4',
        className,
      )}
    >
      <header className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-sm bg-highway-green text-white">
            <Route className="size-4" aria-hidden="true" />
          </span>
          <h1 className="font-headline text-headline-md text-ink-primary">RoadCast</h1>
        </div>
        <span className="font-label text-label-md tabular-nums text-ink-secondary">
          {Math.round(plan.route.distanceMiles)} mi · {formatDuration(plan.route.durationMinutes)}
        </span>
      </header>

      <div className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-md border-[1.5px] border-crisp-border bg-atlas-canvas p-2.5">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-center gap-2.5 px-1">
            <span className="size-2.5 shrink-0 rounded-full bg-highway-green" aria-hidden="true" />
            <label htmlFor="origin-input" className="sr-only">
              Origin city
            </label>
            <input
              id="origin-input"
              type="text"
              value={`${DEFAULT_ORIGIN.name}, ${DEFAULT_ORIGIN.state}`}
              readOnly
              className="w-full truncate border-0 bg-transparent p-0 font-title text-title-sm text-ink-primary focus:outline-none"
            />
          </div>
          <div className="ml-5 border-t-[1.5px] border-dashed border-crisp-border" />
          <div className="flex items-center gap-2.5 px-1">
            <MapPin className="size-4 shrink-0 text-signal-coral" aria-hidden="true" />
            <label htmlFor="destination-input" className="sr-only">
              Destination city
            </label>
            <input
              id="destination-input"
              type="text"
              value={`${DEFAULT_DESTINATION.name}, ${DEFAULT_DESTINATION.state}`}
              readOnly
              className="w-full truncate border-0 bg-transparent p-0 font-title text-title-sm text-ink-primary focus:outline-none"
            />
          </div>
        </div>
        <button
          type="button"
          disabled
          aria-label="Swap origin and destination"
          title="Route editing comes in the next milestone"
          className="inline-flex size-11 items-center justify-center rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface text-ink-primary disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ArrowUpDown className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div
        role="group"
        aria-label="Toll preference"
        className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas p-1"
      >
        <button
          type="button"
          onClick={() => onTollModeChange('tolls')}
          aria-pressed={plan.tollMode === 'tolls'}
          className={cn(
            'flex min-h-[44px] flex-col items-start justify-center rounded-sm border-[1.5px] px-2.5 py-1.5 text-left transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green',
            plan.tollMode === 'tolls'
              ? 'border-highway-green bg-ticket-surface'
              : 'border-transparent bg-transparent hover:bg-ticket-surface/60',
          )}
        >
          <span className="font-label text-label-md text-ink-primary">Tolls OK</span>
          <span className="font-label text-label-sm tabular-nums text-ink-secondary">
            {formatMoney(comparison.tolls.tollCostUsd)} ·{' '}
            {formatDuration(comparison.tolls.durationMinutes)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onTollModeChange('no-tolls')}
          aria-pressed={plan.tollMode === 'no-tolls'}
          className={cn(
            'flex min-h-[44px] flex-col items-start justify-center rounded-sm border-[1.5px] px-2.5 py-1.5 text-left transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green',
            plan.tollMode === 'no-tolls'
              ? 'border-highway-green bg-ticket-surface'
              : 'border-transparent bg-transparent hover:bg-ticket-surface/60',
          )}
        >
          <span className="flex w-full items-center justify-between gap-1.5">
            <span className="font-label text-label-md text-ink-primary">No tolls</span>
            <span className="inline-flex items-center rounded-full bg-highway-green-container px-1.5 py-0.5 font-label text-label-sm tabular-nums text-on-highway-green-container">
              Save {formatMoney(comparison.savingsUsd)}
            </span>
          </span>
          <span className="font-label text-label-sm tabular-nums text-ink-secondary">
            {formatMoney(comparison.noTolls.tollCostUsd)} ·{' '}
            {formatDuration(comparison.noTolls.durationMinutes)}
          </span>
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t-[1.5px] border-dashed border-crisp-border pt-2.5">
        <p className="text-balance font-label text-label-md tabular-nums text-ink-secondary">
          Depart {plan.departureLabel} · Arrive {plan.arrivalLabel}
        </p>
        <button
          type="button"
          onClick={onCyclePace}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border-[1.5px] border-rest-marigold/30 bg-rest-marigold-container px-3 py-1.5 font-label text-label-md tabular-nums text-on-rest-marigold-container transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
        >
          <Coffee className="size-3.5" aria-hidden="true" />
          {paceLabel(paceHours)}
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenCrew}
        aria-haspopup="dialog"
        className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas px-3 py-1.5 font-label text-label-md text-ink-primary transition-colors duration-120 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
      >
        <UsersRound className="size-4 text-highway-green" aria-hidden="true" />
        Crew: {crewLabel}
      </button>
    </section>
  )
}
