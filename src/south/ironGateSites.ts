import type { Solid } from './solid.ts'

// Two iron gateways on low terraces west of the Diamantaires, where the sight
// lines of A47963 and A45560S cross. All four jambs come out within 0.1 m of one
// line, and both lintels at 3.3 m. Each stands north to south. `z` is its near jamb.
export const gates = [
  { x: -60.07, z: 268.67, y: 0.68, wide: 3.09 },
  { x: -60.13, z: 258.95, y: 0.89, wide: 3.26 },
]
// Terraces from south to north: west, east, near and far edge, height.
export const decks: [number, number, number, number, number][] = [
  [-62.6, -58.15, 257.3, 271.3, 0.15],
  [-62.6, -58.3, 251.5, 257.3, 0.35],
]
// Blocks that carry the jambs. Their east face stands close beside the jambs in A47963.
export const blocks: [number, number, number, number, number][] = [
  [-61.5, -59.83, 265.1, 269.05, 0.68],
  [-61.5, -59.88, 255.2, 259.3, 0.89],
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
