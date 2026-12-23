import type { Solid } from './solid.ts'

// The two gardens at the south end of the avenue: I.97 bis between the museum and
// the review Art et Décoration, I.55 bis between Fontaine and Lalique. Outlines
// from plans II and III of the 1925 report, set on the vertical air photograph of
// 24 May. World metres, x east and z south.
export const patio = { west: -29.3, east: -22.7, north: 441.6, south: 446.5, wall: 0.62 } as const
export const westBeds: { x0: number; x1: number; z0: number; z1: number }[] = [
  { x0: -35.4, x1: -30.9, z0: 451.9, z1: 456.5 },
  { x0: -28.4, x1: -23.8, z0: 451.9, z1: 456.5 },
  { x0: -21.7, x1: -17.7, z0: 451.9, z1: 456.5 },
]
export const ring = {
  x: 23.5,
  z: 448.6,
  // Distances from the middle to a side: bed, bench, first and second step, turf.
  heart: 1.9,
  bench: 4.75,
  step: 5.2,
  bank: 6.05,
  turf: 7.05,
  edge: 8.3,
} as const
// Turn of each planted side of the ring, in degrees from north. The ring is open
// to the east and the west.
export const sides = [-45, 0, 45, 135, 180, 225] as const

const rad = Math.PI / 180
const slope = Math.tan(22.5 * rad)
// Walking stops at the walls, the stepped beds and the hedges. World places.
export const gardenSolids: Solid[] = [
  { x: (patio.west + patio.east) / 2, z: patio.north - 0.1, w: patio.east - patio.west + 0.5, d: 0.9 },
  { x: -26, z: patio.north + 0.7, r: 1.35 },
  { x: patio.west - 0.2, z: 444.1, w: 0.7, d: 5 },
  { x: patio.east + 0.2, z: 444.1, w: 0.7, d: 5 },
  { x: -33, z: 446, w: 2, d: 4.4 },
  { x: -19, z: 446, w: 2, d: 4.4 },
  ...westBeds.map(({ x0, x1, z0, z1 }) => ({
    x: (x0 + x1) / 2,
    z: (z0 + z1) / 2,
    w: x1 - x0,
    d: z1 - z0,
  })),
  { x: ring.x, z: ring.z, r: ring.heart + 0.15 },
  ...sides.map((a) => {
    const mid = (ring.bench + ring.turf) / 2
    return {
      x: ring.x + mid * Math.sin(a * rad),
      z: ring.z - mid * Math.cos(a * rad),
      w: 2 * mid * slope,
      d: ring.turf - ring.bench,
      turn: -a * rad,
    }
  }),
]
