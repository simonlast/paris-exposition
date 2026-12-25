import { frames, plots, toPlate, toSite } from './plan.ts'
import { soukHeight, soukHit } from './souksPlan.ts'

// Algeria, Tunisia and Morocco under one roof, on plate XI. Plain data, metres
// of the plate: x east, z south. Heights come from A48006S and A45694S, whose
// cameras were solved together on the six columns, and from A45444S.
const [x, z] = toSite('XI', 0, 0)
const [mx, mz] = toSite('XI', 88.3, -5.35)
export const maghreb = {
  x,
  z,
  box: { x: mx, z: mz },
  bearing: frames.XI.bearing,
  west: 59.75,
  east: 116.8,
  south: 1.4,
  north: -12.15,
  tunisia: 67.85, // middle of each front
  algeria: 88.16,
  morocco: 108.3,
  thick: 0.4,
  roof: 6.7,
  outline: plots.A142.outline,
} as const
export const fromMaghreb = (u: number, v: number) => toSite('XI', u, v)

// Top of the front wall. It stands higher behind the porch and comes down at both ends
// in a chamfer, a slope and a short upright, as A48006S shows for the eastern one.
const shoulder = [
  [94.51, 8.85],
  [94.86, 8.76],
  [95.33, 8.53],
  [95.83, 8.4],
  [95.86, 8.12],
] as const
export function crown(u: number) {
  const west = u < maghreb.algeria
  const v = west ? 2 * maghreb.algeria - u : u
  const [low, deep] = west ? [7.7, 1.15 / 0.73] : [8.1, 1]
  for (let k = 1; k < shoulder.length; k++) {
    const [[a, p], [b, q]] = [shoulder[k - 1], shoulder[k]]
    if (v < b) return 8.85 - (8.85 - p - ((q - p) * Math.max(0, v - a)) / (b - a)) * deep
  }
  return low
}
// Gas lamp of the avenue beside Tunisia, from A45444S.
export const lampPost = [68.87, 9.95] as const

export const porch = {
  bay: 2.39,
  z: 3.2, // of the columns
  half: 0.28, // of the wall over them
  floor: 0.1,
  neck: 2.24,
  impost: 2.56,
  foot: 2.72, // of the tile
  band: [5.03, 5.29],
  eave: 5.98,
  ridge: 8.05,
  arch: { half: 0.915, spring: 3.62, peak: 4.5 },
  side: { z: 2.32, half: 0.62, spring: 3.25, peak: 3.95 },
} as const
export const columns = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((k) => maghreb.algeria + k * porch.bay)
export const porchEnds = [columns[0] - porch.half, columns[5] + porch.half]
// Openings of the front, from the middle of each part.
export const arcade = { step: 2.1, half: 0.87, sill: 4.55, spring: 5.95, peak: 6.96 }
export const lancets = { step: 2.12, half: 0.86, sill: 4.8, spring: 5.75, peak: 7.12 }
export const doorway = { half: 1.08, top: 3.2 }
export const dome = { x: 88.3, z: -5.25, r: 2.8, y: 11.75 }
// The court lies between the arch of the passage and the lattice door (A47100),
// further forward than the plan drew it.
export const patio = { x0: 64.5, x1: 71.3, z0: -5.65, z1: -0.58 }
// The terrace over the front of the court, open to the sky behind as far back as A47100 looks
// through the arches. The low walls round it stay under the sill from there.
export const terrace = { west: 63.5, floor: 4.4, low: 5.15, back: -4 }

// Inside the walls, at a column or behind the rails of the entrance.
export function maghrebHit(px: number, pz: number, pad: number) {
  const [u, v] = toPlate('XI', px, pz)
  if (Math.hypot(u - lampPost[0], v - lampPost[1]) < 0.2 + pad) return true
  if (v > 7) return soukHit(px, pz, pad)
  if (inDoor(u, v, pad)) return false
  if (inHall(u, v, pad)) return hallHit(u, v, pad)
  if (
    u > maghreb.west - pad &&
    u < maghreb.east + pad &&
    v > maghreb.north - pad &&
    v < maghreb.south + pad
  )
    return true
  if (
    Math.abs(v - porch.z) < porch.half + pad &&
    columns.some((c) => Math.abs(u - c) < porch.half + pad)
  )
    return true
  const side = Math.abs(u - maghreb.tunisia)
  return v < maghreb.south + 1.2 + pad && v > maghreb.south && side > 1.55 - pad && side < 3.4 + pad
}

// The hall of Algeria. The piers stand where A47660 shows them, within 25 cm of
// the plan. The middle of the floor lies two steps down.
export const hall = {
  x0: 75.86,
  x1: 99.7,
  z0: -11.75,
  z1: 1,
  floor: 0.32,
  low: 0.02,
  piers: { x: [85.01, 91.26], z: [-8.26, -2.43], half: 0.245, column: 0.49 },
  rim: { x0: 85.55, x1: 90.72, z0: -7.72, z1: -2.97, tread: 0.33 },
  platform: { x: 78.3, y: 0.51 }, // along the west wall
  doors: { step: 2.4, half: 0.75 },
} as const
// Things on the floor of the hall that stop a visitor: from x, to x, from z, to z.
export const hallThings = [
  [92.35, 93.15, -6.95, -5.15], // table with a glass top
  [83.95, 84.75, -5.5, -4.25], // small table
  [85.0, 85.45, -4.75, -4.3], // its chair
  [88.35, 90.56, -10.62, -9.7], // glass chest
  [78.9, 80.1, -10.95, -10.1], // dark chest
  [88.12, 89.45, -8.99, -8.5], // stepped stand
  [86.0, 88.6, -11.75, -10.7], // chairs along the wall
] as const
const inHall = (u: number, v: number, pad: number) =>
  u > hall.x0 + pad && u < hall.x1 - Math.min(pad, 0.35) && v > hall.z0 + pad && v < hall.z1 - pad
const inDoor = (u: number, v: number, pad: number) =>
  v > hall.z1 - 0.7 &&
  v < maghreb.south + 0.7 &&
  [-1, 0, 1].some(
    (k) => Math.abs(u - maghreb.algeria - k * hall.doors.step) < hall.doors.half - pad * 0.5,
  )
function hallHit(u: number, v: number, pad: number) {
  if (u < hall.platform.x + pad) return true
  const near = (a: number, b: number, c: number, d: number) =>
    u > a - pad && u < b + pad && v > c - pad && v < d + pad
  const { x, z, half, column } = hall.piers
  for (const [i, a] of x.entries())
    for (const [j, b] of z.entries()) {
      const [e, s] = [i ? -1 : 1, j ? -1 : 1]
      if (
        near(a - half, a + half, b - half, b + half) ||
        Math.hypot(u - a - e * column, v - b) < 0.17 + pad ||
        Math.hypot(u - a, v - b - s * column) < 0.17 + pad
      )
        return true
    }
  return hallThings.some(([a, b, c, d]) => near(a, b, c, d))
}
// Height of the floor for a visitor on the porch, on the steps and in the hall.
export function maghrebHeight(px: number, pz: number) {
  const [u, v] = toPlate('XI', px, pz)
  if (v > 7) return soukHeight(u, v)
  if (v > maghreb.south - 0.05 && v < 4 && u > porchEnds[0] - 0.4 && u < porchEnds[1] + 0.4) {
    const up =
      Math.min(1, (4 - v) / 0.3, (u - porchEnds[0] + 0.4) / 0.2, (porchEnds[1] + 0.4 - u) / 0.2) *
      porch.floor
    return up + (hall.floor - up) * Math.min(1, Math.max(0, (1.65 - v) / 0.9))
  }
  if (u < hall.x0 || u > hall.x1 || v < hall.z0 || v > maghreb.south) return 0
  if (v > 0.7)
    return porch.floor + (hall.floor - porch.floor) * Math.min(1, Math.max(0, (1.65 - v) / 0.9))
  const { x0, x1, z0, z1, tread } = hall.rim
  const deep = Math.min(u - x0, x1 - u, v - z0, z1 - v)
  return (
    hall.floor - (hall.floor - hall.low) * Math.min(1, Math.max(0, (deep + tread / 2) / (2 * tread)))
  )
}
// Earth beds under Tunisia's palms, on both sides of the door (A45444S, A47100).
export const palmBeds = [
  [maghreb.west - 0.02, maghreb.tunisia - 1.62],
  [maghreb.tunisia + 1.62, maghreb.tunisia + 7.2],
].map(([from, to]) => ({ from, to, wall: maghreb.south, deep: 0.98 }))
