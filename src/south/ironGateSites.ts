import type { Solid } from './solid.ts'

// Two iron gateways on low terraces west of the Diamantaires, found on floor rays
// through the camera of A47963. Good to about 0.3 m for the near one, a metre for
// the far one. Each stands north to south. `z` is its near jamb.
export const gates = [
  { x: -61.2, z: 263.4, y: 0.35, wide: 3.75 },
  { x: -61.45, z: 249, y: 0.67, wide: 3.75 },
]
// Terraces from south to north: west, east, near and far edge, height.
export const decks: [number, number, number, number, number][] = [
  [-62.6, -58.15, 257.3, 271.3, 0.15],
  [-62.6, -58.3, 249.8, 257.3, 0.35],
]
// Blocks that carry the jambs.
export const blocks: [number, number, number, number, number][] = [
  [-61.75, -60.5, 258.9, 265.5, 0.35],
  [-61.95, -60.6, 244.6, 249.8, 0.67],
]
export function deckHeight(x: number, z: number) {
  let y = 0
  for (const [w, e, n, s, h] of [...decks, ...blocks])
    if (x > w && x < e && z > n && z < s) y = Math.max(y, h)
  return y
}
// Solids of the gateways from a given origin.
export const gateSolids = (ox: number, oz: number): Solid[] =>
  gates.flatMap(({ x, z, wide }) => [
    { x: x - ox, z: z - 0.17 - oz, w: 0.46, d: 0.4 },
    { x: x - ox, z: z - wide + 0.17 - oz, w: 0.46, d: 0.4 },
  ])
