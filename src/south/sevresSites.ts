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
export const fit = { x: -0.8, z: 266.1, scale: 1.19 }
export const garden = { z: 265.1, reach: 9.79, pitch: 8.8, plinth: 1.1, foot: 1.13, floor: 0.52 }
export const urns = [-1.5, -0.5, 0.5, 1.5].flatMap((i) =>
  [-1, 1].map((s) => ({ x: i * garden.pitch, z: s * garden.reach, s })),
)
export const basin = {
  z: 288.57,
  // Middle of the wall and arches, then the pool and the outside kerb.
  ring: 6.1,
  pool: 2.9,
  kerb: 7.15,
  // Half disc before each arch, round the middle of the wall.
  disc: 1.95,
  arch: 45,
  open: 1.035,
  leg: 1.673,
  thick: 0.32,
}
// Depth of the raised floor on either side, where its steps begin.
export const back = 8.1
// Square piers with chains between them, in metres from the middle of the
// garden. A45505 puts their row 8.5 to 8.8 m out and A45519S 8.9 m.
export const piers = { z: 8.7, x: Array.from({ length: 14 }, (_, i) => (i - 6.5) * 2.07) }
// The rest of the garden, in metres from its own middle, all from A45505 and
// A47065X together. `out` and `up` are how far the pools go toward the halls
// and toward the piers. The west hall stands nearer than the east one.
export const middle = { x: -0.65, z: 0.37 }
export const pools = {
  out: (u: number) => (u > 0 ? 9.3 : 8.5),
  up: 6.95,
  // Inner edges beside the walks to the halls and to the piers, and the corner
  // of the plot that each pool goes round.
  walk: 2.23,
  path: 3.35,
  plot: 5.05,
  top: 0.655,
  water: 0.44,
}
export const walk = { from: 4.4, inner: 1.6, h: 0.065 }
export const fountain = { arm: 2.2, bed: 2.14 }
export const cones = { x: 4.08, z: 4.13, r: 0.61 }
// Walking height on the raised court: a ramp through the middle of the treads.
export function terraceHeight(x: number, z: number) {
  const u = Math.abs(x - fit.x) / fit.scale,
    v = Math.abs(z - fit.z) / fit.scale
  if (u > 1.5 * garden.pitch || v > back + 1.33) return 0
  return fit.scale * garden.floor * Math.max(0, Math.min(1, (back + 1.33 - v) / 1.52))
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
export const solids: Record<string, Solid[]> = {
  '37a': [
    ...grown(urns.map(({ x, z }) => ({ x, z, w: 2 * garden.plinth, d: 2 * garden.foot }))),
    // Piers and what stands between them, then the garden, in metres.
    ...[-1, 1].flatMap((v): Solid[] => [
      ...(v > 0
        ? [{ x: 0, z: 8.6, w: 27.4, d: 0.9 }]
        : [
            // A45505 was taken from between two northern piers, outside the hedge.
            ...piers.x.map((x) => ({ x, z: -piers.z, w: 0.55, d: 0.55 })),
            ...[-1, 1].map((u) => ({ x: u * 7.25, z: -8.1, w: 13, d: 0.2 })),
          ]),
      ...[-1, 1].flatMap((u): Solid[] => {
        const at = (x0: number, x1: number, z0: number, z1: number): Solid => ({
          x: middle.x + (u * (x0 + x1)) / 2,
          z: middle.z + (v * (z0 + z1)) / 2,
          w: x1 - x0,
          d: z1 - z0,
        })
        const out = pools.out(u)
        return [
          at(pools.plot - 0.1, out, walk.inner, pools.up),
          at(pools.path - 0.65, pools.plot, pools.plot - 0.1, pools.up),
          at(walk.from, pools.plot, walk.inner, pools.walk),
          { x: middle.x + u * cones.x, z: middle.z + v * cones.z, r: cones.r },
        ]
      }),
    ]),
    { x: middle.x, z: middle.z, r: fountain.arm },
  ],
  '37b': grown([{ x: 0, z: 0, r: basin.pool + 0.25 }, ...wall]),
  '18': [
    { x: 0, z: -1.12, w: 14.2, d: 16.1 },
    { x: 0, z: -1.65, w: 16.7, d: 4.1 },
    { x: 5.94, z: 6.48, r: 1.05 },
    { x: 0, z: 7.3, w: 4, d: 1.7 },
    { x: 0, z: 15, w: 14, d: 0.6 },
  ],
}
// Eight-sided roofs of the air photograph. `cut` is the corner taken off.
export const hall = { out: 19.5, z: 0.8, long: 19.9, deep: 15.8, cut: [3.1, 2.6] }
export const moves: Record<string, Move> = {
  '37a': {
    x: fit.x,
    z: fit.z,
    w: 2 * fit.scale * (1.5 * garden.pitch + garden.plinth),
    d: 2 * fit.scale * (garden.reach + garden.foot),
    h: 8.4,
  },
  '37b': {
    x: fit.x,
    z: fit.z + fit.scale * (basin.z - garden.z),
    w: 14.3 * fit.scale,
    d: 14.3 * fit.scale,
    h: 3.8,
  },
  // The halls stand behind the outer urns. Their roofs in the air photograph.
  '37E': { x: fit.x + hall.out, z: fit.z + hall.z, w: hall.long, d: hall.deep, h: 6.1 },
  '37W': { x: fit.x - hall.out, z: fit.z + hall.z, w: hall.long, d: hall.deep, h: 6.1 },
  '18': { w: 16.8, d: 18.4 },
}
