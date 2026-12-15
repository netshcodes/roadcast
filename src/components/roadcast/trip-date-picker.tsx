import { CalendarDays, Info } from 'lucide-react'
import { FORECAST_HORIZON_DAYS } from '@/planner'
import { cn } from '@/lib/utils'
import { shiftIsoDate, todayIsoDate } from '@/travel'

interface TripDatePickerProps {
  readonly value: string
  readonly onChange: (value: string) => void
  readonly className?: string
}

/** Today by default; yesterday and earlier are disabled, and so is anything past 30 days. */
export function TripDatePicker({ value, onChange, className }: TripDatePickerProps) {
  const today = todayIsoDate()
  const maxDate = shiftIsoDate({ isoDate: today, days: 30 })
  const horizonEnd = shiftIsoDate({ isoDate: today, days: FORECAST_HORIZON_DAYS - 1 })
  const beyondHorizon = value > horizonEnd
  return (
    <label
      className={cn(
        'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas px-2.5 font-label text-label-md text-ink-primary focus-within:ring-2 focus-within:ring-highway-green',
        className,
      )}
    >
      <CalendarDays className="size-3.5 shrink-0 text-highway-green" aria-hidden="true" />
      <span className="sr-only">Trip date</span>
      <input
        type="date"
        value={value}
        min={today}
        max={maxDate}
        onChange={(event) => {
          const next = event.target.value
          if (next) onChange(next)
        }}
        aria-label="Trip date"
        className="roadcast-date-input min-w-0 bg-transparent font-label text-label-md tabular-nums text-ink-primary focus-visible:outline-none"
      />
      {beyondHorizon && (
        <span
          className="inline-flex shrink-0 items-center"
          title="Weather data may change for this date."
        >
          <Info className="size-3.5 text-rest-marigold" aria-hidden="true" />
          <span className="sr-only">Weather data may change for this date.</span>
        </span>
      )}
    </label>
  )
}
