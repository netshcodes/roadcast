import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { RouteEditor, type RouteEditorProps } from './route-editor'

interface RouteDialogProps extends RouteEditorProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

export function RouteDialog({ open, onOpenChange, ...editor }: RouteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-[1.5px] border-crisp-border bg-ticket-surface p-5 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-headline text-headline-md text-ink-primary">
            Edit route
          </DialogTitle>
          <DialogDescription className="text-body-sm text-ink-secondary">
            Search for a start and destination, then plan the trip.
          </DialogDescription>
        </DialogHeader>
        <RouteEditor {...editor} />
      </DialogContent>
    </Dialog>
  )
}
