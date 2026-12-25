import type { P } from '../outer/alsace.ts'

// The bakery Au Pain de France of the French village, J 120 on plate IX, in metres of that plate.
// The furnished plan of the village houses gives the four round pillars and the oven. A47999 and
// ministry notice 00159582 give the side to the street, A45440 and A45610S the side to the river.
// All were solved together with the inn next door.
export const pillars: readonly P[] = [
  [-37.5, 3.7],
  [-33.05, 3.55],
  [-37.35, 8.75],
  [-32.95, 8.7],
]
export const pillar = { r: 0.72, foot: 0.8 } as const
// The hall is open to the street. It lies between the wall of the inn and that of Ti Breiz.
export const hall = { east: -31.62, west: -39.95, kerb: 2.42, back: 10.1, floor: 0.08 } as const
// A tall hipped roof on a thick slab, and a lower wing that joins it to Ti Breiz.
export const roof = {
  east: -32.3,
  west: -38.71,
  north: 2.3,
  south: 10.15,
  slab: [4.5, 4.83],
  top: { x: -35.7, y: 10.02, z: 5.2 },
  wing: { z: 3.0, ridge: { y: 7.68, z: 5.2 } },
} as const
// The wall between the pillar and Ti Breiz.
export const low = { from: -38.1, to: -39.2, z: 3.05, top: 0.8 } as const
// The board with the name hangs square to the street, in the middle of the hall.
export const board = {
  x: -35.1,
  from: -0.62,
  to: 4.1,
  beam: [3.99, 4.17],
  first: -0.5,
  pitch: 0.285,
} as const
// The oven with its stack, and the low roof on either side of it.
export const oven = {
  // A slab no thicker than its hood, stepped at its west end and tied to the house by two irons.
  stack: { x: [-36.1, -34.6], z: [13.38, 14.05], top: 6.5 },
  steps: [
    { x: [-36.28, -36.1], z: [13.48, 13.94], top: 5.66 },
    { x: [-36.53, -36.28], z: [13.62, 13.85], top: 4.95 },
  ],
  west: { x: -37.1, z: 14 },
  east: { x: -31.75, z: 13.75 },
  roof: { top: { y: 4.62, z: 10.75 }, slope: 0.655 },
  dado: 1.2,
} as const
export const roofAt = (z: number) => oven.roof.top.y - oven.roof.slope * (z - oven.roof.top.z)
export const doorway = { x: [-33.78, -33.34], head: 2.29 } as const
export const light = { x: [-33.15, -32.45], y: [1.72, 2.28] } as const

// Tables of the hall and the street, from A47999: x, z, turn, and whether a white cloth lies on it.
export const tables: readonly (readonly [
  x: number,
  z: number,
  turn: number,
  kind: 'cloth' | 'round' | 'slats',
])[] = [
  [-36.4, 0.8, 6, 'cloth'],
  [-38.8, 0.62, -4, 'cloth'],
  [-35.35, 2.35, 3, 'cloth'],
  [-40.5, 0.3, 8, 'slats'],
  [-41.2, -1.1, 0, 'round'],
  [-39.8, -1.35, 0, 'round'],
  [-38.2, -1.2, 5, 'slats'],
  [-35.6, -0.95, -8, 'slats'],
]
export function boulangerieHit(x: number, z: number, pad: number) {
  if (x < -43 || x > -31 || z < -3 || z > 16) return false
  const slim = Math.min(pad, 0.26)
  if (pillars.some(([a, b]) => Math.hypot(x - a, z - b) < pillar.r + pad)) return true
  if (tables.some(([a, b]) => Math.hypot(x - a, z - b) < 0.42 + slim)) return true
  if (x < low.from + slim && x > low.to - pad && Math.abs(z - low.z) < 0.15 + pad) return true
  // The stand with the flower pot.
  if (x > -32.75 - slim && z > 2.0 - slim && z < 2.75 + slim) return true
  const { west, east, stack } = oven
  if (z > hall.back - pad && x > west.x - pad) {
    if (z < east.z + pad) return true
    if (z < west.z + pad && x < stack.x[0]) return true
    if (z < stack.z[1] + pad && x < stack.x[1] + pad) return true
  }
  return z > hall.back - pad && z < hall.back + 0.3 + pad
}
export const boulangerieLevel = (x: number, z: number) =>
  x > hall.west && x < hall.east && z > hall.kerb && z < hall.back ? hall.floor : 0
