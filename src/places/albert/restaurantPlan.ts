import { levels } from './quayLevels.ts'
import { toPlate } from './plan.ts'

// The village restaurant (A128) over the low quay, on plate IX: x east, z south.
// Outline and roofs are read from the air photograph A-144_0024, whose camera
// was set on the school and the town hall. The heights over the quay and the
// side towards the river come from a postcard of the barge Maréchal Joffre.
// Plain data, no three.js.
export const restaurant = {
  x0: 29.1,
  x1: 55.5,
  z0: 29.4,
  z1: 43.4,
  // The middle of the river front stands forward, over the edge of the quay.
  mid: [34.6, 50.6],
  front: 44.3,
  foot: 44.95,
  tip: 46.35,
  floor: -1.15,
  quay: levels.quay,
  // Stores under the rooms towards the bank. Before them the quay runs through.
  store: 36.2,
  // Open terrace at the corner towards the church.
  court: { x: 52.6, z: 35.6 },
  piers: [29.6, 34.6, 39.93, 45.27, 50.6, 55],
} as const

export function restaurantHit(x: number, z: number, pad: number) {
  if (x < -372 || x > -318 || z > -10 || z < -60) return false
  const [u, v] = toPlate('IX', x, z)
  const { x0, x1, z0, z1, foot, store, piers } = restaurant
  if (u > x0 - pad && u < x1 + pad && v > z0 - 1.3 - pad && v < store + pad) return true
  return v > z1 - 0.7 - pad && v < foot + pad && piers.some((p) => Math.abs(u - p) < 0.36 + pad)
}
