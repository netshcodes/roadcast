import { Fuel, Zap } from 'lucide-react'
import { VEHICLE_OPTIONS, type VehicleKey } from '@/crew'
import { cn } from '@/lib/utils'

const VEHICLE_ICONS = {
  gas: Fuel,
  ev: Zap,
} satisfies Record<VehicleKey, typeof Fuel>

interface VehiclePickerProps {
  readonly vehicle: VehicleKey
  readonly onChange: (vehicle: VehicleKey) => void
  readonly className?: string
}

/** Gas or EV, shown outside the crew panel because it is about the car, not the people. */
export function VehiclePicker({ vehicle, onChange, className }: VehiclePickerProps) {
  return (
    <div
      role="group"
      aria-label="Vehicle"
      className={cn('grid grid-cols-2 gap-1.5', className)}
    >
      {VEHICLE_OPTIONS.map((option) => {
        const Icon = VEHICLE_ICONS[option.key]
        const active = vehicle === option.key
        return (
          <button
            key={option.key}
            type="button"
            onClick={() => onChange(option.key)}
            aria-pressed={active}
            className={cn(
              'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border-[1.5px] px-2.5 font-label text-label-md transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green',
              active
                ? 'border-highway-green bg-highway-green-container text-on-highway-green-container'
                : 'border-crisp-border bg-atlas-canvas text-ink-primary hover:bg-surface-container',
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
