import type { P } from '../outer/alsace.ts'

// The weaver's house of the French village, G 120 on plate IX, in metres of that plate. The walls
// come from the furnished plan of the village houses. A45441, A45436X and notice 00159580 were
// solved together with the houses on both sides: corners agree within 15 cm.
export const front: readonly P[] = [
  [-3.92, 5.2],
  [-6.12, 5.22],
  [-6.95, 6.08],
  [-8.17, 6.08],
  [-9.72, 7.75],
  [-9.72, 9],
  [-10.5, 9.8],
]
export const wall = { east: -3.92, west: -12.6, thick: 0.28, main: 11.95, back: 16.33 } as const
export const heights = {
  floor: 0.12,
  sill: 0.8,
  transom: [2.35, 2.43],
  head: 2.92,
  band: [2.94, 3.27],
  low: 4.42,
  top: 5.86,
  upper: [4.12, 5.7],
  eave: 5.92,
} as const
// The upper floor of the bay runs back square to its middle face.
const mid: P = [(front[3][0] + front[4][0]) / 2, (front[3][1] + front[4][1]) / 2]
const long = Math.hypot(front[4][0] - front[3][0], front[4][1] - front[3][1])
const along: P = [(front[4][0] - front[3][0]) / long, (front[4][1] - front[3][1]) / long]
export const axis = { mid, along, inward: [along[1], -along[0]] as P } as const
export const roof = { out: 0.45, over: 0.6, low: 1.1, bay: 0.56, main: 0.85, ridge: 14.1 } as const
export const porch = {
  east: -10.5,
  west: -12.6,
  front: 9.72,
  door: [-11.85, -10.86],
  head: 2.3,
} as const
export const balcony = { front: 9.45, slab: [3.25, 3.44], rail: 4.88, back: 10.75 } as const

// The dining room, from notice 00159195. The camera was solved on the walls of the plan.
export const room = {
  // Clear of the cladding at the foot of the town hall.
  east: -4,
  west: -7.9,
  north: 12.06,
  south: 16.16,
  ceiling: 3.3,
  door: [12.1, 12.98],
  doorTop: 2.2,
  // The curved window, from its east end round to its west end.
  bow: { from: -4.49, to: -7.18, sag: 0.34, posts: [-5.09, -6.47] },
  hearth: {
    front: -4.23,
    piers: [
      [13.36, 13.57],
      [14.35, 14.57],
    ],
  },
  table: { x: -5.94, z: 13.82, wide: 1.13, long: 1.5, top: 0.76 },
  rug: [-6.95, -4.95, 12.62, 15.02],
  chairs: [
    [-6.0, 12.92, 180],
    [-6.62, 13.72, 90],
    [-5.1, 13.92, -90],
    [-5.62, 14.75, 0],
    [-4.45, 15.72, -150],
  ],
} as const
// The river side, from A45613S and A47989S, solved on the plan with the house beside it.
export const behind = {
  windows: [
    [-10.1, -9.02],
    [-7.2, -6.1],
  ],
  sill: 4.5,
  head: 5.62,
  door: [-9.36, -8.54],
  canopy: { from: -9.6, to: -8.3, y: [3.5, 3.69], z: 16.93 },
  hood: { from: -4.05, to: -7.62, sag: 0.56, y: [3.31, 3.46] },
  eave: { y: 5.52, z: 16.83 },
  // A stretch of the roof beside the town hall is raised.
  raised: { from: -6.62, y: 6.5, z: 16.64 },
  // The party wall stands out to here above the terrace of the next house, and lower to the street.
  party: { z: 16.77, y: 5.92, foot: 3.5, front: 17.36 },
  beds: [
    [-12.4, -9.83],
    [-8.02, -3.98],
  ],
  kerb: { y: 0.13, z: 17.35 },
  pipe: -4.62,
} as const
export const passage = { west: -12.42, south: 13.2 } as const

const near = (line: readonly P[], x: number, z: number, pad: number) => {
  let odd = false,
    close = false
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd
    const [u, v] = [c - a, d - b]
    const t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v)))
    close ||= Math.hypot(x - a - u * t, z - b - v * t) < pad
  })
  return odd || close
}
const outline: readonly P[] = [
  ...front,
  [porch.east, porch.front],
  [porch.west, porch.front],
  [wall.west, 17.35],
  [wall.east, 17.35],
]
const open = (x: number, z: number, l: number, r: number, n: number, s: number) =>
  x > l && x < r && z > n && z < s
export function tisserandHit(x: number, z: number, pad: number) {
  if (x < -14 || x > -2 || z < 4 || z > 19) return false
  return !inside(x, z, pad) && near(outline, x, z, pad)
}
// In at the porch, through its far door, along the passage and into the dining room.
function inside(x: number, z: number, pad: number) {
  const slim = Math.min(pad, 0.24)
  if (open(x, z, porch.west + 0.2 + slim, porch.east - 0.25 - slim, 8.5, wall.main - pad)) return true
  if (open(x, z, porch.door[0] + slim, porch.door[1] - slim, 11, 12.6)) return true
  if (open(x, z, passage.west + pad, room.west - pad, room.north + slim, passage.south - slim))
    return true
  if (open(x, z, room.west - 0.6, room.west + 0.6, room.door[0] + slim, room.door[1] - slim)) return true
  if (!open(x, z, room.west + pad, room.east - pad, room.north + slim, room.south - pad)) return false
  if (x > -4.6 - pad && z > 12.45 - pad && z < 15.12 + pad) return false
  if (x > -4.1 - pad && z > 12.3 - pad) return false
  const t = room.table
  if (Math.abs(x - t.x) < t.wide / 2 + pad && Math.abs(z - t.z) < t.long / 2 + pad) return false
  return room.chairs.every(([a, b]) => Math.hypot(x - a, z - b) > 0.22 + slim)
}
export function tisserandLevel(x: number, z: number) {
  if (x < wall.west || x > wall.east || z > wall.back) return 0
  if (z > wall.main) return heights.floor
  return x < porch.east && z > 9.25 ? heights.floor : 0
}
