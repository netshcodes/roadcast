import { useEffect, useState } from 'react'
import { Route } from 'lucide-react'

const MESSAGES = [
  'Working on your request…',
  'Finding the best route…',
  'Checking weather along the way…',
  'Matching rest stops to your crew…',
] as const

const MESSAGE_INTERVAL_MS = 1800

export function PlanningOverlay() {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % MESSAGES.length)
    }, MESSAGE_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center bg-atlas-canvas p-4"
    >
      <section className="w-full max-w-md rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-6 text-center">
        <div className="relative mx-auto flex size-16 items-center justify-center rounded-full bg-highway-green-container text-highway-green">
          <Route className="size-7" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="absolute inset-0 animate-ping rounded-full border-[1.5px] border-highway-green/40"
          />
        </div>
        <h1 className="mt-4 font-headline text-headline-md text-ink-primary">
          Planning your trip
        </h1>
        <p className="mt-1 min-h-5 font-label text-label-md text-ink-secondary">
          {MESSAGES[index]}
        </p>
        <div
          aria-hidden="true"
          className="mx-auto mt-5 h-1.5 w-full overflow-hidden rounded-full bg-surface-container"
        >
          <span className="block h-full w-1/2 rounded-full bg-signal-coral [animation:roadcast-loading-slide_1.4s_ease-in-out_infinite]" />
        </div>
      </section>
    </div>
  )
}
