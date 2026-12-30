import type { P } from '../outer/alsace.ts'

// The inn La Potée Lorraine of the French village, by Pierre Selmersheim, I 120 on plate IX, in
// metres of that plate. The furnished plan of the village houses gives the walls. A45441, A45619S
// and notice 00159196 give the front to the place, A47989S and A45613S the river side, A45440 the
// west gable and the roof to the river. All were solved with the houses beside it.
export const wall = {
  east: -23.3,
  west: -31.6,
  north: 2.5,
  south: 17.45,
  // The east end behind the bourgeois house, and its short wall to the place.
  far: -21.35,
  back: 10.03,
  thick: 0.45,
} as const
export const floor = 0.14
// Wide openings without glass, over a low wall. Along the place in z, along the street in x.
export const open = {
  sill: 0.86,
  head: 2.48,
  place: [
    [9.47, 6.72],
    [6.14, 3.27],
  ],
  // The way in from the place, a gap in the low wall.
  gap: [5.75, 4.55],
  street: [
    [-23.9, -26.9],
    [-27.55, -29.2],
  ],
  // The round-headed door of the street side stays shut.
  arch: { x: -30.3, half: 0.5, spring: 1.92 },
  eye: { x: -30.22, y: 2.8, w: 0.07, h: 0.17 },
} as const
export const loft = { z: [8.1, 7.0], y: [4.33, 5.83], shutter: 0.58 } as const
export const slit = { x: [-22.35, -22.85], y: [1.05, 2.05] } as const
// The street side of the roof rises in one slope to the ridge. The river side breaks halfway.
export const roof = {
  east: -22.95,
  west: -32.02,
  eave: { y: 3.35, z: 1.8 },
  ridge: { y: 8.92, z: 10.05 },
  knee: { y: 5.4, z: 13.6 },
  river: { y: 2.82, z: 18.15 },
  // The half hip over the front to the place.
  hip: { y: 7.5, x: -22.6, apex: -24.73 },
  // The low roof over the short wall, behind the bourgeois house.
  link: { y: 4.4, z: 9, slope: 0.66, top: 12.35 },
} as const
export const street = (z: number) =>
  roof.eave.y + ((roof.ridge.y - roof.eave.y) * (z - roof.eave.z)) / (roof.ridge.z - roof.eave.z)
export const river = (z: number) => {
  const { ridge, knee, river: low } = roof
  return z < knee.z
    ? ridge.y - ((ridge.y - knee.y) * (z - ridge.z)) / (knee.z - ridge.z)
    : knee.y - ((knee.y - low.y) * (z - knee.z)) / (low.z - knee.z)
}
export const roofAt = (z: number) => (z < roof.ridge.z ? street(z) : river(z))
// The long dormer over the street and the two small ones over the river.
export const dormers = [
  { x: [-29.26, -25.85], z: 3.25, eave: [5.55, 2.88], over: 0.42, lights: 5, sill: 0.06, side: -1 },
  { x: [-29.36, -28.45], z: 13.52, eave: [6.04, 14.0], over: 0.36, lights: 1, sill: 0.05, side: 1 },
  { x: [-25.75, -24.81], z: 13.52, eave: [6.04, 14.0], over: 0.36, lights: 1, sill: 0.05, side: 1 },
] as const
export const flue = { x: -24.55, z: 3.08, top: 4.86, box: [6.68, 7.1], cap: 7.42 } as const
export const stack = {
  x: [-30.65, -30.24],
  z: [9.53, 10.53],
  foot: 8,
  neck: 10.14,
  crown: 10.34,
} as const
// The glazed door and window to the tea terrace, along the west wall.
export const tea = { z: [14.88, 16.95], post: 15.8, head: 2.62, bar: 1.82, low: 1.12 } as const
// The river side: two doors between low windows, and one small window.
export const quay = {
  doors: [
    [-30.67, -27.7],
    [-26.83, -23.94],
  ],
  sill: 0.74,
  head: 2.36,
  window: { x: [-23.25, -22.45], y: [1.22, 2.24] },
  pipe: -21.98,
} as const
// Round signs: a wheel over the street and a lantern shape over the river walk.
export const wheel = { x: -24.7, y: 4.2, z: 1.17, r: 0.53 } as const
export const lozenge = { x: -27.2, y: 2.25, z: 18.21, half: 0.31 } as const
// The paved terrace: its kerb read in A45619S and notice 00159196.
export const terrace: readonly P[] = [
  [-20.0, 9.4],
  [-20.0, 4.0],
  [-20.25, 2.75],
  [-20.95, 1.75],
  [-22.0, 0.85],
  [-23.3, 0.28],
  [-25, 0.08],
  [-31.6, 0.02],
]
// The room behind the wide openings, with the tables of the furnished plan.
export const room = {
  east: -23.75,
  bar: [-27.4, 6.65],
  west: -29.35,
  north: 2.95,
  south: 9.75,
  ceiling: 2.86,
} as const
export const tables: readonly (readonly [x: number, z: number, places: number])[] = [
  [-24.5, 8.75, 2],
  [-24.5, 7.5, 2],
  [-26.45, 8.9, 2],
  [-26.45, 7.7, 2],
  [-26.45, 6.45, 2],
  [-24.95, 3.85, 2],
  [-26.55, 3.85, 2],
  [-28.35, 3.85, 2],
  [-28.35, 5.75, 2],
]
// Folding tables on the terrace, from A45441 and A45619S: x, z and turn.
export const outside: readonly (readonly [x: number, z: number, turn: number])[] = [
  [-21.6, 4.2, 8],
  [-21.75, 6.7, 95],
  [-22.55, 1.75, 40],
  [-24.6, 1.15, 4],
  [-26.5, 1.2, 176],
  [-28.4, 1.1, 2],
  [-30.2, 1.15, 182],
  // One day they stood out to the fountain (A45619S), on another it was clear (A45441).
  [-18.9, 3.55, 70],
  [-18.6, 1.75, 20],
]
// Two old casks served as tables on the river walk, a chair or two drawn up to them (A45440).
export const casks = [
  [-27.25, 17.86],
  [-22.62, 17.9],
] as const
const box = (x: number, z: number, l: number, r: number, n: number, s: number, pad: number) =>
  x > l - pad && x < r + pad && z > n - pad && z < s + pad
export function aubergeHit(x: number, z: number, pad: number) {
  if (x < -34 || x > -17.5 || z < -1 || z > 19.5) return false
  const slim = Math.min(pad, 0.26)
  for (const [a, b] of outside) if (Math.hypot(x - a, z - b) < 0.42 + slim) return true
  for (const [a, b] of casks) if (Math.hypot(x - a, z - b) < 0.33 + slim) return true
  const { east, west, far, back, north, south } = wall
  // In through the gap of the low wall, and round the tables.
  const gate = z > open.gap[1] + slim && z < open.gap[0] - slim
  if (gate && x > east - 0.8 && x < east + 1) return false
  const { bar } = room
  const within =
    x < room.east - pad &&
    z > room.north + pad &&
    z < room.south - pad &&
    x > (z > bar[1] - pad ? bar[0] : room.west) + pad
  if (within)
    return tables.some(([a, b]) => Math.abs(x - a) < 0.42 + slim && Math.abs(z - b) < 0.32 + slim)
  if (box(x, z, west, east, north, south, pad)) return true
  if (box(x, z, east - 0.1, far, back, south, pad)) return true
  return quay.doors.some(([l, r]) =>
    box(x, z, (l + r) / 2 - 0.65, (l + r) / 2 + 0.65, south, 18.15, pad),
  )
}
export function aubergeLevel(x: number, z: number) {
  const { east, west, north, back } = wall
  if (x > west && x < east && z > north && z < back) return floor
  let inside = false
  const line: readonly P[] = [...terrace, [wall.west, 9.4]]
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) inside = !inside
  })
  return inside ? floor - 0.02 : 0
}
