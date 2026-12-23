import type { Move, Solid } from './solid.ts'

// Joint fit of A46215S, A46334S and A45492 with the fixed A45494 camera. The
// urn row and the basin came out on one axis (1.99 and 1.85 m in that frame)
// and the urns on an even 8.8 m pitch. Neither was imposed. The plan puts the
// axis near x = 0.3, so the whole group moves 1.6 m west of the fitted frame.
//
// Everything below is in that old frame, where nothing fixed the size. The wine
// tower in A46215S and the air photograph of 24 May 1925 both do: the garden,
// its urns and the basin are 1.19 times larger. The two agree within 0.5 m, and
// the photographers' eyes rise from 1.1 to 1.35 m. `fit` turns the old frame
// into metres on the ground. The two rows of urns stand 23.2 m apart, which
// A45520S and the air photograph both give; the old frame had them too close.
export const axis = 0.3
// Garden, urns, halls and pool then moved together, 0.28 m west and 1.23 m south, to
// where the air photograph has them. A45501S, A46215S, A46334S and A47208 fix the pool
// to the garden, A45494 and A47981S fix it to the ground, and now both hold.
export const fit = { x: -1.08, z: 267.33, scale: 1.19 }
export const garden = { z: 265.1, reach: 9.79, pitch: 8.8, plinth: 1.1, foot: 1.13, floor: 0.52 }
export const urns = [-1.5, -0.5, 0.5, 1.5].flatMap((i) =>
  [-1, 1].map((s) => ({ x: i * garden.pitch, z: s * garden.reach, s })),
)
export const basin = {
  aside: 0,
  z: 288.57,
  // Middle of the wall and arches, then the pool and the outside kerb.
  ring: 6.1,
  pool: 2.9,
  // The kerb and what lies before the arches were measured on the ground of A45501S:
  // a round step in the road, 1.53 m from the middle of the arch, and in it a landing
  // that is sunk to the level of the road. A45492 shows the landing go on as a full
  // circle inside, with a last step and the garden's floor a quarter of a metre below
  // the road. The kerb agrees with the air photograph.
  kerb: 6.76,
  disc: 1.285,
  landing: { r: 0.85, y: 0.012 },
  top: 0.16,
  tread: -0.1,
  floor: -0.21,
  arch: 45,
  open: 1.035,
  leg: 1.673,
  thick: 0.32,
}
// Depth of the raised floor on either side, where its steps begin.
export const back = 8.1
// Square piers with chains between them, in metres from the middle of the
// garden. The vertical air photograph shows the whole garden from above, to 10 cm:
// fountain, pools, piers and halls all lie even about one middle. A47066 and A47087S,
// solved together on it, agree within 4 pixels of 2000, and A47088S fits what they give.
export const piers = { z: 9.14, x: Array.from({ length: 14 }, (_, i) => (i - 6.5) * 2.09) }
// The rest of the garden, in metres from its own middle. `out` and `up` are how far
// the pools go toward the halls and toward the piers.
export const middle = { x: 0, z: 0.17 }
export const pools = {
  out: 9.55,
  up: 7.77,
  // Inner edges beside the walks to the halls and to the piers, and the corner
  // of the plot that each pool goes round.
  walk: 2.05,
  path: 3.42,
  plot: 4.98,
  top: 0.655,
  water: 0.44,
}
export const walk = { from: 4.3, inner: 1.45, h: 0.065 }
export const fountain = { arm: 2.06, bed: 2.06 }
export const cones = { x: 4.08, z: 4.13, r: 0.52 }
// Walking height on the raised court: a ramp through the middle of the treads.
export function terraceHeight(x: number, z: number) {
  const u = Math.abs(x - fit.x) / fit.scale,
    v = Math.abs(z - fit.z) / fit.scale
  if (u > 1.5 * garden.pitch || v > back + 1.33) return 0
  return fit.scale * garden.floor * Math.max(0, Math.min(1, (back + 1.33 - v) / 1.52))
}
// Middle of the lily garden on the ground, and the eight-sided hole in the bank under it.
export const lilies = { x: fit.x, z: fit.z + fit.scale * (basin.z - garden.z), hole: 7.25 }
// Walking height in the lily garden: down over the landing of an arch.
export function liliesHeight(x: number, z: number) {
  const u = Math.abs(x - lilies.x) / fit.scale,
    v = Math.abs(z - lilies.z) / fit.scale
  if (Math.hypot(u, v) > basin.ring) return 0
  const from = Math.hypot(u - basin.ring * Math.SQRT1_2, v - basin.ring * Math.SQRT1_2)
  return (
    fit.scale *
    basin.floor *
    Math.max(0, Math.min(1, (from - basin.landing.r) / (basin.disc - basin.landing.r)))
  )
}
const rad = Math.PI / 180
const arches = [0, 1, 2, 3].map((i) => (i < 2 ? 1 : -1) * basin.arch + (i % 2) * 180)

const wall: Solid[] = []
for (let k = 0; k < 40; k++) {
  const a = k * 9 + 4.5
  const near = Math.min(...arches.map((b) => Math.abs(((a - b + 540) % 360) - 180)))
  if (near < 12) continue
  wall.push({
    x: -Math.sin(a * rad) * basin.ring,
    z: Math.cos(a * rad) * basin.ring,
    w: 1.06,
    d: 0.34,
    turn: a * rad,
  })
}
const grown = (list: Solid[]): Solid[] => {
  const k = fit.scale
  return list.map((s) =>
    'r' in s
      ? { x: k * s.x, z: k * s.z, r: k * s.r }
      : { ...s, x: k * s.x, z: k * s.z, w: k * s.w, d: k * s.d },
  )
}
// Eight-sided roofs of the air photograph. `cut` is the corner taken off.
export const hall = { out: 19.9, z: 0.17, long: 19.9, deep: 15.8, cut: [3.1, 2.6] }
// Blondat's boy of the air, carved from A47088S (tools/blondat_reliefs.py), on the bowed front
// of the west hall. `wall` is the height of the wall in the cast, 2 mm behind its face.
const boy = { z: 4.22, up: 2.75, wall: 0.072, tall: 2.2, end: hall.deep / 2 - hall.cut[1] }
export const airRelief = {
  cast: 'sevres-air',
  facing: 90 - (Math.atan((0.84 * boy.z) / boy.end ** 2) * 180) / Math.PI,
  x: fit.x - hall.out + hall.long / 2 + 0.42 * (1 - (boy.z / boy.end) ** 2) - boy.wall,
  y: boy.up - boy.tall / 2,
  z: fit.z + hall.z + boy.z - (boy.wall * 0.84 * boy.z) / boy.end ** 2,
}
// The bowed ends stand out in their middle. A47092S was taken close beside one.
// The corners are cut off, and CNAM-II-12 was taken from the wedge that leaves.
const bowed: Solid[] = [
  { x: 0, z: 0, w: hall.long - 0.84, d: hall.deep - 2 * hall.cut[1] },
  { x: 0, z: 0, w: hall.long - 2 * hall.cut[0], d: hall.deep },
  { x: 0, z: 0, w: hall.long, d: 6.5 },
  ...[-1, 1].flatMap((u) =>
    [-1, 1].map((v): Solid => {
      const [a, b] = hall.cut
      const long = Math.hypot(a, b)
      // A slab along the cut, 0.8 m to either side of its middle line.
      return {
        x: u * (hall.long / 2 - a / 2 - (0.8 * b) / long),
        z: v * (hall.deep / 2 - b / 2 - (0.8 * a) / long),
        w: long,
        d: 1.6,
        turn: -u * v * Math.atan2(b, a),
      }
    }),
  ),
]
// Steps before the street doors. A47092S was taken from beside them.
const steps = (s: number): Solid[] => [{ x: s * 11, z: 0, w: 1.6, d: 6.4 }]
export const solids: Record<string, Solid[]> = {
  '37a': [
    ...grown(urns.map(({ x, z }) => ({ x, z, w: 2 * garden.plinth, d: 2 * garden.foot }))),
    // Piers and what stands between them, then the garden, in metres.
    ...[-1, 1].flatMap((v): Solid[] => [
      // Thinner than they are, because two photographers stood close: A47088S inside
      // the south piers, A45505 between two northern piers with the lens over the hedge.
      ...piers.x.map((x) => ({ x, z: v * piers.z, w: 0.55, d: 0.28 })),
      ...[-1, 1].map((u) => ({ x: u * 6.03, z: v * 8, w: 5.75, d: 0.3 })),
      ...[-1, 1].map((u) => ({ x: u * 2.07, z: v * piers.z, w: 1.6, d: 0.28 })),
      ...[-1, 1].flatMap((u): Solid[] => {
        const at = (x0: number, x1: number, z0: number, z1: number): Solid => ({
          x: middle.x + (u * (x0 + x1)) / 2,
          z: middle.z + (v * (z0 + z1)) / 2,
          w: x1 - x0,
          d: z1 - z0,
        })
        const out = pools.out
        return [
          at(pools.plot - 0.1, out, walk.inner, pools.up),
          at(pools.path - 0.5, pools.plot, pools.plot - 0.1, pools.up),
          at(walk.from, pools.plot, walk.inner, pools.walk),
          { x: middle.x + u * cones.x, z: middle.z + v * cones.z, r: cones.r },
        ]
      }),
    ]),
    // Chains, planters and the sign close the south row. Beside the halls one can step
    // over the chain, as the photographer of CNAM-II-12 must have done.
    { x: 0, z: piers.z, w: 2 * piers.x[11], d: 0.28 },
    { x: middle.x, z: middle.z, r: fountain.arm },
  ],
  '37E': [...bowed, ...steps(1)],
  '37W': [...bowed, ...steps(-1)],
  '37b': grown([{ x: 0, z: 0, r: basin.pool + 0.25 }, ...wall]),
  '18': [
    { x: 0.06, z: -1.12, w: 13, d: 16.1 },
    { x: 0.25, z: -1.06, w: 16.1, d: 8.82 },
    { x: 0.27, z: -0.87, w: 16.7, d: 4.1 },
    { x: 7.35, z: -4.4, w: 1.9, d: 7.6 },
    { x: 0, z: -9.7, w: 2.9, d: 1.1 },
    { x: -2.43, z: -10.89, w: 7.2, d: 0.6 },
    { x: -7.2, z: -10.5, w: 1.4, d: 0.6 },
    { x: -7.7, z: -9.5, w: 0.6, d: 1.5 },
    { x: -7.4, z: -5.9, w: 1.7, d: 0.6 },
    { x: -8.3, z: -4.5, w: 0.6, d: 2.9 },
    { x: 5.94, z: 6.48, r: 1.05 },
    { x: 0, z: 7.3, w: 4, d: 1.7 },
    { x: 0, z: 15, w: 14, d: 0.6 },
  ],
}
export const moves: Record<string, Move> = {
  '37a': {
    x: fit.x,
    z: fit.z,
    w: 2 * fit.scale * (1.5 * garden.pitch + garden.plinth),
    d: 2 * fit.scale * (garden.reach + garden.foot),
    h: 8.4,
  },
  '37b': {
    x: fit.x + basin.aside,
    z: lilies.z,
    w: 14.3 * fit.scale,
    d: 14.3 * fit.scale,
    h: 3.8,
  },
  // The halls stand behind the outer urns. Their roofs in the air photograph.
  '37E': { x: fit.x + hall.out, z: fit.z + hall.z, w: hall.long, d: hall.deep, h: 6.1 },
  '37W': { x: fit.x - hall.out, z: fit.z + hall.z, w: hall.long, d: hall.deep, h: 6.1 },
  // CNAM-II-8 and the air photograph, solved together to 0.3 m.
  '18': { x: 23.73, z: 317.15, w: 16.8, d: 18.4 },
}
