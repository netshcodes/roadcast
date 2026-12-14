import { useEffect, useRef, type RefObject } from 'react'
import * as L from 'leaflet'
import {
  isWetCondition,
  NO_TOLL_ROUTE,
  ROUTE_PATH,
  TOLL_ROUTE,
  WEATHER_CONDITION_LABELS,
  type Coordinates,
  type RouteOption,
  type TollMode,
  type TripStop,
} from '@/trip'

const TILE_URL = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'

interface RouteMapProps {
  readonly stops: readonly TripStop[]
  readonly route: RouteOption
  readonly tollMode: TollMode
  readonly selectedStopId: string | null
  readonly onSelectStop: (stopId: string) => void
  readonly mapRef: RefObject<L.Map | null>
}

function toLatLngs(path: readonly Coordinates[]): L.LatLng[] {
  return path.map((point) => L.latLng(point.lat, point.lon))
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function markerHtml(args: {
  readonly stop: TripStop
  readonly selected: boolean
}): string {
  const wet = isWetCondition(args.stop.weather.condition)
  const conditionLabel = WEATHER_CONDITION_LABELS[args.stop.weather.condition]
  const eta = args.stop.localEtaLabel.replace(/ (ET|CT)$/, '')
  const pillTone = wet
    ? 'border-[#BE123C] bg-[#BE123C] text-white'
    : 'border-[#CBD5E1] bg-white text-[#111827]'
  const dotTone = wet
    ? 'bg-[#BE123C]'
    : args.stop.kind === 'rest'
      ? 'bg-[#D97706]'
      : 'bg-[#0B6E4F]'
  const ring = args.selected ? 'ring-2 ring-[#0B6E4F] ring-offset-2' : ''
  const label = `${args.stop.name}, ${args.stop.state}, ${args.stop.localEtaLabel}, ${args.stop.weather.tempF} degrees, ${conditionLabel}`
  return `<button type="button" class="pointer-events-auto flex flex-col items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E4F]" aria-label="${escapeHtml(label)}">
    <span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full border-[1.5px] px-2.5 py-1 text-[12px] font-semibold tabular-nums ${pillTone} ${ring}">
      <span class="size-2 rounded-full ${dotTone}" aria-hidden="true"></span>
      ${escapeHtml(eta)} · ${args.stop.weather.tempF}°F
    </span>
    <span class="mt-1 size-2.5 rounded-full border-2 border-white ${dotTone}" aria-hidden="true"></span>
  </button>`
}

export function RouteMap({
  stops,
  route,
  tollMode,
  selectedStopId,
  onSelectStop,
  mapRef,
}: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const map = L.map(container, { zoomControl: false })
    mapRef.current = map
    L.tileLayer(TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 20,
    }).addTo(map)

    const isDesktop = window.matchMedia('(min-width: 1024px)').matches
    map.fitBounds(L.latLngBounds(toLatLngs(ROUTE_PATH)), {
      paddingTopLeft: isDesktop ? [420, 80] : [24, 260],
      paddingBottomRight: isDesktop ? [80, 160] : [24, 300],
    })

    const handleResize = () => map.invalidateSize()
    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
      map.remove()
      mapRef.current = null
    }
  }, [mapRef])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const layers = L.layerGroup().addTo(map)
    const alternateRoute = tollMode === 'tolls' ? NO_TOLL_ROUTE : TOLL_ROUTE
    const noTollsActive = tollMode === 'no-tolls'

    L.polyline(toLatLngs(alternateRoute.path), {
      color: noTollsActive ? '#0B6E4F' : '#4B5563',
      weight: noTollsActive ? 5.5 : 3.5,
      dashArray: noTollsActive ? undefined : '7 6',
      opacity: 0.9,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(layers)

    L.polyline(toLatLngs(route.path), {
      color: '#FFFFFF',
      weight: 10,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(layers)

    L.polyline(toLatLngs(route.path), {
      color: '#E84A27',
      weight: 5.5,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(layers)

    for (const stop of stops) {
      const marker = L.marker([stop.coordinates.lat, stop.coordinates.lon], {
        icon: L.divIcon({
          className: 'roadcast-map-pin',
          html: markerHtml({ stop, selected: stop.id === selectedStopId }),
          iconSize: [0, 0],
        }),
        keyboard: false,
        title: `${stop.name}, ${stop.state}`,
      }).addTo(layers)
      const button = marker.getElement()?.querySelector('button')
      button?.addEventListener('click', () => onSelectStop(stop.id))
    }

    return () => {
      layers.remove()
    }
  }, [mapRef, onSelectStop, route, selectedStopId, stops, tollMode])

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-0 bg-atlas-canvas"
      role="region"
      aria-label="Interactive highway route map from Charlotte to Chicago"
    />
  )
}
