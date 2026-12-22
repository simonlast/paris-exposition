// The lower quay behind the French village. A parapet runs along the Cours Albert Ier,
// then a strip with a row of trees, then a wall down to the quay by the river. Lengths
// are metres on plate IX, see ./plan.ts. The drop is inferred from the thirteen steps
// that the plate draws. Plain data, no three.js.
import { toPlate } from './plan.ts'

export const lowerQuay = {
  west: -140,
  // The far side of the restaurant's terrace. East of it the bank stays at street level.
  east: 57.9,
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

// The restaurant of the French village, A 128, on the same plate. Its roofs and heights come from
// A-144_0024 and 0026, see docs/places/cours-albert.md. The roof runs out over the whole terrace,
// a glazed attic stands on the dining hall and a square tower over each of the two stairs.
export const restaurant = {
  // Kitchens, stairs and the dining hall in front of them.
  l: 31.5, r: 52.9, n: 27.6, m: 36.3,
  hall: { l: 34.4, r: 50, s: 39.6 },
  terrace: { l: 27.05, r: 57.45, s: 43.1, y: 0.16 },
  // Gates from the street, between two parapets.
  gates: [[28.2, 30.2], [53.8, 55.8]],
  yard: { l: 30.2, r: 40.7, n: 24.7 },
  // Posts of the terrace on the plan.
  front: [31.6, 34.4, 37.8, 40.8, 43.8, 46.8, 49.9, 52.9],
  sides: [28.3, 33, 36.3, 39.5],
  roof: { l: 27, r: 57.5, n: 27.1, s: 42.1, y: 4.98, bow: [34.2, 50.2, 43.15] },
  attic: { l: 34.3, r: 50.1, s: 38.6, step: [38.3, 34.4], n: 31.5, y: 7.9 },
  towers: [[32.2, 34.75], [49.6, 52.15]],
  towerZ: [32.2, 34.9],
  towerY: 11.5,
} as const
// Rows of benches on a low platform beside it, plot 8 of the plate.
export const benches = {
  l: 10.35, r: 24.3, s: 40.4, y: -1.45,
  seats: [11.3, 23.4],
  rows: [31.15, 32.35, 33.5, 34.65, 35.8, 36.9, 38.05, 39.1],
  // Steps up from the quay at both ends.
  steps: { n: 38, s: 39.35, out: 1.4, count: 5 },
} as const
function benchLevel(u: number, v: number) {
  const { l, r, s, y, steps } = benches
  if (v > s || v < lowerQuay.wall || u < l - steps.out || u > r + steps.out) return undefined
  if (u > l && u < r) return y
  if (v < steps.n) return undefined
  return lowerQuay.floor + (y - lowerQuay.floor) * Math.min(1, (v - steps.n) / (steps.s - steps.n))
}
function restaurantHit(u: number, v: number, pad: number) {
  const { l, r, n, m, hall, terrace, gates, yard } = restaurant
  const on = (a: number, b: number, c: number, d: number) => u > a - pad && u < b + pad && v > c - pad && v < d + pad
  if (on(l, r, n, m) || on(hall.l, hall.r, m, hall.s) || on(yard.l, yard.r, yard.n, n)) return true
  // Along the street, but for the gates.
  if (on(24, terrace.r, 25.5, n + 0.2) && !gates.some(([a, b]) => u > a + pad && u < b - pad)) return true
  for (const x of [terrace.l, terrace.r]) if (on(x - 0.1, x + 0.1, n, terrace.s)) return true
  return on(terrace.l, terrace.r, terrace.s - 0.75, terrace.s + 0.1)
}
function benchHit(u: number, v: number, pad: number) {
  const { l, r, s, seats, rows, steps } = benches
  const on = (a: number, b: number, c: number, d: number) => u > a - pad && u < b + pad && v > c - pad && v < d + pad
  if (on(l, r, s - 0.05, s + 0.05)) return true
  for (const x of [l, r]) if (on(x - 0.05, x + 0.05, lowerQuay.wall, steps.s - 0.05 + pad)) return true
  return rows.some((z) => on(seats[0], seats[1], z - 0.05, z + 0.3 - 2 * pad))
}

const near = (x: number, z: number) => x < -325 && x > -540 && z < 8 && z > -60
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
  const { terrace, n } = restaurant
  if (u > terrace.l && u < terrace.r && v > n - 0.6 && v < terrace.s) return terrace.y
  const bench = benchLevel(u, v)
  if (bench !== undefined) return bench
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
  if (restaurantHit(u, v, pad) || benchHit(u, v, pad)) return true
  return (
    on(west, restaurant.terrace.l, parapet[0], wall) ||
    on(west - 0.4, west, parapet[0], 52) ||
    on(east, east + 0.4, restaurant.n, 52) ||
    on(cardeHouse.l, cardeHouse.r, cardeHouse.far, cardeHouse.near)
  )
}
