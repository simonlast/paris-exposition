import { summit } from './flight.ts'
import {
  airspace,
  extent,
  flightFloor,
  places,
  stops,
  walkable,
  walkingEye,
  type Place,
  type View,
} from './model.ts'

type State = { view: View; index: number; site?: Place; air: boolean; screen: string }

// The address bar always holds the current view, so copying it shares it.
// The camera tuple stays readable. Optional state follows in the fragment.
export function bookmark({ view, index, site, air, screen }: State, options: URLSearchParams) {
  const { x, z, y, yaw, pitch } = view
  const coords = [index, x, z, y, yaw % 360, pitch, +air, site ? places.indexOf(site) : -1, screen]
    .map((v) => (typeof v === 'number' ? +v.toFixed(4) : v))
    .join(',')
  const more = options.toString()
  return '#' + coords + (more && '&' + more)
}

export function parseBookmark(hash: string) {
  const [pose, ...options] = hash.slice(1).split('&')
  const parts = pose.split(',')
  const [index, x, z, y, yaw, pitch, f, p] = parts.slice(0, 8).map(Number)
  // Only a photograph taken from an aeroplane may stand above the map.
  const sky = options.some((o) => o.startsWith('match=')) ? airspace : undefined
  if (
    parts.length !== 9 ||
    !stops[index] ||
    ![x, z, y, yaw, pitch, f, p].every(Number.isFinite) ||
    x < (sky ?? extent).west ||
    x > extent.east ||
    z < -424 ||
    z > (sky?.south ?? 640) ||
    y < (f ? Math.min(walkingEye, flightFloor(x, z)) : walkingEye) ||
    y > (sky?.top ?? summit.y) ||
    Math.abs(pitch) > 86 ||
    ![0, 1].includes(f) ||
    (!f && !walkable(x, z))
  )
    return
  // Comparisons once had a page of their own. Its links still open.
  const screen = parts[8]
  if (!['explore', 'map', 'archive', 'comparisons'].includes(screen)) return
  return {
    view: { x, z, y, yaw, pitch },
    index,
    air: !!f,
    site: places[p],
    screen,
    options: new URLSearchParams(options.join('&')),
  }
}
