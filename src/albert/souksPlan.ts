import { toPlate } from './plan.ts'

// The souks (A142 bis) on plate XI: nine stalls and two shops round a court on
// a deck over the low quay, three steps below the avenue. Plain data in metres of the plate, x east, z south.
// Heights come from the slanted air photograph A-144_0048, good to about half a
// metre. It shows flat pale roofs, the long one a little above the others.
export const souks = {
  west: 69.62, // of the deck
  east: 105.66,
  north: 10.4,
  floor: -0.45,
  foot: -7,
  // The walls stand on the coping of the deck, just below its floor.
  coping: -0.5,
  stairs: { x0: 79.9, x1: 95.9, z: 8.55, inset: 0.7, tread: 0.6, count: 3 },
  hall: { x0: 74.6, x1: 102.1, z0: 19.35, z1: 26.25, middle: 19.05, top: 4.25 },
  shops: { top: 3.95, z0: 14.35, west: [70.98, 74.6, 23.15], east: [102.1, 105.66, 23.05] },
  passage: [19.45, 20.5], // through the west shop, from z to z
} as const
// What the deck stands on, as x0, x1 and the river side: below the two shops and the hall.
export const footing = [
  [souks.west, souks.hall.x0, souks.shops.west[2]],
  [souks.hall.x0, souks.hall.x1, souks.hall.z1],
  [souks.hall.x1, souks.east, souks.shops.east[2]],
] as const
// Middles of the piers along the court, the two end ones half behind the shops.
export const piers = [74.75, 77.75, 80.85, 83.72, 86.8, 89.85, 92.95, 95.95, 98.92, 101.9]
// A counter closes each stall but for these gaps, which the plan leaves open.
export const gaps: Record<number, readonly [number, number]> = { 2: [82.1, 83.15], 6: [93.55, 95.35] }
export const back = 24.1 // partition behind the stalls
const thick = 0.2

export function soukHit(px: number, pz: number, pad: number) {
  const [u, v] = toPlate('XI', px, pz)
  const { west, east, north, hall, shops, passage, stairs } = souks
  if (u < west - 1 || u > east + 1 || v < 8 || v > 27.5) return false
  const near = (a: number, b: number, c: number, d: number) =>
    u > a - pad && u < b + pad && v > c - pad && v < d + pad
  // Parapets on the street side and at the west end.
  // The photographer of A48006S leaned against the parapet here.
  if (Math.abs(u - 71.61) < 0.25 && v > north && v < north + 0.7) return false
  if (
    near(west, stairs.x0 + 1.4, north - 0.15, north + 0.15) ||
    near(stairs.x1 - 1.4, east, north - 0.15, north + 0.15)
  )
    return true
  if (near(west, west + 0.25, north, shops.west[2])) return true
  if (near(shops.east[0], shops.east[1], shops.z0, shops.east[2])) return true
  if (
    near(shops.west[0], shops.west[1], shops.z0, shops.west[2]) &&
    !(v > passage[0] + pad && v < passage[1] - pad)
  )
    return true
  if (near(hall.x0, hall.x1, hall.middle, hall.z1)) return true
  // East of the shop the deck ends in a parapet as well.
  return (
    near(east - 0.25, east, north, shops.z0) ||
    (v > hall.middle && v < hall.z1 + thick && u > west && u < shops.west[0])
  )
}
export function soukHeight(u: number, v: number) {
  const { west, east, north, floor, stairs, hall } = souks
  if (v >= north && v < hall.z1 && u > west && u < east) return floor
  if (v < stairs.z - 0.3 || v >= north || u < stairs.x0 || u > stairs.x1) return 0
  return (
    floor *
    Math.max(
      0,
      Math.min(1, (v - stairs.z + 0.3) / 1.5, (u - stairs.x0 + 0.3) / 1.6, (stairs.x1 - u + 0.3) / 1.6),
    )
  )
}
