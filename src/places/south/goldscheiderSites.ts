import type { Move, Solid } from './solid.ts'

// Front and sizes from a fit of A47970, median 2.9 px. The aerial of 24 May
// 1925 gives the place, the size and both splayed porches. A45591S, solved on its
// own, gives the back of the hall at x -23.0 and of the lean-to at -25.8, and the
// aerial agrees to 20 cm.
export const shop = {
  x: -19.85,
  z: 206.3,
  front: -14.4,
  scale: 1.07,
  half: 3.55,
  wide: 6.75,
  hall: 8.04,
  deep: 10.65,
}
export const moves: Record<string, Move> = {
  '41': { x: shop.x, z: shop.z, w: 11.9, d: 14.4, h: 6.4 },
}
const k = shop.scale,
  u = (shop.front - shop.x) / k
export const solids: Record<string, Solid[]> = {
  '41': (
    [
      { x: u - 5.33, z: 0, w: 10.66, d: 7.3 },
      { x: u - 7.12, z: 0, w: 7.06, d: 13.5 },
      // Both porches cut the corner at 45 degrees.
      ...[-1, 1].map((i) => ({ x: u - 2.65, z: i * 4.5, w: 2.4, d: 2.4, turn: Math.PI / 4 })),
    ] as { x: number; z: number; w: number; d: number; turn?: number }[]
  ).map((q) => ({ ...q, x: k * q.x, z: k * q.z, w: k * q.w, d: k * q.d })),
}
