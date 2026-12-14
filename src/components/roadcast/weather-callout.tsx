import { CloudRain, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  WEATHER_CONDITION_LABELS,
  type TripStop,
  type WeatherCallout as WeatherCalloutData,
} from '@/trip'
import { WeatherIcon } from './weather-icon'

interface WeatherCalloutProps {
  readonly callout: WeatherCalloutData | null
  readonly wetStop: TripStop | null
  readonly onShift: (minutes: number) => void
  readonly className?: string
}

export function WeatherCallout({
  callout,
  wetStop,
  onShift,
  className,
}: WeatherCalloutProps) {
  if (!callout) {
    if (wetStop) {
      return (
        <article
          aria-live="polite"
          className={cn(
            'rounded-lg border-[1.5px] border-storm-crimson/30 bg-storm-crimson-container p-3.5',
            className,
          )}
        >
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 shrink-0 text-storm-crimson">
              <WeatherIcon condition={wetStop.weather.condition} className="size-4.5" />
            </span>
            <p className="font-title text-title-sm text-on-storm-crimson-container">
              {WEATHER_CONDITION_LABELS[wetStop.weather.condition]} near {wetStop.name} around{' '}
              {wetStop.localEtaLabel}. No earlier departure within the hour avoids it.
            </p>
          </div>
        </article>
      )
    }
    return (
      <article
        aria-live="polite"
        className={cn(
          'rounded-lg border-[1.5px] border-highway-green/30 bg-highway-green-container p-3.5',
          className,
        )}
      >
        <div className="flex items-start gap-2.5">
          <Sun className="mt-0.5 size-4.5 shrink-0 text-highway-green" aria-hidden="true" />
          <p className="font-title text-title-sm text-on-highway-green-container">
            Clear skies across every stop on your route
          </p>
        </div>
      </article>
    )
  }

  return (
    <article
      aria-live="polite"
      className={cn(
        'rounded-lg border-[1.5px] border-storm-crimson/30 bg-storm-crimson-container p-3.5',
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <CloudRain className="mt-0.5 size-4.5 shrink-0 text-storm-crimson" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-title text-title-sm text-on-storm-crimson-container">
            {callout.message}
          </p>
          <button
            type="button"
            onClick={() => onShift(callout.suggestedDepartureMinutes)}
            className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-lg border-[1.5px] border-storm-crimson/40 bg-ticket-surface px-4 py-1.5 font-label text-label-md text-storm-crimson transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
          >
            {callout.actionLabel}
          </button>
        </div>
      </div>
    </article>
  )
}
