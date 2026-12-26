import type { P } from '../outer/alsace.ts'

// The school of the French village, A 132 on plate IX, in metres of that plate.
// Heights count from the floor of its porch, `rise` above the walk.
// Everything on the side of the walk is measured on A47054S. Two air photographs of 1925
// (A-144_0024 and A-144_0026) show the side of the river, the tall east wing and the open
// ground floor on pillars. The rooms are from the plate and four pictures of the ministry's library.
export const rise = 0.72
export const front = 28.2
export const back = 37.6
export const wall = {
  west: -9.33,
  southWest: -9.06,
  east: 4.2,
  under: -0.4,
  top: 4.25,
  thick: 0.3,
} as const
export const portico = {
  x: [-8.1, -1.11],
  head: 3.38,
  deep: 0.42,
  columns: [
    [-5.88, 28.43],
    [-3.33, 28.43],
  ],
} as const
export const porch = { back: 31.1, east: 0.42 } as const
// Openings of the porch's back wall: [from, to, foot, head].
export const porchWindows = [
  [-1.67, -3.15],
  [-3.47, -4.98],
  [-5.28, -6.85],
] as const
export const high = { y: [2.39, 3.58] } as const
// Two doorways with the same light above them lead to the two rooms.
export const doorways = [
  [-0.68, 0.06],
  [-8.72, -7.98],
] as const
export const door = { head: 2.46, light: [2.74, 3.57] } as const
export const sideDoor = { z: [29.86, 30.92], head: 2.42 } as const
// The octagon at the corner, and the taller east wing behind it.
export const octagon: readonly P[] = [
  [-0.27, 30.9],
  [-0.27, 29.02],
  [0.55, 28.2],
  [2.55, 28.2],
  [3.37, 29.02],
  [3.37, 30.9],
]
export const wing = { west: -1.3, north: 30.9, top: 6.5 } as const
export const cornice = { out: 0.47, wingOut: 0.95, foot: 6.5, band: 6.62, top: 6.76 } as const
export const mosaic = { y: [5.17, 6.41], margin: 0.16 } as const
export const slot = { x: [1.22, 1.94], y: [2.9, 4.86] } as const
export const eave = {
  low: 4.25,
  top: 4.36,
  line: [
    [0, 28.2],
    [0, 27.4],
    [-1.28, 26.3],
    [-8.76, 26.3],
    [-9.72, 27.2],
    [-9.5, 37.95],
    [-1.3, 37.95],
  ],
  ribs: [-0.86, -3.5, -5.95, -8.45],
} as const
export const flank = { niche: [28.95, 30.27, 1.42, 3.32], panel: [31.9, 35.95, 2.33, 3.24] } as const
// Tall windows to the river and the east, [from, to].
export const river = {
  x: [
    [-8.3, -6.65],
    [-6.35, -4.7],
    [-4.4, -2.75],
  ],
  y: [0.95, 3.5],
} as const
export const east = {
  z: [
    [31.6, 33.1],
    [33.4, 34.95],
    [35.2, 36.8],
  ],
  y: [0.75, 3.55],
} as const
// Small windows of the storey over the east room, from the air.
export const upper = { south: [0.3, 3.1], west: 33.2, y: [5.05, 5.95], half: 0.36 } as const
export const divide = { x: -1.1, thick: 0.16 } as const
export const ceiling = 4.02
export const terrace = {
  floor: -0.1,
  front: 25.6,
  top: 0.67,
  west: [-6.7, -9.33],
  east: [-2.92, 4.2],
  thick: 0.32,
} as const
// The four steps, [west, east, front, tread height], widest at the foot.
export const steps = [
  [-7.55, -3.0, 24.55, -0.58],
  [-7.1, -3.3, 24.86, -0.44],
  [-6.95, -3.3, 25.14, -0.27],
  [-6.7, -2.92, 25.42, -0.1],
] as const
export const piers: readonly P[] = [
  [-8.98, 37.3],
  [-9.0, 31.2],
  [-1.1, 37.3],
  [3.9, 37.3],
  [3.9, 33.5],
  [-1.1, 32.5],
]
// Where people walk: the terrace, the porch and the two rooms.
export function ecoleLevel(x: number, z: number) {
  if (x < wall.west || x > wall.east || z < 24.2 || z > back) return 0
  if (z >= front) return rise
  if (z >= 25.42) return rise + terrace.floor
  for (const [w, e, at, y] of [...steps].reverse()) if (z >= at && x > w && x < e) return rise + y
  return 0
}
type Bar = readonly [x0: number, x1: number, z0: number, z1: number]
const { x: open } = portico
const inner = back - wall.thick
export const bars: readonly Bar[] = [
  [wall.west, open[0], front, front + portico.deep],
  [open[1], wall.east, front, front + portico.deep],
  [wall.west, wall.west + 0.52, front, back],
  [wall.west, wall.east, inner, back],
  [wall.east - wall.thick, wall.east, front, back],
  [porch.east, porch.east + 0.16, front, porch.back],
  // The wall behind the porch, with its two doorways.
  [doorways[0][1], wall.east, porch.back, porch.back + 0.2],
  [doorways[1][1], doorways[0][0], porch.back, porch.back + 0.2],
  [wall.west, doorways[1][0], porch.back, porch.back + 0.2],
  [divide.x - 0.08, divide.x + 0.08, porch.back, back],
  // The parapets of the terrace.
  [terrace.west[1], terrace.west[0], terrace.front, terrace.front + terrace.thick],
  [terrace.west[1], terrace.west[1] + terrace.thick, terrace.front, front],
  [terrace.east[0], terrace.east[1], terrace.front, terrace.front + terrace.thick],
  [terrace.east[1] - terrace.thick, terrace.east[1], terrace.front, front],
]
// Six-sided flower boxes on the parapets.
export const boxes: readonly P[] = [
  [-6.97, 25.76],
  [-9.05, 25.78],
  [-3.2, 25.76],
]
export const shrubs: readonly (readonly [x: number, z: number])[] = [
  [-2.25, 26.75],
  [-8.72, 26.5],
]
// Tables of the west room with their benches, and the single desks of the east room.
export const benches: readonly P[] = [33.1, 35.75].flatMap((z) =>
  [-6.35, -5.45, -4.5, -3.55, -2.6].map((x): P => [x, z]),
)
export const desks: readonly P[] = [33.0, 34.1, 35.2].flatMap((z) =>
  [0.25, 1.55, 2.85].map((x): P => [x, z]),
)
export const teacher = { x: 1.55, z: 36.2, wide: 1.65, deep: 0.72 } as const
export const podium = { x: [-8.81, -7.45], z: [33.2, 35.5], top: 0.16 } as const
export function ecoleHit(x: number, z: number, pad: number) {
  if (x < wall.west - 1 || x > wall.east + 1 || z < 24 || z > back + 1) return false
  const slim = Math.min(pad, 0.25)
  const within = ([a, b, c, d]: Bar, p: number) => x > a - p && x < b + p && z > c - p && z < d + p
  if (bars.some((b) => within(b, slim))) return true
  if (portico.columns.some(([a, b]) => Math.hypot(x - a, z - b) < 0.27 + slim)) return true
  if (shrubs.some(([a, b]) => Math.hypot(x - a, z - b) < 0.3 + slim)) return true
  if (benches.some(([a, b]) => within([a - 0.3, a + 0.55, b - 0.8, b + 0.8], 0.1))) return true
  if (desks.some(([a, b]) => within([a - 0.32, a + 0.32, b - 0.55, b + 0.25], 0.1))) return true
  const t = teacher
  return within([t.x - t.wide / 2, t.x + t.wide / 2, t.z - t.deep / 2, back], 0.1)
}
