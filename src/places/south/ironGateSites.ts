import type { Solid } from './solid.ts'

// Two iron gateways on low terraces west of the Diamantaires, where the sight
// lines of A47963 and A45560S cross, fitted with the Diamond pavilion. All four jambs
// stand within 0.1 m of one line, and both lintels at 3.5 m. Each stands north to south. `z` is its near jamb.
export const gates = [
  { x: -60.11, z: 268.61, y: 0.59, wide: 3.06, tall: 1 },
  { x: -60.15, z: 258.86, y: 0.86, wide: 3.08, tall: 0.902 },
]
// Terraces from south to north: west, east, near and far edge, height.
export const decks: [number, number, number, number, number][] = [
  [-62.6, -57.75, 258.9, 272.5, 0.15],
  [-62.6, -58.1, 252.9, 258.9, 0.35],
]
// Blocks that carry the jambs. Their east face stands close beside the jambs in A47963.
export const blocks: [number, number, number, number, number][] = [
  [-61.5, -59.7, 265.2, 268.9, 0.59],
  [-61.5, -59.75, 255.4, 259.2, 0.86],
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
