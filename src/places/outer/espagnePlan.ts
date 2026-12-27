import { seal } from '../../world/seal.ts'
// Measures of the Spanish pavilion by Pascual Bravo, plot 87. The frame has its origin on the
// axis of the front, on the line of the two wings, x to the east and z out of the front. The plan
// and the heights are read from the dimensioned drawings in La Construction moderne of
// 14 February 1926, and checked on the photographs. The plan was built the other way round: the
// side door is to the west and the stained glass to the east. See research/atlas/espagne.md.
export const half = 7.6
export const back = -10
// Front wings.
export const wing = { inner: 3.6, outer: 7.1, deep: 2.8 }
// Link walls and porch between the wings.
export const link = -0.5
export const porch = { half: 2.2, front: -0.42, arch: 1.1, door: 0.8, wall: -2.35, thick: 0.3 }
// The middle bay steps out at the back.
export const bay = { half: 2.9, z: -10.6, shoulder: -10.3 }
export const side = { mid: -6.4, column: 1.02, door: 0.65, window: 2.5, light: 0.3 }
export const patio = {
  half: 3.6,
  front: -2.65,
  rear: -10.0,
  post: 2.05,
  near: -4.5,
  far: -8.6,
  pool: 0.5,
}
export const thick = 0.3
export const floor = 0.45
export const tower = { inner: 1.95, outer: 3.95 }
// Openings from the patio into the side rooms, along z.
export const ways = {
  west: [
    [-7.2, -5.7],
    [-3.68, -2.83],
    [-9.9, -9.05],
  ],
  east: [
    [-8.17, -4.92],
    [-3.68, -2.83],
    [-9.9, -9.05],
  ],
} as const
// Walls as [x0, x1, z0, z1].
const walls: (readonly [number, number, number, number])[] = []
const run = (
  x0: number,
  x1: number,
  from: number,
  to: number,
  gaps: readonly (readonly [number, number])[],
) => {
  let a = from
  for (const [p, q] of [...gaps].sort((m, n) => m[0] - n[0])) {
    walls.push([x0, x1, a, p])
    a = q
  }
  walls.push([x0, x1, a, to])
}
// The side door stays shut, as in every photograph of it. Visitors come in by the porch.
run(-half, -half + thick, back, -wing.deep, [])
run(half - thick, half, back, -wing.deep, [])
// Curtains close the ways to the west room, which no picture shows.
run(-patio.half - thick, -patio.half, back, -2.8, [])
run(patio.half, patio.half + thick, back, -2.8, ways.east)
for (const s of [-1, 1]) {
  const across = (a: number, b: number, z0: number, z1: number) =>
    walls.push([Math.min(s * a, s * b), Math.max(s * a, s * b), z0, z1])
  across(patio.half, half, back, back + thick)
  // Each wing is a closed store behind its fountain.
  across(wing.inner, half, -wing.deep, -wing.deep + thick)
  across(wing.outer - thick, wing.outer, -wing.deep, 0)
  across(wing.inner, wing.outer, -thick, 0)
  across(porch.arch, wing.inner + thick, -2.8, link)
  across(porch.door, porch.arch, -2.65, porch.wall)
}
walls.push([-patio.half - thick, patio.half + thick, bay.z, patio.rear])
// Furniture on the floor, drawn in src/places/outer/espagnePatio.ts.
export const cases = [
  { x: 5.55, z: -7.55, w: 0.62, d: 1.5 },
  { x: 5.55, z: -5.5, w: 0.62, d: 1.5 },
  { x: 2.4, z: -9.72, w: 1.1, d: 0.42 },
  { x: -2.4, z: -9.72, w: 1.1, d: 0.42 },
] as const
// The tiled bench on the lawn behind the pavilion. It turns its end to the wall and looks west,
// solved on A45637 with the columns and the door behind it, good to about 0.1 m.
export const bench = { x: 2.88, z: -12.5, w: 2.07, d: 0.8, bearing: 87 }
// The turf rises towards the hedge at this corner, as A45638S shows, and once more under the bricks of
// the seal.
export const sealTurf = (x: number, z: number) =>
  0.05 +
  0.11 * Math.exp(-((x - 8.9) ** 2 + (z + 10.6) ** 2) / 4.5) +
  (seal.top - seal.brick - 0.15) * Math.exp(-((x - seal.x) ** 2 + (z - seal.z) ** 2) / 0.5)
// Two trees that kept their places before the front.
export const young: readonly (readonly [x: number, z: number])[] = [
  [-6.35, 1.85],
  [-0.1, 3.4],
]
// Their stems up to the crown: height, radius at the foot and the top, and knots as
// [height, side, size].
export const stems = [
  {
    x: young[0][0],
    z: young[0][1],
    high: 2.02,
    foot: 0.105,
    top: 0.081,
    knots: [
      [1.62, 2.1, 0.018],
      [1.95, 4.4, 0.02],
      [1.2, 0.6, 0.012],
    ],
  },
  {
    x: young[1][0],
    z: young[1][1],
    high: 3.72,
    foot: 0.185,
    top: 0.136,
    knots: [
      [1.15, 3.6, 0.03],
      [2.05, 1.2, 0.035],
      [2.95, 4.2, 0.04],
      [3.35, 2.4, 0.03],
    ],
  },
] as const
export const steps = { run: 0.34, rise: 0.225 }
// Height of the floor for a visitor.
export function espagneLevel(x: number, z: number) {
  if (Math.abs(x) < 2.02 && z > link && z < 0.86) {
    if (z < 0.1) return floor
    return Math.max(0, floor - steps.rise * Math.ceil((z - 0.1) / steps.run))
  }
  if (Math.abs(x) < half && z > bay.z && z < link) return floor
  if (x <= -half && x > -half - 0.95 && Math.abs(z - side.mid) < 1.6) {
    const out = -half - x
    return Math.max(0, floor - steps.rise * Math.ceil((out - 0.3) / steps.run))
  }
  return 0
}
export function espagneHit(x: number, z: number, pad: number) {
  const at = (cx: number, cz: number, w: number, d: number) =>
    Math.abs(x - cx) < w / 2 + pad && Math.abs(z - cz) < d / 2 + pad
  if (x < -14 || x > 14 || z < -16 || z > 5) return false
  if (walls.some(([a, b, c, d]) => x > a - pad && x < b + pad && z > c - pad && z < d + pad)) return true
  if (cases.some((c) => at(c.x, c.z, c.w, c.d))) return true
  if (at(bench.x, bench.z, bench.d, bench.w)) return true
  if (Math.hypot(x - seal.x, z - seal.z) < 0.36 + pad) return true
  for (const s of [-1, 1]) {
    for (const post of [patio.near, patio.far])
      if (Math.hypot(x - s * patio.post, z - post) < 0.2 + pad) return true
    if (Math.hypot(x - s * 1.54, z + 0.16) < 0.24 + pad) return true
    if (Math.hypot(x + half + 0.12, z - side.mid - s * side.column) < 0.24 + pad) return true
    // Basin of the fountain in the front of each wing.
    if (at(s * 5.37, 0.16, 1.9, 0.5)) return true
  }
  // The street lamps, west and east.
  if (Math.hypot(x + 10.46, z - 1.78) < 0.42 + pad || Math.hypot(x - 11.8, z - 1.9) < 0.32 + pad)
    return true
  // The sunk pool.
  return Math.hypot(x, z - (patio.near + patio.far) / 2) < 0.74 + pad
}
