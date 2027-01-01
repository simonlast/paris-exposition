import type { Move, Solid } from './solid.ts'

// Sizes from A47970 and A45591S solved together. The aerial of 24 May 1925 gives
// the place and agrees to 30 cm: front at x -13.7, parapet behind the porch at -17,
// back of the hall at -23.1 and of the lean-to at -25.9.
export const shop = {
  x: -19.85,
  z: 206.3,
  front: -13.7,
  scale: 1.07,
  half: 3.7,
  wide: 6.85,
  hall: 8.85,
  deep: 11.3,
}
// The dark boxes on either side of the front that carry the names (A47970), in the
// units of the fit: middle, foot, and size. The shop and its letters both use them.
export const nameBox = { x: 3.44, y: 1.7, z: 0.5, wide: 0.27, high: 1.5 }
// The front ahead of the middle of the plot, in metres.
export const ahead = shop.front - shop.x
export const moves: Record<string, Move> = {
  '41': { x: shop.x, z: shop.z, w: 12.4, d: 14.4, h: 6.4 },
}
const k = shop.scale,
  u = ahead / k
export const solids: Record<string, Solid[]> = {
  '41': (
    [
      { x: u - 5.65, z: 0, w: 11.3, d: 7.3 },
      { x: u - 7.35, z: 0, w: 8.2, d: 13.5 },
      // Both porches cut the corner at 45 degrees.
      ...[-1, 1].map((i) => ({ x: u - 2.25, z: i * 4.5, w: 2.4, d: 2.4, turn: Math.PI / 4 })),
    ] as { x: number; z: number; w: number; d: number; turn?: number }[]
  ).map((q) => ({ ...q, x: k * q.x, z: k * q.z, w: k * q.w, d: k * q.d })),
}
