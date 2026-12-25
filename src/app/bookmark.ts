import {
  airspace,
  extent,
  places,
  stops,
  walkable,
  walkingEye,
  type Place,
  type View,
} from '../world/model.ts'
import { underRoom } from '../world/quayFloor.ts'

type State = { view: View; index: number; site?: Place; screen: string }

// The address bar always holds the current view, so copying it shares it.
// The camera tuple stays readable. Optional state follows in the fragment.
export function bookmark({ view, index, site, screen }: State, options: URLSearchParams) {
  const { x, z, y, yaw, pitch } = view
  // Older releases read this flag. It says that the view is not on open ground.
  // Or that it is lower than anyone stands, at a camera by the river.
  // Two stands for the passages under the bridge.
  const aloft = view.low ? 2 : Number(y > walkingEye + 0.001 || y < 0 || !walkable(x, z))
  const coords = [index, x, z, y, yaw % 360, pitch, aloft, site ? places.indexOf(site) : -1, screen]
    .map((v) => (typeof v === 'number' ? +v.toFixed(4) : v))
    .join(',')
  const more = options.toString()
  return '#' + coords + (more && '&' + more)
}

export function parseBookmark(hash: string) {
  const [pose, ...options] = hash.slice(1).split('&')
  const parts = pose.split(',')
  // Many shared links stop after the camera.
  if (parts.length === 7) parts.push('-1', 'explore')
  const [index, x, z, y, yaw, pitch, f, p] = parts.slice(0, 8).map(Number)
  if (
    parts.length !== 9 ||
    !stops[index] ||
    ![x, z, y, yaw, pitch, f, p].every(Number.isFinite) ||
    x < (f ? airspace : extent).west ||
    x > extent.east ||
    // The camera of October 1925 looked at the fair from further north, 664 m up.
    z < (f && y > 600 ? -840 : airspace.north) ||
    z > (f ? airspace.south : 640) ||
    // Not under the river. A tripod may stand lower than a visitor's eye.
    y < (f ? -6.1 : 0) ||
    // Only the plate that looks straight down stands higher than a visitor can go.
    (pitch < -86 ? pitch < -90 || y > 2300 : y > airspace.top || pitch > 86) ||
    ![0, 1, 2].includes(f) ||
    (!f && !walkable(x, z)) ||
    (f === 2 && !underRoom(x, z))
  )
    return
  // Comparisons once had a page of their own. Its links still open.
  const screen = parts[8]
  if (!['explore', 'map', 'archive', 'comparisons'].includes(screen)) return
  return {
    view: { x, z, y, yaw, pitch, ...(f === 2 && { low: true }) },
    index,
    site: places[p],
    screen,
    options: new URLSearchParams(options.join('&')),
  }
}
