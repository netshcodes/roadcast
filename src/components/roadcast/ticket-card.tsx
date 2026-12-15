import { UsersRound } from 'lucide-react'
import type { VehicleKey } from '@/crew'
import { cn } from '@/lib/utils'
import type { PlaceSuggestion } from '@/places'
import {
  formatDuration,
  type RestPaceHours,
  type TollComparison,
  type TollMode,
  type TripPlan,
} from '@/trip'
import { BrandMark } from './brand-mark'
import { DeparturePicker } from './departure-picker'
import { PacePicker } from './pace-picker'
import { RouteEditor } from './route-editor'
import { TripDatePicker } from './trip-date-picker'
import { VehiclePicker } from './vehicle-picker'

interface TicketCardProps {
  readonly plan: TripPlan
  readonly comparison: TollComparison
  readonly paceHours: RestPaceHours
  readonly crewLabel: string
  readonly origin: PlaceSuggestion
  readonly destination: PlaceSuggestion
  readonly via: PlaceSuggestion | null
  readonly planning: boolean
  readonly planError: string | null
  readonly customRoute: boolean
  readonly demoMode: boolean
  readonly tollCount: number
  readonly tollReminderEnabled: boolean
  readonly onToggleTollReminder: () => void
  readonly onOriginChange: (place: PlaceSuggestion) => void
  readonly onDestinationChange: (place: PlaceSuggestion) => void
  readonly onViaChange: (place: PlaceSuggestion | null) => void
  readonly onSwap: () => void
  readonly onPlan: () => void
  readonly onTollModeChange: (mode: TollMode) => void
  readonly onPaceChange: (hours: RestPaceHours) => void
  readonly onDepartureChange: (minutes: number) => void
  readonly onHome: () => void
  readonly tripDate: string
  readonly onTripDateChange: (date: string) => void
  readonly vehicle: VehicleKey
  readonly onVehicleChange: (vehicle: VehicleKey) => void
  readonly onOpenCrew: () => void
  readonly className?: string
}

export function TicketCard({
  plan,
  comparison,
  paceHours,
  crewLabel,
  origin,
  destination,
  via,
  planning,
  planError,
  customRoute,
  demoMode,
  tollCount,
  tollReminderEnabled,
  onToggleTollReminder,
  onOriginChange,
  onDestinationChange,
  onViaChange,
  onSwap,
  onPlan,
  onTollModeChange,
  onPaceChange,
  onDepartureChange,
  onHome,
  tripDate,
  onTripDateChange,
  vehicle,
  onVehicleChange,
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
          <BrandMark className="size-8" onClick={onHome} />
          <h1 className="font-headline text-headline-md text-ink-primary">RoadCast</h1>
        </div>
        <span className="font-label text-label-md tabular-nums text-ink-secondary">
          {Math.round(plan.route.distanceMiles)} mi · {formatDuration(plan.route.durationMinutes)}
        </span>
      </header>

      <RouteEditor
        origin={origin}
        destination={destination}
        planning={planning}
        planError={planError}
        onOriginChange={onOriginChange}
        onDestinationChange={onDestinationChange}
        via={via}
        onViaChange={onViaChange}
        onSwap={onSwap}
        onPlan={onPlan}
        searchEnabled={!demoMode}
        showPlanButton={!demoMode}
      />

      <div
        role="group"
        aria-label="Toll preference"
        className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas p-1"
      >
        <button
          type="button"
          onClick={() => onTollModeChange('tolls')}
          disabled={customRoute}
          aria-pressed={plan.tollMode === 'tolls'}
          className={cn(
            'flex min-h-[44px] flex-col items-start justify-center rounded-sm border-[1.5px] px-2.5 py-1.5 text-left transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green disabled:cursor-not-allowed disabled:opacity-50',
            plan.tollMode === 'tolls'
              ? 'border-highway-green bg-ticket-surface'
              : 'border-transparent bg-transparent hover:bg-ticket-surface/60',
          )}
        >
          <span className="font-label text-label-md text-ink-primary">Tolls OK</span>
          <span className="font-label text-label-sm tabular-nums text-ink-secondary">
            Fastest · {formatDuration(comparison.tolls.durationMinutes)}
          </span>
          <span className="font-label text-label-sm tabular-nums text-ink-secondary">
            {tollCount > 0 ? `${tollCount} toll ${tollCount === 1 ? 'plaza' : 'plazas'}` : 'No tolls detected'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onTollModeChange('no-tolls')}
          disabled={customRoute}
          aria-pressed={plan.tollMode === 'no-tolls'}
          className={cn(
            'flex min-h-[44px] flex-col items-start justify-center rounded-sm border-[1.5px] px-2.5 py-1.5 text-left transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green disabled:cursor-not-allowed disabled:opacity-50',
            plan.tollMode === 'no-tolls'
              ? 'border-highway-green bg-ticket-surface'
              : 'border-transparent bg-transparent hover:bg-ticket-surface/60',
          )}
        >
          <span className="flex w-full items-center justify-between gap-1.5">
            <span className="font-label text-label-md text-ink-primary">No tolls</span>
            <span className="inline-flex items-center rounded-full bg-highway-green-container px-1.5 py-0.5 font-label text-label-sm tabular-nums text-on-highway-green-container">
              Avoids {tollCount} {tollCount === 1 ? 'toll' : 'tolls'}
            </span>
          </span>
          <span className="font-label text-label-sm tabular-nums text-ink-secondary">
            Avoids tolls · {formatDuration(comparison.noTolls.durationMinutes)} (+
            {comparison.extraMinutes}m)
          </span>
        </button>
      </div>
      {customRoute && (
        <p className="mt-1.5 font-label text-label-sm text-ink-secondary">
          {tollCount > 0
            ? 'Toll comparison uses time and mileage only.'
            : 'No tolls on route.'}
        </p>
      )}

      {plan.tollMode === 'tolls' && tollCount > 0 && (
        <div className="mt-2 flex min-h-[44px] items-center justify-between gap-2 rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas px-3 py-1.5">
          <span className="font-label text-label-md text-ink-primary">
            Remind to pay tolls after trip
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={tollReminderEnabled}
            onClick={onToggleTollReminder}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm px-1 font-label text-label-md text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
          >
            <span className="tabular-nums">{tollReminderEnabled ? 'ON' : 'OFF'}</span>
            <span
              aria-hidden="true"
              className={cn(
                'relative inline-flex h-6 w-10 items-center rounded-full border-[1.5px] transition-colors duration-120',
                tollReminderEnabled
                  ? 'border-highway-green bg-highway-green'
                  : 'border-crisp-border bg-surface-container-high',
              )}
            >
              <span
                className={cn(
                  'absolute size-4 rounded-full bg-white transition-transform duration-120',
                  tollReminderEnabled ? 'translate-x-[18px]' : 'translate-x-[2px]',
                )}
              />
            </span>
          </button>
        </div>
      )}

      <div className="mt-3 flex flex-col gap-2 border-t-[1.5px] border-dashed border-crisp-border pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-label-sm text-ink-secondary">Trip date</span>
          <TripDatePicker value={tripDate} onChange={onTripDateChange} className="w-[195px]" />
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-label-sm text-ink-secondary">Departure</span>
          <DeparturePicker
            plan={plan}
            onChange={onDepartureChange}
            className="w-[195px]"
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-label-sm text-ink-secondary">Rest stops</span>
          <PacePicker
            paceHours={paceHours}
            onChange={onPaceChange}
            triggerClassName="w-[195px]"
          />
        </div>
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

      <VehiclePicker vehicle={vehicle} onChange={onVehicleChange} className="mt-2" />
    </section>
  )
}
