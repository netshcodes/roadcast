/** Overpass's public interpreter endpoint, no key. */
export const OVERPASS_ENDPOINT = 'https://overpass-api.de/api/interpreter'

/** Capacity responses worth retrying instead of giving up. */
export const OVERPASS_RETRYABLE_STATUSES = [429, 502, 503, 504] as const

/** First backoff wait; each retry doubles it. */
export const OVERPASS_RETRY_BASE_MS = 750

/** Total tries, including the first. The overall request timeout still bounds all of them. */
export const OVERPASS_MAX_ATTEMPTS = 3
