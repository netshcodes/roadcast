import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  findNearestAnchor,
  formatClockTime,
  formatDuration,
  STOP_AMENITY_LABELS,
  weatherAt,
  type TripStop,
} from '@/trip'
import { SERVICE_ICONS, SERVICE_LABELS } from './helpers'
import { WeatherIcon } from './weather-icon'

const FORECAST_HOURS = [0, 1, 2, 3] as const

interface StopDetailCardProps {
  readonly stop: TripStop | null
  readonly departureMinutes: number
  readonly onClose: () => void
  readonly className?: string
}

export function StopDetailCard({
  stop,
  departureMinutes,
  onClose,
  className,
}: StopDetailCardProps) {
  if (!stop) return null
  const anchor = findNearestAnchor(stop.atMile)
  const forecast = FORECAST_HOURS.map((offset) => {
    const etaMinutes = stop.etaMinutes + offset * 60
    return {
      offset,
      etaMinutes,
      weather: weatherAt({ anchor, etaMinutes, departureMinutes }),
    }
  })

  return (
    <article
      aria-label={`Stop detail for ${stop.name}`}
      className={cn(
        'flex max-h-[min(70vh,32rem)] w-full flex-col overflow-hidden rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface',
        className,
      )}
    >
      <header className="flex items-start justify-between gap-2 border-b-[1.5px] border-dashed border-crisp-border p-3.5">
        <div className="min-w-0">
          <p className="text-label-sm font-label text-ink-secondary">
            {stop.kind === 'origin'
              ? 'Origin'
              : stop.kind === 'via'
                ? 'Planned stop'
                : stop.kind === 'destination'
                  ? 'Destination'
                  : 'Rest stop'}
          </p>
          <h2 className="truncate font-headline text-title-lg text-ink-primary">
            {stop.name}
            {stop.state ? `, ${stop.state}` : ''}
          </h2>
          <p className="mt-0.5 font-label text-label-md tabular-nums text-ink-secondary">
            ETA {stop.localEtaLabel} · {formatDuration(stop.driveMinutesFromStart)} from start
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close stop detail"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-secondary transition-colors duration-120 hover:bg-atlas-canvas hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </header>

      <div className="rc-scroll flex-1 overflow-y-auto p-3.5">
        <h3 className="font-title text-title-sm text-ink-primary">Hourly forecast</h3>
        <ul className="mt-2 flex flex-col gap-1">
          {forecast.map((entry) => (
            <li
              key={entry.offset}
              className={cn(
                'flex items-center justify-between gap-2 rounded-lg px-2.5 py-2',
                entry.offset === 0 ? 'bg-atlas-canvas' : '',
              )}
            >
              <span className="flex items-center gap-2 font-label text-label-md tabular-nums text-ink-primary">
                <WeatherIcon
                  condition={entry.weather.condition}
                  className="size-4 text-highway-green"
                />
                {formatClockTime({ minutes: entry.etaMinutes, timeZone: anchor.timeZone })}
                <span className="text-ink-secondary">
                  {entry.offset === 0 ? 'now' : `+${entry.offset}h`}
                </span>
              </span>
              <span className="font-label text-label-md tabular-nums text-ink-primary">
                {entry.weather.tempF}°F · {entry.weather.precipitationChance}% rain
              </span>
            </li>
          ))}
        </ul>

        <h3 className="mt-4 font-title text-title-sm text-ink-primary">Nearby rest stops</h3>
        {stop.nearbyRestStops.length === 0 ? (
          <p className="mt-1.5 text-body-sm text-ink-secondary">
            No services within 40 miles of this stop.
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1.5">
            {stop.nearbyRestStops.map((restStop) => (
              <li
                key={restStop.id}
                className="rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-title-sm text-ink-primary">
                    {restStop.name}
                  </span>
                  <span className="font-label text-label-sm tabular-nums text-ink-secondary">
                    mile {restStop.atMile}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {restStop.services.map((service) => {
                    const ServiceIcon = SERVICE_ICONS[service]
                    return (
                      <span
                        key={service}
                        className="inline-flex items-center gap-1 rounded-full bg-rest-marigold-container px-2 py-0.5 font-label text-label-sm text-on-rest-marigold-container"
                      >
                        <ServiceIcon className="size-3" aria-hidden="true" />
                        {SERVICE_LABELS[service]}
                      </span>
                    )
                  })}
                  {restStop.amenities
                    .filter(
                      (amenity) =>
                        amenity === 'changing_table' ||
                        amenity === 'pet_area' ||
                        amenity === 'playground' ||
                        amenity === 'picnic',
                    )
                    .map((amenity) => (
                      <span
                        key={amenity}
                        className="inline-flex items-center rounded-full bg-highway-green-container px-2 py-0.5 font-label text-label-sm text-on-highway-green-container"
                      >
                        {STOP_AMENITY_LABELS[amenity]}
                      </span>
                    ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  )
}
