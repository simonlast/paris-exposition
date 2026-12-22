import type { Move, Solid } from './solid.ts'

// Joint fit of A45551, A45506 and A46181X, metres from the centre. The plan
// draws the octagon square to the avenue. The photographs fix its size and the
// heights but not its bearing, so the bearing follows the plan.
export const site = { x: -41.779, z: 229.95 }
export const form = {
  // Apothems: post fronts, corner cases, canopy eave, lantern wall and eave.
  wall: 8.37,
  bay: 8.94,
  eave: 9.11,
  drum: 2.93,
  hat: 3.57,
  post: [2.145, 2.507],
  sill: [4.828, 5.086],
  capital: 7.572,
  edge: 7.772,
  // Half the glass front of a case, and where its side meets the wall.
  glass: 0.57,
  side: 2.549,
  grille: [3.638, 4.64],
  plinth: 0.816,
  window: [0.582, 1.699],
  recess: 0.344,
  head: 3.549,
  trough: { from: 0.296, to: 1.992, low: 0.725, top: 0.978, out: 0.143 },
  light: { half: 0.251, pitch: 0.749, low: 9.683, top: 10.378 },
  cap: 10.49,
} as const
// Clipped balls seen from two of the three cameras, and the bed by the entrance.
export const balls = [
  [13.15, 3.25],
  [9.85, -2.45],
  [13.1, -7.5],
  [12.04, 6.56],
  [13.83, 9.85],
  [14.7, -3.64],
]
export const bed = { x: 9.55, z: -7, length: 5.4, turn: 0.33 }

const slab = 2 * form.wall * Math.tan(Math.PI / 8)
export const solids: Record<string, Solid[]> = {
  '39': [
    // Four crossed slabs make the octagon. The lawns stay open.
    ...[0, 1, 2, 3].map((k) => ({
      x: 0,
      z: 0,
      w: slab,
      d: 2 * (form.wall + 0.25),
      turn: (k * Math.PI) / 4,
    })),
    ...balls.map(([x, z]) => ({ x, z, r: 0.3 })),
    { x: bed.x, z: bed.z, w: 0.7, d: bed.length, turn: bed.turn },
    // Drinking fountain in the foreground of A46181X.
    { x: 9.84, z: 10.5, w: 0.7, d: 0.6 },
  ],
}
export const moves: Record<string, Move> = {
  '39': { x: site.x, z: site.z, w: 18.3, d: 18.3, h: 11.6 },
}
