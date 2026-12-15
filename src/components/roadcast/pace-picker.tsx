import { useState } from 'react'
import { Check, ChevronDown, Coffee } from 'lucide-react'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { REST_PACE_OPTIONS, type RestPaceHours } from '@/trip'

const PACE_LABELS = {
  2: '2 hrs',
  2.5: '2.5 hrs',
  3: '3 hrs',
} satisfies Record<RestPaceHours, string>

interface PacePickerProps {
  readonly paceHours: RestPaceHours
  readonly onChange: (hours: RestPaceHours) => void
  readonly label?: string
  readonly triggerClassName?: string
  readonly className?: string
}

export function PacePicker({
  paceHours,
  onChange,
  label = 'Stop every',
  triggerClassName,
  className,
}: PacePickerProps) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          'inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border-[1.5px] border-rest-marigold/30 bg-rest-marigold-container px-3 py-1.5 font-label text-label-md tabular-nums text-on-rest-marigold-container transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green',
          triggerClassName,
        )}
      >
        <Coffee className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">
          {label} {PACE_LABELS[paceHours]}
        </span>
        <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className={cn(
          'w-64 gap-2 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-2.5 shadow-none',
          className,
        )}
      >
        <PopoverHeader>
          <PopoverTitle className="font-title text-title-sm text-ink-primary">
            Rest stop interval
          </PopoverTitle>
          <PopoverDescription className="font-label text-label-sm text-ink-secondary">
            Stops are matched near each interval.
          </PopoverDescription>
        </PopoverHeader>
        <div role="group" aria-label="Rest stop interval" className="flex flex-col gap-1">
          {REST_PACE_OPTIONS.map((option) => {
            const active = option === paceHours
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  onChange(option)
                  setOpen(false)
                }}
                aria-pressed={active}
                className={cn(
                  'inline-flex min-h-[44px] items-center justify-between gap-2 rounded-lg border-[1.5px] px-3 font-label text-label-md tabular-nums transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green',
                  active
                    ? 'border-highway-green bg-highway-green-container text-on-highway-green-container'
                    : 'border-crisp-border bg-ticket-surface text-ink-primary hover:bg-atlas-canvas',
                )}
              >
                Stop every {PACE_LABELS[option]}
                {active && <Check className="size-4" aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
