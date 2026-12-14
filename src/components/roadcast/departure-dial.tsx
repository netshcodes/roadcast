import { cn } from '@/lib/utils'
import {
  DEPARTURE_MINUTES_MAX,
  DEPARTURE_MINUTES_MIN,
  DEPARTURE_PRESETS,
  DEPARTURE_STEP_MINUTES,
  type TripPlan,
} from '@/trip'
import { buildSliderValueText, WEATHER_TRACK_COLORS } from './helpers'

const HOUR_TICKS = ['4a', '6a', '8a', '10a', '12p', '2p', '4p'] as const

interface DepartureDialProps {
  readonly plan: TripPlan
  readonly onChange: (minutes: number) => void
  readonly className?: string
}

function segmentWidth(segment: { readonly startMinutes: number; readonly endMinutes: number }): number {
  const span = DEPARTURE_MINUTES_MAX - DEPARTURE_MINUTES_MIN
  return ((segment.endMinutes - segment.startMinutes) / span) * 100
}

export function DepartureDial({ plan, onChange, className }: DepartureDialProps) {
  return (
    <section
      aria-label="Departure time"
      className={cn(
        'rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-4 py-3',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-title text-title-md tabular-nums text-ink-primary">
          Depart {plan.departureLabel}{' '}
          <span aria-hidden="true" className="text-ink-secondary">
            →
          </span>{' '}
          Arrive {plan.arrivalLabel}
        </p>
      </div>

      <div className="mt-2 grid grid-cols-[auto_1fr_auto] items-center gap-2">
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

      <div aria-hidden="true" className="mt-0.5 grid grid-cols-[auto_1fr_auto] gap-2">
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

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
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
    </section>
  )
}
