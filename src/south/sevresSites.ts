import type { Move, Solid } from './solid.ts'

// Joint fit of A46215S, A46334S and A45492 with the fixed A45494 camera. The
// urn row and the basin came out on one axis (1.99 and 1.85 m in that frame)
// and the urns on an even 8.8 m pitch. Neither was imposed. The plan puts the
// axis near x = 0.3, so the whole group moves 1.6 m west of the fitted frame.
export const axis = 0.3
export const garden = { z: 266.02, reach: 8.87, pitch: 8.8, plinth: 1.1, foot: 1.13, floor: 0.52 }
export const urns = [-1.5, -0.5, 0.5, 1.5].flatMap((i) =>
  [-1, 1].map((s) => ({ x: i * garden.pitch, z: s * garden.reach, s })),
)
export const basin = {
  z: 288.57,
  // Middle of the wall and arches, then the pool and the outside kerb.
  ring: 6.1,
  pool: 2.9,
  kerb: 7.15,
  arch: 45,
  open: 1.035,
  leg: 1.673,
  thick: 0.32,
}
const back = garden.reach - 0.75
// Walking height on the raised court: a ramp through the middle of the treads.
export function terraceHeight(x: number, z: number) {
  const u = Math.abs(x - axis),
    v = Math.abs(z - garden.z)
  if (u > 1.5 * garden.pitch || v > back + 1.33) return 0
  return garden.floor * Math.max(0, Math.min(1, (back + 1.33 - v) / 1.52))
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
export const solids: Record<string, Solid[]> = {
  '37a': [
    ...urns.map(({ x, z }) => ({ x, z, w: 2 * garden.plinth, d: 2 * garden.foot })),
    ...[-1, 1].flatMap((s): Solid[] => [
      // Open ends of the platform, then the lamp posts, hedges and corner piers.
      { x: s * 1.5 * garden.pitch, z: 0, w: 0.3, d: 2 * back },
      ...[-1, 1].flatMap((v) => [
        { x: s * 1.05, z: v * 4, w: 0.56, d: 0.9 },
        { x: s * 3.9, z: v * 4, w: 5.1, d: 0.6 },
        { x: s * 7.4, z: v * 4, w: 0.9, d: 0.9 },
        { x: s * 3.4, z: v * 1.95, w: 4.2, d: 2.2 },
      ]),
    ]),
    { x: 0, z: 0, r: 1.25 },
  ],
  '37b': [{ x: 0, z: 0, r: basin.pool + 0.25 }, ...wall],
  '18': [
    { x: 0, z: -1.12, w: 14.2, d: 16.1 },
    { x: 0, z: -1.65, w: 16.7, d: 4.1 },
    { x: 5.94, z: 6.48, r: 1.05 },
    { x: 0, z: 7.3, w: 4, d: 1.7 },
    { x: 0, z: 15, w: 14, d: 0.6 },
  ],
}
export const moves: Record<string, Move> = {
  '37a': {
    x: axis,
    w: 2 * (1.5 * garden.pitch + garden.plinth),
    d: 2 * (garden.reach + garden.foot),
    h: 7,
  },
  '37b': { x: axis, z: basin.z, w: 14.3, d: 14.3, h: 3.2 },
  '37E': { x: axis + 20.2, w: 16.9, d: 15.3, h: 6 },
  '37W': { x: axis - 20.2, w: 16.9, d: 15.3, h: 6 },
  '18': { w: 16.8, d: 18.4 },
}
