import type { Move, Solid } from './solid.ts'

// Metres, x east and z south. A45486 and A45561S fitted together place the
// front (median 1.6 and 3.3 px at 2000 px). Plumet plate 1 gives the depth.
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
// A46166S fitted together give everything but the overall size, which is held to
// the plan (half and south): 2.1 and 3.3 px median over 33 and 38 points.
export const yard = {
  half: 17.2,
  canopy: 4.96,
  north: 526.4,
  south: 559,
  cut: 2.62,
  centre: 541.64,
  // Hedge line from the pylon, half the gate opening, stoneware jars on the diagonal.
  hedge: 8.35,
  gate: 0.9,
  jar: 9.9,
  tray: 10.5,
}
export const fountain = { x: 0.05, z: 493.18, height: 14.69 }

const centre = { x: front.axis, z: 540 }
const at = (x: number, z: number, w: number, d: number): Solid => ({
  x: x - centre.x,
  z: z - centre.z,
  w,
  d,
})
const disc = (x: number, z: number, r: number): Solid => ({ x: x - centre.x, z: z - centre.z, r })
const both = [-1, 1]
const a = front.axis

export const solids: Record<string, Solid[]> = {
  '1': [
    ...both.flatMap((s) => [
      ...[front.inner, front.outer].map((t) => disc(a + s * t, front.turretZ, 1.75)),
      ...[front.inner, front.outer].map((t) => at(a + s * (t + 0.33), 508.1, 2.8, 3.3)),
      ...front.pairs.map((x) => at(a + s * x, front.columnZ, 0.5, 0.5)),
      ...[4.9, 15.3].map((x) => at(a + s * x, 523, 3.1, 7.7)),
      { ...at(a + s * 16.35, 558.15, 4.2, 2.4), turn: (s * Math.PI) / 4 } as Solid,
      ...both.flatMap((t) => [
        at(a + s * 3.8, yard.centre + t * yard.hedge, 5.4, 0.85),
        at(a + s * yard.hedge, yard.centre + t * 3.8, 0.85, 5.4),
        disc(a + s * yard.tray, yard.centre + t * yard.tray, 0.7),
      ]),
    ]),
    at(a, 565.5, 53, 13),
    disc(a, yard.centre, 3.45),
  ],
  // The cross wing is a solid of the court above.
  '4E': [{ x: 0, z: 0, w: 9.3, d: 62 }],
  '4W': [{ x: 0, z: 0, w: 9.3, d: 62 }],
  '9': [1, -1].map((s) => ({ x: 0, z: 0, w: 10.3, d: 1.2, turn: (s * Math.PI) / 4 }) as Solid),
}
export const moves: Record<string, Move> = {
  '1': { ...centre, w: 34.4, d: 62, h: 9 },
  '4E': { x: a + 21.95, z: 541, w: 9.3, d: 62, h: 9 },
  '4W': { x: a - 21.95, z: 541, w: 9.3, d: 62, h: 9 },
  '9': { x: fountain.x, z: fountain.z, w: 8, d: 8, h: 15 },
}
// Theatre and library fill the sides. Their avenue corners are cut back.
export const sides = { inner: 26.3, outer: 50, near: 512.6, shoulder: 535.5, turn: 31, rear: 572 }
for (const [ref, s] of [
  ['2', 1],
  ['3', -1],
] as const) {
  const { inner, outer, near, shoulder, turn, rear } = sides
  const x = a + (s * (inner + outer)) / 2,
    z = (near + rear) / 2
  moves[ref] = { x, z, w: outer - inner, d: rear - near, h: s > 0 ? 12.5 : 10.5 }
  const put = (u: number, v: number, w: number, d: number): Solid => ({
    x: a + s * u - x,
    z: v - z,
    w,
    d,
  })
  const steps = 6
  solids[ref] = [
    put((inner + outer) / 2, (shoulder + rear) / 2, outer - inner, rear - shoulder),
    // A staircase of rectangles inside the diagonal.
    ...Array.from({ length: steps }, (_, i) => {
      const t = (i + 0.5) / steps,
        far = turn + (outer - turn) * t
      return put((inner + far) / 2, near + (shoulder - near) * t, far - inner, (shoulder - near) / steps)
    }),
  ]
}

// Raised paving. For groundHeight in model.ts: 0.4 m above grade, with steps.
export function courtHeight(x: number, z: number) {
  const u = Math.abs(x - a)
  if (u > 25.7 || z < 508.2 || z > yard.south) return 0
  if (u > yard.half && z > front.wall) return 0
  return front.floor * Math.max(0, Math.min(1, (z - 508.2) / 1.9))
}
