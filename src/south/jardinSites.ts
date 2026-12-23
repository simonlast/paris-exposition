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
// The garden of Jacques Gréber, eight-sided and open to the east and the west. Its
// measures come from A47177 and A47960S, solved together with the house of Fontaine
// and the gallery behind (tools in /mnt/project-files/greber-garden), and agree with
// plans II and III. `from` counts from the middle to a side and `to` along the side.
export const greber = {
  x: 23.4,
  z: 448.5,
  // Grass, its broad raised kerb, and the block on the grass.
  heart: { grass: 1.32, kerb: 2.05, y: 0.12, turf: 0.05, block: { x: 0.065, z: 0, w: 0.55, d: 0.62, h: 0.48 } },
  // Flags run out to here, and through the openings to the walks.
  floor: { from: 5.7, gate: 7.3, half: 1.3 },
  // North and south: low boxes left and right of a head on a pillar, boxes on them,
  // and a long one behind.
  low: { from: 5.2, to: [0.6, 2.12], top: 0.3 },
  middle: { from: 5.85, to: [1.22, 1.95], top: 0.87 },
  high: { from: 6.4, back: 7.55, half: 1.92, top: 1.17 },
  herm: { from: 5.42, wide: 0.27, foot: 0.19, shoulder: 1.32, height: 1.71 },
  // The four slanting sides: a bench between two square boxes.
  bench: { from: 4.72, half: 1.6, seat: 0.38, back: 0.91 },
  block: { from: 5.02, back: 5.62, to: [1.62, 1.97], top: 0.88 },
  bank: { from: 5.4, top: 0.8 },
  // Climbers grow up towers of four posts, four to a side, with a planted box on
  // each. On the slanting sides the row stands nearer to its north or south end.
  tower: { from: 7, pitch: 0.86, shift: 0.38, leg: 0.19, foot: 3.48, rim: 3.74, half: 0.41, low: 0.21 },
  rails: [2.14, 2.74, 2.9, 3.04],
  // The stepped boxes south of the western opening, and the tower on them.
  gate: { low: 6.35, high: 5.85, in: 4.6, near: 1.3, far: 3.1, lip: 0.55, top: 0.82, tower: [-4.75, 2.05] },
  edge: 8.6,
} as const
// Turn of each planted side of the garden, in degrees from north.
export const sides = [-45, 0, 45, 135, 180, 225] as const

const rad = Math.PI / 180
const slope = Math.tan(22.5 * rad)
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
  { x: greber.x, z: greber.z, r: greber.heart.kerb + 0.05 },
  ...sides.map((a) => {
    const near = a % 90 ? greber.bench.from : greber.low.from
    const mid = (near + greber.edge) / 2
    return {
      x: greber.x + mid * Math.sin(a * rad),
      z: greber.z - mid * Math.cos(a * rad),
      w: 2 * mid * slope,
      d: greber.edge - near,
      turn: -a * rad,
    }
  }),
  {
    x: greber.x - (greber.gate.low + greber.gate.in) / 2,
    z: greber.z + (greber.gate.near + greber.gate.far) / 2,
    w: greber.gate.low - greber.gate.in,
    d: greber.gate.far - greber.gate.near,
  },
]
