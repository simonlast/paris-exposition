import type { Solid } from './solid.ts'

// Guévrékian's garden of water and light, plan I.73 bis of the report. The report draws the
// pool, the beds and the wall to scale. Heights and the folds of the beds come from two
// photographs solved together, the sharp print of 1925 taken from above and A47133S. The same
// corner found in both agrees to about 5 cm. See research/atlas/guevrekian.md.
//
// Metres from the square corner of the pool, `u` to the east and `v` to the south. The garden
// is the same on both sides of the line u = v. Heights are above the path by the road.
export type UV = readonly [u: number, v: number]
export const corner = { x: -59.9, z: 512.6 }
export const leg = 9.35
export const wall = 0.12
export const half = leg / 2
export const levels = {
  // Rim round the whole pool, the walls of the lower basins, and the ledges in them.
  rim: 0.1,
  low: -0.265,
  ledge: -0.3,
  foot: -0.57,
  // Water at the back, in the middle and in the two lower basins.
  back: -0.03,
  middle: -0.345,
  side: -0.64,
  floor: -0.8,
}
export const ball = { u: 2.41, v: 2.35, y: 0.885, r: 0.71 }
export const stand = { wide: 1.5, from: 3.15, to: 3.82, top: 0.14 }
export const lamp = { at: -1, y: 0.56, h: 1.05 }
// Corner of the block by the road, which way its long side runs, and its size.
export const block = { u: 10.13, v: 0.47, wide: 1.31, deep: 0.61, h: 0.63 }
// The toothed wall: ten rows of small triangles.
export const fence = { u: -3.97, v: -3.97, end: 13.2, rows: 10, top: 2.36, pitch: 0.19, tooth: 0.2 }
// Openings in the wall, along it and in height, with leaves behind.
export const openings: Record<
  'north' | 'west',
  { from: number; to: number; low: number; high: number }[]
> = {
  north: [{ from: -1.69, to: -0.5, low: 1.42, high: 2.02 }],
  west: [
    { from: -1.36, to: -0.86, low: 1.4, high: 2 },
    { from: -0.78, to: -0.3, low: 1.4, high: 2 },
    { from: 9.6, to: 10.7, low: 1.35, high: 2 },
  ],
}
export const bare = { from: -0.6, to: 1.1, low: 0.58, high: 0.98 }
// The folded beds beside the northern leg. The other leg mirrors them. P stands high near the
// water, Q lies at its edge, S is the low fold behind and O the far point.
type Point = readonly [u: number, v: number, y: number]
const A: Point = [0, 0, 0.1]
const P: Point[] = [
  [-0.82, -0.82, 0.58],
  [4.88, -0.92, 0.62],
  [10.4, -0.95, 0.5],
]
const Q: Point[] = [
  [2.05, -0.02, 0.1],
  [7.75, -0.02, 0.1],
]
const S: Point[] = [
  [2.1, -2.45, 0.3],
  [7.75, -2.45, 0.3],
]
const O: Point[] = [
  [2.05, -3.3, 0.56],
  [7.65, -3.35, 0.56],
]
const F: Point = [-3.8, -3.8, 0.58]
const N: Point[] = [
  [2.05, -3.8, 0.58],
  [7.65, -3.8, 0.56],
  [12.9, -3.8, 0.4],
]
const tip: Point = [9.4, -0.02, 0.1]
const far: Point = [12.6, -2.6, 0.12]
export type Bed = 'grass' | 'yellow' | 'blue' | 'white' | 'red'
export const beds: { kind: Bed; line: Point[] }[] = [
  { kind: 'grass', line: [A, Q[0], P[0]] },
  { kind: 'yellow', line: [P[0], Q[0], S[0]] },
  { kind: 'blue', line: [Q[0], P[1], S[0]] },
  { kind: 'grass', line: [Q[0], Q[1], P[1]] },
  { kind: 'blue', line: [P[1], Q[1], S[1]] },
  { kind: 'yellow', line: [Q[1], P[2], S[1]] },
  { kind: 'grass', line: [Q[1], tip, P[2]] },
  { kind: 'grass', line: [P[0], S[0], O[0]] },
  { kind: 'grass', line: [S[0], P[1], O[0]] },
  { kind: 'grass', line: [P[1], S[1], O[1]] },
  { kind: 'grass', line: [S[1], P[2], O[1]] },
  { kind: 'white', line: [O[0], P[1], O[1]] },
  { kind: 'red', line: [P[0], O[0], F] },
  { kind: 'red', line: [O[0], N[0], F] },
  { kind: 'red', line: [O[0], O[1], N[0]] },
  { kind: 'red', line: [O[1], N[1], N[0]] },
  { kind: 'red', line: [O[1], P[2], N[2]] },
  { kind: 'red', line: [O[1], N[2], N[1]] },
  { kind: 'red', line: [P[2], far, N[2]] },
  { kind: 'grass', line: [tip, far, P[2]] },
]
// Height on the plane through three points.
export const plane = ([a, b, c]: Point[]) => {
  const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
  return (u: number, v: number) => {
    const s = ((u - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (v - a[1])) / d
    const t = ((b[0] - a[0]) * (v - a[1]) - (u - a[0]) * (b[1] - a[1])) / d
    return a[2] + s * (b[2] - a[2]) + t * (c[2] - a[2])
  }
}
// The street stops round the pool. A square, because the slab is cut in strips.
export const well = { x: corner.x + half + 0.05, z: corner.z + half + 0.05, half: half + 0.05 }

const { x, z } = corner
const long = fence.end - fence.u
const slant = Math.SQRT1_2
// Nobody walks in the garden. Pools, beds and wall in the frame of the site.
export const gardenWalls: Solid[] = [
  { x: x + (fence.u + 9.6) / 2, z: z + fence.v / 2, w: 9.6 - fence.u, d: -fence.v },
  { x: x + fence.u / 2, z: z + (fence.v + 9.6) / 2, w: -fence.u, d: 9.6 - fence.v },
  { x: x + fence.u + long / 2, z: z + fence.v - 0.3, w: long, d: 0.8 },
  { x: x + fence.u - 0.3, z: z + fence.v + long / 2, w: 0.8, d: long },
  // Along the slanting rim.
  {
    x: x + half - 0.9 * slant,
    z: z + half - 0.9 * slant,
    w: leg * Math.SQRT2,
    d: 1.8,
    turn: Math.PI / 4,
  },
  { x: x + 11.2, z: z - 2, w: 3.2, d: 3.6 },
  { x: x - 2, z: z + 11.2, w: 3.6, d: 3.2 },
]
