import type { Move, Solid } from './solid.ts'

// Hôtel du Collectionneur. A45579S, A45494 and A46723S were solved together
// with the Nymphéas arches held as built. The front faces north. x is measured
// from the centre line and z is absolute. Tiers run from the roof down.
export const salon = {
  x: -24.756,
  z: 317.5,
  half: [4.594, 6.145, 7.547, 8.916],
  front: [311.045, 309.627, 308.218, 306.791],
  top: [10.111, 8.389, 6.706, 5.006],
  back: 319.603,
  // Garden bays, half width and south face. Their corners were read off A47055S
  // with its existing camera. A45517S, loosely fitted, puts the south wall at 328.6
  // to 329.5, so the garden depth is good to about a metre.
  garden: [
    [6.58, 325.52],
    [5.24, 326.64],
    [3.75, 328.17],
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
  '19': { x: salon.x, z: salon.z, w: 17.9, d: 21.4, h: 10.2 },
}
