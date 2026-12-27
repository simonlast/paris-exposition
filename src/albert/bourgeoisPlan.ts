import type { P } from '../outer/alsace.ts'

// The bourgeois house of the French village, H 120 on plate IX, in metres of that plate. The
// furnished plan of the village houses gives the walls. A45441, A45436X, A45619S, A45620S and
// notice 00159196 were solved together on it: corners agree within 5 cm, heights within 3.
export const wall = { front: 10.03, back: 17.35, east: -12.6, west: -21.35, thick: 0.22 }
// The bay, from its east foot round to its west foot.
export const bay: readonly P[] = [
  [-14.03, wall.front],
  [-14.5, 8.25],
  [-17, 8.25],
  [-17.47, wall.front],
]
// The upper floor of the bay is square to the street.
export const box = { east: -14.52, west: -16.96, front: 8.24, axis: -15.74 }
export const heights = {
  floor: 0.28,
  dado: 1.65,
  sill: 0.86,
  transom: [1.77, 1.86],
  head: 2.56,
  band: 2.9,
  beam: [4.62, 4.8],
  tiles: [4.3, 4.5],
} as const
export const porch = { from: -18.4, to: -19.88, deep: 11.55, door: [10.4, 11.3] } as const
// Roofs: the main ridge along the street, the ridge of the bay across it, and a raised stretch
// over the upper window that shares the ridge. The far side is `behind`.
export const roof = {
  ridge: { y: 8.04, z: 12.5 },
  eave: { y: 4.87, z: 9.5 },
  raised: { y: 5.53, z: 9.4, end: -19.8 },
  end: -21.38,
  bay: { y: 8, front: 7.87, eave: 5.31, half: 1.42 },
} as const
// The river side, from A45613S and A47989S. The two cameras were solved together on the plan:
// corners agree within 4 cm, heights within 5.
export const behind = {
  dado: 1.73,
  parapet: 3.52,
  shutter: { x: [-20.4, -19.13], y: [1.08, 2.92] },
  door: { x: [-17.8, -16.82], y: [0.06, 2.58] },
  windows: [
    { x: [-15.94, -14.95], y: [1.73, 2.59] },
    { x: [-14.49, -13.56], y: [1.73, 2.59] },
  ],
  // Short roofs on both sides of the upper room.
  skirts: [
    [-21.4, -20.7],
    [-18.45, -17.34],
  ],
  skirt: { y: 3.22, z: 17.93, top: 3.88 },
  pipe: -18.08,
  upper: {
    west: -21.03,
    east: -18.49,
    sill: 4.26,
    head: 5.4,
    windows: [
      [-20.56, -19.86],
      [-19.7, -18.88],
    ],
    eave: { y: 5.56, z: 18.15 },
    ridgeZ: 12.5,
  },
  // Its hipped roof and the pale gable beside it, from A45440 with the camera solved on the inn.
  hip: { west: -21.33, east: -18.2, ridge: 7.92, end: 16.25, eave: 5.55, waist: { in: 0.64, y: 6.2 } },
  party: {
    x: -21.42,
    thick: 0.24,
    peak: { y: 8.8, z: 12.2 },
    low: { y: 3.12, z: 17.92 },
    front: { y: 5.72, z: 10.4 },
  },
  trough: { from: -20.62, to: -18.62, y: [4.03, 4.27], deep: 0.3 },
  // The wall and the eave of the house behind the terrace.
  main: { wall: 15.4, eave: { y: 5.32, z: 15.8 } },
} as const
export const fountain = { x: -15.81, z: 4.23, basin: 1.35 }
export const bench = { from: -14.5, to: -17.02, back: 8.12, front: 7.22 }

// The hall, measured in notice 00159197. Its camera was solved on the bay windows.
export const hall = {
  west: -17.5,
  east: -12.83,
  south: 15.35,
  // Edge of the gallery over the bay, its underside, and its parapet.
  gallery: 11,
  soffit: 2.6,
  parapet: 3.45,
  slot: [2.95, 3.34],
  ceiling: 5,
  door: [10.34, 11.08],
  doorTop: 2.52,
  niche: [11.48, 13.24],
  nicheTop: 2.36,
  sideboard: [11.54, 13.2],
  window: [-13.71, -13.32],
  cover: [-14.7, -14.03],
  // The stair: its open side, and head and foot along the wall.
  stair: -14,
  flight: [10.85, 14.3],
  rug: [-17.35, -15, 10.66, 13.5],
  table: { x: -16.15, z: 12, wide: 1.15, long: 1.4, top: 1.04, hem: 0.62 },
  chairs: [
    [-15.32, 12.2, 90],
    [-15.3, 11.64, 88],
    [-17.0, 11.62, -90],
    [-17.02, 12.2, -92],
    [-16.5, 13, -64],
  ],
  round: { x: -15.88, z: 8.98 },
  armchairs: [
    [-14.78, 9.12, 72],
    [-16.72, 9.2, -62],
  ],
  side: { x: -14.12, z: 10.55 },
  lamp: { x: -16.5, y: 2.31, z: 11.25, r: 0.46 },
} as const

const outline: readonly P[] = [
  [wall.east, wall.front],
  ...bay,
  [wall.west, wall.front],
  [wall.west, wall.back],
  [wall.east, wall.back],
]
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
export function bourgeoisHit(x: number, z: number, pad: number) {
  if (x < -23 || x > -11 || z < 2 || z > 19) return false
  if (Math.hypot(x - fountain.x, z - fountain.z) < fountain.basin - 0.05 + pad) return true
  if (x < bench.from + pad && x > bench.to - pad && z > bench.front - pad && z < bench.back + 0.2)
    return true
  // In at the porch, through the door and about the hall. The stair is shut.
  if (inside(x, z, pad)) return false
  if (x < porch.from - 0.1 && x > porch.to + 0.1 && z > wall.front - 1 && z < wall.front + 0.6)
    return x > porch.from - pad || x < porch.to + pad
  return near(outline, x, z, pad)
}
const open = (x: number, z: number, l: number, r: number, n: number, s: number) =>
  x > l && x < r && z > n && z < s
function inside(x: number, z: number, pad: number) {
  const h = hall
  // The leaf of the door takes a hand's breadth of the porch.
  if (open(x, z, porch.to + pad, porch.from - pad - 0.05, wall.front - 0.3, porch.deep - pad))
    return true
  const slim = Math.min(pad, 0.24)
  if (open(x, z, porch.from - pad - 0.1, h.west + pad + 0.1, h.door[0] + slim, h.door[1] - slim))
    return true
  const bayFront = bay[1][1] + wall.thick + pad
  const lean = ((wall.front - z) / (wall.front - bay[1][1])) * 0.47
  const room =
    z > wall.front + wall.thick
      ? open(
          x,
          z,
          h.west + pad,
          h.east - pad,
          wall.front + wall.thick + (x > bay[0][0] - 0.24 - pad || x < bay[3][0] + 0.24 + pad ? pad : 0),
          h.south - pad,
        )
      : z > bayFront && x > bay[3][0] + 0.24 + lean + pad && x < bay[0][0] - 0.24 - lean - pad
  if (!room) return false
  if (x > h.stair - pad && z > h.flight[0] - pad) return false
  const { table: t, round: r, side: s } = h
  if (Math.abs(x - t.x) < t.wide / 2 + 0.05 + pad && Math.abs(z - t.z) < t.long / 2 + 0.05 + pad)
    return false
  if (Math.hypot(x - r.x, z - r.z) < 0.4 + pad || Math.hypot(x - s.x, z - s.z) < 0.3 + pad) return false
  for (const [a, b] of h.armchairs) if (Math.hypot(x - a, z - b) < 0.36 + pad) return false
  for (const [a, b] of h.chairs) if (Math.hypot(x - a, z - b) < 0.2 + pad) return false
  return true
}
// Height of the floor: two curved steps before the porch, then one level throughout.
export function bourgeoisLevel(x: number, z: number) {
  if (x < wall.west || x > wall.east || z > wall.back) return 0
  if (z > wall.front - 0.05) return heights.floor
  if (z > bay[1][1] && x < bay[0][0] && x > bay[3][0] + 0.1) return heights.floor
  if (x > -20.88 && x < -17.72) {
    const sag = 0.55 * ((x + 19.3) / 1.58) ** 2
    return z > 8.52 + sag ? heights.floor : z > 8.18 + sag ? 0.14 : 0
  }
  return 0
}
