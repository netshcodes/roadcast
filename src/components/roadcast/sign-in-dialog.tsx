import type { AuthUser } from '@/backend'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AuthForm } from './auth-form'

interface SignInDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly onAuthenticated: (user: AuthUser) => void
}

export function SignInDialog({ open, onOpenChange, onAuthenticated }: SignInDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-[1.5px] border-crisp-border bg-ticket-surface p-5 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-headline text-headline-md text-ink-primary">
            Sign in to RoadCast
          </DialogTitle>
          <DialogDescription className="text-body-sm text-ink-secondary">
            Save trips and share links across devices. The planner keeps working without an
            account.
          </DialogDescription>
        </DialogHeader>

        <AuthForm
          onAuthenticated={(user) => {
            onAuthenticated(user)
            onOpenChange(false)
          }}
        />

        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-4 font-label text-label-md text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
        >
          Continue as guest
        </button>
      </DialogContent>
    </Dialog>
  )
}
