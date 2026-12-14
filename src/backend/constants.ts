/** Data API tables owned by the RoadCast backend. */
export const TRIPS_TABLE = 'trips'
export const TRIP_STOPS_TABLE = 'trip_stops'

/** Unambiguous characters for short share links. */
export const SHARE_SLUG_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'
export const SHARE_SLUG_LENGTH = 10

/** Message shown when the build has no Amplify backend configured. */
export const BACKEND_NOT_CONFIGURED =
  'The Amplify backend is not configured for this build.'
