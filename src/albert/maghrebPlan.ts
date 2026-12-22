import { frames, plots, toPlate, toSite } from './plan.ts'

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

// Top of the front wall. It steps up in a scoop behind the porch.
export function crown(u: number) {
  const ramp = (a: number, b: number, from: number, to: number) => {
    const t = Math.min(1, Math.max(0, (u - a) / (b - a)))
    return from + (to - from) * (1 - Math.sqrt(1 - t * t))
  }
  if (u < 81) return ramp(79.7, 81, 7.7, 8.85)
  if (u > 94.8) return 8.18 + (8.85 - 8.18) * (1 - Math.sqrt(1 - Math.min(1, Math.max(0, (96.1 - u) / 1.3)) ** 2))
  return 8.85
}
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

// Inside the walls, at a column or behind the rails of the entrance.
export function maghrebHit(px: number, pz: number, pad: number) {
  const [u, v] = toPlate('XI', px, pz)
  if (u > maghreb.west - pad && u < maghreb.east + pad && v > maghreb.north - pad && v < maghreb.south + pad) return true
  if (Math.abs(v - porch.z) < porch.half + pad && columns.some((c) => Math.abs(u - c) < porch.half + pad)) return true
  const side = Math.abs(u - maghreb.tunisia)
  return v < maghreb.south + 1.2 + pad && v > maghreb.south && side > 1.55 - pad && side < 3.4 + pad
}
