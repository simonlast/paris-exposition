import type { Move, Solid } from './solid.ts'

// Front and sizes from a fit of A47970, median 2.9 px. The aerial of 24 May
// 1925 gives the place, the size, the depth and both splayed porches.
export const shop = { x: -20.6, z: 206.3, front: -14.4, scale: 1.07, half: 3.55, wide: 6.75, deep: 12.4 }
export const moves: Record<string, Move> = {
  '41': { x: shop.x, z: shop.z, w: 13.3, d: 14.4, h: 6.4 },
}
const u = shop.front - shop.x,
  k = shop.scale
export const solids: Record<string, Solid[]> = {
  '41': (
    [
      { x: 0, z: 0, w: 12.4, d: 7.3 },
      { x: -1.85, z: 0, w: 8.7, d: 13.5 },
      // Both porches cut the corner at 45 degrees.
      ...[-1, 1].map((i) => ({ x: u - 2.65, z: i * 4.5, w: 2.4, d: 2.4, turn: Math.PI / 4 })),
    ] as { x: number; z: number; w: number; d: number; turn?: number }[]
  ).map((q) => ({ ...q, x: k * q.x, z: k * q.z, w: k * q.w, d: k * q.d })),
}
