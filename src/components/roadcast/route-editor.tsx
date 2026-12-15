import { useState } from 'react'
import { ArrowUpDown, LoaderCircle, MapPin, Route, Search, X } from 'lucide-react'
import { searchPlaces, type PlaceSuggestion } from '@/places'
import { cn } from '@/lib/utils'

interface LocationFieldProps {
  readonly id: string
  readonly label: string
  readonly value: PlaceSuggestion | null
  readonly marker: 'origin' | 'via' | 'destination'
  readonly placeholder?: string
  readonly disabled?: boolean
  readonly onChange: (place: PlaceSuggestion) => void
}

function LocationField({
  id,
  label,
  value,
  marker,
  placeholder,
  disabled,
  onChange,
}: LocationFieldProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<readonly PlaceSuggestion[]>([])
  const [open, setOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [highlight, setHighlight] = useState(0)
  const displayValue = draft ?? value?.shortLabel ?? ''

  async function handleSearch(): Promise<void> {
    const query = displayValue.trim()
    if (query.length < 2) return
    setSearching(true)
    setError(null)
    const result = await searchPlaces({ query })
    setSearching(false)
    setSuggestions(result.suggestions)
    setError(result.error)
    setHighlight(0)
    setOpen(true)
  }

  function handleSelect(place: PlaceSuggestion): void {
    onChange(place)
    setDraft(null)
    setSuggestions([])
    setOpen(false)
    setError(null)
  }

  const activeSuggestion = open ? suggestions[highlight] : undefined

  return (
    <div className="relative flex items-center gap-2.5 px-1">
      {marker === 'origin' ? (
        <span className="size-2.5 shrink-0 rounded-full bg-highway-green" aria-hidden="true" />
      ) : marker === 'via' ? (
        <span
          className="size-2.5 shrink-0 rounded-full border-[1.5px] border-rest-marigold bg-rest-marigold-container"
          aria-hidden="true"
        />
      ) : (
        <MapPin className="size-4 shrink-0 text-signal-coral" aria-hidden="true" />
      )}
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        aria-autocomplete="list"
        aria-activedescendant={
          activeSuggestion ? `${id}-option-${highlight}` : undefined
        }
        autoComplete="off"
        disabled={disabled}
        placeholder={placeholder}
        value={displayValue}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            if (activeSuggestion) handleSelect(activeSuggestion)
            else void handleSearch()
          }
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setOpen(true)
            setHighlight((current) => Math.min(current + 1, suggestions.length - 1))
          }
          if (event.key === 'ArrowUp') {
            event.preventDefault()
            setHighlight((current) => Math.max(current - 1, 0))
          }
          if (event.key === 'Escape') {
            setOpen(false)
            setDraft(null)
          }
        }}
        className="w-full min-w-0 border-0 bg-transparent p-1 font-title text-title-sm text-ink-primary placeholder:text-ink-secondary/60 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      />
      <button
        type="button"
        onClick={() => void handleSearch()}
        disabled={disabled}
        aria-label={`Search ${label.toLowerCase()}`}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm text-ink-secondary transition-colors duration-120 hover:bg-atlas-canvas hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green disabled:cursor-not-allowed disabled:opacity-50"
      >
        {searching ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Search className="size-4" aria-hidden="true" />
        )}
      </button>

      {open && (suggestions.length > 0 || error) && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          aria-label={`${label} suggestions`}
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-1"
        >
          {error && (
            <li className="px-2 py-1.5 font-label text-label-sm text-storm-crimson">
              {error}
            </li>
          )}
          {suggestions.map((place, index) => (
            <li
              key={place.id}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={index === highlight}
              onMouseEnter={() => setHighlight(index)}
              onMouseDown={(event) => {
                event.preventDefault()
                handleSelect(place)
              }}
              className={cn(
                'cursor-pointer rounded-sm px-2 py-1.5 text-left',
                index === highlight ? 'bg-highway-green-container' : 'hover:bg-atlas-canvas',
              )}
            >
              <span className="block truncate font-title text-title-sm text-ink-primary">
                {place.shortLabel}
              </span>
              <span className="block truncate font-label text-label-sm text-ink-secondary">
                {place.label}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export interface RouteEditorProps {
  readonly origin: PlaceSuggestion
  readonly destination: PlaceSuggestion
  readonly via?: PlaceSuggestion | null
  readonly planning: boolean
  readonly planError: string | null
  readonly onOriginChange: (place: PlaceSuggestion) => void
  readonly onDestinationChange: (place: PlaceSuggestion) => void
  readonly onViaChange?: (place: PlaceSuggestion | null) => void
  readonly onSwap: () => void
  readonly onPlan: () => void
  readonly planLabel?: string
  readonly searchEnabled?: boolean
  readonly showPlanButton?: boolean
  readonly className?: string
}

export function RouteEditor({
  origin,
  destination,
  via,
  planning,
  planError,
  onOriginChange,
  onDestinationChange,
  onViaChange,
  onSwap,
  onPlan,
  planLabel = 'Plan trip',
  searchEnabled = true,
  showPlanButton = true,
  className,
}: RouteEditorProps) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-md border-[1.5px] border-crisp-border bg-atlas-canvas p-2.5">
        <div className="flex min-w-0 flex-col gap-1.5">
          <LocationField
            id="route-origin"
            label="Origin city"
            value={origin}
            marker="origin"
            disabled={!searchEnabled}
            onChange={onOriginChange}
          />
          {onViaChange && searchEnabled && (
            <>
              <div className="ml-5 border-t-[1.5px] border-dashed border-crisp-border" />
              <div className="flex items-center gap-1.5">
                <div className="min-w-0 flex-1">
                  <LocationField
                    id="route-via"
                    label="Stop city"
                    value={via ?? null}
                    marker="via"
                    placeholder="Add a stop"
                    disabled={!searchEnabled}
                    onChange={onViaChange}
                  />
                </div>
                {via && (
                  <button
                    type="button"
                    onClick={() => onViaChange(null)}
                    aria-label="Remove stop"
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm text-ink-secondary transition-colors duration-120 hover:bg-atlas-canvas hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </>
          )}
          <div className="ml-5 border-t-[1.5px] border-dashed border-crisp-border" />
          <LocationField
            id="route-destination"
            label="Destination city"
            value={destination}
            marker="destination"
            disabled={!searchEnabled}
            onChange={onDestinationChange}
          />
        </div>
        <button
          type="button"
          onClick={onSwap}
          disabled={!searchEnabled}
          aria-label="Swap origin and destination"
          className="inline-flex size-11 items-center justify-center rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface text-ink-primary transition-colors duration-120 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ArrowUpDown className="size-4" aria-hidden="true" />
        </button>
      </div>

      {!searchEnabled && (
        <p className="rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas p-2.5 text-body-sm text-ink-secondary">
          Demo mode uses a preset route. Sign in to search your own origin and destination.
        </p>
      )}

      {showPlanButton && (
        <button
          type="button"
          onClick={onPlan}
          disabled={planning}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border-[1.5px] border-highway-green bg-highway-green px-4 font-label text-label-lg text-white transition-opacity duration-120 hover:opacity-90 disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green focus-visible:ring-offset-2"
        >
          {planning ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Route className="size-4" aria-hidden="true" />
          )}
          {planning ? 'Planning trip…' : planLabel}
        </button>
      )}

      {planError && (
        <p
          role="status"
          className="rounded-lg border-[1.5px] border-storm-crimson/30 bg-storm-crimson-container p-2.5 text-body-sm text-on-storm-crimson-container"
        >
          {planError}
        </p>
      )}
    </div>
  )
}
