import { ChevronDown, Clock } from 'lucide-react'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import {
  DEPARTURE_MINUTES_MAX,
  DEPARTURE_MINUTES_MIN,
  DEPARTURE_PRESETS,
  DEPARTURE_STEP_MINUTES,
  snapDepartureMinutes,
  type TripPlan,
} from '@/trip'
import { buildSliderValueText, WEATHER_TRACK_COLORS } from './helpers'

const HOUR_TICKS = ['4a', '6a', '8a', '10a', '12p', '2p', '4p'] as const

interface DeparturePickerProps {
  readonly plan: TripPlan
  readonly onChange: (minutes: number) => void
  readonly className?: string
}

function segmentWidth(segment: {
  readonly startMinutes: number
  readonly endMinutes: number
}): number {
  const span = DEPARTURE_MINUTES_MAX - DEPARTURE_MINUTES_MIN
  return ((segment.endMinutes - segment.startMinutes) / span) * 100
}

function timeInputValue(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

function minutesFromTimeInput(value: string): number | null {
  const [hours, minutes] = value.split(':').map(Number)
  if (hours === undefined || minutes === undefined) return null
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null
  return hours * 60 + minutes
}

/** Departure editing: a typed time, the weather-aware slider, and quick presets. */
export function DeparturePicker({ plan, onChange, className }: DeparturePickerProps) {
  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-signal-coral/30 bg-signal-coral-container px-3 py-1.5 font-label text-label-md tabular-nums text-on-signal-coral-container transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green',
          className,
        )}
      >
        <Clock className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">Depart {plan.departureLabel}</span>
        <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-[min(20rem,calc(100vw-2rem))] gap-2 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-3 shadow-none"
      >
        <PopoverHeader>
          <PopoverTitle className="font-title text-title-sm text-ink-primary">
            Departure time
          </PopoverTitle>
          <PopoverDescription className="font-label text-label-sm tabular-nums text-ink-secondary">
            Arrive {plan.arrivalLabel}
          </PopoverDescription>
        </PopoverHeader>

        <label className="flex items-center justify-between gap-2 rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas px-3 py-1.5 font-label text-label-md text-ink-primary">
          Depart at
          <input
            type="time"
            min={timeInputValue(DEPARTURE_MINUTES_MIN)}
            max={timeInputValue(DEPARTURE_MINUTES_MAX)}
            step={DEPARTURE_STEP_MINUTES * 60}
            value={timeInputValue(plan.departureMinutes)}
            onChange={(event) => {
              const minutes = minutesFromTimeInput(event.target.value)
              if (minutes === null) return
              onChange(
                Math.min(
                  DEPARTURE_MINUTES_MAX,
                  Math.max(DEPARTURE_MINUTES_MIN, snapDepartureMinutes(minutes)),
                ),
              )
            }}
            aria-label="Departure time"
            className="min-h-[36px] rounded-md border-[1.5px] border-crisp-border bg-ticket-surface px-2 font-label text-label-md tabular-nums text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
          />
        </label>

        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
          <span className="font-label text-label-sm tabular-nums text-ink-secondary">4 AM</span>
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-1/2 flex h-2.5 -translate-y-1/2 overflow-hidden rounded-full border border-crisp-border bg-surface-container-high"
            >
              {plan.weatherTrack.map((segment) => (
                <span
                  key={`${segment.startMinutes}-${segment.condition}`}
                  className="h-full"
                  style={{
                    width: `${segmentWidth(segment)}%`,
                    backgroundColor: WEATHER_TRACK_COLORS[segment.condition],
                  }}
                />
              ))}
            </div>
            <input
              type="range"
              min={DEPARTURE_MINUTES_MIN}
              max={DEPARTURE_MINUTES_MAX}
              step={DEPARTURE_STEP_MINUTES}
              value={plan.departureMinutes}
              onChange={(event) => onChange(Number(event.target.value))}
              aria-label="Departure time from 4:00 AM to 4:00 PM"
              aria-valuetext={buildSliderValueText(plan)}
              className="roadcast-slider relative z-10 w-full"
            />
          </div>
          <span className="font-label text-label-sm tabular-nums text-ink-secondary">4 PM</span>
        </div>

        <div aria-hidden="true" className="grid grid-cols-[auto_1fr_auto] gap-2">
          <span />
          <div className="flex items-start justify-between px-1 font-label text-[10px] font-medium tabular-nums text-ink-secondary">
            {HOUR_TICKS.map((tick) => (
              <span key={tick} className="flex flex-col items-center">
                <span className="mb-0.5 h-1 w-[1.5px] bg-crisp-border" />
                {tick}
              </span>
            ))}
          </div>
          <span />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {DEPARTURE_PRESETS.map((preset) => {
            const active = plan.departureMinutes === preset.minutes
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChange(preset.minutes)}
                aria-pressed={active}
                className={cn(
                  'inline-flex min-h-[44px] items-center rounded-sm border-[1.5px] px-3 font-label text-label-md tabular-nums transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green',
                  active
                    ? 'border-highway-green bg-highway-green-container text-on-highway-green-container'
                    : 'border-crisp-border bg-ticket-surface text-ink-primary hover:bg-atlas-canvas',
                )}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
