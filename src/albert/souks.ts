import { Form } from '../cours/form.ts'
import { back, gaps, piers, souks } from './souksPlan.ts'

// The souks of North Africa. The plan and one air photograph are all we know:
// flat pale roofs, white piers with dark stalls between them and a pale court.
// The counters stand where the plan draws a thin line between the piers.
// Mouldings, doors and the glazing bars are inferred and kept plain.
const lime = 0xe9e5da
const wood = 0x5a3d2a
const { west, east, north, floor: F, foot, coping, stairs, hall, shops, passage } = souks
const rect = (x0: number, x1: number, y0: number, y1: number) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
]
const both = [-1, 1]

// A pierced wall from (x0, z0) to (x1, z1), its outer face to the right.
type Hole = readonly [from: number, to: number, low: number, high: number]
function wall(
  f: Form,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  top: number,
  holes: Hole[] = [],
  base: number = coping,
  thick = 0.22,
) {
  const long = Math.hypot(x1 - x0, z1 - z0)
  f.at(x0, 0, z0, (Math.atan2(z1 - z0, x1 - x0) * 180) / Math.PI, () => {
    f.use('limewash', lime)
    f.slab(
      rect(0, long, base, top),
      -thick,
      thick,
      holes.map(([a, b, c, d]) => rect(a, b, F + c, F + d)),
      true,
    )
  })
}
// Small panes in a wooden frame, across x at the face z.
export function sash(
  f: Form,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z: number,
  across: number,
  up: number,
) {
  f.use('pane', 0x39424a)
  f.quad([x0, y0, z - 0.03], [x1, y0, z - 0.03], [x1, y1, z - 0.03], [x0, y1, z - 0.03])
  f.use('wood', wood, f.vary(0.08))
  for (const x of [x0 + 0.03, x1 - 0.03]) f.box(x, y0, z, 0.06, y1 - y0, 0.07, 0.006)
  for (const y of [y0, y1 - 0.06]) f.box((x0 + x1) / 2, y, z, x1 - x0 - 0.12, 0.06, 0.07, 0.006)
  for (let i = 1; i < across; i++)
    f.box(x0 + ((x1 - x0) * i) / across, y0 + 0.06, z, 0.03, y1 - y0 - 0.12, 0.04, 0.004)
  for (let i = 1; i < up; i++)
    f.box((x0 + x1) / 2, y0 + ((y1 - y0) * i) / up - 0.012, z, x1 - x0 - 0.12, 0.024, 0.036, 0.004)
}
// Roof with a low parapet and a rounded cap, like the walls of the pavilion.
export function lid(f: Form, x0: number, x1: number, z0: number, z1: number, top: number) {
  f.use('stone', 0xd9d4c6, 0.98)
  f.quad([x0, top - 0.16, z1], [x1, top - 0.16, z1], [x1, top - 0.16, z0], [x0, top - 0.16, z0])
  f.use('limewash', lime, 0.98)
  const [w, d] = [x1 - x0, z1 - z0]
  for (const z of [z0 + 0.12, z1 - 0.12]) f.box((x0 + x1) / 2, top - 0.05, z, w + 0.06, 0.09, 0.3, 0.025)
  for (const x of [x0 + 0.12, x1 - 0.12]) f.box(x, top - 0.05, (z0 + z1) / 2, 0.3, 0.09, d - 0.36, 0.025)
}

// The court is open to the sky, its paving worn and pale. Three steps lead down.
function deck(f: Form) {
  f.use('stone', 0xc6beac, 0.98)
  f.quad([west, F, hall.z0], [east, F, hall.z0], [east, F, north], [west, F, north])
  // Joints of the slabs.
  f.use('stone', 0x968d7c)
  for (let x = west + 1.5; x < east - 0.4; x += 1.5)
    f.box(x, F - 0.03, (north + hall.z0) / 2, 0.012, 0.0315, hall.z0 - north)
  for (let z = north + 1; z < hall.z0; z += 1)
    f.box((west + east) / 2, F - 0.03, z, east - west, 0.0318, 0.012)
  // Steps on three sides, sunk into the avenue.
  const drop = F / stairs.count
  for (let i = 0; i < stairs.count - 1; i++) {
    const [x0, x1] = [stairs.x0 + i * stairs.inset, stairs.x1 - i * stairs.inset]
    const [z0, y] = [stairs.z + i * stairs.tread, drop * (i + 1)]
    f.use('stone', 0xcfc8b8, f.vary(0.03))
    f.box((x0 + x1) / 2, foot, z0 + stairs.tread / 2, x1 - x0, y - foot, stairs.tread, 0.012)
    const d = north + 0.13 - z0 - stairs.tread
    for (const x of [x0 + stairs.inset / 2, x1 - stairs.inset / 2])
      f.box(x, foot, z0 + stairs.tread + d / 2, stairs.inset, y - foot, d, 0.012)
  }
  // A kerb of stone holds the gravel of the avenue at their edge.
  f.use('stone', 0xcfc8b8)
  f.box(
    (stairs.x0 + stairs.x1) / 2,
    foot,
    stairs.z - 0.13,
    stairs.x1 - stairs.x0 + 0.52,
    0.008 - foot,
    0.26,
    0.01,
  )
  for (const x of [stairs.x0 - 0.13, stairs.x1 + 0.13])
    f.box(x, foot, (stairs.z + north - 0.13) / 2, 0.26, 0.008 - foot, north - 0.13 - stairs.z, 0.01)
  f.use('stone', 0xc6beac, 0.98)
  const deepest = [
    stairs.x0 + 2 * stairs.inset,
    stairs.x1 - 2 * stairs.inset,
    stairs.z + 2 * stairs.tread,
  ]
  f.quad(
    [deepest[0], F, north + 0.01],
    [deepest[1], F, north + 0.01],
    [deepest[1], F, deepest[2]],
    [deepest[0], F, deepest[2]],
  )
  // Parapets.
  const inner = [stairs.x0 + 2 * stairs.inset, stairs.x1 - 2 * stairs.inset]
  const rail = (x0: number, x1: number, z0: number, z1: number) => {
    f.use('limewash', lime, f.vary(0.02))
    f.box((x0 + x1) / 2, coping, (z0 + z1) / 2, x1 - x0, F + 0.86 - coping, z1 - z0)
    f.box((x0 + x1) / 2, F + 0.84, (z0 + z1) / 2, x1 - x0 + 0.08, 0.09, z1 - z0 + 0.08, 0.025)
  }
  rail(west, inner[0], north - 0.13, north + 0.13)
  rail(inner[1], east, north - 0.13, north + 0.13)
  rail(west, west + 0.26, north + 0.13, shops.west[2])
  rail(east - 0.26, east, north + 0.13, shops.z0)
  rail(west + 0.26, shops.west[0], shops.west[2] - 0.26, shops.west[2])
}

const head = 3.55 // of the stalls, over the floor
function stalls(f: Form) {
  const { x0, x1, z0, z1, middle, top } = hall
  // Front: the three bays in the middle stand a little forward.
  const front = (i: number) => (i > 2 && i < 7 ? middle : z0)
  for (const [a, b, z] of [
    [x0, piers[3], z0],
    [piers[3], piers[6], middle],
    [piers[6], x1, z0],
  ] as const) {
    f.use('limewash', lime)
    f.box((a + b) / 2, F + head, z + 0.19, b - a, top - F - head, 0.38, 0.015)
    f.use('limewash', lime, 0.97)
    f.box((a + b) / 2, F + head + 0.42, z - 0.02, b - a, 0.07, 0.1, 0.015)
  }
  piers.forEach((x, i) => {
    const z = front(i)
    f.use('limewash', lime, f.vary(0.015))
    f.box(x, F, z + 0.2, 0.56, head, 0.42, 0.03)
    f.box(x, F, z + 0.2, 0.95, 0.1, 0.5, 0.02)
    f.box(x, F + head - 0.32, z + 0.19, 0.74, 0.32, 0.4, 0.03)
    if (!i || i === 9) return
    f.use('limewash', 0xd9d3c5)
    f.box(x, F, (z + 0.4 + z1) / 2, 0.09, top - F - 0.2, z1 - z - 0.4)
  })
  // Counters of boards.
  for (let i = 0; i < 9; i++) {
    const gap = gaps[i],
      z = (i > 2 && i < 6 ? middle : z0) + 0.2,
      [a, b] = [piers[i] + 0.28, piers[i + 1] - 0.28]
    for (const [p, q] of gap
      ? [
          [a, gap[0]],
          [gap[1], b],
        ]
      : [[a, b]]) {
      if (q - p < 0.25) continue
      const n = Math.max(2, Math.round((q - p) / 0.17))
      for (let k = 0; k < n; k++) {
        f.use('wood', wood, f.vary(0.16))
        f.box(p + ((q - p) * (k + 0.5)) / n, F, z, (q - p) / n - 0.006, 0.86, 0.03, 0.004)
      }
      f.use('wood', 0x6b4a33, f.vary(0.08))
      f.box((p + q) / 2, F + 0.86, z + 0.08, q - p + 0.04, 0.045, 0.46, 0.01)
    }
  }
  // Partition behind, each stall with its opening, then the passage.
  f.use('limewash', 0xd6d0c2)
  const doors = piers.slice(1, 9).map((x) => rect(x + 1.05, x + 1.78, F - 0.01, F + 2.2))
  f.slab(rect(piers[1], x1, F - 0.02, top - 0.2), back, 0.09, doors, true)
  // Floor and ceiling of boards.
  f.use('wood', 0x7d6a55, 0.7)
  f.quad(
    [x0, F + 0.004, z1],
    [x1, F + 0.004, z1],
    [x1, F + 0.004, middle + 0.05],
    [x0, F + 0.004, middle + 0.05],
  )
  f.use('limewash', 0xd6d0c2)
  f.quad(
    [x0, top - 0.22, middle + 0.1],
    [x1, top - 0.22, middle + 0.1],
    [x1, top - 0.22, z1],
    [x0, top - 0.22, z1],
  )
  // River side: one window to each bay.
  const panes = [75.4, ...piers.slice(1, 9).map((x) => x + 1.35)]
  wall(f, x0, z1, x1, z1, top, [], F + 2.4)
  f.at(0, 0, z1, 0, () => {
    f.use('limewash', lime)
    f.slab(
      rect(x0, x1, coping, F + 2.401),
      -0.22,
      0.22,
      panes.map((x) => rect(x, x + 0.95, F + 1.05, F + 2.2)),
      true,
    )
    for (const x of panes) sash(f, x, x + 0.95, F + 1.05, F + 2.2, -0.12, 2, 3)
  })
  wall(f, x0, middle + 0.3, x0, z1, top)
  wall(f, x1, z1, x1, middle + 0.3, top)
  lid(f, x0, x1, middle, z1, top)
}

// The shops at both ends show a glazed side to the court.
function shop(f: Form, x0: number, x1: number, z1: number, side: number) {
  const { z0, top } = shops
  const court = side < 0 ? x1 : x0, // face to the court
    outer = side < 0 ? x0 : x1
  const windows: Hole[] = [
    [0.75, 1.5, 0.95, 2.5],
    [2.1, 2.85, 0.95, 2.5],
  ]
  // Street end and river end, each with two windows.
  for (const [z, turn] of [
    [z0, 180],
    [z1, 0],
  ] as const)
    f.at((x0 + x1) / 2, 0, z, turn, () => {
      const w = (x1 - x0) / 2
      f.use('limewash', lime)
      f.slab(
        rect(-w, w, coping, top),
        -0.22,
        0.22,
        windows.map(([a, b, c, d]) => rect(a - w, b - w, F + c, F + d)),
        true,
      )
      for (const [a, b, c, d] of windows) sash(f, a - w, b - w, F + c, F + d, -0.13, 2, 4)
    })
  const [p, q] = passage
  const lane = side < 0 ? [rect(p, q, F, F + 2.35)] : []
  // Outer long side.
  f.at(outer, 0, 0, side < 0 ? 90 : 270, () => {
    const s = side < 0 ? 1 : -1
    f.use('limewash', lime)

    f.slab(rect(s > 0 ? z0 : -z1, s > 0 ? z1 : -z0, coping, top), -0.22, 0.22, lane, true)
  })
  // Long side towards the court: a low wall, then glass between posts.
  f.at(court, 0, 0, side < 0 ? 270 : 90, () => {
    const s = side < 0 ? -1 : 1
    const span = (a: number, b: number) => (s > 0 ? [a, b] : [-b, -a])
    const [a, b] = span(z0, z1)
    const [g0, g1] = span(15.05, 18.25)
    f.use('limewash', lime)
    f.slab(
      rect(a, b, coping, top),
      -0.22,
      0.22,
      [rect(g0, g1, F + 0.62, F + 2.9), ...(side < 0 ? [rect(-q, -p, F, F + 2.35)] : [])],
      true,
    )
    const n = 3
    for (let i = 0; i < n; i++)
      sash(f, g0 + ((g1 - g0) * i) / n, g0 + ((g1 - g0) * (i + 1)) / n, F + 0.62, F + 2.9, -0.12, 2, 5)
    f.use('wood', wood)
    f.box((g0 + g1) / 2, F + 0.57, 0.03, g1 - g0 + 0.16, 0.05, 0.16, 0.01)
  })
  if (side < 0) {
    // Passage from the street side to the court.
    for (const [z, face] of [
      [p, 0],
      [q, 180],
    ] as const)
      f.at((x0 + x1) / 2, 0, z, face, () => {
        f.use('limewash', 0xd9d3c5)
        const w = (x1 - x0) / 2
        f.quad([-w, F, 0.0], [w, F, 0], [w, top - 0.3, 0], [-w, top - 0.3, 0])
      })
    f.use('limewash', 0xd9d3c5)
    f.quad([x0, F + 2.75, p], [x1, F + 2.75, p], [x1, F + 2.75, q], [x0, F + 2.75, q])
    f.use('stone', 0xbdb5a4)
    f.quad([x0, F + 0.003, q], [x1, F + 0.003, q], [x1, F + 0.003, p], [x0, F + 0.003, p])
  }
  lid(f, x0, x1, z0, z1, top)
}

export function soukCourt() {
  const f = new Form(1421)
  deck(f)
  stalls(f)
  for (const [i, s] of both.entries()) {
    const [a, b, z] = i ? shops.east : shops.west
    shop(f, a, b, z, s)
  }
  return f
}
