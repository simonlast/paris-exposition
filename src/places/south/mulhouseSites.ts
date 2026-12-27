import type { Move, Solid } from './solid.ts'
import { court } from './gardenSites.ts'
import { nancy } from './nancySites.ts'
import { roubaix, trees } from './roubaixSites.ts'
// The house is drawn round `drawn`, then placed and sized. The site plan and the
// aerial put its axis 17 m south of the garden's, and the lamps, the pergola and
// the kerb in A45578S and A45549S then make it a twentieth larger.
export const seat = { drawn: { x: -23, z: 351.82 }, x: -26, z: 353.1, scale: 1.05 }
const own = (x: number, z: number, w: number, d: number): Solid => {
  const k = seat.scale
  return { x: x * k, z: z * k, w: w * k, d: d * k }
}
// Floor of the terrace and the room, and the three steps before them.
export const landing = { height: 0.5, front: -16.05, back: -22.4, north: -4.6, south: 4.3 }
export const flight = { from: -3.05, to: -1.65, long: 1.14 }
export function terraceFloor(x: number, z: number) {
  const u = seat.drawn.x + (x - seat.x) / seat.scale,
    v = (z - seat.z) / seat.scale
  const { front, back, north, south, height } = landing
  if (v < north || v > south || u < back) return 0
  // Beside the room, behind the line of the front, lies the garden.
  if (u < -19 && Math.abs(v) > 3.6) return 0
  if (u < front) return height * seat.scale
  if (v < flight.from || v > flight.to) return 0
  return height * seat.scale * Math.max(0, 1 - (u - front) / flight.long)
}
// Lyon, from four plates and the aerial. See lyon.ts.
export const lyon = {
  x: -26.27,
  z: 392.6,
  half: 25.1,
  side: 8.13,
  round: 3.4,
  wall: 4.96,
  porch: { half: 3.1, screen: 2.5, deep: 1.25, top: 6.87 },
}
// Metres from the moved site centres below.
export const moves: Record<string, Move> = {
  '14': { x: nancy.x, z: nancy.z, w: 17.4, d: 50.6, h: 11.4 },
  '15': { x: lyon.x, z: lyon.z, w: 2 * lyon.side, d: 2 * lyon.half, h: 12 },
  '16': { x: roubaix.x, z: roubaix.z, w: 16.4, d: 16.4, h: 9 },
  '17': { x: seat.x, z: seat.z, w: 8.8, d: 14, h: 10.2 },
}
// Vacherot's garden has no plot of its own, so its posts and basins follow 17.
const garden: Solid[] = [{ x: court.x, z: court.z, r: 2.0 }]
for (let k = 0; k < 4; k++) {
  // Out along one arm, and across it.
  const at = (out: number, side: number, w: number, d: number): Solid =>
    k % 2
      ? { x: court.x + (k > 1 ? 1 : -1) * out, z: court.z + side, w: d, d: w }
      : { x: court.x + side, z: court.z + (k > 1 ? -1 : 1) * out, w, d }
  const { pergola, plinth, half, fountain } = court
  for (const s of [-1, 1]) {
    garden.push(at((plinth.from + 7.05) / 2, s * 1.79, 0.45, 7.05 - plinth.from))
    garden.push(at(half + 0.34, s * 5.35, 6.8, 0.6))
    if (!k) garden.push(at(court.wall.at - 0.2, 0, 3.2, 0.7), at(half + 0.34, 0, 3.9, 0.6))
    if (k !== 2)
      for (const u of [-1, 1]) garden.push(at(pergola.at + u * pergola.deep, s * pergola.span, 0.5, 0.5))
  }
  garden.push({
    x: court.x + (k % 2 ? 1 : -1) * fountain,
    z: court.z + (k > 1 ? 1 : -1) * fountain,
    r: 0.9,
  })
}
for (const [from, to] of [
  [322.9, 334.2],
  [338.3, 350.6],
  [355.8, 362.4],
])
  garden.push({ x: from < 355 ? -14.25 : -13.7, z: (from + to) / 2, w: 3.9, d: to - from })
garden.push({ x: -16.9, z: 328.8, w: 1.5, d: 9.4 })
// The round hall of Nancy is open from front to back, between its columns.
const hall: Solid[] = [{ x: 0, z: 0, r: 1.7 }]
for (const s of [-1, 1]) {
  hall.push({ x: 0, z: s * 15.65, w: 17.2, d: 19.3 })
  for (const t of [-1, 1]) {
    hall.push({ x: t * 6.95, z: s * 5.55, w: 3.5, d: 0.95 })
    hall.push({ x: t * 5.17, z: s * 2.08, r: 0.38 }, { x: t * 5.17, z: s * 4.29, r: 0.38 })
  }
}
const bevel = (2 * roubaix.half - roubaix.cut) / 2 - Math.SQRT1_2
const cut = 2 * (roubaix.half - roubaix.cut),
  full = 2 * roubaix.half
export const solids: Record<string, Solid[]> = {
  '14': hall,
  '16': [
    // Feet of the four concrete trees, from the middle of Roubaix.
    ...trees.map(([x, z]) => ({ x: x - roubaix.x, z: z - roubaix.z, w: 1.1, d: 1.1 })),
    { x: 0, z: 0, w: cut, d: full },
    { x: 0, z: 0, w: full, d: cut },
    // The four cut corners, each a block behind its slanted wall. A46158S was taken with
    // the back to the north-eastern one.
    ...[-1, 1].flatMap((i) =>
      [-1, 1].map((k) => ({
        x: i * bevel,
        z: k * bevel,
        w: roubaix.cut * Math.SQRT2,
        d: 2,
        turn: (-i * k * Math.PI) / 4,
      })),
    ),
  ],
  '17': [
    // Closed back and wing, then the walls of the room, which opens on the terrace
    // through two doors beside the bay. See mulhouseFront.ts.
    own(-3.3, 0, 7.8, 7.1),
    own(4.4, 0, 0.6, 3.3),
    own(3.8, 0.1, 0.62, 1.5),
    own(6.95, -3.83, 0.3, 1.56),
    own(6.95, 2.9, 0.3, 2.8),
    own(7.75, 0, 1.7, 3.1),
    own(5.5, -4.6, 2.9, 0.1),
    own(5.5, 4.3, 2.9, 0.1),
    ...[-1, 1].flatMap((s) => [
      own(-0.2, s * 5.095, 5.5, 3.1),
      own(2.315, s * 3.485, 3.43, 0.2),
      own(4.02, s * 1.895, 0.2, 0.55),
      own(4.02, s * 3.575, 0.2, 0.55),
    ]),
    ...garden.map((q) => ({ ...q, x: q.x - seat.x, z: q.z - seat.z })),
  ],
  '15': [
    // Between the hollow corners, then the ends, the steps and the rows of urns.
    { x: 0, z: 0, w: 2 * lyon.side, d: 2 * (lyon.half - lyon.round) },
    { x: 0, z: 0, w: 2 * (lyon.side - lyon.round), d: 2 * lyon.half },
    { x: 0, z: 0, w: 2 * lyon.side + 3.8, d: 2 * lyon.porch.half + 0.5 },
    ...[-1, 1].flatMap((s) => [
      { x: -8.95, z: s * 12.7, w: 1, d: 18 },
      { x: 8.95, z: s < 0 ? -13.9 : 11.75, w: 0.6, d: 14.8 },
      ...[-1, 1].map((t) => ({ x: t * 6.86, z: s * 24.1, w: 0.5, d: 0.5 })),
      ...[-1, 0, 1].map((t) => ({ x: t * 2.75, z: s * 26, r: 0.6 })),
    ]),
    // The grass before this bed is open: nine chairs stand on it in A45522S.
    { x: 12.285, z: -15.3, w: 3.97, d: 21.8 },
    { x: 13, z: 14.3, w: 5.4, d: 20.8 },
  ],
}
