import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Map as LeafletMap } from 'leaflet'
import { ChevronDown } from 'lucide-react'
import {
  createShareLink,
  deleteTrip as deleteBackendTrip,
  getSessionUser,
  getSharedTrip,
  isBackendConfigured,
  listSavedTrips,
  saveTrip as saveBackendTrip,
  signOut,
  updateTripTolls,
  type AuthUser,
  type NewTrip,
  type NewTripStop,
  type SharedTrip,
  type TripRow,
} from '@/backend'
import {
  adjustCrewCount,
  DEFAULT_AMENITIES,
  DEFAULT_CREW,
  DEFAULT_VEHICLE,
  describeCrew,
  rankRestStopsForCrew,
  selectVehicle,
  syncAmenitiesFromCrew,
  toggleAmenity,
  type CrewMemberKey,
  type CrewPreferences,
  type StopAmenityKey,
  type VehicleKey,
} from '@/crew'
import {
  buildTripPlan,
  compareRoutes,
  DEFAULT_REST_PACE_HOURS,
  DEMO_DETECTED_TOLLS,
  DEPARTURE_DEFAULT_MINUTES,
  getRouteOption,
  isWetCondition,
  REST_PACE_OPTIONS,
  snapDepartureMinutes,
  type RestPaceHours,
  type TollMode,
} from '@/trip'
import { DEMO_PLACES, placeFromLabel, type PlaceSuggestion } from '@/places'
import {
  buildLivePlan,
  fetchForecasts,
  forecastPointsFor,
  FORECAST_HORIZON_DAYS,
  type LiveRoute,
} from '@/planner'
import { searchRestStops } from '@/overpass'
import { fetchDrivingRoute } from '@/routing'
import { ActionBar, ZoomControls } from '@/components/roadcast/action-bar'
import { CrewPanel } from '@/components/roadcast/crew-panel'
import { ErrorNotice } from '@/components/roadcast/error-notice'

import { MobileHeader } from '@/components/roadcast/mobile-header'
import { PlanningOverlay } from '@/components/roadcast/planning-overlay'
import { RouteDialog } from '@/components/roadcast/route-dialog'

import {
  loadSavedTrips,
  persistSavedTrips,
  type SavedTrip,
} from '@/components/roadcast/saved-trips'
import {
  SavedTripsSheet,
  type SavedTripItem,
} from '@/components/roadcast/saved-trips-sheet'

import { SignInDialog } from '@/components/roadcast/sign-in-dialog'
import { StopDetailDialog } from '@/components/roadcast/stop-detail-dialog'
import { cn } from '@/lib/utils'
import { TicketCard } from '@/components/roadcast/ticket-card'
import { Timeline } from '@/components/roadcast/timeline'
import { WeatherCallout } from '@/components/roadcast/weather-callout'
import { WelcomeScreen } from '@/components/roadcast/welcome-screen'
import {
  DEMO_PAST_TRIPS,
  detectedTollsWithPlazaState,
  formatTripDate,
  markTripPaid,
  setPlazaPaid,
  shiftIsoDate,
  todayIsoDate,
  tollPlazasFromDetected,
  tollStatusForDetected,
  tollStatusForPlazas,
  type PastTrip,
} from '@/travel'

/** Leaflet only loads when a map actually renders. */
const RouteMap = lazy(() =>
  import('@/components/roadcast/route-map').then((module) => ({
    default: module.RouteMap,
  })),
)

/** Home and shared views stay out of the welcome screen's initial bundle. */
const HomeScreen = lazy(() =>
  import('@/components/roadcast/home-screen').then((module) => ({
    default: module.HomeScreen,
  })),
)
const SharedTripScreen = lazy(() =>
  import('@/components/roadcast/shared-trip-screen').then((module) => ({
    default: module.SharedTripScreen,
  })),
)

const SEARCH_PARAMS = new URLSearchParams(window.location.search)
const NO_BACKEND_TRIPS: readonly TripRow[] = []

/** Demo mode behaves like a signed-in account without touching the backend. */
const DEMO_USER = {
  id: 'demo',
  email: null,
  name: 'Demo',
} satisfies AuthUser

function demoPlace(id: string): PlaceSuggestion {
  const place = DEMO_PLACES.find((item) => item.id === id) ?? DEMO_PLACES[0]
  if (!place) throw new Error('Demo places are missing')
  return place
}

const DEMO_ORIGIN = demoPlace('charlotte-nc')
const DEMO_DESTINATION = demoPlace('chicago-il')

function labelForPlace(place: PlaceSuggestion): string {
  return place.state ? `${place.name}, ${place.state}` : place.name
}

function routeLabelFor(args: {
  readonly origin: PlaceSuggestion
  readonly destination: PlaceSuggestion
}): string {
  return `${args.origin.shortLabel} → ${args.destination.shortLabel}`
}

type AppView = 'welcome' | 'home' | 'planner' | 'shared'

/** `/trip/<shareSlug>` opens a read-only shared trip. */
const SHARED_SLUG = (() => {
  const parts = window.location.pathname.split('/').filter(Boolean)
  return parts[0] === 'trip' && parts[1] ? decodeURIComponent(parts[1]) : null
})()

function opensPlannerFromParams(params: URLSearchParams): boolean {
  return (
    params.has('depart') ||
    params.has('route') ||
    params.has('pace') ||
    params.has('fromLat')
  )
}

function opensPlannerFromUrl(): boolean {
  return opensPlannerFromParams(SEARCH_PARAMS)
}

type PathRoute = 'welcome' | 'demo' | 'demo-map' | 'dashboard' | 'map'

function routeForPath(pathname: string): PathRoute {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/demo') return 'demo'
  if (path === '/demo/map') return 'demo-map'
  if (path === '/dashboard') return 'dashboard'
  if (path === '/map') return 'map'
  return 'welcome'
}

function readInitialView(): AppView {
  if (SHARED_SLUG) return 'shared'
  const route = routeForPath(window.location.pathname)
  if (route === 'demo-map') return 'planner'
  // /map is not a landing page: the session decides whether it opens at all.
  if (route === 'map') return opensPlannerFromUrl() ? 'planner' : 'welcome'
  if (route === 'demo' || route === 'dashboard') return 'home'
  if (SEARCH_PARAMS.has('demo')) return 'home'
  return opensPlannerFromUrl() ? 'planner' : 'welcome'
}

function initialDemoMode(): boolean {
  const route = routeForPath(window.location.pathname)
  if (route === 'demo' || route === 'demo-map') return true
  if (route === 'dashboard') return false
  return SEARCH_PARAMS.has('demo')
}

function readCoordinateParam(name: string): number | null {
  const raw = SEARCH_PARAMS.get(name)
  if (raw === null) return null
  const value = Number(raw)
  return Number.isFinite(value) ? value : null
}

/** Restore the route encoded by the Share button, if the URL carries coordinates. */
function readSharedPlaces(): {
  readonly origin: PlaceSuggestion
  readonly destination: PlaceSuggestion
  readonly via: PlaceSuggestion | null
} | null {
  const fromLat = readCoordinateParam('fromLat')
  const fromLon = readCoordinateParam('fromLon')
  const toLat = readCoordinateParam('toLat')
  const toLon = readCoordinateParam('toLon')
  if (fromLat === null || fromLon === null || toLat === null || toLon === null) {
    return null
  }
  const viaLat = readCoordinateParam('viaLat')
  const viaLon = readCoordinateParam('viaLon')
  const via =
    viaLat !== null && viaLon !== null && Math.abs(viaLat) <= 90 && Math.abs(viaLon) <= 180
      ? placeFromLabel({
          label: SEARCH_PARAMS.get('via') ?? 'Stop',
          coordinates: { lat: viaLat, lon: viaLon },
        })
      : null
  if (
    Math.abs(fromLat) > 90 ||
    Math.abs(toLat) > 90 ||
    Math.abs(fromLon) > 180 ||
    Math.abs(toLon) > 180
  ) {
    return null
  }
  return {
    origin: placeFromLabel({
      label: SEARCH_PARAMS.get('from') ?? 'Start',
      coordinates: { lat: fromLat, lon: fromLon },
    }),
    destination: placeFromLabel({
      label: SEARCH_PARAMS.get('to') ?? 'Destination',
      coordinates: { lat: toLat, lon: toLon },
    }),
    via,
  }
}

const SHARED_PLACES = readSharedPlaces()

function readInitialDeparture(): number {
  const value = Number(SEARCH_PARAMS.get('depart'))
  return Number.isFinite(value) && value > 0 ? snapDepartureMinutes(value) : DEPARTURE_DEFAULT_MINUTES
}

/** Shared links may carry a date; only today through the next 30 days are plannable. */
function readInitialTripDate(): string {
  const raw = SEARCH_PARAMS.get('date')
  const today = todayIsoDate()
  if (!raw) return today
  const max = shiftIsoDate({ isoDate: today, days: 30 })
  return raw >= today && raw <= max ? raw : today
}

function readInitialTollMode(): TollMode {
  return SEARCH_PARAMS.get('route') === 'no-tolls' ? 'no-tolls' : 'tolls'
}

function readInitialPace(): RestPaceHours {
  const value = Number(SEARCH_PARAMS.get('pace'))
  return REST_PACE_OPTIONS.find((option) => option === value) ?? DEFAULT_REST_PACE_HOURS
}

function tollModeFromAvoidTolls(avoidTolls: boolean): TollMode {
  return avoidTolls ? 'no-tolls' : 'tolls'
}

function paceHoursFromInterval(value: number): RestPaceHours {
  return REST_PACE_OPTIONS.find((option) => option === value) ?? DEFAULT_REST_PACE_HOURS
}

function toLocalItem(trip: SavedTrip): SavedTripItem {
  return {
    id: trip.id,
    source: 'local',
    title: trip.title,
    routeLabel: `${trip.originLabel} to ${trip.destinationLabel}`,
    departureMinutes: trip.departureMinutes,
    tollMode: trip.tollMode,
    paceHours: trip.paceHours,
    tripDate: trip.tripDate,
  }
}

/** A saved backend trip, with its persisted toll state, shown as past travel. */
function toPastTrip(row: TripRow): PastTrip {
  const tollMode = tollModeFromAvoidTolls(row.avoid_tolls)
  const plazas = tollPlazasFromDetected(row.detected_tolls)
  return {
    id: row.id,
    routeLabel: `${row.origin_label} → ${row.dest_label}`,
    tripDate: row.trip_date,
    dateLabel: formatTripDate(row.trip_date),
    distanceMiles: Math.round(getRouteOption(tollMode).distanceMiles),
    tollStatus: tollStatusForPlazas(plazas),
    tollPass: null,
    tollMode,
    departureMinutes: row.departure_mins,
    paceHours: paceHoursFromInterval(row.stop_interval_hrs),
    plazas,
  }
}

function toBackendItem(trip: TripRow): SavedTripItem {
  return {
    id: trip.id,
    source: 'backend',
    title: trip.title,
    routeLabel: `${trip.origin_label} to ${trip.dest_label}`,
    departureMinutes: trip.departure_mins,
    tollMode: tollModeFromAvoidTolls(trip.avoid_tolls),
    paceHours: paceHoursFromInterval(trip.stop_interval_hrs),
    tripDate: trip.trip_date,
  }
}

function App() {
  const mapRef = useRef<LeafletMap | null>(null)
  const [view, setView] = useState<AppView>(readInitialView)
  const [demoMode, setDemoMode] = useState(initialDemoMode)
  const [departureMinutes, setDepartureMinutes] = useState(readInitialDeparture)
  const [tripDate, setTripDate] = useState(readInitialTripDate)
  const [tollMode, setTollMode] = useState<TollMode>(readInitialTollMode)
  const [paceHours, setPaceHours] = useState<RestPaceHours>(readInitialPace)
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null)
  const [savedTrips, setSavedTrips] = useState<readonly SavedTrip[]>(() => loadSavedTrips())
  const [backendTrips, setBackendTrips] = useState<readonly TripRow[]>([])
  const [tripTollOverrides, setTripTollOverrides] = useState<ReadonlyMap<string, PastTrip>>(
    () => new Map(),
  )
  const [authUser, setAuthUser] = useState<AuthUser | null>(null)
  const [savedTripsOpen, setSavedTripsOpen] = useState(false)
  const [appError, setAppError] = useState<string | null>(null)
  const [signInOpen, setSignInOpen] = useState(false)
  const [sheetExpanded, setSheetExpanded] = useState(false)
  const [timelineOpen, setTimelineOpen] = useState(false)
  const [shareLabel, setShareLabel] = useState('Share')
  const [crewOpen, setCrewOpen] = useState(false)
  const [crewPreferences, setCrewPreferences] = useState<CrewPreferences>(() => ({
    crew: DEFAULT_CREW,
    amenities: DEFAULT_AMENITIES,
    vehicle: DEFAULT_VEHICLE,
  }))
  const [origin, setOrigin] = useState<PlaceSuggestion>(() =>
    initialDemoMode() ? DEMO_ORIGIN : (SHARED_PLACES?.origin ?? DEMO_ORIGIN),
  )
  const [destination, setDestination] = useState<PlaceSuggestion>(() =>
    initialDemoMode()
      ? DEMO_DESTINATION
      : (SHARED_PLACES?.destination ?? DEMO_DESTINATION),
  )
  const [via, setVia] = useState<PlaceSuggestion | null>(
    () => SHARED_PLACES?.via ?? null,
  )
  const [liveRoute, setLiveRoute] = useState<LiveRoute | null>(null)
  const [planning, setPlanning] = useState(false)
  const [planError, setPlanError] = useState<string | null>(null)
  const [routeDialogOpen, setRouteDialogOpen] = useState(false)
  const [tollReminderEnabled, setTollReminderEnabled] = useState(true)
  const [sharedTrip, setSharedTrip] = useState<SharedTrip | null>(null)
  const [sharedError, setSharedError] = useState<string | null>(null)
  const planRequestRef = useRef(0)

  const plan = useMemo(() => {
    if (!liveRoute) return buildTripPlan({ departureMinutes, tollMode, paceHours })
    const restStops = rankRestStopsForCrew({
      candidates: liveRoute.restStops,
      amenities: crewPreferences.amenities,
      distanceMiles: liveRoute.route.distanceMiles,
      durationMinutes: liveRoute.route.durationMinutes,
      intervalHours: paceHours,
    })
    return buildLivePlan({
      liveRoute,
      departureMinutes,
      paceHours,
      tollMode,
      restStops,
    })
  }, [crewPreferences.amenities, departureMinutes, liveRoute, paceHours, tollMode])
  const comparison = useMemo(() => compareRoutes(), [])
  const displayUser = authUser ?? (demoMode ? DEMO_USER : null)
  const tollCount = liveRoute
    ? liveRoute.detectedTolls.length
    : DEMO_DETECTED_TOLLS.length
  const crewSummary = describeCrew(crewPreferences.crew)
  const selectedStop = plan.stops.find((stop) => stop.id === selectedStopId) ?? null
  const wetStop = plan.stops.find((stop) => isWetCondition(stop.weather.condition)) ?? null

  const originLabel = labelForPlace(origin)
  const destinationLabel = labelForPlace(destination)
  const savedLocally = savedTrips.some(
    (trip) =>
      trip.departureMinutes === plan.departureMinutes &&
      trip.tollMode === plan.tollMode &&
      trip.paceHours === paceHours &&
      trip.originLabel === originLabel &&
      trip.destinationLabel === destinationLabel &&
      trip.tripDate === tripDate,
  )
  const activeBackendTrips = authUser ? backendTrips : NO_BACKEND_TRIPS
  const pastTrips = useMemo(
    () =>
      activeBackendTrips.map((row) => {
        const trip = toPastTrip(row)
        return tripTollOverrides.get(trip.id) ?? trip
      }),
    [activeBackendTrips, tripTollOverrides],
  )
  const demoTrips = useMemo(
    () => DEMO_PAST_TRIPS.map((trip) => tripTollOverrides.get(trip.id) ?? trip),
    [tripTollOverrides],
  )
  const visiblePastTrips = demoMode ? demoTrips : pastTrips
  const matchingBackendTrip =
    activeBackendTrips.find(
      (trip) =>
        trip.departure_mins === plan.departureMinutes &&
        trip.avoid_tolls === (plan.tollMode === 'no-tolls') &&
        trip.stop_interval_hrs === paceHours &&
        trip.origin_label === originLabel &&
        trip.dest_label === destinationLabel &&
        trip.trip_date === tripDate,
    ) ?? null
  const saved = savedLocally || matchingBackendTrip !== null

  const savedItems = useMemo<readonly SavedTripItem[]>(
    () => [...activeBackendTrips.map(toBackendItem), ...savedTrips.map(toLocalItem)],
    [activeBackendTrips, savedTrips],
  )

  useEffect(() => {
    if (initialDemoMode()) return
    let cancelled = false
    void getSessionUser().then((result) => {
      if (cancelled) return
      if (result.error !== null) {
        // A build without backend credentials is expected to fail here.
        if (isBackendConfigured()) {
          setAppError(`Could not restore your session. ${result.error}`)
        }
        return
      }
      if (!result.data) {
        const route = routeForPath(window.location.pathname)
        if (route === 'map' && !opensPlannerFromUrl()) {
          window.history.replaceState(null, '', '/')
        }
        return
      }
      setAuthUser(result.data)
      if (SHARED_SLUG) return
      if (SEARCH_PARAMS.has('demo')) return
      const route = routeForPath(window.location.pathname)
      if (opensPlannerFromUrl()) {
        setView('planner')
        return
      }
      setView('home')
      if (route !== 'dashboard') {
        window.history.replaceState(null, '', '/dashboard')
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!authUser) return
    let cancelled = false
    void listSavedTrips().then((result) => {
      if (cancelled) return
      if (result.error !== null) {
        setAppError(`Could not load saved trips. ${result.error}`)
        return
      }
      setBackendTrips(result.data)
    })
    return () => {
      cancelled = true
    }
  }, [authUser])

  useEffect(() => {
    if (!SHARED_SLUG) return
    let cancelled = false
    void getSharedTrip({ shareSlug: SHARED_SLUG }).then((result) => {
      if (cancelled) return
      if (result.error !== null) {
        setSharedError(result.error)
        return
      }
      setSharedTrip(result.data)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const handlePopState = () => {
      const route = routeForPath(window.location.pathname)
      if (route === 'demo' || route === 'demo-map') {
        setDemoMode(true)
        setView(route === 'demo-map' ? 'planner' : 'home')
        return
      }
      if (authUser && route !== 'dashboard' && route !== 'map') {
        window.history.replaceState(null, '', '/dashboard')
        setDemoMode(false)
        setView('home')
        return
      }
      if (route === 'dashboard') {
        setDemoMode(false)
        setView('home')
        return
      }
      if (route === 'map') {
        setView('planner')
        return
      }
      setDemoMode(false)
      const params = new URLSearchParams(window.location.search)
      if (params.has('demo')) {
        setDemoMode(true)
        setView('home')
        return
      }
      setView(opensPlannerFromParams(params) ? 'planner' : 'welcome')
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [authUser])

  const handleSelectStop = useCallback((stopId: string) => {
    setSelectedStopId((current) => (current === stopId ? null : stopId))
  }, [])

  const handleOriginChange = useCallback((place: PlaceSuggestion) => {
    setOrigin(place)
    setPlanError(null)
  }, [])

  const handleDestinationChange = useCallback((place: PlaceSuggestion) => {
    setDestination(place)
    setPlanError(null)
  }, [])

  const handleViaChange = useCallback((place: PlaceSuggestion | null) => {
    setVia(place)
    setPlanError(null)
  }, [])

  const handleSwapPlaces = useCallback(() => {
    setOrigin(destination)
    setDestination(origin)
    setPlanError(null)
  }, [destination, origin])

  const planTripFor = useCallback(async (
    from: PlaceSuggestion,
    to: PlaceSuggestion,
    through: PlaceSuggestion | null,
  ) => {
    const requestId = planRequestRef.current + 1
    planRequestRef.current = requestId
    setRouteDialogOpen(false)
    setPlanning(true)
    setPlanError(null)
    const routed = await fetchDrivingRoute({
      origin: from.coordinates,
      destination: to.coordinates,
      via: through?.coordinates ?? null,
    })
    if (planRequestRef.current !== requestId) return
    if (routed.route === null) {
      setPlanning(false)
      setPlanError(routed.error)
      return
    }
    const points = forecastPointsFor({
      route: routed.route,
      destinationTimeZone: to.timeZone,
    })
    const [forecast, restStops] = await Promise.all([
      fetchForecasts({ points, date: tripDate }),
      searchRestStops({
        path: routed.route.path,
        distanceMiles: routed.route.distanceMiles,
      }),
    ])
    if (planRequestRef.current !== requestId) return
    setPlanning(false)
    if (restStops.error !== null && restStops.candidates.length === 0) {
      setAppError(`${restStops.error} Continuing without rest stops.`)
    }
    if (forecast.forecasts.length !== points.length) {
      setPlanError(forecast.error ?? 'Could not load the weather forecast.')
      return
    }
    setLiveRoute({
      origin: from,
      destination: to,
      via: through,
      forecastDate: tripDate,
      route: routed.route,
      points,
      forecasts: forecast.forecasts,
      restStops: restStops.candidates,
      detectedTolls: [],
    })
    setSelectedStopId(null)
  }, [tripDate])

  const forecastRefreshRef = useRef(0)
  const refreshForecastsForDate = useCallback(
    async (date: string) => {
      const current = liveRoute
      if (!current) return
      const requestId = forecastRefreshRef.current + 1
      forecastRefreshRef.current = requestId
      const points = forecastPointsFor({
        route: current.route,
        destinationTimeZone: current.destination.timeZone,
      })
      const forecast = await fetchForecasts({ points, date })
      if (forecastRefreshRef.current !== requestId) return
      if (forecast.forecasts.length !== points.length) {
        setPlanError(forecast.error ?? 'Could not load the weather forecast for that date.')
        return
      }
      setPlanError(null)
      setLiveRoute({ ...current, points, forecasts: forecast.forecasts, forecastDate: date })
    },
    [liveRoute],
  )

  const handlePlanTrip = useCallback(() => {
    void planTripFor(origin, destination, via)
  }, [destination, origin, planTripFor, via])

  const autoPlanRef = useRef(
    SHARED_PLACES !== null && SHARED_SLUG === null && !initialDemoMode(),
  )
  useEffect(() => {
    if (!autoPlanRef.current) return
    autoPlanRef.current = false
    void planTripFor(origin, destination, SHARED_PLACES?.via ?? null)
  }, [destination, origin, planTripFor])

  const handleOpenSharedInPlanner = useCallback(() => {
    if (!sharedTrip) return
    const from = placeFromLabel({
      label: sharedTrip.trip.origin_label,
      coordinates: {
        lat: sharedTrip.trip.origin_lat,
        lon: sharedTrip.trip.origin_lng,
      },
    })
    const to = placeFromLabel({
      label: sharedTrip.trip.dest_label,
      coordinates: {
        lat: sharedTrip.trip.dest_lat,
        lon: sharedTrip.trip.dest_lng,
      },
    })
    setOrigin(from)
    setDestination(to)
    setVia(null)
    setDepartureMinutes(sharedTrip.trip.departure_mins)
    setTollMode(sharedTrip.trip.avoid_tolls ? 'no-tolls' : 'tolls')
    setPaceHours(paceHoursFromInterval(sharedTrip.trip.stop_interval_hrs))
    window.history.replaceState(null, '', '/?demo=1')
    setView('planner')
    void planTripFor(from, to, null)
  }, [planTripFor, sharedTrip])

  const handleCrewDelta = useCallback(
    (args: { readonly key: CrewMemberKey; readonly delta: number }) => {
      setCrewPreferences((current) => {
        const crew = adjustCrewCount({
          crew: current.crew,
          key: args.key,
          delta: args.delta,
        })
        return {
          ...current,
          crew,
          amenities: {
            ...syncAmenitiesFromCrew(crew),
            evCharging: current.amenities.evCharging,
          },
        }
      })
    },
    [],
  )

  const handleAmenityToggle = useCallback((key: StopAmenityKey) => {
    setCrewPreferences((current) => ({
      ...current,
      amenities: toggleAmenity({ amenities: current.amenities, key }),
    }))
  }, [])

  const handleCrewReset = useCallback(() => {
    const crew = { baby: 0, child: 0, dog: 0 }
    setCrewPreferences({
      crew,
      amenities: syncAmenitiesFromCrew(crew),
      vehicle: DEFAULT_VEHICLE,
    })
  }, [])

  const handleVehicleChange = useCallback((vehicle: VehicleKey) => {
    setCrewPreferences((current) => selectVehicle({ preferences: current, vehicle }))
  }, [])

  const handleTripDateChange = useCallback(
    (date: string) => {
      const today = todayIsoDate()
      const max = shiftIsoDate({ isoDate: today, days: 30 })
      const next = date >= today && date <= max ? date : today
      setTripDate(next)
      const horizonEnd = shiftIsoDate({
        isoDate: today,
        days: FORECAST_HORIZON_DAYS - 1,
      })
      if (liveRoute && next <= horizonEnd) void refreshForecastsForDate(next)
    },
    [liveRoute, refreshForecastsForDate],
  )

  const handleToggleTollReminder = useCallback(() => {
    const next = !tollReminderEnabled
    setTollReminderEnabled(next)
    if (!authUser || !matchingBackendTrip) return
    void updateTripTolls({
      tripId: matchingBackendTrip.id,
      tollStatus: matchingBackendTrip.toll_status,
      detectedTolls: matchingBackendTrip.detected_tolls,
      tollReminderEnabled: next,
    }).then((result) => {
      if (result.error !== null) {
        setTollReminderEnabled(!next)
        setAppError(`Could not update the toll reminder. ${result.error}`)
        return
      }
      setBackendTrips((current) =>
        current.map((trip) => (trip.id === result.data.id ? result.data : trip)),
      )
    })
  }, [authUser, matchingBackendTrip, tollReminderEnabled])

  const handleShare = useCallback(async () => {
    if (authUser && matchingBackendTrip) {
      const result = await createShareLink({
        tripId: matchingBackendTrip.id,
        origin: window.location.origin,
      })
      if (result.error !== null) {
        setShareLabel('Share failed')
        setAppError(`Could not create the share link. ${result.error}`)
        return
      }
      try {
        await navigator.clipboard.writeText(result.data.shareUrl)
        setShareLabel('Link copied')
        window.setTimeout(() => setShareLabel('Share'), 1600)
      } catch {
        setShareLabel('Copy failed')
        setAppError('Could not copy the share link. Check clipboard access.')
      }
      return
    }

    const params = new URLSearchParams({
      from: originLabel,
      to: destinationLabel,
      fromLat: String(origin.coordinates.lat),
      fromLon: String(origin.coordinates.lon),
      toLat: String(destination.coordinates.lat),
      toLon: String(destination.coordinates.lon),
      depart: String(plan.departureMinutes),
      route: plan.tollMode,
      pace: String(paceHours),
      date: tripDate,
    })
    if (via) {
      params.set('via', labelForPlace(via))
      params.set('viaLat', String(via.coordinates.lat))
      params.set('viaLon', String(via.coordinates.lon))
    }
    const url = `${window.location.origin}${window.location.pathname}?${params.toString()}`
    try {
      await navigator.clipboard.writeText(url)
      setShareLabel('Link copied')
      window.setTimeout(() => setShareLabel('Share'), 1600)
    } catch {
      setShareLabel('Copy failed')
      setAppError('Could not copy the share link. Check clipboard access.')
    }
  }, [
    authUser,
    destination,
    destinationLabel,
    matchingBackendTrip,
    origin,
    originLabel,
    paceHours,
    plan.departureMinutes,
    plan.tollMode,
    tripDate,
    via,
  ])

  const handleSave = useCallback(async () => {
    if (authUser) {
      const existing = backendTrips.find(
        (trip) =>
          trip.departure_mins === plan.departureMinutes &&
          trip.avoid_tolls === (plan.tollMode === 'no-tolls') &&
          trip.stop_interval_hrs === paceHours &&
          trip.origin_label === originLabel &&
          trip.dest_label === destinationLabel &&
          trip.trip_date === tripDate,
      )
      // One saved plan per parameter set; variants (a new date, pace, route) save separately.
      if (existing) return

      const trip: NewTrip = {
        title: `${origin.name} to ${destination.name}`,
        originLabel,
        originLat: origin.coordinates.lat,
        originLng: origin.coordinates.lon,
        destinationLabel,
        destinationLat: destination.coordinates.lat,
        destinationLng: destination.coordinates.lon,
        departureMinutes: plan.departureMinutes,
        avoidTolls: plan.tollMode === 'no-tolls',
        stopIntervalHours: paceHours,
        tripDate,
        tollReminderEnabled,
        tollStatus: tollStatusForDetected(plan.detectedTolls),
        detectedTolls: plan.detectedTolls,
      }
      const stops: readonly NewTripStop[] = plan.stops
        .filter((stop) => stop.kind === 'rest')
        .map((stop, index) => ({
          stopOrder: index,
          name: `${stop.name} rest stop`,
          highway: null,
          category: 'rest',
          lat: stop.coordinates.lat,
          lng: stop.coordinates.lon,
          driveOffsetMins: stop.driveMinutesFromStart,
        }))
      const result = await saveBackendTrip({ trip, stops })
      if (result.error !== null) {
        setAppError(`Could not save the trip. ${result.error}`)
        return
      }
      setBackendTrips((current) => [result.data, ...current])
      return
    }

    setSavedTrips((current) => {
      const existing = current.find(
        (trip) =>
          trip.departureMinutes === plan.departureMinutes &&
          trip.tollMode === plan.tollMode &&
          trip.paceHours === paceHours &&
          trip.originLabel === originLabel &&
          trip.destinationLabel === destinationLabel &&
          trip.tripDate === tripDate,
      )
      if (existing) return current
      const next: readonly SavedTrip[] = [
        {
          id: crypto.randomUUID(),
          title: `${origin.name} to ${destination.name}`,
          originLabel,
          destinationLabel,
          departureMinutes: plan.departureMinutes,
          tollMode: plan.tollMode,
          paceHours,
          tripDate,
          savedAt: new Date().toISOString(),
        },
        ...current,
      ]
      persistSavedTrips(next)
      return next
    })
  }, [
    authUser,
    backendTrips,
    destination,
    destinationLabel,
    origin,
    originLabel,
    paceHours,
    plan.departureMinutes,
    plan.detectedTolls,
    plan.stops,
    plan.tollMode,
    tollReminderEnabled,
    tripDate,
  ])

  const handleDeleteTrip = useCallback(async (item: SavedTripItem) => {
    if (item.source === 'backend') {
      const result = await deleteBackendTrip({ tripId: item.id })
      if (result.error !== null) {
        setAppError(`Could not delete the trip. ${result.error}`)
        return
      }
      setBackendTrips((current) => current.filter((trip) => trip.id !== item.id))
      return
    }
    setSavedTrips((current) => {
      const next = current.filter((trip) => trip.id !== item.id)
      persistSavedTrips(next)
      return next
    })
  }, [])

  const handleOpenTrip = useCallback(
    (item: SavedTripItem) => {
      setDepartureMinutes(item.departureMinutes)
      setTollMode(item.tollMode)
      setPaceHours(item.paceHours)
      setTripDate(item.tripDate)
      if (item.source === 'backend') {
        const row = backendTrips.find((trip) => trip.id === item.id)
        if (row) setTollReminderEnabled(row.toll_reminder_enabled)
      }
      setSavedTripsOpen(false)
    },
    [backendTrips],
  )

  const persistPastTrip = useCallback(
    (next: PastTrip) => {
      setTripTollOverrides((current) => new Map(current).set(next.id, next))
      if (!authUser) return
      const row = backendTrips.find((trip) => trip.id === next.id)
      if (!row) return
      void updateTripTolls({
        tripId: next.id,
        tollStatus: next.tollStatus,
        detectedTolls: detectedTollsWithPlazaState({
          tolls: row.detected_tolls,
          plazas: next.plazas,
        }),
        tollReminderEnabled: row.toll_reminder_enabled,
      }).then((result) => {
        if (result.error !== null) {
          // Drop the optimistic override so the saved state shows through again.
          setTripTollOverrides((current) => {
            const restored = new Map(current)
            restored.delete(next.id)
            return restored
          })
          setAppError(`Could not update the toll status. ${result.error}`)
          return
        }
        setBackendTrips((current) =>
          current.map((trip) => (trip.id === result.data.id ? result.data : trip)),
        )
      })
    },
    [authUser, backendTrips],
  )

  const handleTogglePlaza = useCallback(
    (args: { readonly tripId: string; readonly plazaId: string }) => {
      const trip = visiblePastTrips.find((item) => item.id === args.tripId)
      if (!trip) return
      const plaza = trip.plazas.find((item) => item.id === args.plazaId)
      if (!plaza) return
      persistPastTrip(setPlazaPaid({ trip, plazaId: plaza.id, paid: !plaza.paid }))
    },
    [persistPastTrip, visiblePastTrips],
  )

  const handleMarkTripPaid = useCallback(
    (tripId: string) => {
      const trip = visiblePastTrips.find((item) => item.id === tripId)
      if (!trip) return
      persistPastTrip(markTripPaid(trip))
    },
    [persistPastTrip, visiblePastTrips],
  )

  const handleMarkAllPaid = useCallback(() => {
    for (const trip of visiblePastTrips) {
      if (trip.tollStatus === 'unpaid') persistPastTrip(markTripPaid(trip))
    }
  }, [persistPastTrip, visiblePastTrips])

  const navigate = useCallback(
    (path: string, next: { readonly demo: boolean; readonly view: AppView }) => {
      window.history.pushState(null, '', path)
      setDemoMode(next.demo)
      setView(next.view)
    },
    [],
  )

  const handleGoHome = useCallback(() => {
    if (authUser) {
      navigate('/dashboard', { demo: false, view: 'home' })
      return
    }
    // Demo mode and signed-out visitors both go back to the welcome/login screen.
    navigate('/', { demo: false, view: 'welcome' })
  }, [authUser, navigate])

  const handleAuthenticated = useCallback(
    (user: AuthUser) => {
      setAuthUser(user)
      navigate('/dashboard', { demo: false, view: 'home' })
    },
    [navigate],
  )

  const handleTryDemo = useCallback(() => {
    setOrigin(DEMO_ORIGIN)
    setDestination(DEMO_DESTINATION)
    setLiveRoute(null)
    navigate('/demo', { demo: true, view: 'home' })
  }, [navigate])

  const handleExitDemo = useCallback(() => {
    navigate('/', { demo: false, view: 'welcome' })
  }, [navigate])

  const handleReplanTrip = useCallback((trip: PastTrip) => {
    setDepartureMinutes(trip.departureMinutes)
    setTollMode(trip.tollMode)
    setPaceHours(trip.paceHours)
    setTripDate(trip.tripDate)
    setView('planner')
  }, [])

  const handleSignOut = useCallback(() => {
    if (demoMode) {
      setSavedTripsOpen(false)
      navigate('/', { demo: false, view: 'welcome' })
      return
    }
    void signOut().then((result) => {
      if (result.error !== null) {
        setAppError(`Could not sign out. ${result.error}`)
        return
      }
      setAuthUser(null)
      setBackendTrips([])
      setSavedTripsOpen(false)
      navigate('/', { demo: false, view: 'welcome' })
    })
  }, [demoMode, navigate])

  const handleZoomIn = useCallback(() => {
    mapRef.current?.zoomIn()
  }, [])

  const handleZoomOut = useCallback(() => {
    mapRef.current?.zoomOut()
  }, [])

  const handleLocate = useCallback(() => {
    const map = mapRef.current
    if (!map) {
      setAppError('The map is not ready yet.')
      return
    }
    if (!('geolocation' in navigator)) {
      setAppError('This browser does not support location.')
      return
    }
    map.once('locationerror', () => {
      setAppError('Could not get your location. Check the browser permission and try again.')
    })
    map.locate({ setView: true, maxZoom: 10, timeout: 8000 })
  }, [])

  const accountLabel = displayUser
    ? (displayUser.name ?? displayUser.email ?? 'Account')
    : 'Sign in'
  const errorNotice = appError ? (
    <ErrorNotice message={appError} onDismiss={() => setAppError(null)} />
  ) : null

  if (view === 'shared') {
    return (
      <>
        {errorNotice}
        <Suspense fallback={null}>
          <SharedTripScreen
            sharedTrip={sharedTrip}
            error={sharedError}
            onOpenInPlanner={handleOpenSharedInPlanner}
            onExit={() => {
              window.history.replaceState(null, '', '/')
              setView('welcome')
            }}
          />
        </Suspense>
      </>
    )
  }

  if (view === 'welcome' || (view === 'home' && !displayUser)) {
    return (
      <>
        {errorNotice}
        <WelcomeScreen onAuthenticated={handleAuthenticated} onTryDemo={handleTryDemo} />
      </>
    )
  }

  if (view === 'home' && displayUser) {
    return (
      <>
        {errorNotice}
        <Suspense fallback={null}>
          <HomeScreen
            authUser={displayUser}
            pastTrips={visiblePastTrips}
            demoMode={demoMode}
            onPlanTrip={({ origin: nextOrigin, destination: nextDestination }) => {
              setOrigin(nextOrigin)
              setDestination(nextDestination)
              navigate(demoMode ? '/demo/map' : '/map', { demo: demoMode, view: 'planner' })
              if (!demoMode) void planTripFor(nextOrigin, nextDestination, null)
            }}
            onReplanTrip={handleReplanTrip}
            onSignOut={handleSignOut}
            onHome={handleGoHome}
            onTogglePlaza={handleTogglePlaza}
            onMarkTripPaid={handleMarkTripPaid}
            onMarkAllPaid={handleMarkAllPaid}
          />
        </Suspense>
      </>
    )
  }

  return (
    <main aria-busy={planning} className="relative min-h-dvh overflow-hidden bg-atlas-canvas">
      {errorNotice}

      <Suspense fallback={null}>
        <RouteMap
          stops={plan.stops}
          route={plan.route}
          tollMode={plan.tollMode}
          customRoute={liveRoute !== null}
          selectedStopId={selectedStopId}
          onSelectStop={handleSelectStop}
          mapRef={mapRef}
        />
      </Suspense>

      <div className="pointer-events-none fixed right-4 top-4 z-20 hidden flex-col items-end gap-2.5 lg:flex">
        <ActionBar
          className="pointer-events-auto"
          saved={saved}
          shareLabel={shareLabel}
          accountLabel={accountLabel}
          crewLabel={crewSummary.shortLabel}
          crewActive={crewSummary.hasCrew}
          crewOpen={crewOpen}
          onShare={handleShare}
          onSave={handleSave}
          onOpenAccount={() => setSavedTripsOpen(true)}
          onOpenCrew={() => setCrewOpen(true)}
          onExitDemo={authUser ? undefined : handleExitDemo}
        />
      </div>

      <ZoomControls
        className={cn(
          'pointer-events-auto fixed bottom-24 right-3 z-20 lg:right-4',
          timelineOpen ? 'lg:hidden' : 'lg:bottom-24',
        )}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onLocate={handleLocate}
      />

      <MobileHeader
        plan={plan}
        paceHours={paceHours}
        comparison={comparison}
        saved={saved}
        crewLabel={crewSummary.shortLabel}
        routeLabel={routeLabelFor({ origin, destination })}
        tollComparisonEnabled={liveRoute === null}
        onEditRoute={() => setRouteDialogOpen(true)}
        onTollModeChange={setTollMode}
        onPaceChange={setPaceHours}
        onDepartureChange={setDepartureMinutes}
        tripDate={tripDate}
        onTripDateChange={handleTripDateChange}
        vehicle={crewPreferences.vehicle}
        onVehicleChange={handleVehicleChange}
        onSave={handleSave}
        onHome={handleGoHome}
        onOpenAccount={() => setSavedTripsOpen(true)}
        onOpenCrew={() => setCrewOpen(true)}
        onExitDemo={authUser ? undefined : handleExitDemo}
      />

      <aside
        aria-label="Route plan and weather timeline"
        className="rc-scroll pointer-events-none fixed bottom-4 left-4 top-4 z-20 hidden w-panel-width flex-col gap-3 overflow-y-auto lg:flex"
      >
        <TicketCard
          className="pointer-events-auto"
          plan={plan}
          comparison={comparison}
          paceHours={paceHours}
          crewLabel={crewSummary.shortLabel}
          origin={origin}
          destination={destination}
          planning={planning}
          planError={planError}
          customRoute={liveRoute !== null}
          demoMode={demoMode}
          tollCount={tollCount}
          tollReminderEnabled={tollReminderEnabled}
          onToggleTollReminder={handleToggleTollReminder}
          onOriginChange={handleOriginChange}
          onDestinationChange={handleDestinationChange}
          via={via}
          onViaChange={handleViaChange}
          onSwap={handleSwapPlaces}
          onPlan={() => void handlePlanTrip()}
          onHome={handleGoHome}
          onTollModeChange={setTollMode}
          onPaceChange={setPaceHours}
          onDepartureChange={setDepartureMinutes}
          tripDate={tripDate}
          onTripDateChange={handleTripDateChange}
          vehicle={crewPreferences.vehicle}
          onVehicleChange={handleVehicleChange}
          onOpenCrew={() => setCrewOpen(true)}
        />
        <WeatherCallout
          className="pointer-events-auto"
          callout={plan.callout}
          wetStop={wetStop}
          onShift={setDepartureMinutes}
        />
      </aside>

      <div
        className={cn(
          'pointer-events-none fixed right-4 z-20 hidden w-[360px] flex-col lg:flex',
          timelineOpen ? 'bottom-4 top-40' : 'bottom-4',
        )}
      >
        <section
          aria-label="Route timeline and automatic rest stops"
          className={cn(
            'pointer-events-auto flex flex-col overflow-hidden rounded-lg border-[1.5px] border-crisp-border bg-ticket-surface',
            timelineOpen && 'min-h-0 flex-1',
          )}
        >
          <header className="flex items-center justify-between gap-2 border-b-[1.5px] border-dashed border-crisp-border px-4 py-3">
            <div className="min-w-0">
              <h2 className="font-title text-title-md text-ink-primary">Route & rest stops</h2>
              <p className="font-label text-label-sm tabular-nums text-ink-secondary">
                {plan.stops.length} stops · {Math.round(plan.route.distanceMiles)} mi
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTimelineOpen((open) => !open)}
              aria-expanded={timelineOpen}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas px-2.5 font-label text-label-md text-ink-primary transition-colors duration-120 hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
            >
              {timelineOpen ? 'Hide' : 'Details'}
              <ChevronDown
                className={cn(
                  'size-4 transition-transform duration-120',
                  timelineOpen && 'rotate-180',
                )}
                aria-hidden="true"
              />
            </button>
          </header>
          {timelineOpen && (
            <div className="rc-scroll flex-1 overflow-y-auto p-3">
              <Timeline
                stops={plan.stops}
                selectedStopId={selectedStopId}
                onSelectStop={handleSelectStop}
                prioritizedAmenities={crewPreferences.amenities}
              />
            </div>
          )}
        </section>
      </div>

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
              <Timeline
                stops={plan.stops}
                selectedStopId={selectedStopId}
                onSelectStop={handleSelectStop}
                prioritizedAmenities={crewPreferences.amenities}
              />
            </div>
          </section>
        ) : (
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
                  plan.callout || wetStop
                    ? 'size-2 rounded-full bg-storm-crimson'
                    : 'size-2 rounded-full bg-highway-green'
                }
                aria-hidden="true"
              />
              {plan.stops.length} stops · {plan.callout || wetStop ? 'Rain on route' : 'Clear skies'} ·
              Swipe up for timeline
            </span>
          </button>
        )}
      </div>

      {planning && <PlanningOverlay />}

      <StopDetailDialog
        stop={selectedStop}
        departureMinutes={plan.departureMinutes}
        onClose={() => setSelectedStopId(null)}
      />

      <SavedTripsSheet
        open={savedTripsOpen}
        onOpenChange={setSavedTripsOpen}
        trips={savedItems}
        authUser={authUser}
        onOpenTrip={handleOpenTrip}
        onDeleteTrip={handleDeleteTrip}
        onOpenSignIn={() => {
          setSavedTripsOpen(false)
          setSignInOpen(true)
        }}
        onSignOut={handleSignOut}
      />
      <SignInDialog
        open={signInOpen}
        onOpenChange={setSignInOpen}
        onAuthenticated={handleAuthenticated}
      />
      <CrewPanel
        open={crewOpen}
        onOpenChange={setCrewOpen}
        preferences={crewPreferences}
        stops={plan.stops}
        onCrewDelta={handleCrewDelta}
        onAmenityToggle={handleAmenityToggle}
        onReset={handleCrewReset}
      />
      <RouteDialog
        open={routeDialogOpen}
        onOpenChange={setRouteDialogOpen}
        origin={origin}
        destination={destination}
        planning={planning}
        planError={planError}
        onOriginChange={handleOriginChange}
        onDestinationChange={handleDestinationChange}
        via={via}
        onViaChange={handleViaChange}
        onSwap={handleSwapPlaces}
        onPlan={() => void handlePlanTrip()}
        searchEnabled={!demoMode}
        showPlanButton={!demoMode}
      />
    </main>
  )
}

export default App
