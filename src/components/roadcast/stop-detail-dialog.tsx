import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import type { TripStop } from '@/trip'
import { StopDetailCard } from './stop-detail-card'

interface StopDetailDialogProps {
  readonly stop: TripStop | null
  readonly departureMinutes: number
  readonly onClose: () => void
}

/** Stop details open over the map instead of taking space from the route list. */
export function StopDetailDialog({
  stop,
  departureMinutes,
  onClose,
}: StopDetailDialogProps) {
  return (
    <Dialog
      open={stop !== null}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="max-h-[88dvh] overflow-y-auto border-[1.5px] border-crisp-border bg-ticket-surface p-0 sm:max-w-lg"
      >
        {stop && (
          <>
            <DialogTitle className="sr-only">Stop detail for {stop.name}</DialogTitle>
            <StopDetailCard
              stop={stop}
              departureMinutes={departureMinutes}
              onClose={onClose}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
