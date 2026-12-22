// The lower quay behind the French village. A parapet runs along the Cours Albert Ier,
// then a strip with a row of trees, then a wall down to the quay by the river. Lengths
// are metres on plate IX, see ./plan.ts. The drop is inferred from the thirteen steps
// that the plate draws. Plain data, no three.js.
import { toPlate } from './plan.ts'

export const lowerQuay = {
  west: -140,
  // The restaurant beyond still stands at street level.
  east: 22,
  parapet: [25.55, 26.02],
  high: 0.66,
  wall: 28.62,
  floor: -2.3,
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
export function onLowerQuay(x: number, z: number) {
  if (!near(x, z)) return false
  const [u, v] = toPlate('IX', x, z)
  return u > lowerQuay.west && u < lowerQuay.east && v > lowerQuay.wall
}
// Height of the ground, or zero where the quay does not change it.
export function quayLevel(x: number, z: number) {
  if (!near(x, z)) return 0
  const [u, v] = toPlate('IX', x, z)
  const { west, east, wall, floor, stair } = lowerQuay
  if (u < west || u > east) return 0
  if (u > stair.l && u < stair.r && v > stair.head)
    return floor * Math.min(1, (v - stair.head) / (stair.foot - stair.head))
  if (v > wall) return floor
  const [a, b] = [u - tower.x, v - tower.z]
  if (a > tower.cheek && a < tower.w - tower.cheek && b < 0) {
    const { near, far } = tower.steps
    return tower.landing * Math.max(0, Math.min(1, (b - near + 0.16) / (far - near)))
  }
  return 0
}
export function quayHit(x: number, z: number, pad: number) {
  if (!near(x, z)) return false
  const [u, v] = toPlate('IX', x, z)
  const on = (l: number, r: number, far: number, near: number) =>
    u > l - pad && u < r + pad && v > far - pad && v < near + pad
  const { west, east, parapet, wall, stair } = lowerQuay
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
  // Down the steps between the parapet and the lower quay.
  if (u > stair.l + pad && u < stair.r - pad) return false
  return (
    on(west, east, parapet[0], wall) ||
    on(west - 0.4, west, parapet[0], 52) ||
    on(east, east + 0.4, parapet[0], 52) ||
    on(cardeHouse.l, cardeHouse.r, cardeHouse.far, cardeHouse.near)
  )
}
