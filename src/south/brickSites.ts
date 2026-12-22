import type { Solid } from './solid.ts'

// The west shops gallery, its brick end pavilion and Copenhagen's faience
// rooms. Three plates taken 45 to 55 m away put the south-east corner within
// 0.3 m: A45551, A45506 and A47963. The aerial of 24 May 1925 gives the rest.
export const shops = { x: -62.85, z: 182.6, half: 4.6, south: 237.8, end: 228.6, north: 127.4, bay: 7 }
// Raised walk before the shops, with steps at its south end.
export const walk = {
  floor: 0.75,
  west: -59.6,
  wall: -58.25,
  edge: -53.4,
  east: -48.2,
  top: 238.4,
  tread: 0.3,
  rise: 0.15,
  count: 5,
  bank: 1.5,
}
export const faience = { w: 12.4, d: 14.4, h: 5.28 }

export function boutiqueHeight(x: number, z: number) {
  const { floor, west, wall, edge, east, top, tread, rise, count, bank } = walk
  if (x < shops.x - shops.half || x > east || z < shops.north - bank || z > top + count * tread) return 0
  if (z > top)
    return x > west
      ? rise * Math.max(0, count - Math.ceil((z - top) / tread))
      : z < top + 1.6
        ? floor
        : 0
  if (z < shops.north) return x > wall && x < edge ? (floor * (z - shops.north + bank)) / bank : 0
  if (x < edge) return floor
  // The walk widens along the south-west side of the Studium Louvre.
  if (z > 218) return z > x + 286.4 || x < -52.9 ? floor : 0
  return Math.max(0, floor * (1 - (x - edge) / bank))
}
export const solids: Record<string, Solid[]> = {}
