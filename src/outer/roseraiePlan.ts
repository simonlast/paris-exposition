import type { P } from './alsace.ts'

// The rose garden of Luxembourg, plot 88, G 88 on plate VII, in a frame with x to the east and z to
// the south. Walls, beds and ways are from the plan. The plan draws a porch over the north and the
// south way. The garden got one porch only, over its east way: the air photograph of 24 May 1925 and
// notices 00159162 and 00159272 show it. See research/atlas/roseraie.md.

// The porch. Both notices were solved on the post office and on Spain, with these measures shared.
export const porch = {
  x: [5.58, 7.6],
  z: 1.25,
  half: 1.7,
  eave: 4.2,
  top: 5.06,
  // How much the slopes take from the width on each side.
  cut: 1,
  // Width of the frame, and height of the way in under it.
  frame: 0.27,
  inner: { eave: 4.07, top: 4.9, cut: 1.04 },
  plinth: 1.2,
  out: 0.09,
  // Two narrow openings on each side, from the east face inwards, between bands that stand proud.
  // Measured on A46206S.
  slots: [
    [0.36, 0.84],
    [1.18, 1.66],
  ],
  proud: 0.05,
  head: 3.03,
  // Daylight comes through two open bands across the slopes and the top, crossed by bars.
  open: [
    [0.34, 0.62],
    [1.5, 1.72],
  ],
  // The panel with the name hangs across the way.
  panel: { x: 1.3, deep: 0.15, foot: 3.07 },
} as const
export const wall = { top: 0.655, thick: 0.2, tiles: [0.25, 0.565], pitch: 0.19 } as const

const flip = ([x, z]: P): P => [x, -z]
const west: P[] = [
  [-2.2, -10.4],
  [-4.65, -10.5],
  [-5.71, -8.27],
  [-7, -5.39],
  [-7.62, -3.1],
  [-7.86, -1.2],
]
// Low tiled walls, from left to right for a visitor outside.
export const walls: P[][] = [
  west,
  west.map(flip).reverse(),
  [
    [7.5, porch.z - porch.half - 0.14],
    [7.5, -7.05],
    [2.3, -7.12],
    [2.38, -10.4],
    [0.9, -10.4],
  ],
  [
    [0.9, 10.4],
    [2.45, 10.4],
    [2.6, 6.98],
    [7.5, 6.97],
    [7.5, porch.z + porch.half + 0.14],
  ],
]
// Posts where the walls end at a way in.
export const posts: P[] = [
  [-7.88, -1.2],
  [-7.88, 1.2],
  [-2.2, -10.4],
  [0.9, -10.4],
  [-2.2, 10.4],
  [0.9, 10.4],
]
export const benches = [
  { x: -2.5, z: -8.72, turn: -90 },
  { x: 1.2, z: -8.7, turn: 90 },
  { x: -2.4, z: 8.76, turn: -90 },
  { x: 1.3, z: 8.8, turn: 90 },
]
export const bed: P[] = [
  [-4.2, -2.7],
  [-3.55, -3.25],
  [3.1, -3.3],
  [3.95, -2.5],
  [4, 2.3],
  [3.2, 3.05],
  [-3.6, 3.1],
  [-4.15, 2.5],
]
// Grass between the walls and the paths, one outline for each corner.
const corner: P[] = [
  [-7.6, -1.35],
  [-7.35, -3.1],
  [-6.75, -5.3],
  [-5.5, -8.1],
  [-4.5, -10.25],
  [-3.2, -10.2],
  [-3, -7.25],
  [-2.3, -7.1],
  [-2.2, -5.9],
  [-2.6, -5.4],
  [-5.55, -5.35],
  [-6.4, -2.7],
  [-6.75, -1.3],
]
const east: P[] = [
  [0.85, -6.95],
  [7.25, -6.85],
  [7.25, -0.65],
  [6.3, -0.75],
  [6, -4.35],
  [5.2, -5.3],
  [1.4, -5.35],
  [0.85, -5.9],
]
const south: P[] = [
  [7.25, 3.15],
  [7.25, 6.8],
  [0.85, 6.8],
  [0.85, 5.5],
  [1.5, 4.9],
  [5.5, 4.9],
  [6.15, 4.3],
  [6.25, 3.15],
]
export const lawns: P[][] = [corner, corner.map(flip).reverse(), east, south]

const near = (line: readonly P[], x: number, z: number, pad: number) =>
  line.some(([a, b], i) => {
    if (!i) return false
    const [c, d] = line[i - 1]
    const [u, v] = [c - a, d - b]
    const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)))
    return Math.hypot(x - a - u * t, z - b - v * t) < pad
  })
const ring = [...bed, bed[0]]
export const inside = (line: readonly P[], x: number, z: number) => {
  let yes = false
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) yes = !yes
  })
  return yes
}
// A visitor keeps to the paths: walls with their hedges, the bed, the borders and the porch stop them.
export function roseraieHit(x: number, z: number, pad = 0) {
  if (x < -9 || x > 9 || Math.abs(z) > 12) return false
  if (walls.some((line) => near(line, x, z, 0.12 + pad))) return true
  if (inside(bed, x, z) || near(ring, x, z, pad)) return true
  if (lawns.some((line) => inside(line, x, z) || near([...line, line[0]], x, z, pad * 0.6))) return true
  const off = Math.abs(z - porch.z)
  if (
    x > porch.x[0] - 0.04 - pad &&
    x < porch.x[1] + 0.04 + pad &&
    off > porch.half - porch.frame - pad &&
    off < porch.half + porch.out + pad
  )
    return true
  if (posts.some(([a, b]) => Math.abs(x - a) < 0.17 + pad && Math.abs(z - b) < 0.17 + pad)) return true
  return benches.some((b) => Math.abs(x - b.x) < 0.28 + pad && Math.abs(z - b.z) < 0.85 + pad)
}
