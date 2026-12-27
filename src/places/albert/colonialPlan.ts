import { courtHit } from './courtPlan.ts'
import { frames, plots, toPlate, toSite } from './plan.ts'

// Colonial Art (A148), on plate XI. Plain data in metres of the plate: x east,
// z south. The front was measured from five photographs whose cameras were
// solved together, see tools/colonial.py. They put it 0.75 m east of the place
// where the plate draws it, and the plate's outline moves with it.
export const shift = 0.75
const [x, z] = toSite('XI', 0, 0)
const middle = 5.82
const [mx, mz] = toSite('XI', middle, 19.7)
export const colonial = {
  x,
  z,
  box: { x: mx, z: mz },
  bearing: frames.XI.bearing,
  middle,
  front: 8.97,
  half: 3.05, // of the entrance block
  wing: 17.05, // north wall of the long building
  back: 28.4,
  west: -7.85,
  east: 19.45,
  ridge: { z: 22.8, y: 13.34, west: -5.1, east: 17.3 },
  outline: plots.A148.outline,
} as const
export const fromColonial = (u: number, v: number) => toSite('XI', u, v)
// Walls, with the entrance open as far as the stairs, and the flower court.
export function colonialHit(px: number, pz: number, pad: number) {
  if (courtHit(px, pz, pad)) return true
  const [u, v] = toPlate('XI', px, pz)
  const within = (a: number, b: number, c: number, d: number) =>
    u > a - pad && u < b + pad && v > c - pad && v < d + pad
  const { west, east, wing, back, half, front } = colonial
  if (within(west, east, wing, back) || within(2.6, 9, back, 30.5)) return true
  return (
    within(middle - half, 5.02, front - 0.15, wing) ||
    within(6.55, middle + half, front - 0.15, wing) ||
    within(5, 6.6, 11.4, wing)
  )
}

// Casts of tools/colonial.py: plate metres, foot and the bearing of the wall.
// `turn` marks the copy that closes the back of a free ornament.
export type Cast = {
  cast: string
  stuff: 'jade' | 'moss' | 'mossPlate' | 'glazed' | 'gilt'
  u: number
  v: number
  y: number
  bearing: number
}
const north = (
  cast: string,
  u: number,
  y: number,
  out: number,
  stuff: Cast['stuff'] = 'jade',
): Cast => ({ cast, stuff, u, v: colonial.front - out, y, bearing: 180 })
// An ornament that is seen from both sides is two casts back to back. Their
// flat backs meet inside.
const free = (
  cast: string,
  u: number,
  v: number,
  y: number,
  mirrored: boolean,
  stuff: Cast['stuff'] = 'moss',
): Cast[] => [
  { cast: cast + (mirrored ? '-right' : ''), stuff, u, v, y, bearing: 180 },
  { cast: cast + (mirrored ? '' : '-right'), stuff, u, v, y, bearing: 0 },
]
export const casts: Cast[] = [
  north('gable', 5.85, 9.61, 0, 'glazed'),
  north('band', 5.8, 5.52, 0.02, 'glazed'),
  north('lattice-low', 7.25, 6.07, 0),
  north('lattice-low', 4.39, 6.07, 0),
  north('lattice-side', 7.255, 7.32, 0),
  north('lattice-side', 4.385, 7.32, 0),
  north('lattice-top', 5.82, 7.86, 0),
  // The same lattice again, shifted by seven of its repeats of 14.7 cm, over the full width.
  north('lattice-top', 5.82 - 0.5145, 8.42, 0),
  north('lattice-top', 5.82 + 0.5145, 8.42, 0),
  north('tablet', 5.82, 3.46, 0.12, 'glazed'),
  north('fret', 5.795, 3.07, 0.15, 'glazed'),
  north('strip', 7.245, 0.88, 0.2, 'glazed'),
  north('strip', 4.315, 0.88, 0.2, 'glazed'),
  north('square', 7.24, 3.06, 0.2, 'glazed'),
  north('square', 4.32, 3.06, 0.2, 'glazed'),
  ...free('scroll', 6.72, 8.85, 10.4, false),
  ...free('scroll', 4.98, 8.85, 10.4, true),
  ...free('ridge', 15.915, colonial.ridge.z, 13.6, false),
  ...free('ridge', -3.72, colonial.ridge.z, 13.6, true),
  ...free('lion', 3.3, 8.2, 4.55, true, 'mossPlate'),
  ...free('lion', 8.34, 8.2, 4.55, false, 'mossPlate'),
  // The belt round both sides of the entrance block (A45449, A48001S).
  ...[-1, 1].flatMap((s): Cast[] => [
    {
      cast: 'band',
      stuff: 'glazed',
      u: middle + s * (colonial.half + 0.02),
      v: colonial.front + 3.05,
      y: 5.52,
      bearing: s * 90,
    },
    {
      cast: 'band-short',
      stuff: 'glazed',
      u: middle + s * (colonial.half + 0.02),
      v: colonial.front + 7.24,
      y: 5.52,
      bearing: s * 90,
    },
  ]),
  // The belt runs on over the end bays of the wings.
  ...[-6.47, 18.07].map((u): Cast => ({
    cast: 'band-short',
    stuff: 'glazed',
    u,
    v: colonial.wing,
    y: 5.73,
    bearing: 180,
  })),
]
