import { frames, plots, toPlate, toSite } from './plan.ts'

// Indochina, "Pavillon de l’Asie française" (A150), on plate XI. Plain data in
// metres of the plate: x east, z south. Heights come from A45446S, A45449 and
// A48004S, whose cameras were solved together on the plan; see tools/asie.py.
const [x, z] = toSite('XI', 0, 0)
const [mx, mz] = toSite('XI', -21.3, -0.1)
export const asie = {
  x,
  z,
  box: { x: mx, z: mz },
  bearing: frames.XI.bearing,
  front: -8.4,
  wing: -12.2,
  north: -7.36, // corners of the middle
  south: 7.05,
  outerNorth: -12.95, // corners of the wings
  outerSouth: 12.8,
  outline: plots.A150.outline,
} as const
export const fromAsie = (u: number, v: number) => toSite('XI', u, v)
export const heights = {
  floor: 0.75,
  plinth: 0.96,
  belt: 7.43,
  field: [7.965, 9.635], // of the frieze
  crown: 10.02,
  eave: 10.8,
  roof: 11.6,
  top: 12.56,
} as const
// Going north along the front, from the middle of the plan.
// The posts are square to the eye in no plate. Their fronts, told from their sides, are 47 cm
// wide and stand about the axis.
export const posts = [-1.5, -0.5, 0.5, 1.5].map((k) => 0.04 + 2.797 * k)
export const post = 0.235 // half its width
export const bays = [-1, 0, 1].map((k) => 0.116 + 2.797 * k)
export const windows = [-1, 0, 1].map((k) => 0.154 + 2.802 * k)
export const pilasters = [-4.28, -1.3, 1.5, 4.29]
// The southern panel has less room: from the pilaster to just before the corner.
export const beasts = { north: 5.915, south: -5.745 }
export const beastHalf = { north: 1.33, south: 1.27 }
export const wingPanel = 9.965
export const steps = { half: 5.3, edge: -7.45, tread: 0.32, count: 4 }
// A second flight fills the corner before the southern wing, with a red railing on its landing.
// The posts were sighted in A46141S and A48004S and meet within 2 pixels of 1000.
export const terrace = {
  from: 7.07,
  to: 8.9,
  edge: -7.55,
  post: 9.2,
  rail: -8.25,
  end: 11.1,
  high: 0.95,
}
export const vases: [x: number, z: number, y: number][] = [
  [-7.95, 4.73, 0.75],
  [-7.95, -4.81, 0.75],
  [-10.75, 1.34, 1.02],
  [-10.75, -1.47, 1.02],
  // On the piers by the walk (A45446S).
  [-8.1, -12.75, 0.58],
  [-8.1, -18.5, 0.58],
  [-2.2, -19.35, 0.58],
]

// Inside the walls, or within `pad` of them. The porch is open to walk in.
export function asieHit(px: number, pz: number, pad: number) {
  const [u, v] = toPlate('XI', px, pz)
  const within = (a: number, b: number, c: number, d: number) =>
    u > a - pad && u < b + pad && v > c - pad && v < d + pad
  if (within(-34.2, -11.2, -7.6, 7.05) || within(-31.2, -12.2, -13.1, 12.8)) return true
  if (within(-12.2, -8.4, -7.36, -4.3) || within(-12.2, -8.4, 4.35, 7.05)) return true
  return (
    posts.some((p) => within(-8.75, -8.3, -p - post, -p + post)) ||
    vases.some(([a, b]) => Math.hypot(u - a, v - b) < 0.27 + pad)
  )
}
// Where the casts of tools/asie.py stand: plate metres, foot and the bearing of
// the wall. The fret alone fills the walls whose own reliefs are not legible.
type Cast = {
  cast: string
  u: number
  v: number
  y: number
  bearing: number
  mirrored?: boolean
  wide?: number
}
const f: number = heights.field[0]
const east = (cast: string, x: number, u: number, y = f): Cast => ({
  cast,
  u: x,
  v: -u,
  y,
  bearing: 270,
})
const ridge = { out: 0.15, mid: 0.16, foot: 6.83, dragon: 1.508, beast: 3.665 }
export const casts: Cast[] = [
  east('beast', asie.front, beasts.north),
  { ...east('beast-south', asie.front, beasts.south), wide: beastHalf.south / beastHalf.north },
  // The ridge of the porch: a sun between two dragons, a beast at each end (tools/dragons.py).
  east('ridge-sun', asie.front + ridge.out, ridge.mid, ridge.foot),
  ...[false, true].flatMap((mirrored) =>
    (['dragon', 'beast'] as const).map((piece) => ({
      ...east(
        'ridge-' + piece,
        asie.front + ridge.out,
        ridge.mid + (mirrored ? -1 : 1) * ridge[piece],
        ridge.foot,
      ),
      mirrored,
    })),
  ),
  east('porch-south', asie.front - 0.1, -2.71, 5.02),
  east('porch-middle', asie.front - 0.1, 0.095, 5.02),
  east('porch-north', asie.front - 0.1, 2.915, 5.02),
  ...[-1, 1].flatMap((s) => [
    east('dragon', asie.wing - 0.06, s * wingPanel, 0.99),
    east('fret', asie.wing, s * 7.86),
    east('fret-mid', asie.wing, s * 12.27),
  ]),
  // Round the northern corner A46141S shows, faint in the shade, the same beast two repeats of the
  // fret along. The southern return is its mirror, as on the front.
  ...(['fret-left', 'beast', 'fret-right'] as const).flatMap((cast, i) => {
    const u = -10.3 - [-1.469, 0.192, 1.661][i]
    return [
      { cast, u, v: asie.north, y: f, bearing: 180 },
      { cast, u, v: asie.south, y: f, bearing: 0, mirrored: true },
    ]
  }),
]
