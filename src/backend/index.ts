import { createClient } from '@aws-amplifygen3/backend-client-js'
import { BACKEND_NOT_CONFIGURED, TRIPS_TABLE, TRIP_STOPS_TABLE } from './constants'
import {
  buildShareUrl,
  createShareSlug,
  isTripRow,
  isTripStopRow,
  toAuthUser,
  toTripInsert,
  toTripStopInsert,
} from './util'
import type {
  AuthUser,
  BackendResult,
  NewTrip,
  NewTripStop,
  SharedTrip,
  SignInArgs,
  SignUpArgs,
  TripRow,
  TripTollUpdate,
} from './types'

export * from './types'

let client: ReturnType<typeof createClient> | null = null

/** The browser client, or null when the build has no backend URL and key. */
export function getBackendClient(): ReturnType<typeof createClient> | null {
  if (client) return client
  const url = import.meta.env.AMPLIFY_BACKEND_URL
  const key = import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
  if (!url || !key) return null
  client = createClient(url, key)
  return client
}

/** Whether this build has the backend URL and publishable key. */
export function isBackendConfigured(): boolean {
  return getBackendClient() !== null
}

export async function getSessionUser(): Promise<BackendResult<AuthUser | null>> {
  const backend = getBackendClient()
  if (!backend) return { data: null, error: BACKEND_NOT_CONFIGURED }
  const { data, error } = await backend.auth.getSession()
  if (error) return { data: null, error: error.message }
  const user = data.session?.user
  return { data: user ? toAuthUser(user) : null, error: null }
}

export async function signIn(args: SignInArgs): Promise<BackendResult<AuthUser>> {
  const backend = getBackendClient()
  if (!backend) return { data: null, error: BACKEND_NOT_CONFIGURED }
  const { data, error } = await backend.auth.signIn.email({
    email: args.email,
    password: args.password,
  })
  if (error) return { data: null, error: error.message }
  if (!data.user) return { data: null, error: 'Sign-in did not return a user.' }
  return { data: toAuthUser(data.user), error: null }
}

export async function signUp(
  args: SignUpArgs,
): Promise<BackendResult<{ readonly user: AuthUser | null }>> {
  const backend = getBackendClient()
  if (!backend) return { data: null, error: BACKEND_NOT_CONFIGURED }
  const { data, error } = await backend.auth.signUp.email({
    email: args.email,
    password: args.password,
    name: args.name,
    callbackURL: window.location.origin,
  })
  if (error) return { data: null, error: error.message }
  return { data: { user: data.user ? toAuthUser(data.user) : null }, error: null }
}

export async function signOut(): Promise<BackendResult<{ readonly signedOut: boolean }>> {
  const backend = getBackendClient()
  if (!backend) return { data: null, error: BACKEND_NOT_CONFIGURED }
  const { error } = await backend.auth.signOut()
  if (error) return { data: null, error: error.message }
  return { data: { signedOut: true }, error: null }
}

export async function listSavedTrips(): Promise<BackendResult<readonly TripRow[]>> {
  const backend = getBackendClient()
  if (!backend) return { data: null, error: BACKEND_NOT_CONFIGURED }
  const { data, error } = await backend
    .from(TRIPS_TABLE)
    .select('*')
    .order('created_at', { ascending: false })
  if (error) return { data: null, error: error.message }
  if (!Array.isArray(data)) return { data: null, error: 'Unexpected trips response.' }
  return { data: data.filter(isTripRow), error: null }
}

export async function saveTrip(args: {
  readonly trip: NewTrip
  readonly stops: readonly NewTripStop[]
}): Promise<BackendResult<TripRow>> {
  const backend = getBackendClient()
  if (!backend) return { data: null, error: BACKEND_NOT_CONFIGURED }
  const { data: inserted, error } = await backend
    .from(TRIPS_TABLE)
    .insert(toTripInsert(args.trip))
    .select()
    .single()
  if (error) return { data: null, error: error.message }
  if (!isTripRow(inserted)) return { data: null, error: 'Unexpected saved trip response.' }

  if (args.stops.length > 0) {
    const stopRows = args.stops.map((stop) =>
      toTripStopInsert({ tripId: inserted.id, stop }),
    )
    const { error: stopsError } = await backend.from(TRIP_STOPS_TABLE).insert(stopRows)
    if (stopsError) {
      await backend.from(TRIPS_TABLE).delete().eq('id', inserted.id)
      return { data: null, error: stopsError.message }
    }
  }
  return { data: inserted, error: null }
}

export async function deleteTrip(args: {
  readonly tripId: string
}): Promise<BackendResult<{ readonly deleted: boolean }>> {
  const backend = getBackendClient()
  if (!backend) return { data: null, error: BACKEND_NOT_CONFIGURED }
  const { error } = await backend.from(TRIPS_TABLE).delete().eq('id', args.tripId)
  if (error) return { data: null, error: error.message }
  return { data: { deleted: true }, error: null }
}

export async function updateTripTolls(
  args: TripTollUpdate,
): Promise<BackendResult<TripRow>> {
  const backend = getBackendClient()
  if (!backend) return { data: null, error: BACKEND_NOT_CONFIGURED }
  const patch = {
    toll_status: args.tollStatus,
    detected_tolls: args.detectedTolls,
    ...(args.tollReminderEnabled === undefined
      ? {}
      : { toll_reminder_enabled: args.tollReminderEnabled }),
  }
  const { data, error } = await backend
    .from(TRIPS_TABLE)
    .update(patch)
    .eq('id', args.tripId)
    .select()
    .single()
  if (error) return { data: null, error: error.message }
  if (!isTripRow(data)) return { data: null, error: 'Unexpected updated trip response.' }
  return { data, error: null }
}

export async function createShareLink(args: {
  readonly tripId: string
  readonly origin: string
}): Promise<BackendResult<{ readonly shareSlug: string; readonly shareUrl: string }>> {
  const backend = getBackendClient()
  if (!backend) return { data: null, error: BACKEND_NOT_CONFIGURED }
  const shareSlug = createShareSlug()
  const { data, error } = await backend
    .from(TRIPS_TABLE)
    .update({ is_public: true, share_slug: shareSlug })
    .eq('id', args.tripId)
    .select()
    .single()
  if (error) return { data: null, error: error.message }
  if (!isTripRow(data) || !data.share_slug) {
    return { data: null, error: 'Unexpected share link response.' }
  }
  return {
    data: {
      shareSlug: data.share_slug,
      shareUrl: buildShareUrl({ slug: data.share_slug, origin: args.origin }),
    },
    error: null,
  }
}

export async function getSharedTrip(args: {
  readonly shareSlug: string
}): Promise<BackendResult<SharedTrip>> {
  const backend = getBackendClient()
  if (!backend) return { data: null, error: BACKEND_NOT_CONFIGURED }
  const { data: trip, error } = await backend
    .from(TRIPS_TABLE)
    .select('*')
    .eq('share_slug', args.shareSlug)
    .eq('is_public', true)
    .maybeSingle()
  if (error) return { data: null, error: error.message }
  if (!isTripRow(trip)) return { data: null, error: 'That shared trip was not found.' }

  const { data: stops, error: stopsError } = await backend
    .from(TRIP_STOPS_TABLE)
    .select('*')
    .eq('trip_id', trip.id)
    .order('stop_order', { ascending: true })
  if (stopsError) return { data: null, error: stopsError.message }
  if (!Array.isArray(stops)) return { data: null, error: 'Unexpected trip stops response.' }
  return { data: { trip, stops: stops.filter(isTripStopRow) }, error: null }
}
