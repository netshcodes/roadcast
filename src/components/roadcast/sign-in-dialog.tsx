import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

interface SignInDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

export function SignInDialog({ open, onOpenChange }: SignInDialogProps) {
  const [status, setStatus] = useState<string | null>(null)

  function handleOpenChange(nextOpen: boolean): void {
    if (!nextOpen) setStatus(null)
    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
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

        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            setStatus(
              'Amplify Auth is wired in the next milestone. Continue as a guest for now.',
            )
          }}
        >
          <label className="flex flex-col gap-1 font-label text-label-md text-ink-primary">
            Email
            <Input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="h-11 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-3 text-body-md focus-visible:border-highway-green focus-visible:ring-2 focus-visible:ring-highway-green/30"
            />
          </label>
          <label className="flex flex-col gap-1 font-label text-label-md text-ink-primary">
            Password
            <Input
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="Your password"
              className="h-11 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-3 text-body-md focus-visible:border-highway-green focus-visible:ring-2 focus-visible:ring-highway-green/30"
            />
          </label>

          {status && (
            <p
              role="status"
              className="rounded-lg border-[1.5px] border-rest-marigold/30 bg-rest-marigold-container p-2.5 text-body-sm text-on-rest-marigold-container"
            >
              {status}
            </p>
          )}

          <div className="mt-1 flex flex-col gap-2">
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border-[1.5px] border-highway-green bg-highway-green px-4 font-label text-label-lg text-white transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green focus-visible:ring-offset-2"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-4 font-label text-label-md text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
            >
              Continue as guest
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
