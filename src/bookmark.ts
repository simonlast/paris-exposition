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
} from './model'

export const revision = import.meta.env.VITE_BUILD?.slice(0, 12) || 'local'
type State = { view: View; index: number; site?: Place; air: boolean; screen: string }

// Keep the core camera tuple readable. Optional panel state lives in the same fragment.
export function bookmark({ view, index, site, air, screen }: State, options: URLSearchParams) {
  const url = new URL(location.pathname, location.origin)
  if (revision !== 'local') url.searchParams.set('v', revision)
  const { x, z, y, yaw, pitch } = view
  const coords = [index, x, z, y, yaw % 360, pitch, +air, site ? places.indexOf(site) : -1, screen]
    .map((v) => (typeof v === 'number' ? +v.toFixed(4) : v))
    .join(',')
  options.set('build', revision)
  options.set(
    'vp',
    [innerWidth, innerHeight, devicePixelRatio, Number(navigator.maxTouchPoints > 0)].join('x'),
  )
  url.hash = coords + '&' + options.toString()
  return url.href
}

export function parseBookmark(hash: string) {
  const [pose, ...options] = hash.slice(1).split('&')
  const parts = pose.split(',')
  const [index, x, z, y, yaw, pitch, f, p] = parts.slice(0, 8).map(Number)
  if (
    parts.length !== 9 ||
    !stops[index] ||
    ![x, z, y, yaw, pitch, f, p].every(Number.isFinite) ||
    x < (f ? airspace : extent).west ||
    x > extent.east ||
    z < airspace.north ||
    z > (f ? airspace.south : 631) ||
    y < (f ? flightFloor(x, z) : walkingEye) ||
    y > airspace.top ||
    Math.abs(pitch) > 86 ||
    ![0, 1].includes(f) ||
    (!f && !walkable(x, z))
  )
    return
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
