import { useCallback, useMemo, useRef, useState } from 'react'
import type { Map as LeafletMap } from 'leaflet'
import {
  buildTripPlan,
  compareRoutes,
  DEFAULT_REST_PACE_HOURS,
  DEPARTURE_DEFAULT_MINUTES,
  isWetCondition,
  REST_PACE_OPTIONS,
  snapDepartureMinutes,
  type RestPaceHours,
  type TollMode,
} from '@/trip'
import { ActionBar, ZoomControls } from '@/components/roadcast/action-bar'
import { DepartureDial } from '@/components/roadcast/departure-dial'
import { MobileHeader } from '@/components/roadcast/mobile-header'
import { RouteMap } from '@/components/roadcast/route-map'
import {
  loadSavedTrips,
  persistSavedTrips,
  type SavedTrip,
} from '@/components/roadcast/saved-trips'
import { SavedTripsSheet } from '@/components/roadcast/saved-trips-sheet'
import { SignInDialog } from '@/components/roadcast/sign-in-dialog'
import { StopDetailCard } from '@/components/roadcast/stop-detail-card'
import { TicketCard } from '@/components/roadcast/ticket-card'
import { Timeline } from '@/components/roadcast/timeline'
import { WeatherCallout } from '@/components/roadcast/weather-callout'

const SEARCH_PARAMS = new URLSearchParams(window.location.search)

function readInitialDeparture(): number {
  const value = Number(SEARCH_PARAMS.get('depart'))
  return Number.isFinite(value) && value > 0 ? snapDepartureMinutes(value) : DEPARTURE_DEFAULT_MINUTES
}

function readInitialTollMode(): TollMode {
  return SEARCH_PARAMS.get('route') === 'no-tolls' ? 'no-tolls' : 'tolls'
}

function readInitialPace(): RestPaceHours {
  const value = Number(SEARCH_PARAMS.get('pace'))
  return REST_PACE_OPTIONS.find((option) => option === value) ?? DEFAULT_REST_PACE_HOURS
}

function App() {
  const mapRef = useRef<LeafletMap | null>(null)
  const [departureMinutes, setDepartureMinutes] = useState(readInitialDeparture)
  const [tollMode, setTollMode] = useState<TollMode>(readInitialTollMode)
  const [paceHours, setPaceHours] = useState<RestPaceHours>(readInitialPace)
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null)
  const [savedTrips, setSavedTrips] = useState<readonly SavedTrip[]>(() => loadSavedTrips())
  const [savedTripsOpen, setSavedTripsOpen] = useState(false)
  const [signInOpen, setSignInOpen] = useState(false)
  const [sheetExpanded, setSheetExpanded] = useState(false)
  const [shareLabel, setShareLabel] = useState('Share')

  const plan = useMemo(
    () => buildTripPlan({ departureMinutes, tollMode, paceHours }),
    [departureMinutes, tollMode, paceHours],
  )
  const comparison = useMemo(() => compareRoutes(), [])
  const selectedStop = plan.stops.find((stop) => stop.id === selectedStopId) ?? null
  const wetStop = plan.stops.find((stop) => isWetCondition(stop.weather.condition)) ?? null
  const saved = savedTrips.some(
    (trip) =>
      trip.departureMinutes === plan.departureMinutes &&
      trip.tollMode === plan.tollMode &&
      trip.paceHours === paceHours,
  )

  const handleSelectStop = useCallback((stopId: string) => {
    setSelectedStopId((current) => (current === stopId ? null : stopId))
  }, [])

  const handleCyclePace = useCallback(() => {
    setPaceHours((current) => {
      const index = REST_PACE_OPTIONS.indexOf(current)
      return REST_PACE_OPTIONS[(index + 1) % REST_PACE_OPTIONS.length] ?? current
    })
  }, [])

  const handleShare = useCallback(() => {
    const params = new URLSearchParams({
      from: 'Charlotte, NC',
      to: 'Chicago, IL',
      depart: String(plan.departureMinutes),
      route: plan.tollMode,
      pace: String(paceHours),
    })
    const url = `${window.location.origin}${window.location.pathname}?${params.toString()}`
    navigator.clipboard
      .writeText(url)
      .then(() => {
        setShareLabel('Link copied')
        window.setTimeout(() => setShareLabel('Share'), 1600)
      })
      .catch(() => setShareLabel('Copy failed'))
  }, [paceHours, plan.departureMinutes, plan.tollMode])

  const handleSave = useCallback(() => {
    setSavedTrips((current) => {
      const existing = current.find(
        (trip) =>
          trip.departureMinutes === plan.departureMinutes &&
          trip.tollMode === plan.tollMode &&
          trip.paceHours === paceHours,
      )
      const next: readonly SavedTrip[] = existing
        ? current.filter((trip) => trip.id !== existing.id)
        : [
            {
              id: crypto.randomUUID(),
              title: 'Charlotte to Chicago',
              originLabel: 'Charlotte, NC',
              destinationLabel: 'Chicago, IL',
              departureMinutes: plan.departureMinutes,
              tollMode: plan.tollMode,
              paceHours,
              savedAt: new Date().toISOString(),
            },
            ...current,
          ]
      persistSavedTrips(next)
      return next
    })
  }, [paceHours, plan.departureMinutes, plan.tollMode])

  const handleDeleteTrip = useCallback((tripId: string) => {
    setSavedTrips((current) => {
      const next = current.filter((trip) => trip.id !== tripId)
      persistSavedTrips(next)
      return next
    })
  }, [])

  const handleOpenTrip = useCallback((trip: SavedTrip) => {
    setDepartureMinutes(trip.departureMinutes)
    setTollMode(trip.tollMode)
    setPaceHours(trip.paceHours)
    setSavedTripsOpen(false)
  }, [])

  const handleZoomIn = useCallback(() => {
    mapRef.current?.zoomIn()
  }, [])

  const handleZoomOut = useCallback(() => {
    mapRef.current?.zoomOut()
  }, [])

  return (
    <main className="relative min-h-dvh overflow-hidden bg-atlas-canvas">
      <RouteMap
        stops={plan.stops}
        route={plan.route}
        tollMode={plan.tollMode}
        selectedStopId={selectedStopId}
        onSelectStop={handleSelectStop}
        mapRef={mapRef}
      />

      <div className="pointer-events-none fixed right-4 top-4 z-20 hidden flex-col items-end gap-2.5 lg:flex">
        <ActionBar
          className="pointer-events-auto"
          saved={saved}
          shareLabel={shareLabel}
          onShare={handleShare}
          onSave={handleSave}
          onOpenAccount={() => setSavedTripsOpen(true)}
        />
        <ZoomControls
          className="pointer-events-auto"
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
        />
      </div>

      <MobileHeader
        plan={plan}
        paceHours={paceHours}
        comparison={comparison}
        saved={saved}
        onTollModeChange={setTollMode}
        onCyclePace={handleCyclePace}
        onSave={handleSave}
        onOpenAccount={() => setSavedTripsOpen(true)}
      />

      <aside
        aria-label="Route plan and weather timeline"
        className="pointer-events-none fixed bottom-4 left-4 top-4 z-20 hidden w-panel-width flex-col gap-3 lg:flex"
      >
        <TicketCard
          className="pointer-events-auto"
          plan={plan}
          comparison={comparison}
          paceHours={paceHours}
          onTollModeChange={setTollMode}
          onCyclePace={handleCyclePace}
        />
        <WeatherCallout
          className="pointer-events-auto"
          callout={plan.callout}
          wetStop={wetStop}
          onShift={setDepartureMinutes}
        />
        <section
          aria-label="Route timeline and automatic rest stops"
          className="pointer-events-auto flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface"
        >
          <header className="flex items-center justify-between border-b-[1.5px] border-dashed border-crisp-border px-4 py-3">
            <h2 className="font-title text-title-md text-ink-primary">Route & rest stops</h2>
            <span className="font-label text-label-md tabular-nums text-ink-secondary">
              {plan.stops.length} stops
            </span>
          </header>
          <div className="rc-scroll flex-1 overflow-y-auto p-3">
            <Timeline
              stops={plan.stops}
              selectedStopId={selectedStopId}
              onSelectStop={handleSelectStop}
            />
          </div>
        </section>
      </aside>

      <StopDetailCard
        stop={selectedStop}
        departureMinutes={plan.departureMinutes}
        onClose={() => setSelectedStopId(null)}
        className="fixed right-4 top-40 z-30 hidden w-[360px] lg:flex"
      />

      <DepartureDial
        plan={plan}
        onChange={setDepartureMinutes}
        className="fixed bottom-4 left-[420px] right-4 z-20 mx-auto hidden max-w-[600px] lg:block"
      />

      <div className="fixed inset-x-0 bottom-0 z-30 flex flex-col lg:hidden">
        {sheetExpanded ? (
          <section
            aria-label="Expanded route timeline"
            className="flex max-h-[78vh] flex-col overflow-hidden rounded-t-xl border-[1.5px] border-b-0 border-crisp-border bg-ticket-surface"
          >
            <button
              type="button"
              onClick={() => setSheetExpanded(false)}
              aria-expanded={true}
              className="flex shrink-0 flex-col items-center px-3 pb-2 pt-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-highway-green"
            >
              <span className="mb-2 h-1 w-10 rounded-full bg-ink-secondary/40" aria-hidden="true" />
              <span className="font-title text-title-sm text-ink-primary">
                Route & rest stops ({plan.stops.length})
              </span>
            </button>
            <div className="rc-scroll flex flex-1 flex-col gap-3 overflow-y-auto px-3 pb-4">
              <WeatherCallout
                callout={plan.callout}
                wetStop={wetStop}
                onShift={setDepartureMinutes}
              />
              <StopDetailCard
                stop={selectedStop}
                departureMinutes={plan.departureMinutes}
                onClose={() => setSelectedStopId(null)}
              />
              <Timeline
                stops={plan.stops}
                selectedStopId={selectedStopId}
                onSelectStop={handleSelectStop}
              />
            </div>
          </section>
        ) : (
          <>
            <div className="px-3 pb-2">
              <DepartureDial plan={plan} onChange={setDepartureMinutes} />
            </div>
            <button
              type="button"
              onClick={() => setSheetExpanded(true)}
              aria-expanded={false}
              className="w-full rounded-t-xl border-[1.5px] border-b-0 border-crisp-border bg-ticket-surface px-3 pb-4 pt-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-highway-green"
            >
              <span className="mx-auto mb-2 block h-1 w-10 rounded-full bg-ink-secondary/40" aria-hidden="true" />
              <span className="flex items-center justify-center gap-1.5 font-label text-label-md tabular-nums text-ink-primary">
                <span
                  className={
                    plan.callout
                      ? 'size-2 rounded-full bg-storm-crimson'
                      : 'size-2 rounded-full bg-highway-green'
                  }
                  aria-hidden="true"
                />
                {plan.stops.length} stops · {plan.callout ? 'Rain on route' : 'Clear skies'} · Swipe
                up for timeline
              </span>
            </button>
          </>
        )}
      </div>

      <SavedTripsSheet
        open={savedTripsOpen}
        onOpenChange={setSavedTripsOpen}
        trips={savedTrips}
        onOpenTrip={handleOpenTrip}
        onDeleteTrip={handleDeleteTrip}
        onOpenSignIn={() => {
          setSavedTripsOpen(false)
          setSignInOpen(true)
        }}
      />
      <SignInDialog open={signInOpen} onOpenChange={setSignInOpen} />
    </main>
  )
}

export default App
