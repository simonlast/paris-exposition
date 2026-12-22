import type { Move, Solid } from './solid.ts'

// The domed white pavilion between Sèvres and the wine tower, plot 38. Its
// middle is where the sight lines of A45501S and A47981S cross. The vertical air
// photograph shows the same octagon 1.4 m farther south, as it does the whole
// Sèvres garden. The sizes come from the same two plates.
export const dome = {
  // Middle to the fronts of the four blocks, half their width, and how far the
  // octagon between them reaches to its flat sides.
  block: 4.1,
  half: 1.8,
  flat: 3.52,
  platform: 5.5,
}
export const solids: Record<string, Solid[]> = {
  '38': [
    { x: 0, z: 0, w: 2 * dome.half, d: 2 * dome.block },
    { x: 0, z: 0, w: 2 * dome.block, d: 2 * dome.half },
    { x: 0, z: 0, r: dome.flat + 0.15 },
    ...[-1, 1].flatMap((s) => [
      { x: s * 1.45, z: 4.75, r: 0.45 },
      { x: -4.75, z: s * 1.45, r: 0.45 },
    ]),
  ],
}
export const moves: Record<string, Move> = {
  '38': { x: 47.6, z: 266.1, w: 8.2, d: 8.2, h: 10.8 },
}
