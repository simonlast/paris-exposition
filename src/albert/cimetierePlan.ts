import type { P } from '../outer/alsace.ts'

// The graveyard behind the choir of the village church, Q 120 on plate IX, in metres of that
// plate. The outline and the graves come from the plan of the church and its graveyard. The
// alley between the two northern rows, with every slab along it, was solved on that plan from
// A45615S. x runs east, z south towards the river.
export const edge: P[] = [
  [25.7, -2.3],
  [22.7, -2.3],
  [20.95, -4.0],
  [20.95, -11.0],
  [50.2, -11.0],
  [50.2, -4.0],
  [48.65, -2.3],
  [45.0, -2.3],
]
// The two short hedges from the gates to the church.
export const sides: P[][] = [
  [
    [25.9, 2.95],
    [25.9, 4.5],
    [29.3, 7.55],
  ],
  [
    [44.55, 2.1],
    [44.55, 6.75],
    [41.85, 8.5],
  ],
]
export const west = { x: 25.9, z: 0.22 } as const
export const east = { x: 44.75, z: -2.35 } as const
export const alley = { north: -7.77, south: -6.68 } as const
export const chapel = { x: 33.88, z: -8.75, w: 1.46, d: 1.6 } as const
// Middle of each grave in the row along the north hedge, from the west.
export const north = [23.5, 26.1, 28.75, 31.3, 33.88, 36.55, 39.17, 41.8, 44.38, 46.86]
// Everything a visitor walks round: from x, to x, from z, to z.
export const solids: [number, number, number, number][] = [
  // North row, with the chapel.
  ...north.map((x): [number, number, number, number] => [x - 0.74, x + 0.74, -10.3, -7.95]),
  // South of the alley.
  [21.8, 23.85, -6.45, -5.25],
  [26.35, 28.6, -6.45, -5.2],
  [30.3, 32.6, -6.45, -5.15],
  [35.9, 38.35, -6.45, -5.3],
  [40.1, 42.2, -6.45, -5.25],
  [45, 47.6, -6.45, -5.25],
  // Beside the way from gate to gate.
  [24.75, 25.35, -3.95, -3.05],
  [26.3, 28.2, -3.7, -2.6],
  [30.3, 32.6, -3.75, -2.6],
  [36.1, 38.35, -3.75, -2.6],
  [40.1, 42.5, -3.9, -2.5],
  [45.1, 47.7, -4.0, -2.95],
  // Against the church.
  [42.5, 43.65, 1.65, 3.9],
  [42.55, 43.65, 4.95, 6.9],
  [40.05, 41.2, 4.95, 7.0],
  [38.1, 39.35, 1.45, 3.9],
  [29.9, 32.1, 2.1, 3.6],
  [28.95, 30.2, 4.25, 6.5],
  [27, 28.5, 2.8, 4.3],
]
const wings = 2.76 // from the middle of the west gate to its ends
const pass = 0.86
export const lodge = { pier: 0.5, gate: 1.05, arcade: 2.3 } as const
export function cimetiereHit(x: number, z: number, pad: number) {
  if (x < 19 || x > 52 || z < -12.5 || z > 9.5) return false
  const slim = Math.min(pad, 0.26)
  if (solids.some(([a, b, c, d]) => x > a - slim && x < b + slim && z > c - slim && z < d + slim))
    return true
  // The low stones of the east hedge.
  if (x > 48.9 - slim && z < -4.1 && z > -10.2) return true
  // The gate to the place: its north leaf is shut.
  const off = z - west.z
  if (
    Math.abs(x - west.x) < 0.3 + pad &&
    Math.abs(off) < wings + pad &&
    !(off > -0.02 + slim && off < pass - slim)
  )
    return true
  // The gate to the east is shut.
  const { pier, gate, arcade } = lodge
  if (
    Math.abs(x - east.x) < 0.25 + pad &&
    z > east.z - pad &&
    z < east.z + 2 * pier + gate + arcade + pad
  )
    return true
  const near = (a: P, b: P) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      t = Math.min(l, Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l))
    return (
      Math.hypot(x - a[0] - ((b[0] - a[0]) * t) / l, z - a[1] - ((b[1] - a[1]) * t) / l) < 0.32 + pad
    )
  }
  return [edge, ...sides].some((line) => line.slice(1).some((b, i) => near(line[i], b)))
}
