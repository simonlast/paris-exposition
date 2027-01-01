import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { bankHeight } from '../../ground/bank.ts'
import type { Move, Solid } from './solid.ts'

// Joint fit of A45551, A45506 and A46181X, metres from the centre. The plan
// draws the octagon square to the avenue, and the aerial of 24 May 1925 shows
// the entrance path running east between two beds, so the front of the fit, local
// +x, faces south-east. A46181X agrees: it looks north-east to the Clichy totems.
// The fit gives proportions. The aerial gives the size, an eave 22.9 m across,
// and the kerb and Goldscheider's front in the plates agree with it.
export const site = { x: -42.2, z: 228.4, turn: 45, scale: 1.25 }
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
// Clipped balls. The first three stand on the main lawn, where the rays of the
// cameras meet within 7 cm (A45551, A45506, A46181X), and the beds by the entrance.
export const balls = [
  [15.3, 2.43],
  [14.58, -2.85],
  [17.9, -6.7],
  [12.04, 6.56],
  [13.83, 9.85],
]
// The aerial shows both beds beside the walk, 9.6 m long.
export const beds = [
  [14.08, -7.64],
  [6.79, -14.93],
]
export const bedLength = 7.7

// A strip of gravel more than a metre wide runs between the lawns and the kerb
// (A45551).
// Outlines from the air photograph of 24 May 1925, in the frame of the fit. The
// side along the road comes from A45551, up to 80 cm shorter at the south end. The
// beds of the fit fall within 30 cm of the same photograph.
const surveyed: [number, number][][] = [
  [
    [13.35, 2.72],
    [12.56, 0.11],
    [13.01, -3.51],
    [15.5, -6.22],
    [18.2, -8.45],
    [19.2, -7.95],
    [19.35, -6.7],
    [18.95, -3.6],
    [18.15, -0.5],
    [17.54, 1.7],
    [16.5, 3.3],
    [15.05, 3.73],
  ],
  [
    [9.22, 10.47],
    [10.18, 8.6],
    [11.82, 7.3],
    [13.8, 7.92],
    [14.42, 9.56],
    [14.42, 12.16],
    [13.58, 13.24],
    [11.65, 12.33],
  ],
]
const rounded = (line: [number, number][]) =>
  new CatmullRomCurve3(
    line.map(([x, z]) => new Vector3(x, 0, z)),
    true,
    'catmullrom',
    0.6,
  )
export const lawns = surveyed.map((line) =>
  rounded(line)
    .getPoints(60)
    .slice(0, -1)
    .map((p) => [p.x, p.z] as const),
)
// Height of the turf above the gravel, in the frame of the fit.
export const turfHeight = (x: number, z: number) =>
  Math.max(...lawns.map((line) => bankHeight(line, x, z, 0.2 / site.scale, 0.7 / site.scale)))

// Fitted plan to the site's bearing, clockwise from above, and size.
const k = site.scale
const about = (x: number, z: number) => ({
  x: k * (x - z) * Math.SQRT1_2,
  z: k * (x + z) * Math.SQRT1_2,
})
const slab = k * 2 * form.wall * Math.tan(Math.PI / 8)
export const solids: Record<string, Solid[]> = {
  '39': [
    // Four crossed slabs make the octagon. The lawns stay open.
    ...[0, 1, 2, 3].map((i) => ({
      x: 0,
      z: 0,
      w: slab,
      d: k * 2 * (form.wall + 0.25),
      turn: (i * Math.PI) / 4,
    })),
    ...balls.map(([x, z]) => ({ ...about(x, z), r: 0.3 })),
    ...beds.map(([x, z]) => ({ ...about(x, z), w: k * bedLength, d: 1.2 })),
    // Drinking fountain in the foreground of A46181X.
    { ...about(9.84, 10.5), w: 0.7, d: 0.6, turn: Math.PI / 4 },
  ],
}
export const moves: Record<string, Move> = {
  '39': { x: site.x, z: site.z, w: 22.9, d: 22.9, h: 14.5 },
}
// Top of the hanging signs of the terrace. Their boards and their letters both use it.
export const bannerTop = 7.33
// Their lower edge, measured from that top: level at both ends, with a belly between.
export const bannerFoot = (x: number) => -0.49 + 0.17 * MathUtils.smoothstep(Math.abs(x), 0.1, 0.95)
