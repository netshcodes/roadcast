import { useEffect, useRef } from 'react'
import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { coordinatesAtFraction, ROUTE_PATH, US_MAP_BOUNDS } from '@/trip'
import { cn } from '@/lib/utils'
import { escapeHtml, MAP_TILE_ATTRIBUTION, MAP_TILE_URL } from './helpers'

export interface CompletedRouteMarker {
  readonly id: string
  readonly label: string
  readonly fraction: number
}

interface CompletedRouteMapProps {
  readonly markers: readonly CompletedRouteMarker[]
  readonly className?: string
}

export function CompletedRouteMap({ markers, className }: CompletedRouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const usBounds = L.latLngBounds(
      [US_MAP_BOUNDS.southWest.lat, US_MAP_BOUNDS.southWest.lon],
      [US_MAP_BOUNDS.northEast.lat, US_MAP_BOUNDS.northEast.lon],
    )
    const map = L.map(container, {
      zoomControl: false,
      worldCopyJump: true,
      maxBounds: usBounds,
      maxBoundsViscosity: 1,
    })
    L.tileLayer(MAP_TILE_URL, {
      attribution: MAP_TILE_ATTRIBUTION,
      maxZoom: 19,
      className: 'roadcast-map-tiles',
    }).addTo(map)

    const latlngs = ROUTE_PATH.map((point) => L.latLng(point.lat, point.lon))
    map.fitBounds(L.latLngBounds(latlngs), { padding: [24, 24] })
    map.setMinZoom(map.getBoundsZoom(usBounds))

    L.polyline(latlngs, {
      color: '#FFFFFF',
      weight: 10,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map)
    L.polyline(latlngs, {
      color: '#0B6E4F',
      weight: 5.5,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map)

    const markersLayer = L.layerGroup().addTo(map)
    for (const marker of markers) {
      const point = coordinatesAtFraction({ path: ROUTE_PATH, fraction: marker.fraction })
      L.marker([point.lat, point.lon], {
        icon: L.divIcon({
          className: 'roadcast-map-pin',
          html: `<span class="absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border-[1.5px] border-rest-marigold bg-rest-marigold-container px-2.5 py-1 text-[12px] font-semibold tabular-nums text-on-rest-marigold-container">${escapeHtml(marker.label)}</span>`,
          iconSize: [0, 0],
        }),
        keyboard: false,
        title: marker.label,
      }).addTo(markersLayer)
    }

    const handleResize = () => map.invalidateSize()
    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
      map.remove()
    }
  }, [markers])

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Completed route map with toll plazas"
      className={cn(
        'h-48 w-full overflow-hidden rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas',
        className,
      )}
    />
  )
}
