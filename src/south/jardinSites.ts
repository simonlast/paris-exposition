import type { Solid } from './solid.ts'

// The two gardens at the south end of the avenue: I.97 bis between the museum and
// the review Art et Décoration, I.55 bis between Fontaine and Lalique. Outlines
// from plans II and III of the 1925 report, set on the vertical air photograph of
// 24 May. World metres, x east and z south.
export const patio = { west: -29.3, east: -22.7, north: 441.6, south: 446.5, wall: 0.62 } as const
export const westBeds: { x0: number; x1: number; z0: number; z1: number }[] = [
  { x0: -35.4, x1: -30.9, z0: 451.9, z1: 456.5 },
  { x0: -28.4, x1: -23.8, z0: 451.9, z1: 456.5 },
  { x0: -21.7, x1: -17.7, z0: 451.9, z1: 456.5 },
]
// Gréber's garden. Its middle, and every outline from there, east and south positive. Read
// from plans II and III, A47177, A47960S and the ministry's 00158993, whose three cameras
// were solved together: they agree within about 20 cm. The north east quarter stands for
// all four. The half south of the middle and the outer ends repeat it, as the plans do.
export const ring = { x: 23.79, z: 448.62, kerb: 1.7, lawn: 1.55, stone: 0.34 } as const
export type Corner = [number, number]
// Low boxes at the foot, planters at the height of the benches' backs, and the high bed of
// the climbing towers.
export const beds: Record<'low' | 'middle' | 'end' | 'high', { top: number; line: Corner[] }> = {
  low: {
    top: 0.38,
    line: [
      [0, -5.6],
      [0.68, -5.6],
      [0.68, -5.1],
      [2.18, -5.1],
      [2.17, -5.75],
      [0, -5.75],
    ],
  },
  middle: {
    top: 0.92,
    line: [
      [0, -5.75],
      [2.17, -5.75],
      [2.18, -5.1],
      [2.58, -4.7],
      [2.9, -5.02],
      [5.09, -2.83],
      [4.77, -2.51],
      [5.41, -1.87],
      [6.75, -1.87],
      [6.75, -2.5],
      [5.73, -2.5],
      [5.73, -3.23],
      [2.06, -6.45],
      [0, -6.45],
    ],
  },
  // A lower step before the high bed, at the outer ends. A47960S.
  end: {
    top: 0.78,
    line: [
      [6.75, -1.87],
      [7.42, -1.87],
      [7.42, -4.25],
      [6.75, -4.25],
    ],
  },
  high: {
    top: 1.2,
    line: [
      [0, -6.45],
      [2.06, -6.45],
      [5.73, -3.23],
      [5.73, -2.5],
      [6.75, -2.5],
      [6.75, -4.03],
      [2.66, -7.7],
      [0, -7.7],
    ],
  },
}
// Six rows of four towers: bearing of the row, distance, spacing, and from left to right as
// seen from the middle how high the nasturtiums have climbed. The south row is inferred.
export const towers = [
  { turn: 0, out: 7.05, step: 0.9, climbed: [3.45, 3.5, 3.25, 1.95] },
  { turn: 45, out: 6.85, step: 0.925, climbed: [3.35, 3.3, 3.4, 3.3] },
  { turn: 135, out: 6.85, step: 0.925, climbed: [3.3, 3.0, 3.35, 3.2] },
  { turn: 180, out: 7.05, step: 0.9, climbed: [3.3, 3.45, 3.1, 3.4] },
  { turn: 225, out: 6.85, step: 0.925, climbed: [3.35, 3.4, 3.2, 3.25] },
  { turn: 315, out: 6.85, step: 0.925, climbed: [2.75, 2.95, 3.42, 3.3] },
] as const
// Bearings of the four benches, their front and back edge and length.
export const benches = {
  turns: [45, 135, 225, 315],
  front: 4.95,
  back: 5.62,
  from: -1.45,
  to: 1.6,
} as const
export const herm = 5.34

const rad = Math.PI / 180
// Walking stops at the walls, the stepped beds and the hedges. World places.
export const gardenSolids: Solid[] = [
  { x: (patio.west + patio.east) / 2, z: patio.north - 0.1, w: patio.east - patio.west + 0.5, d: 0.9 },
  { x: -26, z: patio.north + 0.7, r: 1.35 },
  { x: patio.west - 0.2, z: 444.1, w: 0.7, d: 5 },
  { x: patio.east + 0.2, z: 444.1, w: 0.7, d: 5 },
  { x: -33, z: 446, w: 2, d: 4.4 },
  { x: -19, z: 446, w: 2, d: 4.4 },
  ...westBeds.map(({ x0, x1, z0, z1 }) => ({
    x: (x0 + x1) / 2,
    z: (z0 + z1) / 2,
    w: x1 - x0,
    d: z1 - z0,
  })),
  { x: ring.x, z: ring.z, r: ring.kerb + 0.05 },
  // Bench, planters and towers of each slanting side, the low boxes with their herm, and
  // the planters along both ways in.
  ...benches.turns.map((a) => ({
    x: ring.x + 6.15 * Math.sin(a * rad),
    z: ring.z - 6.15 * Math.cos(a * rad),
    w: 5,
    d: 2.4,
    turn: -a * rad,
  })),
  ...[-1, 1].flatMap((s) => [
    { x: ring.x, z: ring.z + s * 6.4, w: 4.6, d: 2.6 },
    // Add the bust, 0.4 by 0.5 m at `herm`, when it stands there again.
    ...[-1, 1].map((e) => ({ x: ring.x + e * 6.42, z: ring.z + s * 3.06, w: 2, d: 2.38 })),
  ]),
]
