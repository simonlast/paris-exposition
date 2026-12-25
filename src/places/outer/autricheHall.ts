import { Form, type XYZ } from '../cours/form.ts'
import painted from './autricheCases.json' with { type: 'json' }
import { shelves, stage } from './autricheGoods.ts'
import { reception } from './autricheRoom.ts'
import { front, hall, hallRoom as R } from './autrichePlan.ts'

// The long hall of the Austrian pavilion: black glass cases painted with white leaves on all four
// sides, four desks in the same dress and a white velum between black bars. Two photographs of the
// museum in Vienna, 259250 and 258849, fix the grid. The brushwork on the desks and posts is
// traced from them and from 260038, leaf by leaf.
const black = 0x1b1714
const ivory = 0xe9e2cf
const y0 = front.sill
type P = [number, number]
type Art = { shape: P[]; holes: P[][] }
const read = (list: number[][][]): Art[] =>
  list.map(([shape, ...holes]) => {
    const pairs = (q: number[]) =>
      Array.from({ length: q.length / 2 }, (_, i): P => [q[2 * i] / 1e4, q[2 * i + 1] / 1e4])
    return { shape: pairs(shape), holes: holes.map(pairs) }
  })
const art = {
  endA: read(painted.endA),
  endB: read(painted.endB),
  postA: read(painted.postA),
  postB: read(painted.postB),
}
const reach = { postA: 2.18, postB: 2.5 }

// Lays traced shapes flat at depth z. `place` moves each point; a mirror flips the winding, which
// slab puts right.
function lay(f: Form, list: Art[], z: number, place: (p: P) => P, keep: (p: P) => boolean = () => true) {
  f.use('stucco', ivory)
  for (const { shape, holes } of list)
    if (shape.every((p) => keep(place(p))))
      f.slab(
        shape.map(place),
        z,
        0,
        holes.map((h) => h.map(place)),
      )
}

const sides = ['north', 'south', 'west', 'east'] as const
type Side = (typeof sides)[number]
export function autricheHall() {
  const f = new Form(631)
  f.at(0, y0, 0, 0, () => {
    shell(f)
    for (const side of sides) cases(f, side)
    bars(f)
    R.desks.forEach((x, i) => desk(f, x, i))
  })
  return f
}
// Everything on show, drawn only from inside.
export function autricheWares() {
  const f = new Form(634)
  f.at(0, y0, 0, 0, () => {
    for (const side of sides) cases(f, side, true)
    R.desks.forEach((x, i) =>
      f.at(x - R.desk.long / 2, 0, R.middle, 0, () => deskGoods(f, i, R.desk.long / 2 - 0.045, 0.452)),
    )
  })
  return f
}
export function autricheReception() {
  const f = new Form(633)
  f.at(0, y0, 0, 0, () => reception(f))
  return f
}
export function autricheVelum() {
  const f = new Form(632)
  f.use('cloth', 0xf6f3ea)
  const [w, e, n, s] = [0.02, hall.room - 0.02, 0.02, hall.s - 0.02]
  for (let i = 0; i < 20; i++) {
    const [a, b] = [w + ((e - w) * i) / 20, w + ((e - w) * (i + 1)) / 20]
    f.quad(
      [a, y0 + R.h + 0.06, n],
      [b, y0 + R.h + 0.06, n],
      [b, y0 + R.h + 0.06, s],
      [a, y0 + R.h + 0.06, s],
    )
  }
  return f
}

// Grey walls behind the cases, a smooth pale floor and the lobby beyond the south door.
function shell(f: Form) {
  const [w, e, n, s] = [0.06, hall.room, 0.06, hall.s - 0.06]
  f.use('stone', 0x8d877c)
  f.box((w + e) / 2, -0.1, (n + s) / 2, e - w + 0.1, 0.1, s - n + 0.1)
  const wall = (
    x: number,
    z: number,
    turn: number,
    span: number,
    back: number,
    gaps: readonly (readonly [number, number])[] = [],
  ) =>
    f.at(x, 0, z, turn, () => {
      f.use('plaster', back)
      f.slab(
        [
          [0, 0],
          [span, 0],
          [span, 5],
          [0, 5],
        ],
        -0.08,
        0.08,
        gaps.map(([a, b]) => [
          [a, 0.0002],
          [b, 0.0002],
          [b, R.door],
          [a, R.door],
        ]),
      )
    })
  wall(w, n, 0, e - w, 0x5d5851)
  wall(e, s, 180, e - w, 0x3a3632, [[e - R.south[1], e - R.south[0]]])
  wall(w, s, 90 - 180, s - n, 0x716c66)
  wall(e, n, 90, s - n, 0x3a3632, [[R.east[0] - n, R.east[1] - n]])
}

// One wall of cases: posts at every bay, rails at eight heights, glass between, shelves behind.
function cases(f: Form, side: Side, goods = false) {
  const long = R.e - R.w
  const deep = R.s - R.n
  const set = {
    north: { x: R.w, z: R.n, turn: 0, span: long, bays: 20, back: R.n - 0.06, door: undefined },
    south: {
      x: R.e,
      z: R.s,
      turn: 180,
      span: long,
      bays: 20,
      back: hall.s - 0.06 - R.s,
      door: [R.e - R.south[1], R.e - R.south[0]],
    },
    west: { x: R.w, z: R.s, turn: 90 - 180, span: deep, bays: 4, back: R.w - 0.06, door: undefined },
    east: {
      x: R.e,
      z: R.n,
      turn: 90,
      span: deep,
      bays: 4,
      back: hall.room - R.e,
      door: [R.east[0] - R.n, R.east[1] - R.n],
    },
  }[side]
  const row = R.h / 8
  const { span, bays, back, door } = set
  // Posts stand at every bay, but at the jambs where a door comes between.
  const at = Array.from({ length: bays + 1 }, (_, i) => (i * span) / bays)
  if (door && side === 'east') [at[1], at[3]] = [door[0], door[1]]
  const inDoor = (x: number) => !!door && x > door[0] + 0.01 && x < door[1] - 0.01
  if (goods) {
    f.at(set.x, 0, set.z, set.turn, () => {
      if (side === 'west') return stage(f, back)
      for (let i = 1; i < at.length; i++) {
        const [a, b] = [at[i - 1] + 0.042, at[i] - 0.042]
        shelves(f, side, i, a, b, back, inDoor((a + b) / 2) ? 4 : 0, row)
      }
    })
    return
  }
  f.at(set.x, 0, set.z, set.turn, () => {
    at.forEach((x, i) => {
      const from = inDoor(x) ? R.door : 0
      f.use('wood', black)
      f.box(x, from, -0.03, 0.085, R.h - from, 0.07, 0.006)
      const kind = (i * 7 + (side === 'north' ? 1 : 0)) % 2 ? 'postA' : 'postB'
      const [flip, over] = [i % 3 === 0, reach[kind]]
      const start = -((i * 0.83) % over)
      for (let y = start; y < R.h; y += over)
        lay(
          f,
          art[kind],
          0.006,
          ([u, v]) => [x + (flip ? -1 : 1) * (u - 0.04), y + v],
          ([, v]) => v > from + 0.01 && v < R.h - 0.05,
        )
    })
    for (let i = 1; i < at.length; i++) {
      const [a, b] = [at[i - 1] + 0.042, at[i] - 0.042]
      const from = inDoor((a + b) / 2) ? 4 : 0
      for (let k = from; k <= 8; k++) {
        const heavy = k === 0 || k === 8 || (from && k === from)
        f.use('wood', black)
        f.box(
          (a + b) / 2,
          k === 8 ? R.h - 0.07 : k * row - (k && !heavy ? 0.013 : 0),
          -0.03,
          b - a,
          heavy ? 0.07 : 0.026,
          0.055,
          0.004,
        )
        rail(
          f,
          a,
          b,
          k === 8 ? R.h - 0.035 : heavy ? k * row + 0.035 : k * row,
          heavy ? 0.05 : 0.026,
          i * 5 + k * 3 + bays,
        )
      }
      f.use('pane', 0xe4ebe8)
      f.quad([a, from * row, -0.035], [b, from * row, -0.035], [b, R.h, -0.035], [a, R.h, -0.035])
    }
    if (door) jambs(f, door as [number, number], side)
  })
}

// Short brush marks along a rail, as read off the rails in photograph 260038: dots, dashes,
// rings and slanted strokes. Lengths are metres.
const marks: readonly (readonly [string, number, number])[] = [
  ['dot', 0.036, 0],
  ['dash', 0.07, 0.042],
  ['dash', 0.155, 0.02],
  ['dash', 0.185, 0.03],
  ['ring', 0.284, 0.024],
  ['dash', 0.342, 0.026],
  ['dash', 0.366, 0.025],
  ['dash', 0.386, 0.02],
  ['slant', 0.48, 0.03],
  ['dash', 0.527, 0.032],
  ['slant', 0.6, 0.016],
  ['slant', 0.62, 0.016],
  ['dash', 0.72, 0.027],
  ['slant', 0.78, 0.022],
  ['slant', 0.805, 0.022],
  ['ring', 0.93, 0.03],
  ['dash', 0.98, 0.028],
  ['dash', 1.01, 0.026],
  ['dot', 1.052, 0],
  ['dot', 1.075, 0],
  ['dot', 1.096, 0],
  ['dash', 1.17, 0.03],
  ['slant', 1.2, 0.02],
  ['slant', 1.335, 0.024],
  ['slant', 1.41, 0.02],
  ['slant', 1.438, 0.024],
  ['slant', 1.46, 0.024],
  ['slant', 1.59, 0.026],
  ['dash', 1.635, 0.02],
  ['dash', 1.67, 0.03],
]
function rail(f: Form, a: number, b: number, y: number, h: number, seed: number) {
  f.use('stucco', ivory)
  const start = (seed * 0.377) % 1.7
  for (const [kind, s, w] of marks) {
    const x = a + ((s - start + 3.4) % 1.7)
    if (x > b - 0.03 || x < a + 0.01) continue
    const up = ((Math.round(s * 1e3) + seed) % 3) - 1
    const cy = y + up * h * 0.17
    const oval = (rx: number, ry: number, turn: number, n = 10): P[] =>
      Array.from({ length: n }, (_, i): P => {
        const e = (i * 2 * Math.PI) / n
        const [p, q] = [rx * Math.cos(e), ry * Math.sin(e)]
        return [
          x + p * Math.cos(turn) - q * Math.sin(turn),
          cy + p * Math.sin(turn) + q * Math.cos(turn),
        ]
      })
    if (kind === 'ring')
      f.slab(oval(h * 0.45, h * 0.42, 0, 14), -0.001, 0, [oval(h * 0.2, h * 0.18, 0, 8)])
    else if (kind === 'dot') f.slab(oval(h * 0.22, h * 0.2, 0, 8), -0.001, 0)
    else f.slab(oval(w / 2, h * 0.2, kind === 'slant' ? 0.75 : 0.06 * up), -0.001, 0)
  }
}

// The door in a row of cases: a plain pale reveal under the glass.
function jambs(f: Form, [a, b]: [number, number], side: string) {
  const deep = side === 'east' ? hall.room - R.e + 0.36 : hall.s - R.s + 0.3
  f.use('plaster', 0xc9c1b1)
  for (const x of [a - 0.015, b + 0.015]) f.box(x, 0, -deep / 2, 0.05, R.door, deep)
  f.box((a + b) / 2, R.door - 0.03, -deep / 2, b - a, 0.05, deep)
}

// The black bars under the velum, with the bulbs that hang from them.
function bars(f: Form) {
  const y = R.h
  const [long, deep] = [R.e - R.w, R.s - R.n]
  f.use('wood', black)
  for (let j = 0; j <= 8; j++) {
    const z = R.n + (deep * j) / 8
    const main = j % 2 === 0
    f.use('wood', black)
    f.box((R.w + R.e) / 2, y, z, long, 0.05, main ? 0.075 : 0.022, 0.004)
    if (!main || j === 0 || j === 8) continue
    // The same leaves run along the main bars, seen from below.
    for (let k = 0; k * 2.5 < long; k++)
      f.at(R.w + k * 2.5, y - 0.001, z, 0, () => {
        const list = art[k % 2 ? 'postA' : 'postB']
        f.use('stucco', ivory)
        for (const { shape } of list) {
          const q = shape.map(([u, v]): XYZ => [v, 0, u - 0.04])
          if (q.some(([u]) => R.w + k * 2.5 + u > R.e - 0.05)) continue
          fan(f, q)
        }
      })
  }
  for (let i = 0; i <= 20; i++) {
    const x = R.w + (long * i) / 20
    f.use('wood', black)
    f.box(x, y - 0.004, (R.n + R.s) / 2, i % 20 ? 0.036 : 0.07, 0.046, deep, 0.004)
    if (i % 20 && i % 2 === 0)
      for (const j of [2, 4, 6]) {
        const z = R.n + (deep * j) / 8
        f.use('metal', 0x8f7a4e)
        f.lathe(
          x,
          z,
          [
            [y, 0.016],
            [y - 0.035, 0.018],
            [y - 0.045, 0.014],
          ],
          10,
        )
        f.use('glaze', 0xf4efe0)
        f.lathe(
          x,
          z,
          [
            [y - 0.045, 0.014],
            [y - 0.07, 0.027],
            [y - 0.095, 0.031],
            [y - 0.118, 0.022],
            [y - 0.128, 0.001],
          ],
          12,
        )
      }
  }
}
// A flat shape in a level plane, facing down unless told. Small leaves are close enough to convex.
function fan(f: Form, q: XYZ[], up = false) {
  const c = q.reduce((s, p) => [s[0] + p[0] / q.length, 0, s[2] + p[2] / q.length] as XYZ, [
    0, 0, 0,
  ] as XYZ)
  let area = 0
  q.forEach((p, i) => {
    const o = q[(i + 1) % q.length]
    area += p[0] * o[2] - o[0] * p[2]
  })
  q.forEach((p, i) => {
    const o = q[(i + 1) % q.length]
    if (area > 0 !== up) f.tri(c, p, o)
    else f.tri(c, o, p)
  })
}

// A desk with two sloping glass lids on painted ends. x is its east end.
function desk(f: Form, x: number, i: number) {
  const { w, shoulder, peak, ridge, long } = R.desk
  const half = w / 2
  const line: P[] = [
    [0, 0],
    [w, 0],
    [w, shoulder],
    [half + ridge / 2, peak],
    [half - ridge / 2, peak],
    [0, shoulder],
  ]
  const end = (at: number, turn: number, kind: 'endA' | 'endB') =>
    f.at(at, 0, R.middle + (turn > 0 ? -1 : 1) * half, turn, () => {
      f.use('wood', black)
      f.slab(line, -0.045, 0.045, [], true)
      lay(
        f,
        art[kind],
        0.0015,
        ([u, v]) => [u, v],
        ([u, v]) => u > 0.004 && u < w - 0.004 && v > 0.045,
      )
      f.use('wood', black)
      f.box(half, 0, -0.01, w + 0.02, 0.04, 0.07, 0.006)
    })
  // The east end faces the door, the west end the back of the hall.
  end(x, -90, i % 2 ? 'endB' : 'endA')
  end(x - long, 90, i % 2 ? 'endA' : 'endB')
  f.at(x - long / 2, 0, R.middle, 0, () => {
    const l = long / 2 - 0.045
    const low = 0.42
    f.use('wood', black)
    f.box(0, low, 0, 2 * l, 0.025, w - 0.04)
    f.box(0, 0, 0, 0.05, low, w - 0.06, 0.004)
    f.box(0, 0, 0, 0.07, 0.04, w, 0.005)
    f.box(0, peak - 0.028, 0, 2 * l, 0.03, ridge + 0.02, 0.006)
    // The same leaves lie along the ridge in two rows.
    f.use('stucco', ivory)
    for (const row of [-1, 1])
      for (const { shape } of art[row > 0 ? 'postA' : 'postB']) {
        const q = shape.map(([u, v]): XYZ => [
          v * 0.8 - 0.86,
          peak + 0.006,
          (row * ridge) / 4 + (u - 0.04) * 0.95,
        ])
        if (q.every(([u]) => Math.abs(u) < l - 0.01)) fan(f, q, true)
      }
    // A pale lining on which the goods lie.
    f.use('cloth', 0xb7ab93)
    f.quad(
      [-l, low + 0.03, half - 0.03],
      [l, low + 0.03, half - 0.03],
      [l, low + 0.03, 0.03 - half],
      [-l, low + 0.03, 0.03 - half],
    )
    for (const e of [0, 180])
      f.at(0, 0, 0, e, () => {
        f.use('wood', black)
        f.box(0, low, half - 0.012, 2 * l, shoulder - low, 0.024, 0.004)
        lay(
          f,
          art.postA,
          half + 0.0015,
          ([u, v]) => [v * 0.8 - 0.87, low + 0.02 + u * 2.1],
          ([u, v]) => Math.abs(u) < l - 0.01 && v < shoulder - 0.01,
        )
        // Lids in black frames, two to a side.
        const slope = (u: number, t: number, lift = 0): XYZ => {
          const [dy, dz] = [peak - shoulder, half - ridge / 2]
          const d = Math.hypot(dy, dz)
          return [u, shoulder + dy * t + (lift * dz) / d, half - dz * t + (lift * dy) / d]
        }
        f.use('pane', 0xe4ebe8)
        f.quad(slope(-l, 0.02), slope(l, 0.02), slope(l, 0.98), slope(-l, 0.98))
        f.use('wood', black)
        for (const t of [0.03, 0.97]) f.bar(slope(-l, t, 0.004), slope(l, t, 0.004), 0.04, 0.026)
        for (const u of [-l + 0.02, 0, l - 0.02])
          f.bar(slope(u, 0.03, 0.004), slope(u, 0.97, 0.004), 0.04, 0.026)
        // White strokes on the frames.
        f.use('stucco', ivory)
        for (let k = 0; k < 30; k++) {
          const u = -l + 0.04 + (k * (2 * l - 0.08)) / 29 + 0.01 * Math.sin(k * 9)
          for (const t of [0.03, 0.97])
            f.quad(
              slope(u - 0.013, t - 0.012, 0.0185),
              slope(u + 0.012, t - 0.004, 0.0185),
              slope(u + 0.014, t + 0.012, 0.0185),
              slope(u - 0.01, t + 0.006, 0.0185),
            )
        }
      })
  })
}

// Small leather goods, cards, enamel boxes and beads on the lining of a desk.
const enamel = [0xb5472c, 0x31568c, 0xd6a53a, 0x4c7f58, 0xe6dfcc, 0x7a3f63, 0x23211f]
function deskGoods(f: Form, seed: number, l: number, y: number) {
  const pick = (k: number) => enamel[(k * 5 + seed * 3) % enamel.length]
  for (let k = 0; k < 26; k++) {
    const u = -l + 0.1 + ((k % 13) * (2 * l - 0.2)) / 12 + 0.04 * (f.random() - 0.5)
    const z = (k < 13 ? 1 : -1) * (0.14 + 0.13 * f.random())
    const kind = (k * 7 + seed * 2) % 5
    f.at(u, y, z, 60 * (f.random() - 0.5), () => {
      if (kind === 0) {
        f.use('wood', pick(k))
        f.box(0, 0, 0, 0.09 + 0.05 * f.random(), 0.035, 0.07, 0.005)
        f.use('metal', 0xc9a558)
        f.box(0, 0.016, 0.036, 0.014, 0.012, 0.004)
      } else if (kind === 1) {
        f.use('glaze', pick(k + 1))
        f.lathe(
          0,
          0,
          [
            [0, 0.028],
            [0.012, 0.034],
            [0.03, 0.034],
            [0.034, 0.036],
            [0.044, 0.028],
            [0.05, 0.006],
            [0.058, 0.007],
            [0.062, 0],
          ],
          20,
        )
      } else if (kind === 2) {
        f.use('cloth', 0xe9e3d3)
        f.box(0, 0, 0, 0.1, 0.004, 0.065)
        f.use('glaze', pick(k))
        f.box(0, 0.004, -0.012, 0.07, 0.002, 0.03)
      } else if (kind === 3) {
        f.use('metal', k % 2 ? 0xd9d5c8 : 0xc7a14f)
        f.lathe(
          0,
          0,
          [
            [0, 0.03],
            [0.004, 0.032],
            [0.01, 0.012],
            [0.03, 0.01],
            [0.045, 0.04],
            [0.062, 0.052],
            [0.06, 0.049],
            [0.044, 0.036],
            [0.034, 0],
          ],
          24,
        )
      } else {
        // A string of beads.
        f.use('glaze', pick(k + 2))
        for (let q = 0; q < 26; q++) {
          const e = (q * 2 * Math.PI) / 26
          const r = 0.045 + 0.008 * Math.sin(3 * e + k)
          const [bx, bz] = [r * Math.cos(e), 0.8 * r * Math.sin(e)]
          f.lathe(
            bx,
            bz,
            [
              [0, 0.001],
              [0.002, 0.0045],
              [0.006, 0.0045],
              [0.008, 0.001],
            ],
            6,
          )
        }
      }
    })
  }
}
