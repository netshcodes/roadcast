import { CircleDot, Coffee, Flag, MapPin } from 'lucide-react'
import { matchedStopAmenities, type StopAmenities } from '@/crew'
import { cn } from '@/lib/utils'
import {
  formatDuration,
  STOP_AMENITY_LABELS,
  WEATHER_CONDITION_LABELS,
  type StopKind,
  type TripStop,
} from '@/trip'
import { SERVICE_ICONS } from './helpers'
import { WeatherIcon } from './weather-icon'

const STOP_ICONS = {
  origin: CircleDot,
  via: MapPin,
  rest: Coffee,
  destination: Flag,
} satisfies Record<StopKind, typeof Flag>

interface TimelineProps {
  readonly stops: readonly TripStop[]
  readonly selectedStopId: string | null
  readonly onSelectStop: (stopId: string) => void
  readonly prioritizedAmenities?: StopAmenities
  readonly className?: string
}

function legMinutes(args: { readonly stops: readonly TripStop[]; readonly index: number }): number {
  const stop = args.stops[args.index]
  const previous = args.stops[args.index - 1]
  if (!stop || !previous) return 0
  return stop.driveMinutesFromStart - previous.driveMinutesFromStart
}

export function Timeline({
  stops,
  selectedStopId,
  onSelectStop,
  prioritizedAmenities,
  className,
}: TimelineProps) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {stops.map((stop, index) => {
        const selected = stop.id === selectedStopId
        const wet = stop.weather.condition === 'rain' || stop.weather.condition === 'storm'
        const isLast = index === stops.length - 1
        const StopIcon = STOP_ICONS[stop.kind]
        const nearby = stop.nearbyRestStops[0]
        const leg = legMinutes({ stops, index })
        const crewMatches = (() => {
          if (!nearby || !prioritizedAmenities) return []
          const matches = matchedStopAmenities({
            available: nearby.amenities,
            amenities: prioritizedAmenities,
          })
          const ordered = prioritizedAmenities.evCharging
            ? [...matches].sort((a, b) => Number(b === 'ev') - Number(a === 'ev'))
            : matches
          return ordered.slice(0, 2)
        })()
        return (
          <button
            key={stop.id}
            type="button"
            onClick={() => onSelectStop(stop.id)}
            aria-pressed={selected}
            className={cn(
              'flex w-full items-stretch gap-3 rounded-lg border-[1.5px] p-2.5 text-left transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green',
              selected
                ? 'border-highway-green/40 bg-highway-green-container/70'
                : 'border-transparent bg-ticket-surface hover:bg-atlas-canvas',
            )}
          >
            <span className="flex shrink-0 flex-col items-center pt-0.5">
              <span
                className={cn(
                  'flex size-6 items-center justify-center rounded-full',
                  wet
                    ? 'bg-storm-crimson text-white'
                    : stop.kind === 'rest'
                      ? 'bg-rest-marigold text-white'
                      : stop.kind === 'via'
                        ? 'bg-signal-coral text-white'
                        : 'bg-highway-green text-white',
                )}
              >
                <StopIcon className="size-3.5" aria-hidden="true" />
              </span>
              {!isLast && (
                <span className="my-1 w-0 flex-1 border-l-[1.5px] border-dashed border-crisp-border" />
              )}
            </span>

            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="truncate font-title text-title-sm text-ink-primary">
                  {stop.name}
                  {stop.state ? `, ${stop.state}` : ''}
                </span>
                <span className="shrink-0 font-label text-label-md tabular-nums text-ink-primary">
                  {stop.kind === 'origin' ? '' : `ETA ${stop.localEtaLabel}`}
                </span>
              </span>

              <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-label text-label-md tabular-nums',
                    wet
                      ? 'bg-storm-crimson text-white'
                      : 'bg-surface-container text-ink-primary',
                  )}
                >
                  <WeatherIcon
                    condition={stop.weather.condition}
                    className={cn('size-3.5', wet ? 'text-white' : 'text-highway-green')}
                  />
                  {stop.weather.tempF}°F {WEATHER_CONDITION_LABELS[stop.weather.condition]}
                </span>

                {nearby && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rest-marigold-container px-2 py-0.5 font-label text-label-md text-on-rest-marigold-container">
                    {nearby.services.slice(0, 1).map((service) => {
                      const ServiceIcon = SERVICE_ICONS[service]
                      return (
                        <ServiceIcon key={service} className="size-3.5" aria-hidden="true" />
                      )
                    })}
                    {nearby.name}
                  </span>
                )}

                {crewMatches.map((amenity) => (
                  <span
                    key={amenity}
                    className="inline-flex items-center rounded-full bg-highway-green-container px-2 py-0.5 font-label text-label-sm text-on-highway-green-container"
                  >
                    {STOP_AMENITY_LABELS[amenity]}
                  </span>
                ))}

                {stop.kind !== 'origin' && (
                  <span className="ml-auto font-label text-label-sm tabular-nums text-ink-secondary">
                    {formatDuration(leg)} drive
                  </span>
                )}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
