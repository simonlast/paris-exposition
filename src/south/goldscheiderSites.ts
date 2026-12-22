import type { Move, Solid } from './solid.ts'

// Front and sizes from a fit of A47970, median 2.9 px. The aerial of 24 May
// 1925 gives the place, the depth and both splayed porches.
export const shop = { x: -20, z: 206.3, front: -13.8, half: 3.55, wide: 6.75, deep: 12.4 }
export const moves: Record<string, Move> = {
  '41': { x: shop.x, z: shop.z, w: 12.4, d: 13.5, h: 6 },
}
const u = shop.front - shop.x
export const solids: Record<string, Solid[]> = {
  '41': [
    { x: 0, z: 0, w: 12.4, d: 7.3 },
    { x: -1.85, z: 0, w: 8.7, d: 13.5 },
    // Both porches cut the corner at 45 degrees.
    ...[-1, 1].map((i) => ({ x: u - 2.65, z: i * 4.5, w: 2.4, d: 2.4, turn: Math.PI / 4 })),
  ],
}
