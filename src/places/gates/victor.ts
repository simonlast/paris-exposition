import { Form, type XYZ } from '../cours/form.ts'
import { both, turnstile } from './parts.ts'
import {
  counters,
  deck,
  flight,
  head,
  outer,
  pier,
  posts,
  props,
  rooms,
  stiles,
  victor,
} from './victorPlan.ts'

// The gate of the avenue Victor-Emmanuel III. Plans VII and IX give the ground,
// four slanted air photographs of 24 May 1925 everything above it: fins 8.3 m
// tall along a curved front, a pair of 12 m on each side of the bridge, a deck
// at 5.5 m with iron railings, and stairs down into the fair. No photograph from
// the ground is known, so mouldings, colours and the ticket hall are inferred.
const colour = {
  white: 0xece6d8,
  shade: 0xd9d2c1,
  floor: 0xc3b8a2,
  iron: 0x73756d,
  stone: 0xaaa395,
  opal: 0xf0e8d2,
}
type Plan = readonly (readonly [number, number])[]
const degrees = 180 / Math.PI

// Upright solid on a plan, mirrored to one side of the axis.
function prism(f: Form, plan: Plan, y: number, h: number, s = 1) {
  f.at(
    0,
    y,
    0,
    0,
    () =>
      f.slab(
        plan.map(([u, v]) => [u, -s * v]),
        0,
        h,
        [],
        true,
      ),
    -Math.PI / 2,
  )
}
// The same plan drawn out by a small step, for bases and cornices.
function grown(plan: Plan, by: number): Plan {
  const n = plan.length
  let area = 0
  for (let i = 0; i < n; i++) {
    const [a, b] = plan[i],
      [c, d] = plan[(i + 1) % n]
    area += a * d - c * b
  }
  const side = area > 0 ? 1 : -1
  return plan.map(([u, v], i) => {
    const [a, b] = plan[(i + n - 1) % n],
      [c, d] = plan[(i + 1) % n]
    const p = Math.hypot(u - a, v - b),
      q = Math.hypot(c - u, d - v)
    const [x, y] = [(v - b) / p + (d - v) / q, -(u - a) / p - (c - u) / q],
      l = Math.hypot(x, y) || 1
    return [u + (side * by * x) / l, v + (side * by * y) / l] as const
  })
}
// Wall of one thickness along a line of the plan, mitred at its corners.
function ribbon(line: Plan, t: number): Plan {
  const side = (k: number) =>
    line.map(([u, v], i) => {
      const a = line[Math.max(0, i - 1)],
        b = line[Math.min(line.length - 1, i + 1)]
      const way = (p: readonly number[], q: readonly number[]) => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
        return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
      }
      const d = i ? way(a, [u, v]) : way([u, v], b),
        e = i < line.length - 1 ? way([u, v], b) : d
      const m = [-(d[1] + e[1]), d[0] + e[0]],
        // Longer at a corner, so that the wall keeps its thickness.
        l = (k * t) / (m[0] * -d[1] + m[1] * d[0])
      return [u + m[0] * l, v + m[1] * l] as const
    })
  return [...side(0.5), ...side(-0.5).reverse()]
}
// Bar or beam between two points of the plan.
function run(f: Form, a: XYZ, b: XYZ, t: number, h: number) {
  const [u, v] = [b[0] - a[0], b[2] - a[2]]
  f.at((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2, Math.atan2(v, u) * degrees, () =>
    f.box(0, 0, 0, Math.hypot(u, v) + t * 0.6, h, t),
  )
}

// Slender buttress with a pointed edge and a pointed top. Faces +z.
function fin(f: Form, u: number, v: number, turn: number, h: number, w = 0.5, d = 0.8) {
  f.at(u, 0, v, turn, () => {
    const section = [
      [-w / 2, -0.18],
      [w / 2, -0.18],
      [w / 2, d - w * 0.55],
      [0, d],
      [-w / 2, d - w * 0.55],
    ] as const
    f.use('stone', colour.stone)
    prism(f, grown(section, 0.05), 0, 0.42)
    f.use('plaster', colour.white, f.vary(0.02))
    prism(f, section, 0.42, h - 0.42)
    // A narrow set-back, then the blunt point.
    prism(f, grown(section, -0.05), h, 0.12)
    const top = grown(section, -0.09)
    const tip: XYZ = [0, h + 0.62, d * 0.5]
    for (let i = 0; i < top.length; i++) {
      const [a, b] = [top[i], top[(i + 1) % top.length]]
      f.tri([b[0], h + 0.12, b[1]], [a[0], h + 0.12, a[1]], tip)
    }
  })
}

// Iron railing of crossed bars between two points at floor level.
function railing(f: Form, a: XYZ, b: XYZ, h = 1.02) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]),
    n = Math.max(1, Math.round(l / 1.05))
  const p = (t: number, y: number): XYZ => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t + y,
    a[2] + (b[2] - a[2]) * t,
  ]
  f.use('metal', colour.iron)
  f.bar(p(0, h), p(1, h), 0.06, 0.045)
  f.bar(p(0, h - 0.16), p(1, h - 0.16), 0.028)
  f.bar(p(0, 0.1), p(1, 0.1), 0.035)
  for (let i = 0; i <= n; i++) f.bar(p(i / n, 0), p(i / n, h), 0.045)
  for (let i = 0; i < n; i++) {
    const [l, r] = [i / n, (i + 1) / n]
    f.bar(p(l, 0.1), p(r, h - 0.16), 0.02)
    f.bar(p(l, h - 0.16), p(r, 0.1), 0.02)
  }
}

function stairs(f: Form, s: number) {
  const { from, to, near, far } = flight,
    n = 34,
    w = (to - from) / n,
    h = deck / n
  const [l, r] = [near + 0.16, far - 0.16]
  for (let i = 0; i < n; i++) {
    const y = deck - h * (i + 1),
      u = from + w * (i + 0.5)
    f.use('stone', colour.floor, f.vary(0.05))
    f.box(u, y - 0.05, (s * (l + r)) / 2, w + 0.03, 0.05, r - l)
    f.use('plaster', colour.shade)
    f.box(from + w * i + 0.02, y - 0.02, (s * (l + r)) / 2, 0.03, h, r - l)
  }
  for (const v of [near, far]) {
    f.use('plaster', colour.white, f.vary(0.02))
    f.slab(
      [
        [from, 0],
        [to, 0],
        [to, 0.42],
        [from, deck + 0.18],
      ],
      s * v - 0.13,
      0.26,
      [],
      true,
    )
    f.use('plaster', colour.white, 1.04)
    f.bar([from, deck + 0.2, s * v], [to, 0.44, s * v], 0.34, 0.07)
    railing(f, [from, deck + 0.22, s * v], [to, 0.46, s * v], 0.72)
    f.use('stone', colour.stone)
    f.box((from + to) / 2, 0, s * v, to - from + 0.06, 0.38, 0.34, 0.015)
    f.use('plaster', colour.white)
    f.box(to, 0, s * v, 0.55, 1.45, 0.55, 0.02)
    f.box(to, 1.45, s * v, 0.68, 0.1, 0.68, 0.015)
    f.at(to, 1.55, s * v, 0, () => globe(f, 0.17))
  }
}

// Opal glass lamp on a small collar.
function globe(f: Form, r: number) {
  f.use('metal', colour.iron)
  f.lathe(
    0,
    0,
    [
      [0, r * 0.7],
      [0.05, r * 0.6],
      [0.1, r * 0.4],
    ],
    10,
  )
  f.use('tile', colour.opal)
  f.lathe(
    0,
    0,
    [
      [0.09, r * 0.45],
      [0.09 + r * 0.45, r * 0.9],
      [0.09 + r, r],
      [0.09 + r * 1.55, r * 0.82],
      [0.09 + r * 1.9, r * 0.4],
      [0.09 + r * 2, 0],
    ],
    14,
  )
}

// Way in: two counters, two turnstiles and a post between them.
function tickets(f: Form, s: number) {
  const turn = s * 56
  for (const [u, v] of counters)
    f.at(u, 0, s * v, turn - s * 90, () => {
      f.use('plaster', colour.white)
      f.box(0, 0, 0, 1.05, 1.02, 1.05, 0.02)
      f.use('plaster', colour.shade)
      for (const e of both) f.box(e * 0.3, 0.16, s * 0.53, 0.42, 0.72, 0.02)
      f.use('plaster', 0x6d5138)
      f.box(0, 1.02, 0, 1.18, 0.05, 1.18, 0.012)
      f.use('plaster', colour.white)
      for (const i of both) for (const j of both) f.box(i * 0.48, 1.07, j * 0.48, 0.08, 1.15, 0.08)
      f.box(0, 2.22, 0, 1.2, 0.2, 1.2, 0.02)
      f.use('metal', 0xa58c5c)
      f.box(0, 1.32, s * 0.5, 0.88, 0.02, 0.02)
      f.box(0, 1.07, s * 0.5, 0.03, 0.26, 0.02)
      f.use('glass', 0x68747a)
      f.box(0, 1.34, s * 0.5, 0.88, 0.88, 0.012)
      for (const e of both) f.box(e * 0.5, 1.07, 0, 0.012, 1.15, 0.88)
    })
  for (const [u, v] of stiles) turnstile(f, u, 0, s * v, turn)
  f.use('metal', colour.iron)
  run(f, [7.15, 0.95, s * 7.2], [8.2, 0.95, s * 6.48], 0.05, 0.05)
  run(f, [7.15, 0.5, s * 7.2], [8.2, 0.5, s * 6.48], 0.035, 0.035)
  f.box(7.15, 0, s * 7.2, 0.06, 1, 0.06)
}

// Inner edge of the deck, from the axis to the corner of the court.
const inner: Plan = [
  [6.3, 0],
  [6.32, 1.6],
  [6.6, 2.95],
  [7.2, 4.25],
  [8.05, 5.6],
  [8.95, 6.85],
  [9.8, 7.85],
  [10.55, 8.35],
  [11.2, 8.2],
  [11.6, 7.5],
]
// In the west it swings on along the stairs.
const arm: Plan = [
  [10.7, 8.95],
  [11.8, 9.95],
  [13.1, 10.6],
  [14.6, 10.85],
  [18.72, 10.9],
]

// The rooms of the west pavilion lie under a low flat roof of their own.
function lodge(f: Form, s: number) {
  const plan: Plan = [
    [11.9, 7.2],
    [11.9, 4.6],
    [18.7, 4.6],
    [18.7, 10.9],
    [14.6, 10.9],
    [13.1, 10.7],
    [11.8, 10],
    [10.6, 8.4],
  ]
  f.use('stone', colour.stone)
  prism(f, grown(plan, 0.05), 0, 0.42, s)
  f.use('plaster', colour.white)
  prism(f, plan, 0.42, 2.78, s)
  f.use('plaster', colour.white, 1.03)
  prism(f, grown(plan, 0.12), 3.2, 0.16, s)
  f.use('zinc', 0x8f8f8b)
  prism(f, grown(plan, -0.1), 3.36, 0.03, s)
}

function pavilion(f: Form, back: boolean) {
  const soffit = deck - 0.45
  for (const s of both) {
    const at = (u: number, v: number, y = 0): XYZ => [u, y, s * v]
    f.use('stone', colour.stone)
    for (const plan of [head, pier]) prism(f, grown(plan, 0.05), 0, 0.42, s)
    f.use('plaster', colour.white)
    for (const plan of [head, pier]) {
      prism(f, plan, 0.42, soffit - 0.42, s)
      f.use('plaster', colour.white, 1.03)
      prism(f, grown(plan, 0.1), soffit - 0.34, 0.12, s)
    }
    // Outer wall, its base, and the walls of the rooms below the deck.
    const line = (plan: Plan, t: number) => {
      f.use('plaster', colour.white)
      prism(f, ribbon(plan, t), 0, soffit, s)
      f.use('stone', colour.stone)
      prism(f, ribbon(plan, t + 0.1), 0, 0.42, s)
      f.use('plaster', colour.white, 1.03)
      prism(f, ribbon(plan, t + 0.2), soffit - 0.34, 0.12, s)
    }
    line(outer, 0.3)
    line(back ? rooms : rooms.slice(0, 6), 0.24)
    if (!back) lodge(f, s)
    f.use('plaster', colour.white)
    prism(
      f,
      [
        [7.1, 10.6],
        [6.6, 10.35],
        [7.4, 9.92],
        [8.72, 11.7],
        [8.4, 12.35],
      ],
      0,
      soffit,
      s,
    )
    // Doors to the rooms.
    f.at(9.2, 0, s * 10.45, s * -63.5, () => door(f, s))
    if (back) f.at(15.2, 0, s * 4.6, 0, () => door(f, -s))
    // Fins of the front, then of the straight wall.
    const front = s > 0 ? 0 : 180,
      slant = s > 0 ? 56 : 124
    fin(f, 0.5, s * 3.7, front, 8.3, 0.42, 0.55)
    fin(f, 1.2, s * 3.98, front, 12, 0.52, 0.9)
    fin(f, 2.8, s * 5.1, slant, 12, 0.52, 0.72)
    fin(f, 3.35, s * 5.62, slant, 8.3, 0.4, 0.4)
    fin(f, 4.45, s * 6.5, slant, 8.3, 0.56, 0.62)
    fin(f, 5.75, s * 8.35, slant, 8.3, 0.56, 0.42)
    fin(f, 7.05, s * 10.4, slant, 8.3, 0.56, 0.62)
    fin(f, 8.45, s * 12.45, slant, 8.3, 0.5, 0.62)
    fin(f, 10.3, s * 14.02, s > 0 ? 24 : 156, 8.3, 0.5, 0.62)
    for (const u of [12.7, 15.2, 17.2, 18.05]) fin(f, u, s * 14.38, front, 8.3)
    f.use('plaster', colour.white)
    f.box(8.35, 0, s * 6.32, 0.5, soffit, 0.5, 0.02)
    // Railings along the edges of the deck.
    const guard = (plan: Plan) => {
      for (let i = 1; i < plan.length; i++) railing(f, at(...plan[i - 1], deck), at(...plan[i], deck))
    }
    guard([
      [-0.1, 3.18],
      [0.9, 3.95],
      [2.55, 5.05],
      [4.35, 6.62],
      [7, 10.35],
      [8.4, 12.4],
      [9.6, 13.65],
      [11.3, 14.3],
      [18.6, 14.38],
    ])
    // The inner edge runs in one curve round the open court. The east side has
    // a gallery across the passage, the west side a solid parapet.
    if (back) {
      guard([...inner, [11.75, 6.4], [11.75, 0]])
      guard([
        [15.55, 0],
        [15.55, 4.6],
        [18.6, 4.6],
        [18.6, 10.9],
      ])
    } else {
      const rim = [...inner.slice(0, -3), ...arm]
      f.use('plaster', colour.white)
      prism(f, ribbon(rim, 0.24), deck - 0.03, 0.96, s)
      f.use('plaster', colour.white, 1.04)
      prism(f, ribbon(rim, 0.4), deck + 0.93, 0.11, s)
    }
    // Deck, with a cornice that casts a line of shade on the wall.
    const plan: Plan = [
      [-0.3, 0],
      [-0.3, 3.4],
      [0.9, 4.1],
      [2.55, 5.25],
      [4.2, 6.85],
      [6.85, 10.55],
      [8.25, 12.6],
      [9.5, 13.85],
      [10.3, 14.3],
      [11.3, 14.52],
      [18.72, 14.55],
      ...(back
        ? ([
            [18.72, 4.45],
            [15.68, 4.45],
            [15.68, 0],
            [11.6, 0],
            [11.6, 6.4],
            ...inner.slice(1).reverse(),
          ] as const)
        : [...inner.slice(1, -3), ...arm].reverse()),
      [6.34, 0],
    ]
    f.use('plaster', colour.white)
    prism(f, grown(plan, -0.08), soffit, 0.2, s)
    f.use('plaster', colour.white, 1.03)
    prism(f, plan, soffit + 0.2, 0.22, s)
    f.use('stone', colour.floor)
    prism(f, grown(plan, -0.04), deck - 0.03, 0.03, s)
    tickets(f, s)
    stairs(f, s)
    // Beams and lamps of the way in.
    f.use('plaster', colour.shade)
    run(f, at(4.9, 6.2, soffit - 0.22), at(7.5, 9.95, soffit - 0.22), 0.3, 0.22)
    run(f, at(6.9, 4.75, soffit - 0.22), at(9.5, 8.6, soffit - 0.22), 0.3, 0.22)
    for (const [u, v] of [
      [5.2, 4.6],
      [6.9, 7.3],
      [8.3, 9.4],
    ])
      f.at(u, soffit, s * v, 0, () => globe(f, 0.16), Math.PI)
  }
  posts.axis.forEach(([u, w], i) => {
    if (!back && i > 2) return
    f.use('stone', colour.stone)
    f.box(u, 0, 0, 2 * w + 0.1, 0.4, 2 * w + 0.1, 0.015)
    f.use('plaster', colour.white)
    f.box(u, 0.4, 0, 2 * w, soffit - 0.4, 2 * w, 0.02)
    f.box(u, soffit - 0.3, 0, 2 * w + 0.16, 0.12, 2 * w + 0.16, 0.015)
  })
  f.use('plaster', colour.shade)
  f.box(3, soffit - 0.24, 0, 6.4, 0.24, 0.42)
  if (back) for (const u of [12, 15.25]) f.box(u, soffit - 0.24, 0, 0.34, 0.24, 9.4)
}

function door(f: Form, s: number) {
  f.use('plaster', colour.shade)
  f.box(0, 0, 0, 1.24, 2.5, 0.46)
  f.use('plaster', 0x7e8079)
  for (const e of both) f.box(e * 0.26, 0.02, s * 0.23, 0.49, 2.3, 0.05, 0.006)
  f.use('plaster', 0x7e8079, 0.88)
  for (const e of both)
    for (const [y, h] of [
      [0.2, 0.7],
      [1.05, 1.1],
    ])
      f.box(e * 0.26, y, s * 0.26, 0.32, h, 0.014)
  f.use('metal', 0xa58c5c)
  f.box(0.07, 1.05, s * 0.28, 0.03, 0.14, 0.04)
}

// Steel footbridge over the avenue, two lanes wide with a low rail between.
function bridge(f: Form) {
  const l = victor.gap,
    m = -l / 2,
    n = 18
  for (const e of both) {
    const z = e * 3.2
    f.use('plaster', colour.iron, 1.12)
    f.box(m, deck - 0.72, z, l, 0.72, 0.05)
    for (const y of [deck - 0.72, deck - 0.04]) f.box(m, y, z, l, 0.05, 0.26)
    for (let i = 0; i <= n; i++) f.box((-l * i) / n, deck - 0.68, z, 0.05, 0.64, 0.2)
    railing(f, [-l + 0.2, deck, z], [-0.2, deck, z])
    for (const k of props) {
      f.use('stone', colour.stone)
      f.lathe(
        -k,
        z,
        [
          [0, 0.34],
          [0.3, 0.32],
          [0.36, 0.24],
        ],
        14,
      )
      f.use('metal', colour.iron)
      f.lathe(
        -k,
        z,
        [
          [0.36, 0.15],
          [deck - 1.25, 0.13],
          [deck - 1.2, 0.2],
          [deck - 1.1, 0.2],
          [deck - 0.72, 0.13],
        ],
        14,
      )
      for (const q of both) f.bar([-k, deck - 1.7, z], [-k + q * 1.1, deck - 0.74, z], 0.09, 0.07)
    }
  }
  f.use('plaster', colour.iron, 0.9)
  for (let i = 0; i <= n; i++) f.box((-l * i) / n, deck - 0.5, 0, 0.12, 0.34, 6.3)
  for (const k of props) f.box(-k, deck - 0.86, 0, 0.22, 0.36, 6.3)
  f.use('stone', colour.floor)
  f.box(m, deck - 0.16, 0, l, 0.16, 6.34)
  railing(f, [-l - 5.8, deck, 0], [5.8, deck, 0], 0.7)
}

export function porteVictor(seed: number) {
  const f = new Form(seed)
  pavilion(f, true)
  bridge(f)
  f.at(-victor.gap, 0, 0, 180, () => pavilion(f, false))
  return f
}
