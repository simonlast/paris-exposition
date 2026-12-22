import { summit } from './flight.ts'
import { airspace, extent, places, stops, walkable, walkingEye, type Place, type View } from './model.ts'

type State = { view: View; index: number; site?: Place; screen: string }

// The address bar always holds the current view, so copying it shares it.
// The camera tuple stays readable. Optional state follows in the fragment.
export function bookmark({ view, index, site, screen }: State, options: URLSearchParams) {
  const { x, z, y, yaw, pitch } = view
  // Older releases read this flag. It says that the view is not on open ground.
  const aloft = Number(y > walkingEye + 0.001 || !walkable(x, z))
  const coords = [index, x, z, y, yaw % 360, pitch, aloft, site ? places.indexOf(site) : -1, screen]
    .map((v) => (typeof v === 'number' ? +v.toFixed(4) : v))
    .join(',')
  const more = options.toString()
  return '#' + coords + (more && '&' + more)
}

export function parseBookmark(hash: string) {
  const [pose, ...options] = hash.slice(1).split('&')
  const parts = pose.split(',')
  const [index, x, z, y, yaw, pitch, f, p] = parts.slice(0, 8).map(Number)
  // Only the station of a photograph from an aeroplane may lie above the map,
  // with its picture open or through its lens.
  const sky = options.some((o) => /^(match|fov)=/.test(o)) ? airspace : undefined
  if (
    parts.length !== 9 ||
    !stops[index] ||
    ![x, z, y, yaw, pitch, f, p].every(Number.isFinite) ||
    x < (sky ?? extent).west ||
    x > extent.east ||
    z < -424 ||
    z > (sky?.south ?? 640) ||
    // Not under the river. A tripod may stand lower than a visitor's eye.
    y < (f ? -6.1 : 0) ||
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
    site: places[p],
    screen,
    options: new URLSearchParams(options.join('&')),
  }
}
