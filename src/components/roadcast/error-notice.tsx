import { AlertTriangle, X } from 'lucide-react'

interface ErrorNoticeProps {
  readonly message: string
  readonly onDismiss: () => void
}

/** One dismissible banner for failures that have no inline home. */
export function ErrorNotice({ message, onDismiss }: ErrorNoticeProps) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed inset-x-3 top-3 z-50 mx-auto flex max-w-lg items-start gap-2.5 rounded-lg border-[1.5px] border-storm-crimson bg-storm-crimson-container p-3 text-on-storm-crimson-container lg:inset-x-auto lg:left-1/2 lg:-translate-x-1/2"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1 font-label text-label-md">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss error"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-sm transition-colors duration-120 hover:bg-ticket-surface/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}
