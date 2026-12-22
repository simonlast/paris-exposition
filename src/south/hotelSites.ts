import type { Move, Solid } from './solid.ts'

// Hôtel du Collectionneur. A45579S, A45494 and A46723S were solved together
// with the Nymphéas arches held as built. The front faces north. x is measured
// from the centre line and z is that of the fit. Tiers run from the roof down.
export const salon = {
  x: -24.756,
  z: 317.5,
  half: [4.594, 6.145, 7.547, 8.916],
  front: [311.045, 309.627, 308.218, 306.791],
  top: [10.111, 8.389, 6.706, 5.006],
  back: 319.2,
  // Garden bays, half width and south face, then the entrance block. From the
  // architect's plan in La Construction moderne, 3 January 1926, checked against
  // A47058S to a few centimetres.
  garden: [
    [7.54, 320.53],
    [6.14, 321.95],
    [2.07, 322.35],
  ],
  // The round salon, its three windows and the frieze above them.
  round: { z: 310.899, r: 4.018, turn: 44, open: 11.4, jamb: 14.6, sill: 0.83, head: 5.5 },
  // Inner edges of the third tier's wings and of the corner porches.
  wing: 4.42,
  porch: 5.66,
  // Janniot's group: front face, size and top of its plinth.
  group: { x: -0.046, z: 301.538, w: 2.3, d: 1.34, h: 1.015 },
} as const

const at = (x: number, near: number, far: number, w: number): Solid => ({
  x,
  z: (near + far) / 2 - salon.z,
  w,
  d: far - near,
})
const { front, back, half, round, porch, group, garden } = salon
// The fits above keep their own coordinates. The air photograph and plan III of the
// official report draw this part of the esplanade about 2 m south of our Sèvres
// garden and wine tower. A45494 shows the house behind the arches of the basin,
// A47981S its statue before the urns and the tower: together they fix it to them.
export const moved = { x: -0.87, z: 1.79 }
export const solids: Record<string, Solid[]> = {
  '19': [
    at(0, front[2], back, 2 * half[3]),
    ...garden.map(([w, z]) => at(0, back, z, 2 * w)),
    { x: 0, z: round.z - salon.z, r: round.r + 0.1 },
    at(0, 305.75, front[2], 2 * porch),
    ...[-1, 1].map((s) => at((s * (porch + half[3])) / 2, 304.3, front[2], half[3] - porch + 0.5)),
    at(group.x, group.z, group.z + group.d, group.w),
    // Entrance steps on the avenue side.
    at(half[3] + 0.55, 313.3, 316.4, 1.1),
  ],
}
export const moves: Record<string, Move> = {
  '19': { x: salon.x + moved.x, z: salon.z + moved.z, w: 17.9, d: 15.6, h: 10.2 },
}
