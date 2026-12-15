import { useState } from 'react'
import {
  Bookmark,
  ChevronDown,
  Route,
  SlidersHorizontal,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react'
import type { VehicleKey } from '@/crew'
import { cn } from '@/lib/utils'
import { formatTripDate } from '@/travel'
import { DeparturePicker } from './departure-picker'
import { PacePicker } from './pace-picker'
import { TripDatePicker } from './trip-date-picker'
import { VehiclePicker } from './vehicle-picker'
import {
  formatDuration,
  type RestPaceHours,
  type TollComparison,
  type TollMode,
  type TripPlan,
} from '@/trip'

interface MobileHeaderProps {
  readonly plan: TripPlan
  readonly paceHours: RestPaceHours
  readonly comparison: TollComparison
  readonly saved: boolean
  readonly crewLabel: string
  readonly routeLabel: string
  readonly tollComparisonEnabled: boolean
  readonly onEditRoute: () => void
  readonly onTollModeChange: (mode: TollMode) => void
  readonly onPaceChange: (hours: RestPaceHours) => void
  readonly onDepartureChange: (minutes: number) => void
  readonly tripDate: string
  readonly onTripDateChange: (date: string) => void
  readonly vehicle: VehicleKey
  readonly onVehicleChange: (vehicle: VehicleKey) => void
  readonly onSave: () => void
  readonly onOpenAccount: () => void
  readonly onOpenCrew: () => void
  readonly onExitDemo?: () => void
}

export function MobileHeader({
  plan,
  paceHours,
  comparison,
  saved,
  crewLabel,
  routeLabel,
  tollComparisonEnabled,
  onEditRoute,
  onTollModeChange,
  onPaceChange,
  onDepartureChange,
  tripDate,
  onTripDateChange,
  vehicle,
  onVehicleChange,
  onSave,
  onOpenAccount,
  onOpenCrew,
  onExitDemo,
}: MobileHeaderProps) {
  const [optionsOpen, setOptionsOpen] = useState(false)

  return (
    <header className="pointer-events-none relative z-20 px-3 pt-3 lg:hidden">
      <div className="pointer-events-auto rounded-md border-[1.5px] border-crisp-border bg-ticket-surface p-2.5">
        <div className="mb-2 flex items-center justify-between gap-2 border-b-[1.5px] border-dashed border-crisp-border pb-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-highway-green text-white">
              <Route className="size-4" aria-hidden="true" />
            </span>
            <button
              type="button"
              onClick={onEditRoute}
              className="truncate rounded-sm text-left font-title text-title-sm text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
            >
              {routeLabel}
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label="Account and saved trips"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-sm border-[1.5px] border-highway-green/30 bg-highway-green-container font-title text-label-md text-on-highway-green-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
          >
            <UserRound className="size-4" aria-hidden="true" />
          </button>
          {onExitDemo && (
            <button
              type="button"
              onClick={onExitDemo}
              aria-label="Exit demo and return to welcome"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-sm border-[1.5px] border-crisp-border bg-atlas-canvas text-ink-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div role="toolbar" aria-label="Route options" className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onTollModeChange('no-tolls')}
            disabled={!tollComparisonEnabled}
            aria-pressed={plan.tollMode === 'no-tolls'}
            className={cn(
              'inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-sm border-[1.5px] px-2.5 font-label text-label-md tabular-nums transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green disabled:cursor-not-allowed disabled:opacity-50',
              plan.tollMode === 'no-tolls'
                ? 'border-highway-green bg-highway-green-container text-on-highway-green-container'
                : 'border-crisp-border bg-atlas-canvas text-ink-primary',
            )}
          >
            <span className="size-2 rounded-full bg-highway-green" aria-hidden="true" />
            No tolls · {formatDuration(comparison.noTolls.durationMinutes)}
          </button>

          <button
            type="button"
            onClick={() => onTollModeChange('tolls')}
            disabled={!tollComparisonEnabled}
            aria-pressed={plan.tollMode === 'tolls'}
            className={cn(
              'inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-sm border-[1.5px] px-2.5 font-label text-label-md tabular-nums transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green disabled:cursor-not-allowed disabled:opacity-50',
              plan.tollMode === 'tolls'
                ? 'border-highway-green bg-highway-green-container text-on-highway-green-container'
                : 'border-crisp-border bg-atlas-canvas text-ink-primary',
            )}
          >
            Tolls · {formatDuration(comparison.tolls.durationMinutes)}
          </button>

          <button
            type="button"
            onClick={onSave}
            aria-pressed={saved}
            className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-sm border-[1.5px] border-crisp-border bg-atlas-canvas px-2.5 font-label text-label-md text-ink-primary transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
          >
            <Bookmark
              className={cn('size-4 text-highway-green', saved ? 'fill-current' : '')}
              aria-hidden="true"
            />
            {saved ? 'Saved' : 'Save'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setOptionsOpen((open) => !open)}
          aria-expanded={optionsOpen}
          className="mt-1.5 flex min-h-[44px] w-full items-center justify-between gap-2 rounded-sm border-[1.5px] border-crisp-border bg-atlas-canvas px-2.5 font-label text-label-md text-ink-primary transition-colors duration-120 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <SlidersHorizontal className="size-4 shrink-0 text-highway-green" aria-hidden="true" />
            <span className="shrink-0">Trip options</span>
            <span className="truncate text-label-sm text-ink-secondary">
              {formatTripDate(tripDate)} · {plan.departureLabel} · every {paceHours} hrs
            </span>
          </span>
          <ChevronDown
            className={cn(
              'size-4 shrink-0 transition-transform duration-120',
              optionsOpen && 'rotate-180',
            )}
            aria-hidden="true"
          />
        </button>

        {optionsOpen && (
          <div className="mt-1.5 flex flex-col gap-1.5">
            <PacePicker
              paceHours={paceHours}
              onChange={onPaceChange}
              label="Stops:"
              triggerClassName="w-full justify-center rounded-sm border-crisp-border bg-atlas-canvas text-label-md text-ink-primary"
            />
            <TripDatePicker
              value={tripDate}
              onChange={onTripDateChange}
              className="w-full justify-center"
            />
            <DeparturePicker
              plan={plan}
              onChange={onDepartureChange}
              className="w-full justify-center"
            />
            <VehiclePicker vehicle={vehicle} onChange={onVehicleChange} />
            <button
              type="button"
              onClick={onOpenCrew}
              aria-haspopup="dialog"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-sm border-[1.5px] border-crisp-border bg-atlas-canvas px-2.5 font-label text-label-md text-ink-primary transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
            >
              <UsersRound className="size-4 text-highway-green" aria-hidden="true" />
              Crew: {crewLabel}
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
