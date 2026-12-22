import type { P } from '../outer/alsace.ts'

// The clog-maker's house, DD 120 and D 120 on plate IX, in metres of that plate. Measured from
// A45700S, plate 80 of La Construction moderne and notice 00159191, good to about 5 cm on the
// two square fronts and 15 cm on the oblique one. The poster in the porch comes out at
// 1.22 by 1.61 m, the standard sheet of 1.2 by 1.6 m.
//
// `a` runs west from the corner post and `b` south, so x = corner.x - a and z = corner.z + b.
export const corner = { x: 65.75, z: 9.1 }
export const house = { west: 6.41, south: 6.55 }
// The third front leaves the north-west corner at this angle. s runs along it, out is north-west.
export const oblique = { bearing: 142.1, long: 8.1 }
export const heights = {
  slab: 0.035,
  plinth: 0.58,
  beam: [2.05, 2.19],
  small: [2.2, 2.7],
  floor: [2.7, 2.86, 3.09],
  panel: [3.09, 3.81],
  rail: [3.81, 3.955],
  low: [3.96, 4.48],
  mid: [4.48, 4.6],
  high: [4.6, 5.12],
  top: [5.2, 5.47],
} as const
export const post = { a: 0.4, b: 0.42 }
// Walls of the porch and of the balcony over it, from the south post round to the north one.
export const porch: readonly P[] = [
  [0, 3.67],
  [1.61, 3.67],
  [1.66, 3.05],
  [2.75, 1.8],
  [3.29, 1.75],
  [4.8, 1.75],
  [4.8, 0],
]
const { sin, cos, PI } = Math
const turn = ((180 - oblique.bearing) * PI) / 180
// A place on the oblique front, in a and b.
export const along = (s: number, out = 0): P => [
  house.west + s * cos(turn) + out * sin(turn),
  s * sin(turn) - out * cos(turn),
]
// The roof: its upper side over a and b. The east slope and the north gable are measured. The
// slope over the oblique front follows an air photograph, which gives its outline to about 1 m.
export const roof = {
  ridge: 4.77,
  east: (a: number) => 5.58 + 0.486 * a,
  out: { north: 0.6, east: 0.7 },
  top: 7.9,
  west: { a: 6.76, y: 6.02 },
  tail: { s: 2.5, out: 0.5, y: 5.78 },
  flat: 5.52,
}
export const case_ = { from: -0.15, to: 0.57, base: 0.97, sill: 1.08, head: 1.38, top: 1.59 }

const end = along(oblique.long)
const outline: readonly P[] = [
  [0, 3.75],
  ...porch.slice(1),
  [4.65, 0],
  [house.west, 0],
  end,
  [11.25, house.south + 0.05],
  [0, house.south],
]
const within = (a: number, b: number) => {
  let odd = false
  outline.forEach(([p, q], i) => {
    const [r, s] = outline[(i + 1) % outline.length]
    if (q > b !== s > b && a < ((r - p) * (b - q)) / (s - q) + p) odd = !odd
  })
  return odd
}
// Both shops are shut: no picture shows a room behind them. The porch can be entered.
export function sabotierHit(x: number, z: number, pad: number) {
  const [a, b] = [corner.x - x, z - corner.z]
  if (a < -1 || a > 14 || b < -1.5 || b > 8) return false
  if (a > case_.from - pad && a < case_.to + pad && b > case_.from - pad && b < case_.to + pad)
    return true
  if (within(a, b)) return true
  return outline.some(([p, q], i) => {
    const [r, s] = outline[(i + 1) % outline.length]
    const [u, v] = [r - p, s - q]
    const t = Math.min(1, Math.max(0, ((a - p) * u + (b - q) * v) / (u * u + v * v)))
    return Math.hypot(a - p - u * t, b - q - v * t) < pad
  })
}
export function sabotierLevel(x: number, z: number) {
  const [a, b] = [corner.x - x, z - corner.z]
  return a > 0 && a < 4.8 && b > 0 && b < 3.7 && !within(a, b) ? heights.slab : 0
}
