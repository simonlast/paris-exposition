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
  open: 1.055,
  leg: 1.69,
  thick: 0.32,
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
  // The raised court has no walking height yet, so the whole platform is closed.
  '37a': [
    { x: 0, z: 0, w: 2 * (1.5 * garden.pitch + garden.plinth), d: 2 * (garden.reach + garden.foot) },
  ],
  '37b': [{ x: 0, z: 0, r: basin.pool + 0.25 }, ...wall],
  '18': [
    { x: 0, z: 0, w: 14.2, d: 13.9 },
    { x: 6.25, z: 6.03, r: 0.95 },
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
  '18': { w: 14.2, d: 15.9 },
}
