import { Bath, Coffee, Fuel, UtensilsCrossed, Zap } from 'lucide-react'
import {
  isWetCondition,
  WEATHER_CONDITION_LABELS,
  type RestStopService,
  type TripPlan,
  type WeatherCondition,
} from '@/trip'

/** Icons and labels for amenities at a rest stop. */
export const SERVICE_ICONS = {
  fuel: Fuel,
  food: UtensilsCrossed,
  coffee: Coffee,
  restroom: Bath,
  ev: Zap,
} satisfies Record<RestStopService, typeof Fuel>

export const SERVICE_LABELS = {
  fuel: 'Fuel',
  food: 'Food',
  coffee: 'Coffee',
  restroom: 'Rest area',
  ev: 'EV charging',
} satisfies Record<RestStopService, string>

/** CartoDB Positron tiles, shared by every Leaflet map. */
export const MAP_TILE_URL =
  'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
export const MAP_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'

/** Escape a value before it goes into marker HTML. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

/** Weather-track colors for the departure dial: green, marigold, crimson. */
export const WEATHER_TRACK_COLORS = {
  clear: '#A7F3D0',
  'partly-cloudy': '#D97706',
  rain: '#BE123C',
  storm: '#881337',
} satisfies Record<WeatherCondition, string>

/** Slider announcement, e.g. `Depart 7:00 AM, arrive 5:40 PM CT, light rain near Indianapolis`. */
export function buildSliderValueText(plan: TripPlan): string {
  const wetStop = plan.stops.find((stop) => isWetCondition(stop.weather.condition))
  if (!wetStop) {
    return `Depart ${plan.departureLabel}, arrive ${plan.arrivalLabel}, clear skies`
  }
  return `Depart ${plan.departureLabel}, arrive ${plan.arrivalLabel}, ${WEATHER_CONDITION_LABELS[wetStop.weather.condition]} near ${wetStop.name}`
}

/** True when the user asked the OS to reduce motion. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
