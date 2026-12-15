import { useState } from 'react'
import {
  BellRing,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  Compass,
  CreditCard,
  History,
  LogOut,
} from 'lucide-react'
import type { AuthUser } from '@/backend'
import { cn } from '@/lib/utils'
import { BrandMark } from './brand-mark'
import { PostTripReminder } from './post-trip-reminder'
import { RouteEditor } from './route-editor'
import { DEMO_PLACES, type PlaceSuggestion } from '@/places'
import {
  DEFAULT_TOLL_PASSES,
  describeTollPasses,
  passCount,
  summarizeUnpaid,
  TOLL_PASS_OPTIONS,
  todayIsoDate,
  tollStatusLabel,
  toggleTollPass,
  type PastTrip,
} from '@/travel'

interface HomeScreenProps {
  readonly authUser: AuthUser
  readonly pastTrips: readonly PastTrip[]
  readonly demoMode: boolean
  readonly onPlanTrip: (args: {
    readonly origin: PlaceSuggestion
    readonly destination: PlaceSuggestion
  }) => void
  readonly onReplanTrip: (trip: PastTrip) => void
  readonly onSignOut: () => void
  readonly onHome: () => void
  readonly onTogglePlaza: (args: {
    readonly tripId: string
    readonly plazaId: string
  }) => void
  readonly onMarkTripPaid: (tripId: string) => void
  readonly onMarkAllPaid: () => void
}

function initialsFor(args: { readonly name: string | null; readonly email: string | null }): string {
  const source = args.name ?? args.email ?? 'RC'
  return source
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function HomeScreen({
  authUser,
  pastTrips,
  demoMode,
  onPlanTrip,
  onReplanTrip,
  onSignOut,
  onHome,
  onTogglePlaza,
  onMarkTripPaid,
  onMarkAllPaid,
}: HomeScreenProps) {
  const [origin, setOrigin] = useState<PlaceSuggestion>(DEMO_PLACES[0])
  const [destination, setDestination] = useState<PlaceSuggestion>(DEMO_PLACES[1])
  const [passes, setPasses] = useState<readonly string[]>(DEFAULT_TOLL_PASSES)
  const [pastTravelVisible, setPastTravelVisible] = useState(true)
  const today = todayIsoDate()
  const [expandedTripId, setExpandedTripId] = useState<string | null>(
    pastTrips.find((trip) => trip.tollStatus === 'unpaid' && trip.tripDate < today)?.id ?? null,
  )
  const trips = pastTrips
  const upcomingTrips = trips.filter((trip) => trip.tripDate >= today)
  const pastTripsOnly = trips.filter((trip) => trip.tripDate < today)
  const [reminderTripId, setReminderTripId] = useState<string | null>(null)
  const [snoozedLabel, setSnoozedLabel] = useState<string | null>(null)
  const summary = summarizeUnpaid(pastTripsOnly)
  const reminderTrip = pastTripsOnly.find((trip) => trip.id === reminderTripId) ?? null
  const displayName = authUser.name ?? authUser.email ?? 'Traveler'
  const initials = initialsFor({ name: authUser.name, email: authUser.email })

  function handleShowUnpaid(): void {
    const firstUnpaid = trips.find((trip) => trip.tollStatus === 'unpaid')
    if (!firstUnpaid) return
    setPastTravelVisible(true)
    setExpandedTripId(firstUnpaid.id)
    setReminderTripId(firstUnpaid.id)
  }

  return (
    <div className="min-h-dvh bg-atlas-canvas">
      <header className="border-b-[1.5px] border-crisp-border bg-ticket-surface">
        <div className="mx-auto flex w-full max-w-[1160px] items-center justify-between gap-3 px-3 py-3 lg:px-6">
          <div className="flex items-center gap-2.5">
            <BrandMark className="size-9" onClick={onHome} />
            <h1 className="font-headline text-headline-md text-ink-primary">RoadCast</h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPastTravelVisible((visible) => !visible)}
              aria-pressed={pastTravelVisible}
              className="hidden min-h-[44px] items-center gap-1.5 rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas px-4 py-2 font-label text-label-md text-ink-primary transition-colors duration-120 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green lg:inline-flex"
            >
              <History className="size-4 text-highway-green" aria-hidden="true" />
              Past travel ({pastTripsOnly.length})
            </button>

            <div className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas py-1 pl-1.5 pr-3">
              <span
                aria-hidden="true"
                className="inline-flex size-8 items-center justify-center rounded-sm bg-highway-green-container font-title text-label-md text-on-highway-green-container"
              >
                {initials}
              </span>
              <span className="hidden max-w-[160px] truncate font-label text-label-md text-ink-primary sm:inline">
                {displayName}
              </span>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              className="inline-flex size-11 items-center justify-center rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface text-ink-secondary transition-colors duration-120 hover:bg-atlas-canvas hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1160px] flex-col gap-5 px-3 py-4 lg:px-6 lg:py-6">
        {pastTripsOnly.length === 0 ? null : summary.unpaidTripCount > 0 ? (
          <aside
            aria-live="polite"
            aria-label="Toll payment reminder"
            className="flex flex-col gap-4 rounded-lg border-[1.5px] border-rest-marigold bg-rest-marigold-container p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-rest-marigold/40 bg-ticket-surface text-on-rest-marigold-container">
                <BellRing className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-title text-title-md text-on-rest-marigold-container">
                  You went through {summary.unpaidPlazaCount} tolls. Have you paid yet?
                </h2>
                <p className="mt-0.5 text-body-sm text-on-rest-marigold-container/90">
                  West Virginia Turnpike and Chicago Skyway from Dec 10. Mark each plaza paid
                  or update the trip status.
                </p>
              </div>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={handleShowUnpaid}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-rest-marigold/50 bg-ticket-surface px-4 py-2 font-label text-label-md text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
              >
                <CreditCard className="size-4 text-highway-green" aria-hidden="true" />
                Pay toll
              </button>
              <button
                type="button"
                onClick={onMarkAllPaid}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border-[1.5px] border-highway-green bg-highway-green px-4 py-2 font-label text-label-md text-white transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green focus-visible:ring-offset-2"
              >
                <CheckCircle2 className="size-4" aria-hidden="true" />
                Update status: Mark paid
              </button>
            </div>
          </aside>
        ) : (
          <aside
            aria-live="polite"
            className="flex items-center gap-3 rounded-lg border-[1.5px] border-highway-green/30 bg-highway-green-container p-4"
          >
            <CheckCircle2 className="size-5 shrink-0 text-highway-green" aria-hidden="true" />
            <p className="font-title text-title-sm text-on-highway-green-container">
              All past tolls are settled.
            </p>
          </aside>
        )}

        {snoozedLabel && (
          <p className="flex items-center gap-2 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-3 py-2 font-label text-label-md text-ink-secondary">
            <BellRing className="size-4 shrink-0 text-rest-marigold" aria-hidden="true" />
            Toll reminder snoozed until {snoozedLabel}.
            <button
              type="button"
              onClick={() => setSnoozedLabel(null)}
              className="ml-auto shrink-0 rounded-sm px-2 py-1 text-highway-green hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
            >
              Dismiss
            </button>
          </p>
        )}

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[440px_1fr]">
          <div className="flex flex-col gap-5">
            <section
              aria-label="Plan a new road trip"
              className="flex flex-col gap-3 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-4 lg:gap-4 lg:p-5"
            >
              <div>
                <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-surface-container px-2.5 py-0.5 font-label text-label-sm text-ink-secondary">
                  <Compass className="size-3.5" aria-hidden="true" />
                  No upcoming trip planned
                </span>
                <h2 className="font-headline text-headline-md text-ink-primary">
                  Where are you headed next?
                </h2>
                <p className="mt-1 text-body-sm text-pretty text-ink-secondary">
                  Enter your route to check weather along the highway, compare tolls, and match
                  rest stops to your crew.
                </p>
              </div>

              <RouteEditor
                origin={origin}
                destination={destination}
                planning={false}
                planError={null}
                planLabel="Plan a new trip"
                searchEnabled={!demoMode}
                onOriginChange={setOrigin}
                onDestinationChange={setDestination}
                onSwap={() => {
                  setOrigin(destination)
                  setDestination(origin)
                }}
                onPlan={() => onPlanTrip({ origin, destination })}
              />
            </section>

            <section
              aria-label="My toll passes"
              className="flex flex-col gap-3 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-4 lg:p-5"
            >
              <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-title text-title-md text-ink-primary">My toll passes</h2>
                  <p className="text-body-sm text-ink-secondary">
                    Select the passes you carry for automatic toll matching
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-highway-green-container px-2.5 py-0.5 font-label text-label-sm tabular-nums text-on-highway-green-container">
                  {passCount(passes)} active
                </span>
              </div>

              <div
                role="group"
                aria-label="Select your toll passes"
                className="grid grid-cols-2 gap-1.5 lg:gap-2"
              >
                {TOLL_PASS_OPTIONS.map((option) => {
                  const active = passes.includes(option.id)
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() =>
                        setPasses((current) =>
                          toggleTollPass({ passes: current, passId: option.id }),
                        )
                      }
                      aria-pressed={active}
                      className={cn(
                        'inline-flex min-h-[44px] items-center justify-between gap-1.5 rounded-lg border-[1.5px] px-2.5 py-2 text-left font-label text-label-sm transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green lg:text-label-md',
                        active
                          ? 'border-highway-green bg-highway-green-container text-on-highway-green-container'
                          : 'border-crisp-border bg-atlas-canvas text-ink-primary hover:bg-surface-container',
                      )}
                    >
                      <span>{option.label}</span>
                      {active ? (
                        <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="size-4 rounded-full border-[1.5px] border-crisp-border"
                        />
                      )}
                    </button>
                  )
                })}
              </div>

              <p className="font-label text-label-sm text-ink-secondary">
                {describeTollPasses(passes)}
              </p>
            </section>
          </div>

          <div className="flex flex-col gap-5">
            {upcomingTrips.length > 0 && (
              <section
                aria-label="Upcoming trips"
                className="flex flex-col gap-3 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-4 lg:p-5"
              >
                <header className="flex items-center justify-between gap-2 border-b-[1.5px] border-dashed border-crisp-border pb-3">
                  <div>
                    <h2 className="font-headline text-headline-md text-ink-primary">
                      Upcoming trips
                    </h2>
                    <p className="text-body-sm text-ink-secondary">Plans dated today or later</p>
                  </div>
                  <span className="shrink-0 font-label text-label-md tabular-nums text-ink-secondary">
                    {upcomingTrips.length}
                  </span>
                </header>
                <div className="flex flex-col gap-3">
                  {upcomingTrips.map((trip) => (
                    <article
                      key={trip.id}
                      className="flex items-start justify-between gap-3 rounded-lg border-[1.5px] border-highway-green/30 bg-highway-green-container/25 p-3.5"
                    >
                      <div className="min-w-0">
                        <h3 className="font-title text-title-md text-ink-primary">
                          {trip.routeLabel}
                        </h3>
                        <p className="mt-0.5 font-label text-label-sm tabular-nums text-ink-secondary">
                          {trip.dateLabel} · {trip.distanceMiles} miles ·{' '}
                          {trip.tollMode === 'tolls' ? 'Tolls OK' : 'No tolls'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onReplanTrip(trip)}
                        className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-3 font-label text-label-sm text-ink-primary transition-colors duration-120 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
                      >
                        Open plan
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {pastTravelVisible && (
            <section
              id="past-travel"
              aria-label="Past travel"
              className="flex flex-col gap-4 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-4 lg:p-5"
            >
              <header className="flex items-center justify-between gap-2 border-b-[1.5px] border-dashed border-crisp-border pb-3">
                <div>
                  <h2 className="font-headline text-headline-md text-ink-primary">Past travel</h2>
                  <p className="text-body-sm text-ink-secondary">
                    Review completed trips and settle any open tolls
                  </p>
                </div>
                <span className="shrink-0 font-label text-label-md tabular-nums text-ink-secondary">
                  {pastTripsOnly.length} completed trips
                </span>
              </header>

              <div className="flex flex-col gap-3">
                {pastTripsOnly.length === 0 ? (
                  <div className="flex flex-col items-center rounded-lg border-[1.5px] border-dashed border-crisp-border p-6 text-center">
                    <span className="flex size-12 items-center justify-center rounded-full bg-atlas-canvas text-ink-secondary">
                      <History className="size-5" aria-hidden="true" />
                    </span>
                    <p className="mt-3 font-title text-title-sm text-ink-primary">
                      No past travel yet
                    </p>
                    <p className="mt-1 text-body-sm text-ink-secondary">
                      Save a trip from the planner and it will show up here.
                    </p>
                  </div>
                ) : (
                  pastTripsOnly.map((trip) => (
                  <PastTripCard
                    key={trip.id}
                    trip={trip}
                    expanded={expandedTripId === trip.id}
                    onToggleExpanded={() =>
                      setExpandedTripId((current) => (current === trip.id ? null : trip.id))
                    }
                    onReplan={() => onReplanTrip(trip)}
                    onMarkPaid={() => onMarkTripPaid(trip.id)}
                    onPayToll={() => setReminderTripId(trip.id)}
                    onTogglePlaza={(plazaId) => onTogglePlaza({ tripId: trip.id, plazaId })}
                  />
                  ))
                )}
              </div>
            </section>
          )}
          </div>
        </div>
      </main>

      <PostTripReminder
        trip={reminderTrip}
        onClose={() => setReminderTripId(null)}
        onTogglePlaza={onTogglePlaza}
        onMarkAllPaid={onMarkTripPaid}
        onSnooze={setSnoozedLabel}
      />
    </div>
  )
}

interface PastTripCardProps {
  readonly trip: PastTrip
  readonly expanded: boolean
  readonly onToggleExpanded: () => void
  readonly onReplan: () => void
  readonly onMarkPaid: () => void
  readonly onPayToll: () => void
  readonly onTogglePlaza: (plazaId: string) => void
}

function PastTripCard({
  trip,
  expanded,
  onToggleExpanded,
  onReplan,
  onMarkPaid,
  onPayToll,
  onTogglePlaza,
}: PastTripCardProps) {
  const unpaid = trip.tollStatus === 'unpaid'
  const badgeTone = unpaid
    ? 'bg-storm-crimson-container text-on-storm-crimson-container'
    : 'bg-highway-green-container text-on-highway-green-container'

  return (
    <article
      id={`past-trip-${trip.id}`}
      className={cn(
        'flex flex-col gap-3 rounded-lg border-[1.5px] p-3.5',
        unpaid
          ? 'border-rest-marigold bg-rest-marigold-container/25'
          : 'border-crisp-border bg-atlas-canvas',
      )}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-title text-title-md text-ink-primary">{trip.routeLabel}</h3>
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-label-sm tabular-nums',
                badgeTone,
              )}
            >
              {tollStatusLabel(trip)}
            </span>
          </div>
          <p className="mt-0.5 font-label text-label-sm tabular-nums text-ink-secondary">
            {trip.dateLabel} · {trip.distanceMiles} miles · {trip.plazas.length} toll{' '}
            {trip.plazas.length === 1 ? 'plaza' : 'plazas'} passed
          </p>
        </div>

        <div className="flex w-full items-center gap-1.5 sm:w-auto sm:shrink-0">
          {trip.plazas.length > 0 && (
            <button
              type="button"
              onClick={onToggleExpanded}
              aria-expanded={expanded}
              aria-label={expanded ? 'Hide toll details' : 'Show toll details'}
              className="inline-flex size-11 items-center justify-center rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface text-ink-primary transition-colors duration-120 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
            >
              <ChevronDown
                className={cn(
                  'size-4 transition-transform duration-120',
                  expanded ? 'rotate-180' : '',
                )}
                aria-hidden="true"
              />
            </button>
          )}
          <button
            type="button"
            onClick={onReplan}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-3 font-label text-label-sm text-ink-primary transition-colors duration-120 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green sm:flex-none"
          >
            Re-plan trip
          </button>
        </div>
      </div>

      {unpaid && (
        <div className="flex flex-wrap items-center gap-2 border-t-[1.5px] border-dashed border-rest-marigold/50 pt-2">
          <button
            type="button"
            onClick={onPayToll}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-3.5 font-label text-label-md text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
          >
            <CreditCard className="size-4 text-highway-green" aria-hidden="true" />
            Pay toll
          </button>
          <button
            type="button"
            onClick={onMarkPaid}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border-[1.5px] border-highway-green bg-highway-green px-3.5 font-label text-label-md text-white transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green focus-visible:ring-offset-2"
          >
            <CheckCircle2 className="size-4" aria-hidden="true" />
            Update status: Paid
          </button>
        </div>
      )}

      {expanded && trip.plazas.length > 0 && (
        <ul className="flex flex-col gap-1.5 border-t-[1.5px] border-dashed border-crisp-border pt-2">
          {trip.plazas.map((plaza) => (
            <li
              key={plaza.id}
              className="flex flex-col gap-2 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface p-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-title text-title-sm text-ink-primary">
                  {plaza.name}{' '}
                  <span className="font-normal text-ink-secondary">({plaza.highway})</span>
                </p>
                <p className="font-label text-label-sm tabular-nums text-ink-secondary">
                  {plaza.passedAtLabel}
                </p>
              </div>
              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0">
                {plaza.payUrl && (
                  <a
                    href={plaza.payUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface px-2.5 font-label text-label-sm text-ink-primary transition-colors duration-120 hover:bg-atlas-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green sm:flex-none"
                  >
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                    Pay online
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onTogglePlaza(plaza.id)}
                  aria-pressed={plaza.paid}
                  className={cn(
                    'inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border-[1.5px] px-3 font-label text-label-sm transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green sm:flex-none',
                    plaza.paid
                      ? 'border-highway-green bg-highway-green text-white'
                      : 'border-highway-green bg-highway-green-container text-on-highway-green-container',
                  )}
                >
                  {plaza.paid ? 'Paid' : 'Mark paid'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
