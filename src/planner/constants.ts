/** Open-Meteo's public forecast endpoint, no key. */
export const OPEN_METEO_FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'

/** Open-Meteo's forecast horizon, today included. */
export const FORECAST_HORIZON_DAYS = 16

/** Give up on a slow forecast request after this long. */
export const OPEN_METEO_TIMEOUT_MS = 15000

/** Spacing between forecast points along the route. */
export const FORECAST_POINT_MINUTES = 60

/** Keep at least this much driving after the final rest stop. */
export const MIN_LEG_MINUTES = 30

/** Nominal reading when a forecast hour is missing. */
export const FALLBACK_WEATHER = {
  tempF: 60,
  condition: 'partly-cloudy',
  precipitationChance: 0,
} as const
