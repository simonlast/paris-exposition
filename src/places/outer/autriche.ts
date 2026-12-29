import * as T from 'three'
import { Form, letters, type XYZ } from '../cours/form.ts'
import { raise } from '../../kit/flags/mast.ts'
import { bowlLamp } from './autricheWares.ts'
import { autricheGarden } from './autricheGarden.ts'
import { behrensHouse } from './behrens.ts'
import {
  apseLine,
  cafeSteps,
  cases,
  courtWindow,
  deck,
  floor,
  front,
  hall,
  lantern,
  mast,
  names,
  organStep,
  pillar,
  plinths,
  portico,
  porticoSteps,
  river,
  riverLine,
  riverSouth,
  show,
  showcase,
  steps,
  step,
  terrace,
  tower,
  towerPorch,
  towerTop,
  way,
} from './autrichePlan.ts'
import { high, low, pierced, rose, sweep, type Hole, type Spot } from './swell.ts'

// The Austrian pavilion by Josef Hoffmann: two low blocks of swelling pink plaster joined by a
// covered way, the organ tower of Oskar Strnad and the glass house of Peter Behrens on a terrace
// over the river path. See docs/places/italy-and-outer.md for the photographs behind each part.
const pale = 0xe9e0d2
const white = 0xe8e2d6
const zinc = 0x8f9898
const lead = 0xa9a79f
const stone = 0xcbc2b2
const iron = 0x2d2c2b
const thick = 0.3

export function autriche() {
  const f = new Form(63)
  walls(f)
  roofs(f)
  windows(f)
  entrance(f)
  carvedNames(f)
  coveredWay(f)
  organTower(f)
  platform(f)
  cafePillar(f)
  behrensHouse(f, rose, floor)
  autricheGarden(f)
  return f
}
// Floated smooth, as the pillars and walls close by on plate II-69 show.
const plaster = (f: Form) => f.use('gypsum', rose)

// A run of straight walls round corners. Holes are given for one of its walls by number.
function run(
  f: Form,
  line: readonly Spot[],
  top: number,
  holes: Record<number, Hole[]> = {},
  ends: [number, number] = [0, 0],
) {
  plaster(f)
  // Between walls with openings the section turns the corners in one piece.
  let part: Spot[] = [line[0]]
  let cap = ends[0]
  const flush = (end: number) => {
    if (part.length > 1) sweep(f, part, { top, ends: [cap, end] })
  }
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]]
    const list = holes[i]
    if (!list) {
      part.push(b)
      continue
    }
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const at = (s: number): Spot => [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l]
    const [first, last] = [Math.min(...list.map((h) => h.a)), Math.max(...list.map((h) => h.b))]
    part.push(at(first))
    flush(thick)
    pierced(
      f,
      at(first),
      at(last),
      top,
      list.map((h) => ({ ...h, a: h.a - first, b: h.b - first })),
      thick,
    )
    part = [at(last), b]
    cap = thick
  }
  flush(ends[1])
}
const { n, s, l, r } = hall
export const eastWindow: Hole = { a: 1.97, b: 3.88, from: 0.5, to: 4.86 }
const sideWindow: Hole = { a: 0.95, b: 1.95, from: 0.56, to: 3.2 }
const backWindows: Hole[] = [
  { a: 1.8, b: 2.8, from: 0.56, to: 3.2 },
  { a: 5, b: 5.9, from: 0.56, to: 3.2 },
]
function walls(f: Form) {
  // The long hall. The showcase halls hide its south side up to their roof.
  plaster(f)
  sweep(
    f,
    [
      [l, apseLine[24][1]],
      [l, s],
      [cases.l + 0.2, s],
    ],
    { top: high, ends: [0, 0] },
  )
  sweep(
    f,
    [
      [cases.l, s],
      [r, s],
      [r, s - 0.4],
    ],
    { top: high, from: 3.6 },
  )
  run(
    f,
    [
      [r, s],
      [r, n],
      [l, n],
      [l, apseLine[0][1]],
    ],
    high,
    {
      0: [{ ...eastWindow }],
      1: [{ a: r - front.r, b: r - front.l, from: front.sill, to: front.top }],
    },
  )
  plaster(f)
  sweep(f, apseLine, { top: high, round: true })
  // The showcase halls and the service rooms.
  const west: Hole = { a: 1.05, b: 2.05, from: 0.12, to: 3.1 }
  run(
    f,
    [
      [cases.l, s],
      [cases.l, cases.s],
      [way.l, cases.s],
      [way.l, way.wall],
    ],
    low,
    {
      0: [west],
      1: [{ a: showcase.a - cases.l, b: showcase.b - cases.l, from: showcase.sill, to: showcase.top }],
    },
    [0, 0.28],
  )
  run(
    f,
    [
      [way.r, way.wall],
      [way.r, cases.s],
      [cases.bend, cases.s],
      [cases.bend, cases.s2],
      [cases.r, cases.s2],
      [cases.r, s],
    ],
    low,
    {
      3: backWindows,
      4: [{ a: cases.s2 - 7.8, b: cases.s2 - 6.8, from: sideWindow.from, to: sideWindow.to }],
    },
    [0.28, 0],
  )
  // Rooms by the river. Their walls stand on the terrace, so the foot is hidden.
  run(
    f,
    [
      [way.l, way.gate],
      [way.l, river.n],
      [river.l, river.n],
    ],
    low,
    {},
    [0.28, 0],
  )
  run(f, riverLine, low)
  run(
    f,
    riverSouth,
    low,
    {
      0: [{ a: 0.9, b: 11, from: floor + 0.4, to: 3.2 }],
      3: [{ a: 2.1, b: 3.2, from: floor, to: 3 }],
      [riverSouth.length - 2]: [
        {
          a: river.n - courtWindow.s,
          b: river.n - courtWindow.n,
          from: courtWindow.from,
          to: courtWindow.to,
        },
      ],
    },
    [0, 0.28],
  )
}

// Names on the walls, each with a sign beside it. Two signs can be read: the twisted column of
// the architect Fischer von Erlach, and a pair of flutes whose name the photograph does not show.
function carvedNames(f: Form) {
  // Plate II-69 shows them darker than the wall.
  f.use('plaster', rose, 0.52)
  for (const { at, turn, y, wide, h, lines } of names)
    f.at(at[0], 0, at[1], turn, () => {
      const long = Math.max(...lines.map((l) => l.length))
      lines.forEach((l, i) => {
        const w = (wide * l.length) / long
        const foot = y + (lines.length - 1 - i) * h * 1.32
        // The block alphabet has no Ü. Two dots over the U make it.
        if (l === 'GLÜCK')
          for (const e of [-0.02, 0.02]) f.box(e, foot + h * 1.1, 0.03, 0.018, 0.018, 0.035)
        letters(
          f,
          l.replace('Ü', 'U'),
          lines.length > 2 ? 0 : (w - wide) / 2,
          foot,
          0.022,
          w,
          h,
          h * 0.17,
          0.05,
        )
      })
    })
  f.at(21.0, 0, 24.95, 180, () => {
    for (let i = 0; i < 6; i++)
      f.tube(
        [
          [-0.075, 1.4 + i * 0.058, 0.03],
          [0.075, 1.46 + i * 0.058, 0.03],
        ],
        0.021,
        8,
      )
    for (const y of [1.375, 1.79]) f.box(0, y, 0.025, 0.2, 0.022, 0.06)
  })
  f.at(13.8, 0, 23.2, 90, () => {
    for (const x of [-0.085, 0.085]) {
      f.tube(
        [
          [x, 2.78, 0.045],
          [x, 3.1, 0.035],
          [x, 3.49, 0.05],
        ],
        (t) => 0.042 - 0.03 * t,
        10,
      )
      f.box(x, 2.76, 0.035, 0.1, 0.05, 0.05)
    }
  })
}

// Flat roofs lie a hand below the cornice, on a plain inner face.
function lid(f: Form, line: readonly Spot[], y: number, hole: readonly Spot[] = []) {
  f.use('zinc', lead, f.vary(0.03))
  const [outer, inner] = [line, hole].map((l) => l.map(([x, z]) => new T.Vector2(x, z)))
  const shape = [...outer, ...inner]
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(outer, inner.length ? [inner] : [])) {
    const [p, q, w] = [a, b, c].map((i): XYZ => [shape[i].x, y, shape[i].y])
    const up = (q[2] - p[2]) * (w[0] - p[0]) - (q[0] - p[0]) * (w[2] - p[2])
    if (up > 0) f.tri(p, q, w)
    else f.tri(p, w, q)
  }
}
// The upper side of a cornice: a strip of zinc from its edge back to the roof.
function coping(f: Form, line: readonly Spot[], y: number, closed = false) {
  f.use('zinc', 0xb4b0a6)
  const count = closed ? line.length : line.length - 1
  for (let i = 0; i < count; i++) {
    const [a, b] = [line[i], line[(i + 1) % line.length]]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1])
    const u: Spot = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
    const [o, k] = [0.088, 0.3]
    const at = (p: Spot, e: number, y: number): XYZ => [p[0] - u[1] * e, y, p[1] + u[0] * e]
    // Overlap at the corners is one centimetre lower on every other run.
    const top = y + 0.012 + (i % 2) * 0.004
    const [p, q]: Spot[] = [
      [a[0] - u[0] * o, a[1] - u[1] * o],
      [b[0] + u[0] * o, b[1] + u[1] * o],
    ]
    f.quad(at(p, o, top), at(q, o, top), at(q, -k, top), at(p, -k, top))
    f.quad(at(p, o, y - 0.008), at(q, o, y - 0.008), at(q, o, top), at(p, o, top))
    f.quad(at(q, -k, y - 0.13), at(p, -k, y - 0.13), at(p, -k, top), at(q, -k, top))
  }
}
// Over the long hall lies a roof with close ribs, hipped at both ends (A-144_0025). From the air it is
// as pale as zinc, but inside the whole ceiling glows, so its fields were ribbed glass.
const hallRoof = [0.62, hall.room, n + 0.62, s - 0.62] as const
export function autricheRoof() {
  const f = new Form(635)
  const [w, e, a, b] = hallRoof
  const top = high
  const mid = (a + b) / 2
  const [foot, ridge] = [top + 0.02, top + 2.1]
  const slope = (p: XYZ, q: XYZ, g: XYZ, h: XYZ, seams: number) => {
    f.use('zinc', zinc)
    f.quad(p, q, g, h)
    f.use('zinc', zinc, 1.12)
    const mix = (m: XYZ, o: XYZ, t: number): XYZ => [
      m[0] + (o[0] - m[0]) * t,
      m[1] + (o[1] - m[1]) * t,
      m[2] + (o[2] - m[2]) * t,
    ]
    for (let i = 0; i <= seams; i++) f.bar(mix(p, q, i / seams), mix(h, g, i / seams), 0.03, 0.05)
  }
  const [x0, x1] = [w + 1.6, e - 1.6]
  // Seams run straight up the long slopes, as in the photograph from the terrace.
  slope([x0, foot, b], [x1, foot, b], [x1, ridge, mid], [x0, ridge, mid], 27)
  slope([x1, foot, a], [x0, foot, a], [x0, ridge, mid], [x1, ridge, mid], 27)
  const hip = (x: number, out: number) => {
    const d = Math.sign(out - x)
    f.use('zinc', zinc)
    for (const z of [a, b]) {
      const c: XYZ[] = [
        [x, foot, z],
        [out, foot, z],
        [x, ridge, mid],
      ]
      if ((z === b) === d > 0) f.tri(c[0], c[1], c[2])
      else f.tri(c[1], c[0], c[2])
    }
    const q: XYZ[] = [
      [out, foot, b],
      [out, foot, a],
      [x, ridge, mid],
    ]
    if (d > 0) f.tri(q[0], q[1], q[2])
    else f.tri(q[1], q[0], q[2])
    f.use('zinc', zinc, 1.12)
    for (const z of [a, b]) f.bar([out, foot, z], [x, ridge, mid], 0.06, 0.06)
    for (const t of [0.25, 0.5, 0.75]) f.bar([out, foot, a + (b - a) * t], [x, ridge, mid], 0.03, 0.05)
  }
  hip(x0, w)
  hip(x1, e)
  // A low one of the same kind over the room of papers.
  {
    const p = show.papers
    const [y, peak] = [low + 0.05, low + 0.42]
    const m = (p.w + p.e) / 2
    f.use('zinc', zinc)
    for (const [l, r] of [
      [p.w - 0.08, m],
      [m, p.e + 0.08],
    ] as const) {
      const [a, b] = l === m ? [peak, y] : [y, peak]
      f.quad([l, a, p.s], [r, b, p.s], [r, b, p.n], [l, a, p.n])
      f.quad([l, a - 0.02, p.n], [r, b - 0.02, p.n], [r, b - 0.02, p.s], [l, a - 0.02, p.s])
    }
    for (const z of [p.n, p.s])
      f.slab(
        [
          [p.w - 0.08, low - 0.1],
          [p.e + 0.08, low - 0.1],
          [p.e + 0.08, y],
          [m, peak],
          [p.w - 0.08, y],
        ],
        z - 0.02,
        0.04,
        [],
        true,
      )
    for (const x of [p.w - 0.08, p.e + 0.08]) f.box(x, low - 0.1, (p.n + p.s) / 2, 0.04, 0.15, p.s - p.n)
  }
  // The underside of the whole roof. Without it the sun would shine straight through.
  f.use('zinc', zinc)
  const [rim, under] = [foot - 0.02, ridge - 0.04]
  f.quad([x0, under, mid], [x1, under, mid], [x1, rim, b], [x0, rim, b])
  f.quad([x1, under, mid], [x0, under, mid], [x0, rim, a], [x1, rim, a])
  for (const [x, out] of [
    [x0, w],
    [x1, e],
  ]) {
    const c: XYZ[] = [
      [x, rim, b],
      [out, rim, b],
      [out, rim, a],
      [x, rim, a],
    ]
    const p: XYZ = [x, under, mid]
    for (let i = 0; i < 3; i++) {
      if (out < x) f.tri(c[i], c[i + 1], p)
      else f.tri(c[i + 1], c[i], p)
    }
  }
  f.bar([x0, ridge + 0.02, mid], [x1, ridge + 0.02, mid], 0.12, 0.08)
  // The step under the zinc.
  f.use('zinc', 0xb4b0a6)
  for (const z of [a, b]) f.box((w + e) / 2, top - 0.1, z, e - w, 0.13, 0.04)
  for (const x of [w, e]) f.box(x, top - 0.1, mid, 0.04, 0.13, b - a)
  return f
}
function roofs(f: Form) {
  const top = high
  // The flat roof leaves the long hall open under its glass.
  const [w, e, a, b] = hallRoof
  const strip = (x0: number, x1: number, z0: number, z1: number): Spot[] => [
    [x0, z1],
    [x1, z1],
    [x1, z0],
    [x0, z0],
  ]
  lid(f, [[l, s], [w, s], [w, n], [l, n], ...apseLine], top - 0.1)
  lid(f, strip(w, e, n, a), top - 0.1)
  lid(f, strip(w, e, b, s), top - 0.1)
  lid(f, strip(e, r, n, s), top - 0.1)
  coping(
    f,
    [
      [l, apseLine[24][1]],
      [l, s],
      [r, s],
      [r, n],
      [l, n],
      [l, apseLine[0][1]],
    ],
    top,
  )
  coping(f, apseLine, top)
  // The showcase halls: a flat roof with a long glass slope on it.
  const south: Spot[] = [
    [cases.l, s + 0.05],
    [cases.l, cases.s],
    [cases.bend, cases.s],
    [cases.bend, cases.s2],
    [cases.r, cases.s2],
    [cases.r, s + 0.05],
  ]
  // Open over the room of papers, where a roof light stands.
  const p = show.papers
  lid(f, south, low - 0.1, [
    [p.w, p.n],
    [p.w, p.s],
    [p.e, p.s],
    [p.e, p.n],
  ])
  coping(f, [...south.slice(0, 2), [way.l, cases.s]], low)
  coping(f, [[way.r, cases.s], ...south.slice(2)], low)
  const [g0, g1, back, near] = [3, 11, s + 0.2, 10.4]
  f.use('zinc', zinc)
  f.quad([g0, low + 0.12, near], [g1, low + 0.12, near], [g1, low + 0.62, back], [g0, low + 0.62, back])
  f.quad([g0, low - 0.1, near], [g1, low - 0.1, near], [g1, low + 0.12, near], [g0, low + 0.12, near])
  for (let i = 0; i <= 12; i++) {
    const x = g0 + ((g1 - g0) * i) / 12
    f.bar([x, low + 0.13, near], [x, low + 0.63, back], 0.04, 0.05)
  }
  f.use('plaster', white)
  for (const x of [g0 - 0.02, g1 + 0.02])
    f.at(x, 0, 0, 90, () =>
      f.slab(
        [
          [back, low - 0.1],
          [near, low - 0.1],
          [near, low + 0.16],
          [back, low + 0.68],
        ],
        -0.02,
        0.04,
        [],
        true,
      ),
    )
  for (const [x, z, long] of [
    [g1 + 0.25, 8.3, 4],
    [14.6, 7.5, 2.6],
  ])
    f.box(x, low - 0.1, z, 0.32, 0.6, long, 0.01)

  // The covered way, then the rooms by the river under one flat roof.
  const cover: Spot[] = [
    [way.l, cases.s],
    [way.r, cases.s],
    [way.r, river.n],
    [way.l, river.n],
  ]
  lid(f, cover, low - 0.1)
  coping(
    f,
    [
      [way.l, cases.s],
      [way.l, river.n],
      [river.l, river.n],
    ],
    low,
  )
  coping(
    f,
    [
      [way.r, river.n],
      [way.r, cases.s],
    ],
    low,
  )
  const rooms: Spot[] = [[river.l, river.n], ...riverLine, ...riverSouth.slice(0, -1)]
  lid(f, rooms, low - 0.1)
  coping(f, riverLine, low)
  coping(f, riverSouth.slice(0, -1), low)
  // Skylights: a low one over the corridor and the lantern of Hanak's room.
  f.use('plaster', white)
  f.box(24.4, low - 0.1, 28.6, 0.2, 0.35, 4.6, 0.01)
  gardenLantern(f)
}

// A window as a box that stands out of the wall: a flat frame, casements and small panes.
function casement(
  f: Form,
  w: number,
  b: number,
  t: number,
  across: number,
  up: number,
  posts: readonly number[] = [],
) {
  const out = 0.2
  f.use('wood', white)
  const e = 0.075
  for (const x of [-e / 2, w + e / 2]) f.box(x, b - e, out / 2 - 0.1, e, t - b + 2 * e, out + 0.2, 0.008)
  f.box(w / 2, t, out / 2 - 0.1, w + 2 * e, e, out + 0.2, 0.008)
  f.box(w / 2, b - e - 0.02, out / 2 - 0.08, w + 2 * e + 0.03, e + 0.02, out + 0.26, 0.01)
  const z = -0.02
  f.use('pane', 0xdfe6e2)
  f.quad([0, b, z], [w, b, z], [w, t, z], [0, t, z])
  f.use('wood', white)
  const rails = [0, ...posts, w]
  for (const x of posts) f.box(x, b, z + 0.02, 0.085, t - b, 0.11, 0.006)
  for (let i = 1; i < rails.length; i++) {
    const [x0, x1] = [rails[i - 1], rails[i]]
    for (const x of [x0 + 0.045, x1 - 0.045]) f.box(x, b, z + 0.01, 0.05, t - b, 0.06, 0.005)
    for (const y of [b, t - 0.06]) f.box((x0 + x1) / 2, y, z + 0.01, x1 - x0, 0.06, 0.06, 0.005)
    for (let k = 1; k < across; k++) {
      // The two leaves of a casement meet in a wider post.
      const wide = across === 4 && k === 2 ? 0.07 : 0.026
      f.box(x0 + ((x1 - x0) * k) / across, b, z + 0.01, wide, t - b, 0.045, 0.004)
    }
    for (let k = 1; k < up; k++)
      f.box((x0 + x1) / 2, b + ((t - b) * k) / up - 0.013, z + 0.01, x1 - x0, 0.026, 0.045, 0.004)
  }
}
// Until the rooms are built a dim wall closes the view behind each window.
function dim(f: Form, w: number, b: number, t: number, deep = 1.4) {
  f.use('plaster', 0x4a423b)
  f.quad(
    [-0.6, b - 0.4, -deep],
    [w + 0.6, b - 0.4, -deep],
    [w + 0.6, t + 0.3, -deep],
    [-0.6, t + 0.3, -deep],
  )
  f.use('plaster', 0x5b5148)
  f.quad(
    [-0.6, b - 0.3, 0 - thick],
    [w + 0.6, b - 0.3, -thick],
    [w + 0.6, b - 0.3, -deep],
    [-0.6, b - 0.3, -deep],
  )
}
function windows(f: Form) {
  // The glass wall of the showcase hall, four bays of two panes and three rows.
  f.at(showcase.a, 0, cases.s, 0, () => {
    const w = showcase.b - showcase.a
    casement(
      f,
      w,
      showcase.sill,
      showcase.top,
      2,
      3,
      showcase.posts.map((x) => x - showcase.a),
    )
  })
  // East side: the tall window of the reception room, then the one behind it.
  f.at(r, 0, s, -90, () =>
    f.at(eastWindow.a, 0, 0, 0, () => {
      const w = eastWindow.b - eastWindow.a
      casement(f, w, eastWindow.from, eastWindow.to, 4, 6)
    }),
  )
  f.at(cases.r, 0, cases.s2, -90, () =>
    f.at(cases.s2 - 7.8, 0, 0, 0, () => {
      casement(f, 1, sideWindow.from, sideWindow.to, 2, 5)
      dim(f, 1, sideWindow.from, sideWindow.to)
    }),
  )
  for (const h of backWindows)
    f.at(cases.bend + h.a, 0, cases.s2, 0, () => {
      casement(f, h.b - h.a, h.from, h.to, 2, 5)
      dim(f, h.b - h.a, h.from, h.to)
    })
  // The west door of the showcase hall, shut.
  f.at(cases.l, 0, s, 90, () =>
    f.at(1.05, 0, 0, 0, () => {
      f.use('wood', white)
      casementDoor(f, 1, 0.12, 3.1, false)
    }),
  )
  // The garden room looks at the figure in the tub (photograph 00159515 of the ministry).
  f.at(way.r, 0, courtWindow.s, -90, () => {
    const { from, to } = courtWindow
    const w = courtWindow.s - courtWindow.n
    casement(f, w, from, to, 3, 4, [])
    dim(f, w, from, to, 1.4)
  })
  // The gallery behind the south terrace: low glass between thin posts.
  f.at(riverSouth[0][0], 0, riverSouth[0][1], 0, () =>
    f.at(0.9, 0, 0, 0, () => {
      casement(f, 10.1, floor + 0.4, 3.2, 2, 3, [1.68, 3.37, 5.05, 6.73, 8.42])
      dim(f, 10.1, floor + 0.4, 3.2, 1.6)
    }),
  )
  // The tall opening at the end of the corridor, and the three round windows beside it.
  f.at(25.5, 0, 34.95, -90, () => {
    f.at(2.1, 0, 0, 0, () => casementDoor(f, 1.1, floor, 3))
    for (const x of [4.6, 6.1, 7.6]) bullseye(f, x, 2.25)
  })
}
function casementDoor(f: Form, w: number, b: number, t: number, blind = true) {
  f.use('wood', white)
  for (const x of [0.04, w - 0.04]) f.box(x, b, -0.05, 0.08, t - b, 0.2, 0.006)
  f.box(w / 2, t - 0.08, -0.05, w, 0.08, 0.2, 0.006)
  f.use('pane', 0xdfe6e2)
  f.quad([0, b, -0.1], [w, b, -0.1], [w, t, -0.1], [0, t, -0.1])
  f.use('wood', white)
  f.box(w / 2, b, -0.09, w, 0.22, 0.05, 0.006)
  for (let k = 1; k < 4; k++)
    f.box(w / 2, b + 0.2 + ((t - b - 0.25) * k) / 4, -0.09, w, 0.03, 0.05, 0.004)
  f.box(w / 2, b, -0.09, 0.09, t - b, 0.05, 0.005)
  if (blind) dim(f, w, b, t, 1.2)
}
function bullseye(f: Form, x: number, y: number) {
  const ring = (r: number, z: number) =>
    Array.from({ length: 33 }, (_, i): XYZ => [
      x + r * Math.cos((i * Math.PI) / 16),
      y + r * Math.sin((i * Math.PI) / 16),
      z,
    ])
  f.use('plaster', white)
  f.tube(ring(0.4, 0.07), 0.055, 8)
  f.use('glass', 0x262b2a)
  const edge = ring(0.38, 0.072)
  for (let i = 1; i < edge.length; i++) f.tri([x, y, 0.072], edge[i - 1], edge[i])
}
// The door AUSTRIA under its flat roof on two fluted posts, seen in one photograph (Lobmeyr).
function entrance(f: Form) {
  const { out, posts, rise } = portico
  // Every step has a moulded nose of three fillets like the walls.
  porticoSteps.forEach((q, k) => {
    const top = (k + 1) * rise
    const back = k < 2 ? porticoSteps[k + 1].out - 0.4 : -0.02
    const [z0, z1] = [-q.out, -Math.max(0, back)]
    f.use('stone', stone, f.vary(0.04))
    f.box(
      (q.l + q.r) / 2,
      k < 2 ? 0 : top - rise,
      (z0 + z1) / 2,
      q.r - q.l - 0.08,
      rise - 0.05 + (k < 2 ? k * rise : 0),
      z1 - z0 - 0.08,
    )
    f.box((q.l + q.r) / 2, top - 0.055, (z0 + z1) / 2, q.r - q.l, 0.055, z1 - z0, 0.012)
    f.box((q.l + q.r) / 2, top - 0.085, (z0 + z1) / 2, q.r - q.l - 0.04, 0.025, z1 - z0 - 0.04, 0.006)
  })
  // Plastered cheeks under the landing.
  const { l: a, r: b } = porticoSteps[4]
  plaster(f)
  f.box((a + b) / 2, 0, -1.1, b - a - 0.12, 0.6, 2.1)
  // The roof is a slab with the cornice of the low blocks run round it.
  const [w, e] = [portico.l, portico.r]
  const line: Spot[] = [
    [e, -0.02],
    [e, -out],
    [w, -out],
    [w, -0.02],
  ]
  sweep(f, line, { top: low, from: 3.62 })
  f.use('plaster', white)
  f.quad([w, 3.625, -out], [e, 3.625, -out], [e, 3.625, 0], [w, 3.625, 0])
  lid(f, line, low - 0.02)
  coping(f, line, low)
  for (const x of posts) post(f, x, -3.4, 2 * rise, 3.625)
  for (const [x, z] of [[(w + e) / 2, -1.9]]) bowlLamp(f, x, 3.62, z)
  // A dark door of four narrow leaves, with the word above it. It stands open, folded back in pairs
  // against the jambs, which are as deep as one leaf is wide.
  const mid = (front.l + front.r) / 2
  const [leaf, tall] = [(front.r - front.l) / 4 - 0.02, front.top - front.sill - 0.02]
  for (const k of [-1, 1])
    for (const [i, turn] of [
      [0, 1.5],
      [1, -1.5],
    ] as const)
      f.at(
        mid + k * ((front.r - front.l) / 2 - 0.028 - i * 0.046),
        front.sill + 0.01,
        0.17,
        90 + turn,
        () => {
          f.use('wood', 0x3a2c23)
          f.box(0, 0, 0, leaf, tall, 0.038, 0.004)
          if (!i) return
          f.use('metal', 0xa68850)
          f.box(-leaf / 2 + 0.05, 1, k > 0 ? 0.024 : -0.024, 0.035, 0.2, 0.012, 0.003)
        },
      )
  f.at(mid, 0, 0, 180, () => {
    f.use('plaster', rose, 1.04)
    letters(f, 'AUSTRIA', 0, front.top + 0.07, 0.075, 1.32, 0.19, 0.035, 0.05)
  })
  // Handrails down both sides, level at the head and curled at the foot.
  f.use('metal', iron)
  const lift = 0.86
  for (const x of [a + 0.08, b - 0.08]) {
    const land = 5 * rise
    const line: XYZ[] = [
      [x, land + lift, -0.06],
      [x, land + lift, -1.95],
      [x, land + lift - 0.05, -2.2],
      [x, 3 * rise + lift - 0.1, -2.9],
      [x, 3 * rise + lift - 0.13, -3.05],
    ]
    f.tube(line, 0.022, 8)
    for (const [z, y] of [
      [-0.5, land],
      [-1.2, land],
      [-1.85, land],
      [-2.3, 4 * rise],
      [-2.62, 3 * rise],
      [-2.95, 2 * rise],
    ])
      f.bar(
        [x, y, z],
        [x, lift + (z > -2 ? land : land + ((3 * rise - land) * (-z - 2)) / 0.95), z],
        0.022,
      )
  }
}
// A square fluted post with a head of upright leaves.
function post(f: Form, x: number, z: number, foot: number, head: number) {
  const half = 0.15
  f.use('plaster', white)
  const cap = head - 0.34
  // Three hollows on every side, cut into the outline.
  const outline: Spot[] = []
  const flutes = 4
  for (let side = 0; side < 4; side++) {
    const [c, q] = [Math.cos((side * Math.PI) / 2), Math.sin((side * Math.PI) / 2)]
    for (let i = 0; i < flutes * 8; i++) {
      const u = i / 8
      const t = u % 1
      const d = half - (u > 0.12 && u < flutes - 0.12 ? 0.016 * Math.sin(Math.PI * t) : 0)
      const v = -half + (2 * half * u) / flutes
      outline.push([c * v - q * -d, q * v + c * -d])
    }
  }
  for (let i = 0; i < outline.length; i++) {
    const [p, q] = [outline[i], outline[(i + 1) % outline.length]]
    f.quad(
      [x + q[0], foot + 0.12, z + q[1]],
      [x + p[0], foot + 0.12, z + p[1]],
      [x + p[0], cap, z + p[1]],
      [x + q[0], cap, z + q[1]],
    )
  }
  f.box(x, foot, z, 2 * half + 0.01, 0.12, 2 * half + 0.01, 0.006)
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 28; i++) {
      const a = ((i + (row % 2) / 2) / 28) * 2 * Math.PI
      const k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))
      const d = (half + 0.004 + row * 0.022) * Math.min(k, 1.3)
      const [y, h] = [cap + row * 0.1, 0.15]
      const at = (e: number, u: number, o: number): XYZ => [
        x + Math.sin(a + e) * (d + o),
        y + u,
        z + Math.cos(a + e) * (d + o),
      ]
      f.tri(at(-0.1, 0, 0), at(0.1, 0, 0), at(0, h * 0.6, 0.03))
      f.tri(at(-0.1, 0, 0), at(0, h * 0.6, 0.03), at(0, h, 0.045))
      f.tri(at(0.1, 0, 0), at(0, h, 0.045), at(0, h * 0.6, 0.03))
    }
  f.box(x, cap, z, 2 * half, head - cap, 2 * half)
  f.box(x, head - 0.03, z, 2 * half + 0.16, 0.03, 2 * half + 0.16, 0.006)
}

// Between the blocks one walks through a roofed way, open to both sides on two pairs of
// pillars that are slices of the wall (KI 10147-150 and plate II-69).
function coveredWay(f: Form) {
  const [x0, x1] = [way.l, way.r]
  // Floor and the two steps along each side.
  f.use('stone', stone)
  f.box(
    (steps.l + steps.r) / 2,
    0,
    (steps.n + steps.s) / 2,
    steps.r - steps.l,
    step,
    steps.s - steps.n,
    0.012,
  )
  f.box(
    (steps.l + steps.r) / 2,
    step,
    (steps.n + steps.s) / 2,
    steps.r - steps.l - 2 * steps.tread,
    step,
    steps.s - steps.n,
    0.012,
  )
  f.use('stone', stone, 0.96)
  f.box((x0 + x1) / 2, 0, (cases.s + way.wall) / 2, x1 - x0 - 0.5, deck, way.wall - cases.s, 0)
  f.box((x0 + x1) / 2, 0, (way.gate + river.n) / 2, x1 - x0 - 0.5, deck, river.n - way.gate, 0)
  // Cornice over the gap, on both sides, with a flat soffit.
  plaster(f)
  const join = 0.006 // laps over the walls, or a bright line shows
  sweep(
    f,
    [
      [x0, way.wall - join],
      [x0, way.gate + join],
    ],
    { top: low, from: 3.56 },
  )
  sweep(
    f,
    [
      [x1, way.gate + join],
      [x1, way.wall - join],
    ],
    { top: low, from: 3.56 },
  )
  f.use('plaster', white)
  // It meets the swelling cornice, or the sky would show between them.
  const lap = 0.06
  f.quad(
    [x0 - lap, 3.56, cases.s],
    [x1 + lap, 3.56, cases.s],
    [x1 + lap, 3.56, river.n],
    [x0 - lap, 3.56, river.n],
  )
  // Pillars.
  const d = way.post
  for (const z of way.posts)
    for (const side of [0, 1]) {
      const at: Spot[] = side
        ? [
            [x1, z + d / 2],
            [x1, z - d / 2],
          ]
        : [
            [x0, z - d / 2],
            [x0, z + d / 2],
          ]
      plaster(f)
      sweep(f, at, { top: low, from: deck, to: 3.56, ends: [0.24, 0.24] })
      const xi = side ? x1 - 0.24 : x0 + 0.24
      const e = d / 2
      if (side) f.quad([xi, deck, z - e], [xi, deck, z + e], [xi, 3.56, z + e], [xi, 3.56, z - e])
      else f.quad([xi, deck, z + e], [xi, deck, z - e], [xi, 3.56, z - e], [xi, 3.56, z + e])
    }
  // Plain inner faces of the walls at both ends.
  f.use('plaster', white)
  for (const [a, b] of [
    [cases.s, way.wall],
    [way.gate, river.n],
  ]) {
    f.quad([x0 + 0.28, deck, b], [x0 + 0.28, deck, a], [x0 + 0.28, 3.56, a], [x0 + 0.28, 3.56, b])
    f.quad([x1 - 0.28, deck, a], [x1 - 0.28, deck, b], [x1 - 0.28, 3.56, b], [x1 - 0.28, 3.56, a])
  }
  garland(f)
  for (const z of [15.7, 17.4, 19.05]) bowlLamp(f, (x0 + x1) / 2, 3.56, z)
  // The north end is open to the show halls. Two more steps lead up to the river rooms, behind a
  // grille of scrolls.
  f.use('stone', stone)
  f.box((x0 + x1) / 2, deck, way.gate + 0.05, x1 - x0 - 0.6, 0.16, 0.4, 0.012)
  f.box((x0 + x1) / 2, deck, way.gate + 0.5, x1 - x0 - 0.6, 0.33, 0.6, 0.012)
  f.at((x0 + x1) / 2, 0, way.gate + 0.5, 180, () => grille(f, x1 - x0 - 0.56, deck + 0.32, 3.3))
  // Pedestals with bowls of evergreens at the north end.
  for (const [a, b] of plinths) {
    f.use('stone', 0x9d968a)
    f.box((a + b) / 2, 0, 14.66, b - a, 0.54, 0.98, 0.01)
  }
}
// The strip of carved leaves under the ceiling of the covered way.
// The lantern over the garden room: upright reeds under a thin zinc edge. The roof does not show from
// the court, so it is a low one.
function gardenLantern(f: Form) {
  const { l, r, n, s, top, reed } = lantern
  const foot = low - 0.12
  f.use('gypsum', pale)
  const side = (a: Spot, b: Spot) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const count = Math.round(long / reed)
    const u: Spot = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    const out: Spot = [-u[1], u[0]]
    const cuts = 6
    const at = (t: number, y: number): XYZ => {
      const e = (long / count) * t
      const d = 0.06 * Math.sin(Math.PI * (t % 1))
      return [a[0] + u[0] * e + out[0] * d, y, a[1] + u[1] * e + out[1] * d]
    }
    const face = (t: number, end: boolean) => {
      const lean = ((0.06 * Math.PI) / reed) * Math.cos(Math.PI * (end ? 1 : t % 1))
      return new T.Vector3(out[0] - u[0] * lean, 0, out[1] - u[1] * lean).normalize()
    }
    const c = new T.Color(pale)
    // The furrow between two reeds is dusky.
    const tint = (t: number): XYZ => {
      const k = 0.55 + 0.45 * Math.sin(Math.PI * (t % 1)) ** 0.6
      return [c.r * k, c.g * k * (0.94 + 0.06 * k), c.b * k * (0.88 + 0.12 * k)]
    }
    for (let i = 0; i < count; i++)
      for (let k = 0; k < cuts; k++) {
        const [t0, t1] = [i + k / cuts, i + (k + 1) / cuts]
        const [p, q, v, w] = [at(t0, foot), at(t1, foot), at(t1, top), at(t0, top)]
        const [np, nq] = [face(t0, false), face(t1, k === cuts - 1)]
        f.tri(p, q, v, [np, nq, nq], undefined, [tint(t0), tint(t1), tint(t1)])
        f.tri(p, v, w, [np, nq, np], undefined, [tint(t0), tint(t1), tint(t0)])
      }
  }
  side([l, n], [l, s])
  side([l, s], [r, s])
  side([r, s], [r, n])
  side([r, n], [l, n])
  f.use('zinc', zinc)
  f.box((l + r) / 2, top, (n + s) / 2, r - l + 0.2, 0.05, s - n + 0.2)
  const c: XYZ[] = [
    [l, top + 0.05, n],
    [r, top + 0.05, n],
    [r, top + 0.05, s],
    [l, top + 0.05, s],
  ]
  for (let i = 0; i < 4; i++) f.tri(c[(i + 1) % 4], c[i], [(l + r) / 2, top + 0.4, (n + s) / 2])
}
function garland(f: Form) {
  const y = 3.45
  const strip = (from: XYZ, to: XYZ, out: XYZ) => {
    const long = Math.hypot(to[0] - from[0], to[2] - from[2])
    const u: XYZ = [(to[0] - from[0]) / long, 0, (to[2] - from[2]) / long]
    const count = Math.round(long / 0.07)
    f.use('plaster', white)
    f.box(
      (from[0] + to[0]) / 2 - out[0] * 0.03,
      y - 0.02,
      (from[2] + to[2]) / 2 - out[2] * 0.03,
      Math.abs(to[0] - from[0]) + 0.05,
      0.13,
      Math.abs(to[2] - from[2]) + 0.05,
    )
    for (let i = 0; i < count; i++) {
      const s = (i + 0.5) * (long / count)
      const c: XYZ = [from[0] + u[0] * s + out[0] * 0.01, y + 0.045, from[2] + u[2] * s + out[2] * 0.01]
      // Pairs of pointed leaves that lean along the strip.
      for (const k of [-1, 1]) {
        const p = (along: number, up: number, o: number): XYZ => [
          c[0] + u[0] * along + out[0] * o,
          c[1] + up * k,
          c[2] + u[2] * along + out[2] * o,
        ]
        const [a, b, tip, spine] = [
          p(-0.03, 0.004, 0),
          p(0.02, 0.012, 0),
          p(0.075, 0.056, 0.012),
          p(0.022, 0.03, 0.03),
        ]
        const face = (q: XYZ, w: XYZ, e: XYZ) => {
          const n = new T.Vector3().crossVectors(
            new T.Vector3(w[0] - q[0], w[1] - q[1], w[2] - q[2]),
            new T.Vector3(e[0] - q[0], e[1] - q[1], e[2] - q[2]),
          )
          if (n.x * out[0] + n.z * out[2] > 0) f.tri(q, w, e)
          else f.tri(q, e, w)
        }
        face(a, b, spine)
        face(b, tip, spine)
        face(tip, p(0, 0.05, 0), spine)
        face(p(0, 0.05, 0), a, spine)
      }
    }
  }
  const [x0, x1] = [way.l + 0.3, way.r - 0.3]
  const [z0, z1] = [cases.s + 0.62, way.gate + 0.42]
  strip([x0, 0, z0], [x0, 0, z1], [1, 0, 0])
  strip([x1, 0, z1], [x1, 0, z0], [-1, 0, 0])
  strip([x1, 0, z1], [x0, 0, z1], [0, 0, -1])
  strip([x0, 0, z0], [x1, 0, z0], [0, 0, 1])
}
// The iron grille before the river rooms: slanting bars crossed in lozenges, with small scrolls.
function grille(f: Form, w: number, b: number, t: number) {
  f.use('plaster', 0x4b423b)
  f.quad([-w / 2, b, -0.35], [w / 2, b, -0.35], [w / 2, t, -0.35], [-w / 2, t, -0.35])
  f.use('metal', 0x262322)
  for (const x of [-w / 2, 0, w / 2]) f.box(x, b, 0, 0.05, t - b, 0.04, 0.004)
  const rows = 6
  for (let i = 0; i <= rows; i++) f.box(0, b + ((t - b - 0.04) * i) / rows, 0, w, 0.032, 0.03, 0.004)
  const scroll = (x: number, y: number, r: number, turn: number, way: number) => {
    const line: XYZ[] = []
    for (let i = 0; i <= 14; i++) {
      const a = turn + way * i * 0.42
      const q = r * (1 - i / 19)
      line.push([x + q * Math.cos(a), y + q * Math.sin(a), 0.012])
    }
    f.tube(line, 0.007, 5)
  }
  for (let half = 0; half < 2; half++) {
    const l = half ? 0 : -w / 2
    for (let i = 0; i < rows; i++) {
      const y0 = b + ((t - b) * i) / rows
      const y1 = b + ((t - b) * (i + 1)) / rows
      const [p, q] = [l + 0.03, l + w / 2 - 0.03]
      const m = (p + q) / 2
      if (i % 2) {
        f.bar([p, y0, 0], [m, y1, 0], 0.024, 0.02)
        f.bar([m, y1, 0], [q, y0, 0], 0.024, 0.02)
      } else {
        f.bar([m, y0, 0], [p, y1, 0], 0.024, 0.02)
        f.bar([m, y0, 0], [q, y1, 0], 0.024, 0.02)
      }
      for (const [x, k] of [
        [p + 0.09, 1],
        [q - 0.09, -1],
        [m, i % 2 ? 1 : -1],
      ]) {
        scroll(x, (y0 + y1) / 2, 0.075, k > 0 ? 0 : Math.PI, k)
        if (f.random() > 0.35) scroll(x + 0.1 * k, y0 + 0.1, 0.05, k > 0 ? 2 : 1, -k)
      }
    }
  }
}

// The side towards the court, from photograph 00159516 of the ministry: a tall moulded frame
// round the shutters of the organ, which stand upright between fluted boards, and a niche below.
function organFront(f: Form, a: Spot, b: Spot) {
  const l = b[0] - a[0]
  const [foot, sill, head] = [2.62, 2.86, 6.25]
  f.at(b[0], 0, a[1], 180, () => {
    const [p, q] = [0.36, l - 0.36]
    const deep = 0.26
    const quad = (x0: number, x1: number, y0: number, y1: number, z = 0) =>
      f.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z])
    f.use('plaster', pale)
    quad(0, p, floor, towerTop)
    quad(q, l, floor, towerTop)
    quad(p, q, head, towerTop)
    quad(p, q, foot, sill)
    for (const [y0, y1, back] of [
      [floor, foot, 0.2],
      [sill, head, deep],
    ] as const) {
      f.use('plaster', pale, 0.95)
      f.quad([p, y0, 0], [p, y0, -back], [p, y1, -back], [p, y1, 0])
      f.quad([q, y0, -back], [q, y0, 0], [q, y1, 0], [q, y1, -back])
      f.quad([p, y1, -back], [q, y1, -back], [q, y1, 0], [p, y1, 0])
      f.quad([p, y0, 0], [q, y0, 0], [q, y0, -back], [p, y0, -back])
      f.use('plaster', y0 === floor ? 0xb9ab98 : 0x2b2723)
      quad(p, q, y0, y1, -back)
      // Three fillets round each opening, like those of the walls.
      f.use('plaster', white)
      for (let k = 0; k < 3; k++) {
        const e = 0.04 + k * 0.075
        const z = 0.028 - k * 0.006
        for (const x of [p - e, q + e])
          f.box(
            x,
            y0 === floor ? floor : y0 - e,
            z / 2,
            0.05,
            y1 - y0 + (y0 === floor ? e : 2 * e),
            z,
            0.004,
          )
        f.box((p + q) / 2, y1 + e - 0.025, z / 2, q - p + 2 * e, 0.05, z, 0.004)
        if (y0 !== floor && k < 2)
          f.box((p + q) / 2, y0 - e - 0.025, z / 2, q - p + 2 * e, 0.05, z, 0.004)
      }
    }
    // Shutters at the sides and in the middle, two fluted boards between them.
    const span = q - p
    const strip = 0.3
    const slats = (x0: number, x1: number, y0: number, y1: number, pitch: number) => {
      for (let y = y0; y < y1 - 0.02; y += pitch) {
        f.use('wood', 0xd8d0c0, f.vary(0.05))
        f.quad(
          [x0, y, -0.11],
          [x1, y, -0.11],
          [x1, y + pitch * 0.72, -0.2],
          [x0, y + pitch * 0.72, -0.2],
        )
        f.box((x0 + x1) / 2, y - 0.012, -0.11, x1 - x0, 0.022, 0.03)
      }
    }
    for (const x0 of [p, q - strip]) {
      slats(x0, x0 + strip, 4.95, head, 0.145)
      f.use('wood', 0xcfc6b5)
      f.box(x0 + strip / 2, sill, -0.12, strip - 0.02, 4.93 - sill, 0.03, 0.004)
    }
    const middle = (p + q) / 2
    slats(middle - 0.09, middle + 0.09, sill, head, 0.1)
    f.use('wood', white)
    for (const s of [-1, 1]) {
      const [x0, x1] = [middle + s * 0.09, middle + s * (span / 2 - strip)]
      const [left, wide] = [Math.min(x0, x1), Math.abs(x1 - x0)]
      f.box(left + wide / 2, sill, -0.13, wide, head - sill, 0.05)
      for (let k = 0; k < 5; k++)
        f.tube(
          [
            [left + (wide * (k + 0.5)) / 5, sill, -0.1],
            [left + (wide * (k + 0.5)) / 5, head, -0.1],
          ],
          wide / 10.5,
          8,
        )
    }
    // Flutes on the piers beside the frame, up to its head.
    f.use('plaster', pale, 1.02)
    for (const x of [0.03, 0.1, l - 0.1, l - 0.03])
      f.box(x, sill, 0.008, 0.035, head - sill, 0.016, 0.003)
    // The low platform for flower pots.
    f.use('stone', 0xd6cdbd)
    f.box(l / 2, floor, 0.42, organStep.r - organStep.l, organStep.h, 0.84, 0.012)
  })
}
// Fine raised lines divide the shaft in tall panels, as in the photograph of the glass house.
function panels(f: Form, a: Spot, b: Spot, rows: [number, number][]) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  f.at(b[0], 0, b[1], (Math.atan2(a[1] - b[1], a[0] - b[0]) * 180) / Math.PI, () => {
    f.use('plaster', pale, 1.03)
    const e = Math.min(0.55, l * 0.14)
    for (const [y0, y1] of rows) {
      for (const x of [e, l - e]) f.box(x, y0, 0.006, 0.03, y1 - y0, 0.012)
      for (const y of [y0, y1]) f.box(l / 2, y, 0.006, l - 2 * e + 0.03, 0.03, 0.012)
    }
  })
}
// The tower of the organ and place of music, plain and white, with a needle on every corner
// (A-144_0025 and the model of 1925). Its foot opens to the terrace between short piers.
function organTower(f: Form) {
  const top = towerTop
  const head = 2.75
  const open = new Set([6, 7])
  const centre = new T.Vector2(4.8, 26.5)
  const base = floor
  for (let i = 0; i < tower.length; i++) {
    const [a, b] = [tower[i], tower[(i + 1) % tower.length]]
    // The corners run clockwise from above, so the wall is seen from the other end.
    f.use('plaster', pale)
    if (i === 2) {
      organFront(f, a, b)
      continue
    }
    const wall = (p: Spot, q: Spot, y0: number, y1: number) =>
      f.quad([q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]])
    if (!open.has(i)) {
      wall(a, b, base, top)
      if (i > 7)
        panels(f, a, b, [
          [2.75, 5.6],
          [5.95, top - 0.7],
        ])
      continue
    }
    wall(a, b, head, top)
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const at = (s: number): Spot => [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l]
    const pier = 0.24
    wall(a, at(pier), base, head)
    wall(at(l - pier), b, base, head)
    const turn = (Math.atan2(a[1] - b[1], a[0] - b[0]) * 180) / Math.PI
    f.at(b[0], 0, b[1], turn, () => {
      const [p, q] = [pier, l - pier]
      f.use('plaster', pale, 0.95)
      f.quad([p, base, 0], [p, base, -0.3], [p, head, -0.3], [p, head, 0])
      f.quad([q, base, -0.3], [q, base, 0], [q, head, 0], [q, head, -0.3])
      f.quad([p, head, -0.3], [q, head, -0.3], [q, head, 0], [p, head, 0])
      f.use('pane', 0xdfe6e2)
      f.quad([p, base, -0.22], [q, base, -0.22], [q, head, -0.22], [p, head, -0.22])
      f.use('wood', white)
      const n = q - p > 3 ? 4 : 2
      for (let k = 0; k <= n; k++)
        f.box(p + ((q - p) * k) / n, base, -0.2, 0.06, head - base, 0.07, 0.006)
      for (const y of [base, base + 0.85, head - 0.07])
        f.box((p + q) / 2, y, -0.2, q - p, 0.07, 0.07, 0.006)
      f.use('plaster', 0x57493f)
      f.quad([p, base, -0.9], [q, base, -0.9], [q, head, -0.9], [p, head, -0.9])
    })
    if (l > 3)
      panels(f, a, b, [
        [head + 0.5, head + 3.4],
        [head + 3.75, top - 0.7],
      ])
  }
  // The low porch at its west corner: double glass doors to the west, under three small steps
  // of roof, as in the photograph of the glass house.
  const p = towerPorch
  f.use('plaster', pale)
  f.box((p.l + p.r) / 2, base, (p.n + p.s) / 2 - 0.05, p.r - p.l, p.top - base, p.s - p.n - 0.1, 0.01)
  for (let k = 0; k < 3; k++)
    f.box(
      (p.l + p.r) / 2 + 0.14 * k,
      p.top + 0.09 * k,
      (p.n + p.s) / 2 - 0.12 * k,
      p.r - p.l - 0.1 * k,
      0.09,
      p.s - p.n - 0.2 * k,
      0.01,
    )
  f.at(p.l, 0, p.n + 0.1, 90, () => {
    const w = p.s - p.n - 0.2
    f.use('wood', white)
    for (const x of [0, w]) f.box(x, base, 0, 0.12, p.top - base - 0.1, 0.12, 0.008)
    f.box(w / 2, p.top - 0.22, 0, w + 0.12, 0.12, 0.12, 0.008)
    f.use('glass', 0x2f3735)
    f.box(w / 2, base, -0.02, w - 0.1, p.top - base - 0.2, 0.02)
    f.use('wood', 0x4a4038)
    for (const x of [0.1, w / 2 - 0.05, w / 2 + 0.05, w - 0.1])
      f.box(x, base, 0.01, 0.075, p.top - base - 0.22, 0.05, 0.006)
    for (const y of [base, p.top - 0.3]) f.box(w / 2, y, 0.01, w - 0.1, 0.1, 0.05, 0.006)
    f.use('metal', 0xa68850)
    for (const x of [w / 2 - 0.09, w / 2 + 0.09])
      f.tube(
        [
          [x, base + 1, 0.04],
          [x + 0.03, base + 1.06, 0.08],
          [x, base + 1.12, 0.04],
        ],
        0.01,
        6,
      )
  })
  // A shallow roof inside the rim.
  const peak: XYZ = [centre.x, top + 0.35, centre.y]
  const ring = tower.map(([x, z]): Spot => [
    centre.x + (x - centre.x) * 0.95,
    centre.y + (z - centre.y) * 0.95,
  ])
  tower.forEach(([x, z], i) => {
    const k = (i + 1) % tower.length
    f.use('plaster', pale, 0.97)
    f.quad(
      [tower[k][0], top, tower[k][1]],
      [x, top, z],
      [ring[i][0], top, ring[i][1]],
      [ring[k][0], top, ring[k][1]],
    )
    f.quad(
      [ring[i][0], top - 0.35, ring[i][1]],
      [ring[k][0], top - 0.35, ring[k][1]],
      [ring[k][0], top, ring[k][1]],
      [ring[i][0], top, ring[i][1]],
    )
    f.use('zinc', lead)
    f.tri([ring[k][0], top - 0.3, ring[k][1]], [ring[i][0], top - 0.3, ring[i][1]], peak)
  })
  f.use('plaster', white)
  for (const i of [0, 2, 3, 5, 6, 7, 8, 9]) {
    const [x, z] = [
      centre.x + (tower[i][0] - centre.x) * 0.94,
      centre.y + (tower[i][1] - centre.y) * 0.94,
    ]
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2
      const p = (e: number, r: number, y: number): XYZ => [x + r * Math.cos(e), y, z + r * Math.sin(e)]
      f.quad(
        p(a + Math.PI / 2, 0.12, top - 0.1),
        p(a, 0.12, top - 0.1),
        p(a, 0.05, top + 1.45),
        p(a + Math.PI / 2, 0.05, top + 1.45),
      )
    }
    f.box(x, top + 1.45, z, 0.07, 0.03, 0.07)
  }
}

// The terrace over the river path: a thick slab on square posts, with a plain parapet outside.
export const piles = { x: [-2.95, 1.75, 6.45, 11.2, 15.95, 20.7, 25.2], z: [27.9, 33.95, 39.95] }
function platform(f: Form) {
  const { l, r, n, s, wall } = terrace
  // Its outer edge, from the north-east corner round the bow by the river to the pillar.
  const bow: Spot[] = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8) * (Math.PI / 2)
    return [r - 1 + Math.cos(a), s - 1 + Math.sin(a)]
  })
  const edge: Spot[] = [[r + 0.9, n], [r + 0.9, 23.8], [r, 23.8], ...bow, [l, s], [l, n]]
  f.use('stone', 0xc4bbad)
  const shape = edge.map(([x, z]) => new T.Vector2(x, z))
  for (const t of T.ShapeUtils.triangulateShape(shape, [])) {
    const p = t.map((i): XYZ => [shape[i].x, floor, shape[i].y])
    const up = (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]) > 0
    if (!up) p.reverse()
    f.tri(p[0], p[1], p[2])
    f.use('plaster', 0xa89f92)
    const q = p.map(([x, , z]): XYZ => [x, -0.3, z]).reverse()
    f.tri(q[0], q[1], q[2])
    f.use('stone', 0xc4bbad)
  }
  // Joints of the paving, as in the photograph from the terrace.
  f.use('stone', 0x938b7d)
  for (let x = -1.1; x < 8; x += 0.96)
    f.box(x, floor, x < 1.2 ? 28.6 : 31.9, 0.01, 0.003, x < 1.2 ? 14.4 : 5.8)
  for (let x = 8.9; x < 15.9; x += 0.96) f.box(x, floor, 31, 0.01, 0.003, 7.8)
  for (let z = 21.7; z < 34.8; z += 1.1)
    f.box(z < 28.9 ? 0 : 6.4, floor, z, z < 28.9 ? 2.4 : 19, 0.003, 0.01)
  for (let x = 10; x < 25; x += 0.96) f.box(x, floor, 38.8, 0.01, 0.003, 2.7)
  f.box(17.5, floor, 38.6, 15.8, 0.003, 0.01)
  // Front of the slab and the parapets. The outer face goes down over the edge of the slab.
  const rail = (a: Spot, b: Spot, high: number, foot = -0.62) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    f.at(a[0], 0, a[1], turn, () => {
      f.use('plaster', rose, 0.98)
      f.box(long / 2, foot, -0.09, long, high - foot, 0.18, 0.012)
      if (foot < 0) {
        f.use('plaster', rose, 0.93)
        f.box(long / 2, foot, 0.02, long, 0.4, 0.05, 0.008)
      }
    })
  }
  const parapet = floor + 0.87
  rail([l, n], [l, s], parapet)
  // Walking east the open air is on the right, so the rails are given that way round.
  rail([l, s], [r - 1, s], parapet)
  for (let i = bow.length - 1; i > 0; i--) rail(bow[i], bow[i - 1], parapet)
  rail([r, s - 1], [r, 34.95], parapet)
  f.use('plaster', rose, 0.98)
  f.box((l + pillar.x) / 2, floor, wall, pillar.x - l, 0.87, 0.18, 0.012)
  f.box(l + 0.02, 0, (n + wall) / 2, 0.18, parapet, wall - n, 0.012)
  // Under the rooms the slab ends flush with their walls.
  f.use('plaster', rose, 0.95)
  for (const [a, b] of [
    [
      [r, 34.95],
      [r, 23.8],
    ],
    [
      [r, 23.8],
      [r + 0.9, 23.8],
    ],
    [
      [r + 0.9, 23.8],
      [r + 0.9, n],
    ],
  ] as [Spot, Spot][]) {
    const [x0, x1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])]
    const [z0, z1] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])]
    f.box((x0 + x1) / 2, -0.62, (z0 + z1) / 2, x1 - x0 + 0.06, 0.62 + floor, z1 - z0 + 0.06, 0.01)
  }
  // The plain retaining wall towards the court, with the steps beside the pillar.
  f.use('stone', stone, 0.97)
  for (const [x0, x1] of [
    [l, steps.l],
    [steps.r, r + 0.9],
  ])
    f.box((x0 + x1) / 2, 0, n + 0.09, x1 - x0, floor + 0.004, 0.2, 0.012)
  f.use('stone', stone)
  const { l: a, r: b, tread } = cafeSteps
  f.box((a + b) / 2, 0, n - tread, b - a, step, 2 * tread, 0.012)
  f.box((a + b) / 2, step, n - tread / 2, b - a, step, tread, 0.012)
  // Beams and posts below.
  f.use('plaster', white)
  for (const z of piles.z) f.box((l + r) / 2, -0.75, z, r - l - 0.5, 0.46, 0.3)
  for (const x of piles.x) {
    f.box(x, -0.6, (n + 1.6 + s) / 2, 0.26, 0.31, s - n - 2)
    for (const z of piles.z) f.box(x, -6.1, z, 0.3, 5.4, 0.3, 0.012)
  }
}

// Red, white and red, read from a bright middle stripe between darker cloth in D-117_0024.
export const autricheFlag = () =>
  raise('square', 'austria', mast.x, mast.top - 0.05, mast.z, 0.065, { size: 1.1 })
// The pillar of the café with its flaring head and iron flame of eight tongues.
function cafePillar(f: Form) {
  const { x, z, w, top } = pillar
  const half = w / 2
  const neck = 2.46
  const wide = 0.43
  f.use('plaster', pale)
  f.box(x, 0, z, w, neck, w, 0.012)
  const flare = (y: number) => half + ((wide - half) * (y - neck)) / (top - 0.12 - neck)
  for (let k = 0; k < 4; k++)
    f.at(x, 0, z, 90 * k, () => {
      const [a, b] = [half, wide]
      f.use('plaster', pale)
      f.quad([-a, neck, a], [a, neck, a], [b, top - 0.12, b], [-b, top - 0.12, b])
      f.quad([-b, top - 0.12, b], [b, top - 0.12, b], [b, top, b], [-b, top, b])
      // Raised letters lean with the face.
      const lean = Math.atan2(wide - half, top - 0.12 - neck)
      const line = (text: string, y: number, wide: number, h: number) =>
        f.at(
          0,
          y,
          flare(y) + 0.004,
          0,
          () => letters(f, text, 0, 0, 0.012, wide, h, h * 0.2, 0.024),
          lean,
        )
      f.use('plaster', pale, 1.03)
      line('CAFE', 3.27, 0.38, 0.115)
      line('VIENNOIS', 3.12, 0.58, 0.115)
      line('JULES', 2.68, 0.36, 0.115)
      line('MEINL', 2.53, 0.36, 0.115)
    })
  f.use('plaster', pale)
  f.box(x, top - 0.02, z, 2 * wide, 0.02, 2 * wide)
  f.use('metal', 0x3b3a36)
  f.tube(
    [
      [x, top, z],
      [x, top + 0.42, z],
    ],
    0.028,
    8,
  )
  f.lathe(
    x,
    z,
    [
      [top + 0.4, 0.1],
      [top + 0.42, 0.11],
      [top + 1.15, 0.055],
      [top + 1.72, 0.012],
    ],
    12,
  )
  // Curved iron tongues on both sides, one above the other.
  for (const k of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const y = top + 0.78 + i * 0.2
      const reach = 0.44 - i * 0.085
      const pts: XYZ[] = []
      for (let j = 0; j <= 9; j++) {
        const t = j / 9
        const a = t * 1.65
        pts.push([
          x + 0.05 * k * 0 + k * (0.05 + reach * Math.sin(a)),
          y + 0.42 * (1 - Math.cos(a)) * 0.95,
          z,
        ])
      }
      f.tube(pts, (t) => 0.008 + 0.03 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.15)), 7)
    }
}
