// How near a visitor can come to a place, so that nothing is shipped that is too fine to be
// seen from anywhere. Inside the fair that is no distance at all. Beyond its edge the eye has
// to stay above a slope that rises with the distance (riseBeyond in src/fair.ts), and the
// photographs were taken from places of their own, some with a long lens.
import { beyond, riseBeyond } from '../src/fair.ts'
import { comparisonViews } from '../src/matches.ts'

// A screen of 2,160 lines, a lens a little longer than a visitor has, and half a dot off.
const lines = 2160,
  half = Math.tan((45 / 2) * (Math.PI / 180))
export const slope = half / lines
const rise = riseBeyond(1) - riseBeyond(0)
const photographs = comparisonViews.map(({ x, y, z, fov }) => ({
  x,
  y,
  z,
  // A longer lens brings things nearer.
  by: Math.min(1, Math.tan((fov / 2) * (Math.PI / 180)) / half),
}))
/** The least distance between any eye and a ball, in metres as with the common lens. */
export function nearest(x, y, z, r) {
  const out = beyond(x, z)
  if (out <= r) return 0
  // From the edge, or from the slope over it, whichever is nearer.
  let least = Math.max(0, Math.min(out, (riseBeyond(out) - y) / Math.hypot(1, rise)) - r)
  for (const eye of photographs) {
    if (!least) break
    least = Math.min(least, eye.by * Math.max(0, Math.hypot(x - eye.x, y - eye.y, z - eye.z) - r))
  }
  return least
}
