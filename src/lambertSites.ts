// Lawn edges in Lambert's garden. The September view locates the west
// curb and two planters. Outer extents are estimates from A45593S. The lawn
// before the screen runs west to the conifer beside the Gant door. A47096S.
export const plots = [
  { west: 10.54, east: 21.8, north: 148.62, south: 167.5 },
  { west: 15.75, east: 29.83, north: 137.27, south: 141.33 },
]
export const tubs = [
  [12.22, 151.53],
  [12.45, 155.03],
]
export const spires = [137.84, 151.81, 154.62, 160.81, 162.22]
export const freestanding = 20.82,
  paired = 20.47
export function inLambert(x: number, z: number) {
  if (x < 10 || x > 31 || z < 136 || z > 169) return false
  for (const p of plots)
    if (x > p.west - 0.35 && x < p.east + 0.35 && z > p.north - 0.35 && z < p.south + 0.35) return true
  // The far plinth stands on the paving, and one trellis passes the lawn.
  const { x: u, z: v, w, d } = bronzes[1]
  if (Math.abs(x - u) < w / 2 + 0.35 && Math.abs(z - v) < d / 2 + 0.35) return true
  return x > 18.95 && x < 20.2 && z > 137.01 && z < 137.71
}

// The stepped flower stand of A45593S, between the second pair of shafts and
// the last one at the right edge. It faces west. Its shelf runs level with
// the horizon of the June camera, 2 m up, on the line x = 19.95.
export const lastSpire = 165.35
export const stand = { front: 19.86, back: 20.96, north: 160.25, south: 165.95, shelf: 2, step: 0.86 }
export type LambertPot = { x: number; y: number; z: number; r: number }
const potRow = (
  x: number,
  foot: number,
  from: number,
  to: number,
  pitch: number,
  h: number,
  r: number,
) => {
  const n = Math.round((to - from) / pitch)
  return Array.from({ length: n + 1 }, (_, i) => ({
    x: x + 0.012 * Math.sin(i * 5.3 + foot),
    y: foot + h * 0.86,
    z: from + ((to - from) * i) / n + 0.016 * Math.sin(i * 3.7 + x),
    r,
  }))
}
// Pale pots on the rising shelves. y is the soil and r the inner rim.
const potHeight = 0.2
export const shelves = [
  { x: 20.07, y: stand.shelf, north: 160.4, south: 162.65 },
  { x: 19.98, y: stand.shelf, north: 162.88, south: 165.82 },
  { x: 20.11, y: 2.36, north: 160.95, south: 165.7 },
  { x: 20.25, y: 2.7, north: 162.62, south: 164.62 },
  { x: 20.38, y: 3.02, north: 162.95, south: 164.2 },
]
export const standPots: LambertPot[] = shelves.flatMap(({ x, y, north, south }) =>
  potRow(x, y, north, south, 0.225, potHeight, 0.088),
)
// Larger buff pots along the foot of the stand, half hidden by the shrubs.
export const footPots: LambertPot[] = potRow(19.62, stand.step, 163.05, 165.8, 0.3, 0.25, 0.115)
// Every pot for the planting: the stand first, then its foot.
export const pots = [...standPots, ...footPots]

// Bronzes on stone plinths. The near one is fitted from the plinth's corner
// on the turf. The far one stood on the paving in June and had gone by the
// September plate.
export const bronzes = [
  { x: 19.32, z: 161.6, w: 1.36, d: 2, foot: 0.137, top: 0.91 },
  { x: 18.66, z: 145.8, w: 1, d: 1.3, foot: 0, top: 0.91 },
]

// Trellis runs: from, to, and the centres of their rosettes along the run.
export const trellis: { a: [number, number]; b: [number, number]; blooms: number[] }[] = [
  // South of the stand, at the right edge of A45593S.
  { a: [19.9, 166.32], b: [19.9, 167.42], blooms: [0.55] },
  // Behind the first pair of shafts, in the same plate.
  { a: [19.6, 150.55], b: [21.2, 150.55], blooms: [0.5, 1.2] },
  { a: [19.8, 153.72], b: [21.2, 153.72], blooms: [0.75] },
  { a: [21.2, 153.72], b: [21.2, 150.55], blooms: [0.8, 1.6, 2.4] },
  // The recess round the solitary shaft. A47096S.
  { a: [21.09, 137.36], b: [21.09, 139.04], blooms: [0.84] },
  { a: [19.35, 137.36], b: [21.09, 137.36], blooms: [0.42, 1.24] },
]
