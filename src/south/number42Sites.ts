import type { Move, Solid } from './solid.ts'

// Plot 42 on the east side of the avenue, in metres of the site. The camera of
// pc-esplanade-night-2 gives the front and the south side, the air photograph
// A-144_0047 the back. Read together they meet at a height of 5.5 m for the
// walls and 6.6 m for the hall that stands up behind them.
export const hut = {
  // The fins come forward to the avenue, one at each end and one between.
  front: 10.7,
  back: 14.2,
  fins: [200.75, 206.05, 211],
  thick: 0.55,
  wall: 5.5,
  east: 20,
  hall: { west: 14.35, east: 18.45, north: 202.7, south: 209.85, top: 6.6 },
  // A lean-to of ribbed glass along the south wall.
  lean: { west: 14, east: 21.2, south: 213.05, high: 3.95, low: 3.3 },
} as const
// Low kerb round the garden, from the front clockwise from above, and back.
export const kerb: [number, number][] = [
  [10.9, 211.5],
  [12.1, 217.3],
  [26.5, 218],
  [34.7, 210],
  [34.4, 202.2],
  [30, 195.6],
  [24.9, 193.6],
  [9.6, 193.8],
  [9.7, 198.3],
  [10.9, 200.3],
]
export const place = { x: 15.35, z: 205.9 }
export const moves: Record<string, Move> = {
  '42': { ...place, w: 9.3, d: 10.8, h: hut.hall.top },
}
const between = (a: number, b: number) => (a + b) / 2
const block = (x0: number, x1: number, z0: number, z1: number): Solid => ({
  x: between(x0, x1) - place.x,
  z: between(z0, z1) - place.z,
  w: x1 - x0,
  d: z1 - z0,
})
const [north, , south] = hut.fins
export const solids: Record<string, Solid[]> = {
  '42': [
    block(hut.back, hut.east, north - hut.thick / 2, south + hut.thick / 2),
    ...hut.fins.map((z) => block(hut.front, hut.back, z - hut.thick / 2, z + hut.thick / 2)),
    block(hut.lean.west, hut.lean.east, south, hut.lean.south),
    ...kerb.slice(1).map(([X, Z], i) => {
      const [x, z] = kerb[i]
      return {
        x: between(x, X) - place.x,
        z: between(z, Z) - place.z,
        w: Math.hypot(X - x, Z - z),
        d: 0.26,
        turn: Math.atan2(Z - z, X - x),
      }
    }),
  ],
}
