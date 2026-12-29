import { gardenWalls } from './guevrekianPlan.ts'
import type { Move, Solid } from './solid.ts'

// The front and the planted court were each solved from photographs, which give
// their shape but not their size. Plan II of the official report and the air
// photograph agree on the size: turrets 48.9 m apart and a court 30.6 m wide.
// `front` and `yard` keep the solved numbers, and these frames carry them to
// true metres: scale by k about the axis, with z0 landing on z.
// The axis of the court, in the middle of the avenue's kerbs. Every x below is
// measured from it. The vertical photograph gives -1.35 for the turrets, the
// long walls and the round pool, pc-esplanade-day -0.95 for the turrets and
// pc-fountain-avenue -1.05 for the fountain.
export const axis = -1.15
export const frames = {
  front: { k: 0.9038, z0: 510.91, z: 509.4 },
  yard: { k: 0.889, z0: 541.64, z: 545.3 },
}
const via = (f: { k: number; z0: number; z: number }, z: number) => f.z + f.k * (z - f.z0)
// Solved units, x east and z south. A45486 and A45561S fitted together place
// the front (median 1.6 and 3.3 px at 2000 px).
export const front = {
  axis: 0.03,
  inner: 18.27,
  outer: 27.05,
  turretZ: 510.91,
  turret: 1.56,
  rim: 2.014,
  cap: 11.57,
  eave: 10.89,
  wall: 510.11,
  lip: 8.18,
  door: 1.592,
  doorTop: 5.62,
  columnZ: 511.25,
  pairs: [3.58, 5.04, 12.22, 13.62],
  pilaster: 16.27,
  head: 5.08,
  floor: 0.4,
}
// The planted court. Walls carry the murals. A canopy covers the walk and the
// sky opens inside it. The south corners are cut for the doors. A47122S and
// A46166S fitted together give everything but the overall size: 2.1 and 3.3 px
// median over 33 and 38 points.
export const yard = {
  half: 17.2,
  canopy: 4.96,
  north: 524.44,
  south: 558.84,
  cut: 2.41,
  centre: 541.64,
  // Hedge line from the pylon, half the gate opening, stoneware jars on the diagonal.
  hedge: 8.35,
  gate: 0.9,
  // How far the garden's floor runs out under the gates.
  sill: 0.55,
  jar: 10.5,
  tray: 10.5,
  // Foot of a tray, a little below the strip it stands on.
  tread: 0.08,
  // Level of the walk. Posts and piers in A46172S, A46173S, A46179S and A47171 put it
  // 1.17 below the tops of the rails.
  floor: 0.79,
  // Four steps from there down to a strip round the hedges, as distances from the
  // middle. The strip and the garden inside the hedges lie on one level. A46172S,
  // A46166S, A47122S, A47125S and A47172, solved together on paintings, jars and pylon.
  steps: [10.77, 11.18, 11.59, 12],
  // On the north side they lie this much further back. A46172S looks over that edge and
  // sees only the strip and the basins.
  back: 1.1,
  strip: 0.1,
  ground: 0.09,
  // The pool: size against the first drawing of its rim, level of the water, and half
  // the square left open for it in the esplanade, in metres.
  pool: 1.045,
  water: -0.2,
  well: 3.4,
  // Each half hedge: its end at the gate, and its slanted end at the corner on the inner
  // and the outer face.
  row: { from: 1.1, inner: 7.1, outer: 7.95 },
  // Middle piers of the open north side. A46172S looks past them freely.
  pier: 4.08,
}
// From the hall up to the walk, in metres: where each tread starts and its level.
const rise = (yard.floor * frames.yard.k - 0.36) / 3
export const landing = [523.4, 523.75, 524.1].map((z, i): [number, number] => [z, 0.36 + (i + 1) * rise])
// The vertical photograph shows the pool 15 m across its flats inside a thin pale
// rim, a band of grass round it to `edge` (to `north` on the side of the avenue),
// and a pavement in front whose kerb runs round at `kerb`.
export const fountain = {
  x: axis,
  z: 491.4,
  height: 14.52,
  // Its own scale. A45486 wants 0.91 here, pc-fountain-avenue about 0.97.
  k: 0.93,
  rim: 7.5,
  edge: 9.75,
  north: 8.9,
  kerb: 10.6,
}

// Side galleries and back range, in metres. The parapet is 7.4 m high.
export const range = {
  inner: 15.35,
  // Flush with the outer faces of the turrets, as plan II has it.
  outer: 25.88,
  from: 509.6,
  south: 572.3,
  top: 7.1,
  eave: 5.5,
  court: 561.1,
}
const centre = { x: axis, z: 541 }
const both = [-1, 1]
const place = (f: { k: number; z0: number; z: number }) => ({
  at: (x: number, z: number, w: number, d: number, turn?: number): Solid => ({
    x: x * f.k,
    z: via(f, z) - centre.z,
    w: w * f.k,
    d: d * f.k,
    turn,
  }),
  disc: (x: number, z: number, r: number): Solid => ({
    x: x * f.k,
    z: via(f, z) - centre.z,
    r: r * f.k,
  }),
})
const F = place(frames.front),
  Y = place(frames.yard)
const wing = { x: (range.inner + range.outer) / 2, z: (range.from + range.south) / 2 }

export const solids: Record<string, Solid[]> = {
  '1': [
    ...both.flatMap((s) => [
      ...[front.inner, front.outer].map((t) => F.disc(s * t, front.turretZ, 1.75)),
      ...[front.inner, front.outer].map((t) => F.at(s * (t + 0.33), 508.1, 2.8, 3.3)),
      ...front.pairs.map((x) => F.at(s * x, front.columnZ, 0.5, 0.5)),
      ...[4.9, 15.3].map((x) => F.at(s * x, 523, 3.1, 7.7)),
      ...both.flatMap((t) => [
        // The north-east doorway is open.
        ...(s > 0 && t < 0
          ? []
          : [Y.at(s * 16.35, yard.centre + t * 16.5, 4.2, 2.4, (s * t * Math.PI) / 4)]),
        Y.at(s * 4.3, yard.centre + t * yard.hedge, 6.4, 0.85),
        // Shorter than the hedge, so the gateways leave room for A47122S and A47125S.
        Y.at(s * yard.hedge, yard.centre + t * 4.74, 0.85, 5.76),
        Y.disc(s * yard.tray, yard.centre + t * yard.tray, 0.7),
      ]),
    ]),
    { x: 0, z: 566.7 - centre.z, w: 2 * range.outer, d: 11.6 },
    Y.disc(0, yard.centre, 3.6),
    ...[-13.5, -yard.pier, yard.pier, 13.5].map((x) => Y.at(x, yard.north + 0.1, 1.6, 1.2)),
  ],
  '4E': [{ x: 0, z: 0, w: range.outer - range.inner, d: range.south - range.from }],
  '4W': [{ x: 0, z: 0, w: range.outer - range.inner, d: range.south - range.from }],
  '9': [{ x: 0, z: 0, r: fountain.rim }],
}
export const moves: Record<string, Move> = {
  '1': { ...centre, w: 31, d: 62, h: 9 },
  '4E': { ...wing, x: axis + wing.x, w: range.outer - range.inner, d: range.south - range.from, h: 8 },
  '4W': { ...wing, x: axis - wing.x, w: range.outer - range.inner, d: range.south - range.from, h: 8 },
  '9': { x: fountain.x, z: fountain.z, w: 18, d: 18, h: 13.4 },
}
// Theatre on the east and library on the west. Plan II of the report gives the
// walls and doorways, the vertical air photograph the roofs, and A-144_0047 the
// heights. That slanted view was solved on twenty corners and scaled to the
// Lalique fountain, which leaves the heights good to about 0.5 m. The postcard
// from the roof of the Invalides, pc-esplanade-general, then gives the south
// faces: their windows, and the ends of both houses and the wall between them.
export type Block = { x0: number; x1: number; z0: number; z1: number; top: number }
const block = (x0: number, x1: number, z0: number, z1: number, top: number): Block => ({
  x0,
  x1,
  z0,
  z1,
  top,
})
export const theatre = {
  lobby: block(26.6, 32.5, 518.4, 535.2, 4.2),
  annex: block(34.3, 44.6, 522.4, 535.2, 8.2),
  crown: block(36.6, 42.3, 526.2, 535.3, 10.4),
  body: block(27.2, 51.6, 535, 568.8, 10),
  stage: block(30.1, 50.4, 557.6, 568.6, 13.7),
  rear: block(27.1, 50.4, 568.7, 578.2, 7.6),
  // The octagonal end of the hall above the roof, clockwise from the south-west.
  hall: [
    [29.2, 557.7],
    [29.2, 544.9],
    [32.6, 539.6],
    [45.6, 539.6],
    [49.4, 544.9],
    [49.4, 557.7],
  ] as [number, number][],
}
export const library = {
  lobby: block(-34.7, -27, 517.4, 533, 6.1),
  step: block(-34.7, -27, 523.6, 530.2, 7),
  aisle: block(-50.9, -26.9, 532.8, 562.8, 5.2),
  nave: block(-46.6, -32, 539.6, 562.8, 9.6),
  end: block(-50.9, -26.9, 562.6, 578, 8.3),
}
// Posts of the open pergola before the library, from the lobby round to its door.
export const pergola: [number, number][] = [
  [-34.8, 518],
  [-38.7, 520.7],
  [-42.9, 520.7],
  [-45.7, 523.8],
  [-45.7, 528.1],
  [-48.1, 531],
]
// A stand with a round hood by the way in from the south-west gate, read off
// pc-esplanade-day to about a metre.
export const archKiosk = { x: -66.85, z: 531.4, turn: 281 }
// The wooden hut south of it, from its south foot, its cut corner and the two ends of its
// roof in the same photograph. The roof is [west, east, north, south] from its middle.
export const booth = {
  x: -68.28,
  z: 548.2,
  w: 2.44,
  d: 2.4,
  roof: [-1.45, 1.72, -2, 2.1] as [number, number, number, number],
}
// La Douce France: four carved pillars in a row before a pool.
export const portico = {
  from: [47.9, 506.9] as [number, number],
  to: [57.2, 516.4] as [number, number],
  pool: [
    [47.4, 505.9],
    [48.6, 504.3],
    [54.5, 504.3],
    [59.4, 509],
    [59.3, 515.4],
    [58, 516.6],
  ] as [number, number][],
}
// The covered walk that carries each gallery round to the outer turrets. Plan II draws
// its posts in pairs, one pair on each side of the road, one at each end of the bend and
// one at the wall. They lie on two rings about one centre, here moved 1.7 m north with the
// turrets. A45561S puts the last two posts within 0.2 m of that. `run` is the straight
// piece at each end, `angles` count from the avenue's side of the bend toward the court.
export const curve = {
  x: 28.05,
  z: 497.9,
  inner: 11.7,
  outer: 16.2,
  run: 2.1,
  end: 1.85,
  angles: [0, 23.2, 31.4, 55.8, 63.7, 90],
  // Heights against those of the long galleries, from the near end of A45561S.
  rise: 0.87,
}
// Posts of one ring: place and bearing about the centre, for the side to the east.
export const walkPosts = (r: number) => [
  { x: curve.x + r, z: curve.z - curve.run, angle: 0 },
  ...curve.angles.map((angle) => {
    const t = (angle * Math.PI) / 180
    return { x: curve.x + r * Math.cos(t), z: curve.z + r * Math.sin(t), angle }
  }),
  { x: curve.x - curve.end, z: curve.z + r, angle: 90 },
]
const curved = (s: number) =>
  [curve.inner, curve.outer].flatMap((r) => walkPosts(r).map(({ x, z }) => ({ x: s * x, z, r: 0.28 })))
for (const [ref, s, set] of [
  ['2', 1, theatre],
  ['3', -1, library],
] as const) {
  const blocks = Object.values(set).filter((b): b is Block => !Array.isArray(b)),
    x0 = Math.min(...blocks.map((b) => b.x0)),
    x1 = Math.max(...blocks.map((b) => b.x1)),
    z0 = Math.min(...blocks.map((b) => b.z0)),
    z1 = Math.max(...blocks.map((b) => b.z1)),
    x = (x0 + x1) / 2,
    z = (z0 + z1) / 2
  moves[ref] = { x: axis + x, z, w: x1 - x0, d: z1 - z0, h: s > 0 ? 13.7 : 9.6 }
  solids[ref] = [
    ...blocks.map((b) => ({
      x: (b.x0 + b.x1) / 2 - x,
      z: (b.z0 + b.z1) / 2 - z,
      w: b.x1 - b.x0,
      d: b.z1 - b.z0,
    })),
    ...curved(s).map((p) => ({ x: p.x - x, z: p.z - z, r: p.r })),
    ...(s < 0
      ? [
          ...pergola.map(([u, v]) => ({ x: u - x, z: v - z, r: 0.35 })),
          ...gardenWalls.map((g) => ({ ...g, x: g.x - axis - x, z: g.z - z })),
          { x: archKiosk.x - 0.59 - x, z: archKiosk.z + 0.11 - z, w: 4.6, d: 1.2, turn: 1.38 },
          // Short of its back, where a tree of the grove stands close.
          { x: booth.x + 0.1 - x, z: booth.z - z, w: booth.w - 0.2, d: booth.d },
        ]
      : [{ x: 53.4 - x, z: 510.6 - z, w: 9, d: 11.5, turn: Math.PI / 4 }]),
  ]
}

// Raised paving. For groundHeight in model.ts: 0.36 m above grade in the hall,
// and as much again round the cloister, with steps.
export function courtHeight(x: number, z: number) {
  const u = Math.abs(x - axis),
    edge = via(frames.front, 508.2)
  if (u > 23.2 || z < edge || z > via(frames.yard, yard.south)) return 0
  if (u > range.inner && z > via(frames.front, front.wall)) return 0
  // Inside the cloister the strip round the hedges lies four steps down.
  const { k } = frames.yard,
    south = (z - frames.yard.z) / k,
    deep = south < -yard.steps[0] ? Math.max(yard.steps[0] - 0.01, -south - yard.back) : Math.abs(south),
    out = Math.max(u / k, deep),
    across = Math.min(u / k, deep),
    { steps, strip, hedge, floor } = yard
  if (z > via(frames.yard, yard.north) + 0.5 && out < steps[3])
    return (
      k *
      (out < hedge + (across < yard.gate + 0.2 ? yard.sill : -0.3)
        ? yard.ground
        : strip + (steps.filter((d) => out >= d).length * (floor - strip)) / 4)
    )
  const tread = landing.filter(([at]) => z >= at).at(-1)
  if (tread) return tread[1]
  return 0.36 * Math.max(0, Math.min(1, (z - edge) / 1.7))
}
