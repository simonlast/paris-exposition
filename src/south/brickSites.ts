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
  // South end of the terrace before the brick pavilion, at a balustrade. A47963
  // puts its rails at 1.73 and 2.39 m if it stands where the air photograph has
  // a pale line with a shadow behind it, and its balusters then have the usual
  // 0.6 m. What the terrace carried is not known.
  garden: 251.45,
  last: -65.5,
}
export const faience = { w: 12.4, d: 14.4, h: 5.28 }

export function boutiqueHeight(x: number, z: number) {
  const { floor, west, wall, edge, east, top, tread, rise, count, bank, garden } = walk
  if (x < shops.x - shops.half || x > east || z < shops.north - bank || z > garden) return 0
  if (z > top)
    return x > west
      ? rise * Math.max(0, count - Math.ceil((z - top) / tread))
      : floor
  if (z < shops.north) return x > wall && x < edge ? (floor * (z - shops.north + bank)) / bank : 0
  if (x < edge) return floor
  // The walk widens along the south-west side of the Studium Louvre.
  if (z > 218) return z > x + 286.4 || x < -52.9 ? floor : 0
  return Math.max(0, floor * (1 - (x - edge) / bank))
}
// The balustrade at the end of the terrace.
export const rail = { x: -62.2, z: walk.garden - 0.17, w: 6.7, d: 0.5 }
export const solids: Record<string, Solid[]> = {}
