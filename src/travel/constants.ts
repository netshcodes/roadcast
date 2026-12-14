import type { PastTrip, TollPassOption } from './types'

/** Passes the toll-pass selector offers, in display order. */
export const TOLL_PASS_OPTIONS = [
  { id: 'I-PASS', label: 'I-PASS' },
  { id: 'E-ZPass', label: 'E-ZPass' },
  { id: 'SunPass', label: 'SunPass' },
  { id: 'TxTag', label: 'TxTag' },
  { id: 'FasTrak', label: 'FasTrak' },
  { id: 'Pay by plate', label: 'Pay by plate' },
] satisfies readonly TollPassOption[]

/** Default selection on a new account. */
export const DEFAULT_TOLL_PASSES = ['I-PASS'] satisfies readonly string[]

/** Completed trips for the demo, matching the Stitch home screen. */
export const DEMO_PAST_TRIPS = [
  {
    id: 'charlotte-chicago',
    routeLabel: 'Charlotte, NC → Chicago, IL',
    dateLabel: 'Dec 10, 2026',
    distanceMiles: 755,
    tollStatus: 'unpaid',
    tollTotalCents: 1850,
    tollPass: null,
    tollMode: 'tolls',
    departureMinutes: 420,
    paceHours: 2.5,
    plazas: [
      {
        id: 'wv-turnpike',
        name: 'West Virginia Turnpike',
        highway: 'I-77 N',
        amountCents: 850,
        passedAtLabel: 'Passed 10:42 AM at Ghent Toll Plaza',
        paid: false,
      },
      {
        id: 'chicago-skyway',
        name: 'Chicago Skyway Toll Bridge',
        highway: 'I-90 W',
        amountCents: 1000,
        passedAtLabel: 'Passed 5:18 PM at Skyway Main Plaza',
        paid: false,
      },
    ],
  },
  {
    id: 'mooresville-asheville',
    routeLabel: 'Mooresville, NC → Asheville, NC',
    dateLabel: 'Nov 24, 2026',
    distanceMiles: 128,
    tollStatus: 'none',
    tollTotalCents: 0,
    tollPass: null,
    tollMode: 'no-tolls',
    departureMinutes: 540,
    paceHours: 2.5,
    plazas: [],
  },
  {
    id: 'chicago-minneapolis',
    routeLabel: 'Chicago, IL → Minneapolis, MN',
    dateLabel: 'Nov 2, 2026',
    distanceMiles: 408,
    tollStatus: 'paid',
    tollTotalCents: 1400,
    tollPass: 'I-PASS',
    tollMode: 'tolls',
    departureMinutes: 480,
    paceHours: 3,
    plazas: [
      {
        id: 'illinois-tollway',
        name: 'Illinois Tollway',
        highway: 'I-90 W',
        amountCents: 800,
        passedAtLabel: 'Passed 10:05 AM at Elgin Plaza',
        paid: true,
      },
      {
        id: 'skyway-north',
        name: 'Chicago Skyway',
        highway: 'I-90 W',
        amountCents: 600,
        passedAtLabel: 'Passed 9:12 AM at Skyway Main Plaza',
        paid: true,
      },
    ],
  },
] satisfies readonly PastTrip[]
