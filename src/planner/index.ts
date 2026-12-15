import { OPEN_METEO_FORECAST_URL, OPEN_METEO_TIMEOUT_MS } from './constants'
import type { ForecastPoint, ForecastResult, ForecastSeries } from './types'

export * from './types'
export * from './constants'
export * from './util'

interface OpenMeteoHourly {
  readonly time: readonly string[]
  readonly temperature_2m: readonly (number | null)[]
  readonly precipitation_probability: readonly (number | null)[]
  readonly weather_code: readonly (number | null)[]
}

interface OpenMeteoLocation {
  readonly timezone: string
  readonly hourly: OpenMeteoHourly
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function isNullableNumberArray(value: unknown): value is readonly (number | null)[] {
  return (
    Array.isArray(value) &&
    value.every((item) => item === null || typeof item === 'number')
  )
}

function isOpenMeteoLocation(value: unknown): value is OpenMeteoLocation {
  if (!isRecord(value) || typeof value.timezone !== 'string') return false
  const hourly = value.hourly
  if (!isRecord(hourly)) return false
  return (
    isStringArray(hourly.time) &&
    isNullableNumberArray(hourly.temperature_2m) &&
    isNullableNumberArray(hourly.precipitation_probability) &&
    isNullableNumberArray(hourly.weather_code)
  )
}

/** Fetch hourly forecasts for every point in one Open-Meteo request. */
export async function fetchForecasts(args: {
  readonly points: readonly ForecastPoint[]
  readonly date: string
  readonly signal?: AbortSignal
}): Promise<ForecastResult> {
  if (args.points.length === 0) {
    return { forecasts: [], error: 'No forecast points.' }
  }
  const url = new URL(OPEN_METEO_FORECAST_URL)
  url.searchParams.set(
    'latitude',
    args.points.map((point) => point.coordinates.lat.toFixed(4)).join(','),
  )
  url.searchParams.set(
    'longitude',
    args.points.map((point) => point.coordinates.lon.toFixed(4)).join(','),
  )
  url.searchParams.set('hourly', 'temperature_2m,precipitation_probability,weather_code')
  url.searchParams.set('temperature_unit', 'fahrenheit')
  url.searchParams.set('timezone', 'auto')
  url.searchParams.set('start_date', args.date)
  url.searchParams.set('end_date', args.date)

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), OPEN_METEO_TIMEOUT_MS)
  const signal = args.signal
    ? AbortSignal.any([args.signal, controller.signal])
    : controller.signal

  try {
    const response = await fetch(url, { signal })
    if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`)
    const payload: unknown = await response.json()
    const locations = Array.isArray(payload) ? payload : [payload]
    if (locations.length !== args.points.length) {
      throw new Error('Open-Meteo returned a different number of locations')
    }
    const forecasts: ForecastSeries[] = args.points.map((point, index) => {
      const location = locations[index]
      if (!isOpenMeteoLocation(location)) {
        throw new Error('Open-Meteo returned an unexpected payload')
      }
      return {
        driveMinutesFromStart: point.driveMinutesFromStart,
        timeZone: location.timezone,
        times: location.hourly.time,
        temperaturesF: location.hourly.temperature_2m.map((value) => value ?? 60),
        precipitationChance: location.hourly.precipitation_probability.map(
          (value) => value ?? 0,
        ),
        weatherCodes: location.hourly.weather_code.map((value) => value ?? 0),
      }
    })
    return { forecasts, error: null }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { forecasts: [], error: null }
    }
    return { forecasts: [], error: 'Could not load the weather forecast.' }
  } finally {
    clearTimeout(timeout)
  }
}
