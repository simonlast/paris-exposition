// What stands against the parapet of the Cours Albert Ier behind the French village: the
// steps down to the low quay, the transformer tower and the house beside it. Lengths are
// metres on plate IX, see ./plan.ts. The quay itself is in ./quayPlan.ts. Plain data, no
// three.js.
import { toPlate } from './plan.ts'
import { levels } from './quayLevels.ts'

export const lowerQuay = {
  floor: levels.quay,
  // One flight of thirteen steps through the planted strip.
  stair: { l: -37.78, r: -36.42, head: 25.95, foot: 28.55, steps: 13 },
} as const
// The transformer tower, plate CNAM-II-42. u runs east and v south from its north-west
// corner. See research/atlas/transformer.md.
export const tower = {
  x: -52.1,
  z: 27.6,
  w: 4.2,
  d: 4.3,
  cheek: 0.63,
  front: -3.42,
  landing: 0.98,
  steps: { near: -3.4, far: -1.48, count: 7 },
  post: [-2.11, -1.39],
  lamp: [-1.85, -2.71],
} as const
// The house beside it, on the lower quay.
export const cardeHouse = { l: -43.72, r: -30.2, far: 29.12, wall: 36.6, near: 38.85 } as const

const near = (x: number, z: number) => x < -350 && x > -540 && z < 8 && z > -60
// Height on the steps of the tower, or zero.
export function towerLevel(x: number, z: number) {
  if (!near(x, z)) return 0
  const [u, v] = toPlate('IX', x, z)
  const [a, b] = [u - tower.x, v - tower.z]
  if (a < tower.cheek || a > tower.w - tower.cheek || b > 0) return 0
  const { near: foot, far } = tower.steps
  return tower.landing * Math.max(0, Math.min(1, (b - foot + 0.16) / (far - foot)))
}
export function quayHit(x: number, z: number, pad: number) {
  if (!near(x, z)) return false
  const [u, v] = toPlate('IX', x, z)
  const on = (l: number, r: number, far: number, near: number) =>
    u > l - pad && u < r + pad && v > far - pad && v < near + pad
  const [a, b] = [u - tower.x, v - tower.z]
  const { w, d, cheek, front, post, lamp } = tower
  // Up the steps of the tower to its closed door.
  if (a > cheek + pad && a < w - cheek - pad && b < -pad && b > -5) return false
  const here = (l: number, r: number, far: number, near: number) =>
    a > l - pad && a < r + pad && b > far - pad && b < near + pad
  if (
    here(0, w, -0.05, d) ||
    here(0, cheek, front, post[1]) ||
    here(w - cheek, w, front, post[1]) ||
    Math.hypot(a - lamp[0], b - lamp[1]) < 0.2 + pad
  )
    return true
  // The plan leaves half a metre between the wall and the back of the house.
  const house = cardeHouse
  return on(house.l, house.r, house.far + pad - Math.min(pad, 0.12), house.near)
}
