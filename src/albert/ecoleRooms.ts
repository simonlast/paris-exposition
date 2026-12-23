import type { Form } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { between, iron, lamp } from './ecole.ts'
import {
  back,
  benches,
  ceiling,
  desks,
  divide,
  door,
  doorways,
  east,
  high,
  podium,
  porch,
  porchWindows,
  river,
  teacher,
  wall,
} from './ecolePlan.ts'
import { gap, skin, type Gap } from './mairieSkin.ts'
import { deck, facing } from './tousShell.ts'

// The two classrooms, from four pictures in the ministry's library: long tables with benches by
// Gallerey in one, small desks with armchairs by Delagrave in the other. The prints, the bust and
// the children's drawings on the walls are too small there to copy, so they are left out.
const white = 0xcdc6b7
const dado = 0xa69c8a
const strip = 0x6d5a46
const beech = 0x9a7650
const dark = 0x5e4330
const [north, south] = [porch.back + 0.2, back - wall.thick]
const split = divide.thick / 2

export function rooms(f: Form) {
  // The outer wall leans in a little towards the river.
  const west = wall.west + 0.52
  const right = wall.east - wall.thick
  const [l, r] = [divide.x - split, divide.x + split]
  const holesIn = (from: number, to: number, a: number, dir: 1 | -1): Gap[] =>
    [
      ...doorways.flatMap(([p, q]) => [
        [p, q, 0, door.head],
        [p, q, door.light[0], door.light[1]],
      ]),
      ...porchWindows.map(([p, q]) => [q, p, high.y[0], high.y[1]]),
    ]
      .filter(([p, q]) => p >= from && q <= to)
      .map(([p, q, y0, y1]) => gap((p - a) * dir, (q - a) * dir, y0, y1))
  // Walls are named left to right for somebody inside.
  const sill = (list: readonly (readonly number[])[], y: readonly number[], u: (v: number) => number) =>
    list.map(([a, b]) => gap(u(a), u(b), y[0], y[1]))
  lined(f, [west, north], [l, north], holesIn(west, l, west, 1))
  lined(f, [l, north], [l, south])
  lined(
    f,
    [l, south],
    [west, south],
    sill(river.x, river.y, (x) => l - x),
  )
  lined(f, [west, south], [west, north])
  lined(f, [r, north], [right, north], holesIn(r, right, r, 1))
  lined(
    f,
    [right, north],
    [right, south],
    sill(east.z, east.y, (z) => z - north),
  )
  lined(f, [right, south], [r, south])
  lined(f, [r, south], [r, north])
  for (const [a, b] of [
    [west, l],
    [r, right],
  ]) {
    f.use('stucco', 0x9d9180)
    deck(f, square(a, b, north, south), -0.34, 0)
    f.use('stucco', 0xc4bdae)
    deck(f, square(a, b, north, south), ceiling, ceiling + 0.12)
  }
  lamp(f, -6.6, 34.4, ceiling)
  lamp(f, -3.5, 34.4, ceiling)
  lamp(f, 1.5, 34.2, ceiling)
  westRoom(f, west)
  eastRoom(f, r, right)
}
const square = (a: number, b: number, n: number, s: number): P[] => [
  [b, n],
  [b, s],
  [a, s],
  [a, n],
]
// Painted dado, a wooden strip over it, a thin rail at the height of the lintels, and a skirting.
function lined(f: Form, a: P, b: P, holes: readonly Gap[] = []) {
  facing(f, a, b, (long) => {
    const plain = { f, curve: () => 0, tone: () => 1 }
    skin(plain, 'stucco', dado, gap(0, long, 0, 1.12), between(0, 1.12, holes))
    skin(plain, 'stucco', white, gap(0, long, 1.12, ceiling), between(1.12, ceiling, holes))
    const run = (y: number, h: number, deep: number) => {
      const cuts = holes
        .filter((g) => g.foot(0) < y + h && g.head(0) > y)
        .sort((p, q) => p.from - q.from)
      let from = 0
      for (const g of [...cuts, gap(long, long, 0, 0)]) {
        const to = Math.min(long, g.from)
        if (to - from > 0.02)
          f.board([1, 0, 0], () => f.box((from + to) / 2, y, deep / 2, to - from, h, deep, 0.004))
        from = g.to
      }
    }
    f.use('oak', strip)
    run(1.12, 0.12, 0.022)
    run(0, 0.13, 0.018)
    f.use('oak', strip, 1.1)
    run(3.62, 0.035, 0.022)
  })
}
function westRoom(f: Form, west: number) {
  const { x, z, top } = podium
  f.use('oak', 0x75593f)
  f.board([0, 0, 1], () =>
    f.box((x[0] + x[1]) / 2, 0, (z[0] + z[1]) / 2, x[1] - x[0], top, z[1] - z[0], 0.01),
  )
  // The blackboard fills most of the wall over the dado.
  f.at(west, 0, 0, -90, () => {
    const [a, b] = [-36.25, -32.35]
    const [y0, y1] = [1.26, 2.3]
    const m = (a + b) / 2
    f.use('stucco', 0x26282a)
    f.box(m, y0, 0.018, b - a, y1 - y0, 0.036)
    f.use('oak', dark)
    for (const y of [y0 - 0.04, y1]) f.box(m, y, 0.026, b - a + 0.08, 0.04, 0.05, 0.004)
    for (const u of [a - 0.02, b + 0.02]) f.box(u, y0, 0.026, 0.04, y1 - y0, 0.05, 0.004)
  })
  // The master's desk on the platform, a plain chest with a sloping top.
  f.at(-7.95, top, 35.0, 90, () => {
    f.use('oak', beech, 0.8)
    f.board([0, 1, 0], () => f.box(0, 0, 0, 0.92, 0.76, 0.56, 0.008))
    f.board([1, 0, 0], () => f.box(0, 0.76, 0, 1.02, 0.03, 0.64, 0.006))
  })
  for (const [i, [u, v]] of benches.entries()) f.at(u, 0, v, -90, () => bench(f, i))
}
// A table for three with rounded corners and inkwells, and a bench with an open back behind it.
function bench(f: Form, seed: number) {
  const [w, d, h] = [1.5, 0.46, 0.72]
  const tone = 1 + 0.05 * Math.sin(seed * 2.7)
  f.use('oak', beech, tone)
  const r = 0.07
  const corner = (x: number, z: number, from: number): number[][] =>
    Array.from({ length: 5 }, (_, k) => {
      const t = ((from + (k * 90) / 4) * Math.PI) / 180
      return [x + r * Math.cos(t), z + r * Math.sin(t)]
    })
  const [X, Z] = [w / 2 - r, d / 2 - r]
  f.board([1, 0, 0], () =>
    f.at(
      0,
      h,
      0,
      0,
      () =>
        f.slab(
          [...corner(X, Z, 0), ...corner(-X, Z, 90), ...corner(-X, -Z, 180), ...corner(X, -Z, 270)],
          0,
          0.028,
          [],
          true,
        ),
      -Math.PI / 2,
    ),
  )
  f.use('oak', beech, 0.85 * tone)
  f.board([1, 0, 0], () => {
    for (const z of [-d / 2 + 0.05, d / 2 - 0.05]) f.box(0, h - 0.12, z, w - 0.14, 0.12, 0.022, 0.003)
    f.box(0, 0.12, 0, w - 0.14, 0.05, 0.03, 0.004)
  })
  f.board([0, 1, 0], () => {
    for (const x of [-w / 2 + 0.07, w / 2 - 0.07])
      for (const z of [-d / 2 + 0.05, d / 2 - 0.05]) f.box(x, 0, z, 0.05, h, 0.05, 0.005)
  })
  f.board([0, 0, 1], () => {
    for (const x of [-w / 2 + 0.07, w / 2 - 0.07]) f.box(x, 0.12, 0, 0.03, 0.05, d - 0.12, 0.004)
  })
  f.use('metal', 0x2b2a28)
  for (const x of [-0.5, 0, 0.5])
    f.lathe(
      x,
      -d / 2 + 0.07,
      [
        [h + 0.031, 0],
        [h + 0.031, 0.022],
        [h + 0.028, 0.026],
      ],
      14,
    )
  // Behind: for somebody who sits facing the board.
  const z = 0.56
  f.use('oak', dark, tone * 1.15)
  f.board([1, 0, 0], () => {
    for (const k of [-1, 0, 1]) f.box(0, 0.42, z + k * 0.098, w, 0.024, 0.088, 0.005)
    f.box(0, 0.62, z + 0.185, w, 0.06, 0.022, 0.005)
    f.box(0, 0.76, z + 0.2, w + 0.04, 0.09, 0.024, 0.006)
  })
  f.board([0, 1, 0], () => {
    for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) {
      f.box(x, 0, z - 0.12, 0.05, 0.42, 0.05, 0.005)
      f.bar([x, 0, z + 0.13], [x, 0.8, z + 0.19], 0.05, 0.045)
    }
  })
  f.board([0, 0, 1], () => {
    for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) f.box(x, 0.36, z, 0.03, 0.06, 0.26, 0.004)
  })
}
function eastRoom(f: Form, west: number, right: number) {
  for (const [i, [x, z]] of desks.entries()) f.at(x, 0, z, 180, () => single(f, i))
  const t = teacher
  // The teacher's desk: a wide top on two boxes, open in the middle.
  f.at(t.x, 0, t.z, 0, () => {
    f.use('oak', dark, 1.1)
    f.board([1, 0, 0], () => f.box(0, 0.75, 0, t.wide, 0.035, t.deep, 0.007))
    for (const s of [-1, 1]) {
      f.use('oak', dark)
      f.board([0, 1, 0], () => f.box(s * (t.wide / 2 - 0.27), 0.04, 0, 0.46, 0.71, t.deep - 0.08, 0.008))
      f.use('oak', dark, 1.18)
      f.board([0, 1, 0], () => {
        for (const k of [-1, 0, 1])
          f.box(s * (t.wide / 2 - 0.27) + k * 0.135, 0.1, -t.deep / 2 + 0.036, 0.115, 0.6, 0.014, 0.003)
      })
    }
    f.board([1, 0, 0], () => f.box(0, 0.62, 0.1, 0.62, 0.12, 0.025, 0.004))
    f.use('glaze', 0x2f2b2a)
    f.lathe(
      -0.12,
      -0.1,
      [
        [0.785, 0.045],
        [0.8, 0.062],
        [0.87, 0.07],
        [0.93, 0.045],
        [0.96, 0.038],
        [0.985, 0.05],
      ],
      24,
    )
  })
  f.at(t.x, 0, t.z, 0, () => armchair(f, t.deep / 2 + 0.24))
  // Two low benches stand against the walls.
  for (const [x, z, turn] of [
    [right - 0.2, 36.3, 90],
    [west + 0.2, 35.7, -90],
  ])
    f.at(x, 0, z, turn, () => {
      f.use('oak', dark, 1.05)
      f.board([1, 0, 0], () => f.box(0, 0.38, 0, 1.15, 0.03, 0.3, 0.006))
      f.board([0, 1, 0], () => {
        for (const s of [-1, 1]) f.box(s * 0.5, 0, 0, 0.035, 0.38, 0.27, 0.005)
      })
    })
  // A round clock over the middle of the south wall.
  f.at(1.3, 2.88, south, 180, () => {
    f.at(
      0,
      0,
      0,
      0,
      () => {
        f.use('oak', dark)
        f.lathe(
          0,
          0,
          [
            [0, 0.2],
            [0.03, 0.2],
            [0.045, 0.185],
            [0.045, 0.16],
            [0.03, 0.15],
          ],
          40,
        )
        f.use('stucco', 0xd6d1c4)
        f.lathe(
          0,
          0,
          [
            [0.03, 0.152],
            [0.03, 0],
          ],
          40,
        )
        f.use('metal', iron)
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6
          const at = (r: number): [number, number, number] => [r * Math.sin(a), 0.033, r * Math.cos(a)]
          f.bar(at(0.115), at(0.138), 0.009, 0.003)
        }
        f.bar([0, 0.036, 0], [0.05, 0.036, 0.05], 0.011, 0.003)
        f.bar([0, 0.039, 0], [-0.03, 0.039, -0.105], 0.008, 0.003)
      },
      Math.PI / 2,
    )
  })
}
// A desk for one with a sunken writing leaf, and an armchair with a slatted back.
function single(f: Form, seed: number) {
  const tone = 1 + 0.05 * Math.sin(seed * 3.1)
  const [w, d, h] = [0.68, 0.5, 0.73]
  f.use('oak', beech, tone)
  f.board([1, 0, 0], () => f.box(0, h, 0, w, 0.025, d, 0.006))
  f.use('oak', beech, 0.93 * tone)
  f.board([1, 0, 0], () => f.box(0, h + 0.025, 0.03, w - 0.18, 0.004, d - 0.14, 0.001))
  f.use('oak', dark, 1.1 * tone)
  f.board([1, 0, 0], () => f.box(0, h - 0.11, 0, w - 0.06, 0.11, d - 0.06, 0.004))
  f.board([0, 1, 0], () => {
    for (const x of [-1, 1])
      for (const z of [-1, 1]) f.box(x * (w / 2 - 0.05), 0, z * (d / 2 - 0.05), 0.042, h, 0.042, 0.004)
  })
  armchair(f, d / 2 + 0.2, tone)
}
function armchair(f: Form, z: number, tone = 1) {
  f.use('oak', dark, tone)
  f.board([1, 0, 0], () => {
    f.box(0, 0.42, z, 0.46, 0.026, 0.42, 0.008)
    f.box(0, 0.76, z + 0.22, 0.46, 0.07, 0.024, 0.006)
  })
  f.board([0, 1, 0], () => {
    for (const x of [-0.2, 0.2]) {
      f.box(x, 0, z - 0.18, 0.036, 0.64, 0.036, 0.004)
      f.bar([x, 0, z + 0.18], [x, 0.84, z + 0.225], 0.036, 0.036)
    }
    for (const x of [-0.08, 0, 0.08]) f.bar([x, 0.44, z + 0.2], [x, 0.77, z + 0.22], 0.03, 0.012)
  })
  f.board([0, 0, 1], () => {
    for (const x of [-0.2, 0.2]) f.box(x, 0.64, z, 0.05, 0.026, 0.46, 0.006)
  })
}
