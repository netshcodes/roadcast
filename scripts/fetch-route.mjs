/**
 * Refresh the cached Charlotte to Chicago route geometry in src/trip/constants.ts.
 *
 *   node scripts/fetch-route.mjs
 *   EPSILON_METERS=250 node scripts/fetch-route.mjs --print
 *
 * OSRM is the network source. The printed arrays are the offline fallback the
 * app ships with, so copy them into constants.ts after a refresh.
 */
import { writeFile } from 'node:fs/promises'

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving'
const CHARLOTTE = [-80.8431, 35.2271]
const CHICAGO = [-87.6298, 41.8781]
const CINCINNATI = [-84.512, 39.1031]
const EPSILON_METERS = Number(process.env.EPSILON_METERS ?? 500)
const SHOULD_PRINT = process.argv.includes('--print')

function segmentDistance(point, start, end) {
  const lat0 = (((start[1] + end[1]) / 2) * Math.PI) / 180
  const toXY = (value) => [
    (value[0] - start[0]) * 111320 * Math.cos(lat0),
    (value[1] - start[1]) * 110540,
  ]
  const [px, py] = toXY(point)
  const [ex, ey] = toXY(end)
  const lengthSq = ex * ex + ey * ey
  if (lengthSq === 0) return Math.hypot(px, py)
  const t = Math.max(0, Math.min(1, (px * ex + py * ey) / lengthSq))
  return Math.hypot(px - ex * t, py - ey * t)
}

function simplify(points, epsilonMeters) {
  if (points.length <= 2) return points
  const keep = new Array(points.length).fill(false)
  keep[0] = true
  keep[points.length - 1] = true
  const stack = [[0, points.length - 1]]
  while (stack.length > 0) {
    const range = stack.pop()
    if (!range) break
    const [startIndex, endIndex] = range
    let farthestDistance = 0
    let farthestIndex = -1
    for (let index = startIndex + 1; index < endIndex; index += 1) {
      const distance = segmentDistance(points[index], points[startIndex], points[endIndex])
      if (distance > farthestDistance) {
        farthestDistance = distance
        farthestIndex = index
      }
    }
    if (farthestIndex !== -1 && farthestDistance > epsilonMeters) {
      keep[farthestIndex] = true
      stack.push([startIndex, farthestIndex], [farthestIndex, endIndex])
    }
  }
  return points.filter((_, index) => keep[index])
}

async function fetchRoute(waypoints) {
  const coordinates = waypoints.map((point) => point.join(',')).join(';')
  const response = await fetch(
    `${OSRM_BASE}/${coordinates}?overview=full&geometries=geojson`,
  )
  if (!response.ok) throw new Error(`OSRM answered ${response.status}`)
  const payload = await response.json()
  if (payload.code !== 'Ok' || !payload.routes?.[0]) {
    throw new Error(`OSRM returned ${payload.code}`)
  }
  const route = payload.routes[0]
  return {
    coordinates: route.geometry.coordinates,
    miles: route.distance / 1609.344,
  }
}

function formatRoutes(name, points) {
  const lines = points.map(
    ([lon, lat]) => `  { lat: ${lat.toFixed(4)}, lon: ${lon.toFixed(4)} },`,
  )
  return `export const ${name} = [\n${lines.join('\n')}\n] satisfies readonly Coordinates[]\n`
}

const tolls = await fetchRoute([CHARLOTTE, CHICAGO])
const noTolls = await fetchRoute([CHARLOTTE, CINCINNATI, CHICAGO])

const output = {
  epsilonMeters: EPSILON_METERS,
  tolls: {
    miles: Number(tolls.miles.toFixed(1)),
    full: tolls.coordinates.length,
    simplified: simplify(tolls.coordinates, EPSILON_METERS).length,
  },
  noTolls: {
    miles: Number(noTolls.miles.toFixed(1)),
    full: noTolls.coordinates.length,
    simplified: simplify(noTolls.coordinates, EPSILON_METERS).length,
  },
}
console.log(JSON.stringify(output, null, 2))

await writeFile(
  'artifacts/verify-roadcast/routing/route-paths.json',
  JSON.stringify(
    {
      tolls: simplify(tolls.coordinates, EPSILON_METERS),
      noTolls: simplify(noTolls.coordinates, EPSILON_METERS),
    },
    null,
    2,
  ),
)

if (SHOULD_PRINT) {
  console.log(formatRoutes('ROUTE_PATH', simplify(tolls.coordinates, EPSILON_METERS)))
  console.log(formatRoutes('NO_TOLL_PATH', simplify(noTolls.coordinates, EPSILON_METERS)))
}
