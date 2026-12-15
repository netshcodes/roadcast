import { Component, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

interface ErrorBoundaryProps {
  readonly children: ReactNode
}

interface ErrorBoundaryState {
  readonly error: Error | null
}

/** Catches render errors so a broken screen shows a recovery path instead of a blank page. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  render(): ReactNode {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <main className="flex min-h-dvh items-center justify-center bg-atlas-canvas p-4">
        <section
          role="alert"
          className="flex w-full max-w-md flex-col gap-3 rounded-lg border-[1.5px] border-storm-crimson bg-storm-crimson-container p-5 text-on-storm-crimson-container"
        >
          <span className="inline-flex size-10 items-center justify-center rounded-lg bg-ticket-surface">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </span>
          <h1 className="font-headline text-headline-md">RoadCast hit a snag</h1>
          <p className="text-body-sm">
            {error.message || 'An unexpected error stopped this screen.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-highway-green bg-highway-green px-4 font-label text-label-lg text-white transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green focus-visible:ring-offset-2"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Reload RoadCast
          </button>
        </section>
      </main>
    )
  }
}
