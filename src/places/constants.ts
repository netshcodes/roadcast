import { DEFAULT_DESTINATION, DEFAULT_ORIGIN } from '@/trip'
import type { PlaceSuggestion } from './types'

/** Nominatim's public search endpoint, no key. */
export const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search'
export const NOMINATIM_RESULT_LIMIT = 5

/** Longitude boundaries for the four US time zones, west to east. */
export const TIME_ZONE_LONGITUDES = {
  pacific: -118,
  mountain: -102,
  central: -85,
} as const

/** Offline matches for the demo corridor and a few nearby cities. */
export const DEMO_PLACES = [
  {
    id: 'charlotte-nc',
    label: 'Charlotte, North Carolina, United States',
    shortLabel: `${DEFAULT_ORIGIN.name}, ${DEFAULT_ORIGIN.state}`,
    name: DEFAULT_ORIGIN.name,
    state: DEFAULT_ORIGIN.state,
    coordinates: DEFAULT_ORIGIN.coordinates,
    timeZone: DEFAULT_ORIGIN.timeZone,
  },
  {
    id: 'chicago-il',
    label: 'Chicago, Illinois, United States',
    shortLabel: `${DEFAULT_DESTINATION.name}, ${DEFAULT_DESTINATION.state}`,
    name: DEFAULT_DESTINATION.name,
    state: DEFAULT_DESTINATION.state,
    coordinates: DEFAULT_DESTINATION.coordinates,
    timeZone: DEFAULT_DESTINATION.timeZone,
  },
  {
    id: 'indianapolis-in',
    label: 'Indianapolis, Indiana, United States',
    shortLabel: 'Indianapolis, IN',
    name: 'Indianapolis',
    state: 'IN',
    coordinates: { lat: 39.7684, lon: -86.1581 },
    timeZone: 'America/New_York',
  },
  {
    id: 'nashville-tn',
    label: 'Nashville, Tennessee, United States',
    shortLabel: 'Nashville, TN',
    name: 'Nashville',
    state: 'TN',
    coordinates: { lat: 36.1627, lon: -86.7816 },
    timeZone: 'America/Chicago',
  },
  {
    id: 'louisville-ky',
    label: 'Louisville, Kentucky, United States',
    shortLabel: 'Louisville, KY',
    name: 'Louisville',
    state: 'KY',
    coordinates: { lat: 38.2527, lon: -85.7585 },
    timeZone: 'America/New_York',
  },
] satisfies readonly PlaceSuggestion[]
