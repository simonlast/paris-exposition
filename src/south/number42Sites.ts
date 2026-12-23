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
  // Behind the hall the vertical photograph has a lower block and a terrace.
  // The terrace's south-east corner is at the right edge of A45532S.
  rear: { east: 23.3, north: 201.6, south: 209.75, top: 4.3 },
  terrace: { east: 24.4, north: 201.5, south: 209.95 },
  // A second wing along the north wall.
  wing: { west: 14.5, east: 20.7, north: 198.45 },
  // Low white wall round the plot at the back, with a round bay to the north.
  yard: { east: 30.15, north: 201.65, south: 209, bay: 27.1, r: 1.85 },
} as const
export const place = { x: 17.5, z: 205.75 }
export const moves: Record<string, Move> = {
  '42': { ...place, w: 14, d: 15, h: hut.hall.top },
}
const between = (a: number, b: number) => (a + b) / 2
const block = (x0: number, x1: number, z0: number, z1: number): Solid => ({
  x: between(x0, x1) - place.x,
  z: between(z0, z1) - place.z,
  w: x1 - x0,
  d: z1 - z0,
})
const { terrace, wing, yard } = hut
const [north, , south] = hut.fins
export const solids: Record<string, Solid[]> = {
  '42': [
    block(hut.back, hut.east, north - hut.thick / 2, south + hut.thick / 2),
    ...hut.fins.map((z) => block(hut.front, hut.back, z - hut.thick / 2, z + hut.thick / 2)),
    block(hut.lean.west, hut.lean.east, south, hut.lean.south),
    block(hut.east, terrace.east, terrace.north, terrace.south),
    block(wing.west, wing.east, wing.north, north),
    block(yard.east - 0.25, yard.east + 0.25, yard.north, yard.south),
    block(terrace.east, yard.bay - yard.r, yard.north - 0.2, yard.north + 0.2),
    block(yard.bay + yard.r, yard.east, yard.north - 0.2, yard.north + 0.2),
  ],
}
