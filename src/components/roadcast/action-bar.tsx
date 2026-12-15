import { Bookmark, LocateFixed, Share2, UserRound, UsersRound, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ActionBarProps {
  readonly saved: boolean
  readonly shareLabel: string
  readonly accountLabel: string
  readonly crewLabel: string
  readonly crewActive: boolean
  readonly crewOpen: boolean
  readonly onShare: () => void
  readonly onSave: () => void
  readonly onOpenAccount: () => void
  readonly onOpenCrew: () => void
  readonly onExitDemo?: () => void
  readonly className?: string
}

export function ActionBar({
  saved,
  shareLabel,
  accountLabel,
  crewLabel,
  crewActive,
  crewOpen,
  onShare,
  onSave,
  onOpenAccount,
  onOpenCrew,
  onExitDemo,
  className,
}: ActionBarProps) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <button
        type="button"
        onClick={onOpenCrew}
        aria-expanded={crewOpen}
        aria-haspopup="dialog"
        className={cn(
          'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border-[1.5px] px-4 py-2 font-label text-label-lg transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green focus-visible:ring-offset-2',
          crewActive || crewOpen
            ? 'border-highway-green bg-highway-green-container text-on-highway-green-container'
            : 'border-crisp-border bg-ticket-surface text-ink-primary hover:bg-atlas-canvas',
        )}
      >
        <UsersRound className="size-4 text-highway-green" aria-hidden="true" />
        Crew: {crewLabel}
      </button>

      <button
        type="button"
        onClick={onShare}
        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-4 py-2 font-label text-label-lg text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
      >
        <Share2 className="size-4 text-ink-secondary" aria-hidden="true" />
        {shareLabel}
      </button>

      <button
        type="button"
        onClick={onSave}
        aria-pressed={saved}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border-[1.5px] border-highway-green bg-highway-green px-5 py-2 font-label text-label-lg text-white transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green focus-visible:ring-offset-2"
      >
        <Bookmark className={cn('size-4', saved ? 'fill-current' : '')} aria-hidden="true" />
        {saved ? 'Trip saved' : 'Save trip'}
      </button>

      <button
        type="button"
        onClick={onOpenAccount}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface py-1.5 pl-1.5 pr-3.5 font-label text-label-md text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
      >
        <span className="inline-flex size-8 items-center justify-center rounded-sm border border-highway-green/20 bg-highway-green-container text-on-highway-green-container">
          <UserRound className="size-4" aria-hidden="true" />
        </span>
        {accountLabel}
      </button>

      {onExitDemo && (
        <button
          type="button"
          onClick={onExitDemo}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-transparent bg-transparent px-3 py-2 font-label text-label-md text-ink-secondary transition-colors duration-120 hover:bg-atlas-canvas hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
        >
          <X className="size-4" aria-hidden="true" />
          Exit demo
        </button>
      )}
    </div>
  )
}

interface ZoomControlsProps {
  readonly onZoomIn: () => void
  readonly onZoomOut: () => void
  readonly onLocate?: () => void
  readonly className?: string
}

export function ZoomControls({
  onZoomIn,
  onZoomOut,
  onLocate,
  className,
}: ZoomControlsProps) {
  return (
    <div
      role="group"
      aria-label="Map zoom controls"
      className={cn(
        'flex flex-col overflow-hidden rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface',
        className,
      )}
    >
      <button
        type="button"
        onClick={onZoomIn}
        aria-label="Zoom in map"
        className="inline-flex size-11 items-center justify-center border-b-[1.5px] border-crisp-border text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-highway-green"
      >
        <span aria-hidden="true" className="text-title-lg leading-none">
          +
        </span>
      </button>
      <button
        type="button"
        onClick={onZoomOut}
        aria-label="Zoom out map"
        className="inline-flex size-11 items-center justify-center text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-highway-green"
      >
        <span aria-hidden="true" className="text-title-lg leading-none">
          −
        </span>
      </button>
      {onLocate && (
        <button
          type="button"
          onClick={onLocate}
          aria-label="Show my location"
          className="inline-flex size-11 items-center justify-center border-t-[1.5px] border-crisp-border text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-highway-green"
        >
          <LocateFixed className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
