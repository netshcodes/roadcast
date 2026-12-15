import { Bookmark, LogOut, MapPin, Trash2, UserRound } from 'lucide-react'
import type { AuthUser } from '@/backend'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  formatClockTime,
  DEFAULT_ORIGIN,
  type RestPaceHours,
  type TollMode,
} from '@/trip'

/** A saved route from either the local fallback or the Amplify backend. */
export interface SavedTripItem {
  readonly id: string
  readonly source: 'local' | 'backend'
  readonly title: string
  readonly routeLabel: string
  readonly departureMinutes: number
  readonly tollMode: TollMode
  readonly paceHours: RestPaceHours
  readonly tripDate: string
}

interface SavedTripsSheetProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly trips: readonly SavedTripItem[]
  readonly authUser: AuthUser | null
  readonly onOpenTrip: (trip: SavedTripItem) => void
  readonly onDeleteTrip: (trip: SavedTripItem) => void
  readonly onOpenSignIn: () => void
  readonly onSignOut: () => void
}

export function SavedTripsSheet({
  open,
  onOpenChange,
  trips,
  authUser,
  onOpenTrip,
  onDeleteTrip,
  onOpenSignIn,
  onSignOut,
}: SavedTripsSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 border-l-[1.5px] border-crisp-border bg-ticket-surface sm:max-w-[440px]"
      >
        <SheetHeader className="border-b-[1.5px] border-dashed border-crisp-border pb-4">
          <SheetTitle className="font-headline text-headline-md text-ink-primary">
            Saved trips
          </SheetTitle>
          <SheetDescription className="text-body-sm text-ink-secondary">
            {authUser
              ? `Signed in as ${authUser.email ?? authUser.name ?? 'your account'}.`
              : 'Your routes stay on this device until you sign in.'}
          </SheetDescription>
        </SheetHeader>

        <div className="rc-scroll flex-1 overflow-y-auto p-4">
          {trips.length === 0 ? (
            <div className="flex flex-col items-center rounded-lg border-[1.5px] border-dashed border-crisp-border p-6 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-atlas-canvas text-ink-secondary">
                <Bookmark className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-3 font-title text-title-sm text-ink-primary">No saved trips yet</p>
              <p className="mt-1 text-body-sm text-ink-secondary">
                Save the current route and it will appear here.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {trips.map((trip) => (
                <li
                  key={`${trip.source}-${trip.id}`}
                  className="rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-title text-title-sm text-ink-primary">
                        {trip.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 truncate font-label text-label-md text-ink-secondary">
                        <MapPin className="size-3.5 shrink-0 text-signal-coral" aria-hidden="true" />
                        {trip.routeLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteTrip(trip)}
                      aria-label={`Delete ${trip.title}`}
                      className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-secondary transition-colors duration-120 hover:bg-storm-crimson-container hover:text-storm-crimson focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-1 font-label text-label-sm tabular-nums text-ink-secondary">
                    Depart{' '}
                    {formatClockTime({
                      minutes: trip.departureMinutes,
                      timeZone: DEFAULT_ORIGIN.timeZone,
                    })}{' '}
                    · {trip.tollMode === 'tolls' ? 'Tolls OK' : 'No tolls'} · Stop every{' '}
                    {trip.paceHours} hrs
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenTrip(trip)}
                    className="mt-2.5 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border-[1.5px] border-highway-green bg-highway-green-container px-3 font-label text-label-md text-on-highway-green-container transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
                  >
                    Open this route
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t-[1.5px] border-dashed border-crisp-border p-4">
          {authUser ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-4 font-label text-label-md text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenSignIn}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-4 font-label text-label-md text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
            >
              <UserRound className="size-4" aria-hidden="true" />
              Sign in to sync across devices
            </button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
