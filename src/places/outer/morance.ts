import { Vector3 } from 'three'
import { Form, letters, type XYZ } from '../cours/form.ts'
import { chair as foldingChair } from './alsace.ts'
import { bush, globe } from '../../plants/gardens.ts'
import { cityLamp } from './cityLamp.ts'
import { painting } from '../../kit/paintings.ts'
import { group } from '../../kit/kit.ts'
import { gate } from './moranceGate.ts'
import {
  annexe,
  arch,
  arcs,
  basin,
  block,
  cafe,
  chair,
  door,
  eave,
  flight,
  fromRear,
  frontGable,
  half,
  hall,
  high,
  kitchen,
  lamps,
  long,
  north,
  passage,
  pergola,
  posts,
  rear,
  rearGable,
  ridge,
  shed,
  shop,
  shops,
  shoulder,
  shrubs,
  terrace,
  thick,
  trough,
  tubs,
  wallTop,
  west,
  westEnd,
  type Point,
} from './morancePlan.ts'

// The pavilion of Albert Morancé, publisher, and Corcellet, coffee, by Joseph Marrast. A gable of
// thrown plaster like the end of a bell stands before a round hall under a second, larger one.
// After A45711S and A45710S in colour, A48038, which shows it half pulled down, the ministry's
// photographs 00159137 and 00159537, and plan VI. See docs/places/club.md.
const plaster = 0xbfbbb3
const trowelled = 0xd2cabc
const blue = 0x66788c
const dark = 0x25241f
const timber = [0xb3aa9b, 0xa99f90, 0xbab1a2, 0x9f9688]
const shingle = [0x9c9385, 0x928a7c, 0xa69d8e, 0x89806f, 0xaaa193, 0x968c7e]

export function morance() {
  const f = new Form(1696)
  front(f)
  block_(f)
  roof(f)
  roundHall(f)
  rearFront(f)
  court(f)
  walk(f)
  for (const [x, z] of lamps) cityLamp(f, x, z)
  foldingChair(f, chair.x, chair.z, chair.turn, 0xa79b84)
  tubs.forEach(([x, z], i) => tub(f, x, z, i))
  terraceSeats(f)
  return f
}

const ring = (r: number, spring: number, foot = 0, n = 40): number[][] => [
  [-r, foot],
  [r, foot],
  ...Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI
    return [r * Math.cos(a), spring + r * Math.sin(a)]
  }),
]
const full = (right: readonly Point[]) => [
  ...right.map(([x, y]) => [x, y]),
  ...right
    .slice(0, -1)
    .reverse()
    .map(([x, y]) => [-x, y]),
]
const rect = (l: number, r: number, b: number, t: number) => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]

// A smooth skin over rows of points, each row running to the right of the row before it.
function skin(f: Form, rows: XYZ[][], out: (p: XYZ) => XYZ) {
  const [n, m] = [rows.length, rows[0].length]
  const [a, b] = [new Vector3(), new Vector3()]
  const normal = rows.map((row, i) =>
    row.map((p, j) => {
      a.fromArray(rows[Math.min(n - 1, i + 1)][j] as unknown as number[]).sub(
        b.fromArray(rows[Math.max(0, i - 1)][j] as unknown as number[]),
      )
      const c = new Vector3()
        .fromArray(row[Math.min(m - 1, j + 1)] as unknown as number[])
        .sub(b.fromArray(row[Math.max(0, j - 1)] as unknown as number[]))
      c.cross(a).normalize()
      return c.dot(b.fromArray(out(p) as unknown as number[])) < 0 ? c.negate() : c
    }),
  )
  for (let i = 1; i < n; i++)
    for (let j = 1; j < m; j++) {
      const k: [number, number][] = [
        [i - 1, j - 1],
        [i - 1, j],
        [i, j],
        [i, j - 1],
      ]
      const at = k.map(([p, q]) => rows[p][q])
      const facing = k.map(([p, q]) => normal[p][q])
      a.fromArray(at[1] as unknown as number[]).sub(b.fromArray(at[0] as unknown as number[]))
      const c = new Vector3().fromArray(at[2] as unknown as number[]).sub(b)
      const order = a.cross(c).dot(facing[0]) < 0 ? [0, 3, 2, 1] : [0, 1, 2, 3]
      for (const [p, q, r] of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const s = [order[p], order[q], order[r]]
        f.tri(
          at[s[0]],
          at[s[1]],
          at[s[2]],
          s.map((e) => facing[e]),
        )
      }
    }
}

// Round tiles of plaster hang along the edge of a gable, and split oak covers its arch.
function edging(f: Form, right: readonly Point[], from: number, deep: number, { behind = false } = {}) {
  const line = [
    ...right.slice(1).map(([x, y]): Point => [x, y]),
    ...right
      .slice(1, -1)
      .reverse()
      .map(([x, y]): Point => [-x, y]),
  ]
  const steps = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]))
  const total = steps.reduce((a, b) => a + b, 0)
  const place = (t: number) => {
    let i = 0
    while (i < steps.length - 1 && t > steps[i]) t -= steps[i++]
    const k = t / steps[i],
      [p, q] = [line[i], line[i + 1]]
    const d = [(q[0] - p[0]) / steps[i], (q[1] - p[1]) / steps[i]]
    return { x: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k, d }
  }
  // A band along the very edge, with the short straight moulding at each foot.
  f.use('stucco', plaster, 1.03)
  const cut = line.length
  for (let i = 1; i < cut; i++) {
    const [p, q] = [line[i - 1], line[i]]
    const n = [-(q[1] - p[1]) / steps[i - 1], (q[0] - p[0]) / steps[i - 1]]
    const inner = (e: Point, w: number): Point => [e[0] + n[0] * w, e[1] + n[1] * w]
    const [a, b] = [inner(p, 0.075), inner(q, 0.075)]
    const [o, s] = [inner(p, -0.03), inner(q, -0.03)]
    f.quad([o[0], o[1], 0.05], [s[0], s[1], 0.05], [b[0], b[1], 0.05], [a[0], a[1], 0.05])
    f.quad([a[0], a[1], 0.05], [b[0], b[1], 0.05], [b[0], b[1], 0], [a[0], a[1], 0])
    f.quad([o[0], o[1], -deep], [s[0], s[1], -deep], [s[0], s[1], 0.05], [o[0], o[1], 0.05])
  }
  for (const e of [-1, 1]) {
    f.box(e * (right[1][0] - 0.17), right[1][1] - 0.075, 0.02, 0.42, 0.12, 0.1, 0.02)
    f.box(e * (right[1][0] - 0.2), right[1][1] - 0.13, 0.01, 0.34, 0.06, 0.06, 0.02)
  }
  const n = Math.round((total - 0.7) / 0.185)
  for (let i = 0; i < n; i++) {
    const w = (total - 0.7) / n
    const { x, y, d } = place(0.35 + (i + 0.5) * w)
    const inward = [-d[1], d[0]]
    const r = w * (0.54 + 0.03 * f.random())
    const lift = 0.046 + 0.01 * f.random()
    f.use('stucco', plaster, f.vary(0.05))
    // The face of one tile: a half round that leans out at its foot.
    const rim = Array.from({ length: 10 }, (_, k) => {
      const a = (k / 9) * Math.PI
      const [s, t] = [Math.cos(a) * r, 0.065 + Math.sin(a) * r * 1.02]
      return [x + d[0] * s + inward[0] * t, y + d[1] * s + inward[1] * t]
    })
    const mid = [x + inward[0] * 0.07, y + inward[1] * 0.07]
    for (let k = 1; k < rim.length; k++) {
      const [p, q] = [rim[k - 1], rim[k]]
      const flat = (v: number[], z: number): XYZ => [v[0], v[1], z]
      f.tri(flat(mid, lift - 0.012), flat(p, lift), flat(q, lift))
      f.quad(flat(p, 0), flat(q, 0), flat(q, lift), flat(p, lift))
    }
  }
  // The arch between both shoulders.
  const over = [
    ...right.slice(from - 1).map(([x, y]): Point => [x, y]),
    ...right
      .slice(from - 1, -1)
      .reverse()
      .map(([x, y]): Point => [-x, y]),
  ]
  const [first, second] = [over[0], over[1]]
  const reach = 0.2 / Math.hypot(second[0] - first[0], second[1] - first[1])
  const tip: Point = [
    first[0] + (first[0] - second[0]) * reach,
    first[1] + (first[1] - second[1]) * reach,
  ]
  const crown: Point[] = [tip, ...over, [-tip[0], tip[1]]]
  const rows = 5
  const top = 0.31
  for (const side of behind ? [1, -1] : [1, -1]) {
    const face = side > 0 ? 0.13 : -deep - 0.13
    const mid = -deep / 2
    for (let k = 0; k < rows; k++) {
      const [u, v] = [k / rows, (k + 1) / rows]
      const z = (t: number) => face + (mid - face) * t
      // Boards are bent over the arch in lengths of about a metre and a half.
      let shade = k % timber.length
      for (let i = 1; i < crown.length; i++) {
        if (i % 3 === k % 3) shade = Math.floor(f.random() * timber.length)
        f.use('wood', timber[shade], f.vary(0.04))
        const [p, q] = [crown[i - 1], crown[i]]
        const o = side * 0.016
        const a: XYZ[] = [
          [p[0], p[1] + top * u + 0.012, z(u) + o],
          [q[0], q[1] + top * u + 0.012, z(u) + o],
          [q[0], q[1] + top * v + 0.012, z(v)],
          [p[0], p[1] + top * v + 0.012, z(v)],
        ]
        const lip: XYZ[] = [
          [p[0], p[1] + top * u - 0.004, z(u)],
          [q[0], q[1] + top * u - 0.004, z(u)],
          a[1],
          a[0],
        ]
        if (side > 0) (a.reverse(), lip.reverse())
        f.quad(a[0], a[1], a[2], a[3])
        f.quad(lip[0], lip[1], lip[2], lip[3])
      }
    }
  }
  // Soffit and both ends.
  f.use('wood', timber[3], 0.8)
  for (let i = 1; i < crown.length; i++) {
    const [p, q] = [crown[i - 1], crown[i]]
    f.quad(
      [p[0], p[1], 0.13],
      [q[0], q[1], 0.13],
      [q[0], q[1], -deep - 0.13],
      [p[0], p[1], -deep - 0.13],
    )
  }
  for (const e of [-1, 1]) {
    const x = e * tip[0]
    const a: XYZ[] = [
      [x, tip[1], 0.13],
      [x, tip[1], -deep - 0.13],
      [x, tip[1] + top + 0.012, -deep / 2],
    ]
    f.tri(a[0], e > 0 ? a[1] : a[2], e > 0 ? a[2] : a[1])
  }
}

const boxes = {
  fresque: [
    [-1.275, 6.89],
    [-1.275, 6.21],
    [-0.945, 6.15],
    [-0.895, 6.06],
    [-0.705, 5.955],
    [0.545, 5.955],
    [1.055, 6.28],
    [1.055, 6.93],
    [0.555, 7.18],
    [-0.695, 7.18],
  ],
  editions: rect(-3.68, -3.097, 1.965, 2.51),
  fondeurs: rect(3.01, 3.625, 1.972, 2.545),
}
export const frescoes = boxes
// Prints in the publisher's case, from the left corner of the front: left, right, low, high.
const prints = [
  [0.79, 1.0, 1.033, 1.28],
  [1.042, 1.252, 1.038, 1.283],
  [1.282, 1.54, 1.042, 1.253],
  [1.565, 1.82, 1.045, 1.25],
]

function front(f: Form) {
  const holes = [
    ring(arch.r, arch.spring),
    ...shops.map(({ l, r }) => rect(l, r, shop.low, shop.high)),
    ...Object.values(boxes),
  ]
  f.use('stucco', plaster)
  f.slab(full(frontGable), -thick, thick, holes, true)
  // The frescoes lie two fingers deep in trowelled plaster.
  f.use('limewash', trowelled)
  for (const line of Object.values(boxes)) {
    const [xs, ys] = [line.map((p) => p[0]), line.map((p) => p[1])]
    f.box(
      (Math.min(...xs) + Math.max(...xs)) / 2,
      Math.min(...ys),
      -0.13,
      Math.max(...xs) - Math.min(...xs),
      Math.max(...ys) - Math.min(...ys),
      0.2,
    )
  }
  edging(f, frontGable, shoulder.front, thick)
  // The great arch draws in to the wall with the door and runs into it without an edge.
  const path = [
    [0, 0],
    [0.18, 0.18],
    [0.36, 0.36],
    [0.52, 0.52],
    [0.64, 0.635],
    [0.74, 0.72],
    [0.84, 0.79],
    [0.95, 0.84],
    [1.08, 0.865],
    [1.13, arch.deep],
  ]
  const n = 36
  const rows = path.map(([d, z]) => {
    const r = arch.r - d
    const row: XYZ[] = []
    for (let i = 0; i <= 8; i++) row.push([r, (arch.spring * i) / 8, -z])
    for (let i = 1; i < n; i++)
      row.push([r * Math.cos((i / n) * Math.PI), arch.spring + r * Math.sin((i / n) * Math.PI), -z])
    for (let i = 8; i >= 0; i--) row.push([-r, (arch.spring * i) / 8, -z])
    return row
  })
  f.use('stucco', plaster, 0.98)
  skin(f, rows, ([x, y]) => [-x, Math.min(0, arch.spring - y), 1])
  f.slab(
    ring(arch.r - 0.9, arch.spring, -0.2),
    -arch.deep - door.deep,
    door.deep,
    [ring(door.half, door.spring, -0.1)],
    true,
  )
  rose(f)
  // An iron hook over the door.
  f.use('metal', 0x2e2f31)
  f.tube(
    [
      [0, 2.93, -arch.deep],
      [0, 2.95, -arch.deep + 0.09],
      [0, 3.03, -arch.deep + 0.12],
      [0, 3.05, -arch.deep + 0.07],
    ],
    0.014,
    7,
  )
  // Both gates lie open against the slant.
  for (const e of [-1, 1]) f.at(e * 1.19, 0.06, -arch.deep + 0.05, e * 46.5, () => gate(f, e))
  shopFronts(f)
}

// Nineteen bosses of thick glass in rings of plaster.
function rose(f: Form) {
  const y0 = 3.665
  const big: Point[] = [
    [0, 0],
    [0, 0.25],
    [0, -0.25],
    [-0.49, 0],
    [0.49, 0],
  ]
  for (const e of [-1, 1]) for (const y of [0.125, -0.125, 0.375, -0.375]) big.push([e * 0.245, y])
  const small: Point[] = [
    [0, 0.45],
    [0, -0.45],
  ]
  for (const e of [-1, 1]) for (const y of [0.235, -0.235]) small.push([e * 0.41, y])
  for (const [list, r] of [
    [big, 0.108],
    [small, 0.05],
  ] as const)
    for (const [x, y] of list)
      f.at(x, y0 + y, -arch.deep, 0, () => {
        const section = (points: number[][]) => {
          const m = 28
          skin(
            f,
            points.map(([z, q]) =>
              Array.from({ length: m + 1 }, (_, i): XYZ => [
                q * Math.cos((i / m) * 2 * Math.PI),
                q * Math.sin((i / m) * 2 * Math.PI),
                z,
              ]),
            ),
            ([a, b, c]) => [a * 0.2, b * 0.2, 1 + c * 0],
          )
        }
        f.use('stucco', trowelled, f.vary(0.03))
        section([
          [0, r + 0.026],
          [0.03, r + 0.024],
          [0.044, r + 0.012],
          [0.042, r],
          [0.016, r - 0.006],
        ])
        f.use('glaze', 0x99948a, f.vary(0.1))
        section([
          [0.01, r - 0.002],
          [0.038, r * 0.9],
          [0.066, r * 0.68],
          [0.084, r * 0.38],
          [0.09, 0.002],
        ])
      })
}

function shopFronts(f: Form) {
  shops.forEach(({ l, r }, i) => {
    const [m, w] = [(l + r) / 2, r - l]
    f.use('wood', blue)
    // The shelf that shelters the case, with a coved underside.
    f.box(m, 1.725, 0.07, w + 0.3, 0.05, 0.24, 0.008)
    for (let k = 0; k < 4; k++)
      f.box(m, 1.725 - 0.022 * (k + 1), 0.05 - 0.018 * k, w + 0.22 - 0.05 * k, 0.024, 0.2 - 0.036 * k)
    for (const x of [l + 0.04, r - 0.04])
      f.box(x, shop.low, -0.02, 0.08, shop.high - shop.low - 0.05, 0.1, 0.008)
    f.box(m, shop.low, 0, w, 0.06, 0.13, 0.008)
    f.box(m, shop.high - 0.13, -0.02, w - 0.1, 0.05, 0.08, 0.006)
    // The case behind is lined with dark cloth.
    f.use('cloth', dark)
    f.box(m, shop.low - 0.05, -0.82, w + 0.1, 1, 0.04)
    f.box(m, shop.low - 0.03, -0.45, w + 0.1, 0.04, 0.75)
    f.box(m, 1.8, -0.45, w + 0.1, 0.04, 0.75)
    for (const x of [l - 0.03, r + 0.03]) f.box(x, shop.low, -0.45, 0.04, 0.95, 0.75)
    f.use('pane', 0xdfe6e4)
    f.quad([l, shop.low, -0.03], [r, shop.low, -0.03], [r, shop.high, -0.03], [l, shop.high, -0.03])
    // The name stands on a trowelled strip, in red earth.
    const [a, b, text] = i
      ? [2.66, 4.03, 'SUSSE FRERES FONDEURS']
      : [-4.18, -2.6, 'EDITIONS ALBERT MORANCE']
    f.use('limewash', trowelled)
    f.box((a + b) / 2, 1.785, 0, b - a, 0.165, 0.012, 0.004)
    f.use('stucco', 0xa8765e)
    letters(f, text, i ? 3.355 : -3.34, 1.87, 0.0065, i ? 1.25 : 1.33, 0.082, 0.011, 0.003)
  })
  lattice(f)
}
// Blue laths over the foot of the front. They stop at the arch.
function lattice(f: Form) {
  for (const e of [-1, 1]) {
    const { l, r } = shops[e < 0 ? 0 : 1]
    const [a, b] = e < 0 ? [-half, -arch.r] : [arch.r, half]
    f.use('wood', blue)
    const lath = (x0: number, x1: number, y: number) =>
      f.box((x0 + x1) / 2, y - 0.017, 0.019, x1 - x0, 0.034, 0.014, 0.003)
    for (const y of [0.275, 0.535, 0.81]) lath(a, b, y)
    for (const [x0, x1] of [
      [a, l],
      [r, b],
    ])
      for (const y of [1.07, 1.33]) lath(x0, x1, y)
    const n = 13
    for (let i = 0; i <= n; i++) {
      const x = a + 0.02 + ((b - a - 0.04) * i) / n
      const tall = x < l - 0.02 || x > r + 0.02
      f.use('wood', blue, f.vary(0.05))
      f.box(x, 0, 0.032, 0.034, tall ? 1.35 : 0.8, 0.014, 0.003)
    }
    // It turns with the wall, a hand's breadth into the arch.
    f.at(e * arch.r, 0, 0, e * 45, () => {
      for (const y of [0.275, 0.535, 0.81, 1.07, 1.33])
        f.box(-e * 0.14, y - 0.017, 0.02, 0.28, 0.034, 0.014, 0.003)
      f.box(-e * 0.26, 0, 0.033, 0.034, 1.35, 0.014, 0.003)
    })
  }
}

// The two shops behind the front and the way between them.
function block_(f: Form) {
  const [a, b] = [-block, -thick]
  for (const e of [-1, 1]) {
    f.at(e * half, 0, 0, e * -90, () => {
      // Seen from outside, x runs from the front inwards on the right and the other way on the left.
      const X = (v: number) => e * v
      const flat = (p: number, q: number) => [Math.min(X(p), X(q)), Math.max(X(p), X(q))]
      const [l, r] = flat(-b, -a)
      const [wl, wr] = flat(long.from, long.to)
      f.use('stucco', plaster, 0.99)
      f.slab(rect(l, r, 0, 3.26), -0.24, 0.24, [rect(wl, wr, long.low, long.high)], true)
      f.use('wood', blue)
      for (const y of [long.low, long.high - 0.07])
        f.box((wl + wr) / 2, y, -0.02, wr - wl, 0.07, 0.12, 0.006)
      const lights = 12
      for (let i = 0; i <= lights; i++)
        f.box(
          wl + 0.035 + ((wr - wl - 0.07) * i) / lights,
          long.low + 0.05,
          -0.03,
          i % 2 ? 0.026 : 0.06,
          long.high - long.low - 0.1,
          0.08,
          0.004,
        )
      f.box((wl + wr) / 2, (long.low + long.high) / 2 - 0.013, -0.035, wr - wl - 0.1, 0.026, 0.05, 0.003)
      f.use('pane', 0xd5dcda)
      f.quad(
        [wl, long.low, -0.05],
        [wr, long.low, -0.05],
        [wr, long.high, -0.05],
        [wl, long.high, -0.05],
      )
      f.use('plaster', dark)
      f.box((wl + wr) / 2, long.low - 0.1, -0.5, wr - wl + 0.4, long.high - long.low + 0.3, 0.04)
      f.box((wl + wr) / 2, long.high + 0.02, -0.36, wr - wl + 0.4, 0.04, 0.26)
      f.box((wl + wr) / 2, long.low - 0.06, -0.36, wr - wl + 0.4, 0.04, 0.26)
    })
    // End wall of the shop towards the hall, and the plain wall of the passage.
    f.use('stucco', plaster, 0.98)
    f.box((e * (half + passage)) / 2, 0, a + 0.12, half - passage, 3.26, 0.24)
    f.use('limewash', trowelled)
    const deep = hall.r + hall.z + hall.wall
    f.box(
      e * (passage + 0.1),
      0,
      (deep - 0.4 - arch.deep - door.deep) / 2,
      0.2,
      high + 0.05,
      -(deep - 0.4) - arch.deep - door.deep,
    )
  }
  f.use('limewash', trowelled, 0.96)
  const [near, far] = [-arch.deep - door.deep, hall.z + hall.r - 0.1]
  f.box(0, high, (near + far) / 2, 2 * passage + 0.4, 0.08, near - far)
  // Red and pale tiles, laid in stripes along the way.
  tiles(f, -passage, passage, far - 0.4, -arch.deep + 0.02)
}
function tiles(f: Form, l: number, r: number, far: number, near: number) {
  const size = 0.2
  for (let z = near; z > far; z -= size)
    for (let x = l; x < r - 0.01; x += size) {
      const w = Math.min(size, r - x)
      f.use('tile', Math.round((x - l) / size) % 2 ? 0xb4a893 : 0x7d6354, f.vary(0.07))
      f.box(x + w / 2, -0.03, z - size / 2, w - 0.006, 0.05, size - 0.006, 0.002)
    }
}

// Rows of split oak from an eave up to the ridge. `end` gives how far back a row runs.
function slope(f: Form, e: number, end: (x: number) => number) {
  const [w, h] = [eave.x, ridge - eave.y]
  const long = Math.hypot(w, h)
  const gauge = 0.115
  const rows = Math.ceil(long / gauge)
  const start = -thick + 0.02
  // Boards under the shingles, seen from below at the eave.
  f.use('wood', 0x7d7262)
  const under: XYZ[] = [
    [e * w, eave.y - 0.03, start],
    [e * w, eave.y - 0.03, end(e * w)],
    [0, ridge - 0.03, end(0)],
    [0, ridge - 0.03, start],
  ]
  const order = e < 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]
  f.quad(under[order[0]], under[order[1]], under[order[2]], under[order[3]])
  for (let i = 0; i < rows; i++) {
    const [s, t] = [i / rows, Math.min(1, (i + 1.12) / rows)]
    const at = (u: number, lift: number): [number, number] => [
      e * (w * (1 - u) + (lift * h) / long),
      eave.y + h * u + (lift * w) / long,
    ]
    let z = start
    const back = end(e * w * (1 - s))
    while (z > back) {
      const wide = 0.09 + 0.09 * f.random()
      const q = Math.max(back, z - wide)
      const lift = 0.018 + 0.008 * f.random()
      const [a, b] = [at(s - 0.0008 * f.random(), lift), at(t, 0.004)]
      const foot = at(s, 0)
      f.use('wood', shingle[Math.floor(f.random() * shingle.length)], f.vary(0.09))
      const [z0, z1] = e > 0 ? [z - 0.002, q + 0.002] : [q + 0.002, z - 0.002]
      f.quad([a[0], a[1], z0], [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0])
      f.quad([foot[0], foot[1], z0], [foot[0], foot[1], z1], [a[0], a[1], z1], [a[0], a[1], z0])
      z = q
    }
  }
}
function roof(f: Form) {
  const end = (x: number) => {
    // Where the slope meets the front of the rear gable.
    const [p, q] = [fromRear(-6, 0.01), fromRear(6, 0.01)]
    return p[1] + ((x - p[0]) * (q[1] - p[1])) / (q[0] - p[0])
  }
  for (const e of [-1, 1]) slope(f, e, end)
  // Bundled reeds of oak over the ridge, and the hidden space under the slopes made dark.
  f.use('wood', shingle[1])
  f.tube(
    [
      [0, ridge + 0.02, -thick],
      [0, ridge + 0.02, end(0)],
    ],
    0.06,
    8,
  )
  // The low eave runs on over the way out to the west: beam, struts and rafters in blue.
  f.use('wood', blue)
  const back = -12.3
  f.box(-half + 0.05, 2.75, (-block + back) / 2 + 0.1, 0.2, 0.2, -back - block + 0.3, 0.012)
  for (let z = -block - 0.1; z > back; z -= 0.46)
    f.bar([-eave.x + 0.02, eave.y - 0.1, z], [-half + 0.3, eave.y + 0.27, z], 0.07, 0.11)
  for (const [z, s] of [
    [-block - 0.02, -1],
    [-8.98, 1],
  ]) {
    const curve = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 8) * (Math.PI / 2)
      return [z + s * 0.75 * (1 - Math.cos(a)), 2.0 + 0.75 * Math.sin(a)]
    })
    f.at(-half + 0.05, 0, 0, 90, () =>
      f.slab(
        [[z, 2.75], [z, 2.0], ...curve.slice(1)].map(([u, y]) => [u, y]),
        -0.05,
        0.1,
        [],
        true,
      ),
    )
  }
}

const polar = (a: number, r: number): Point => [
  hall.x + r * Math.sin((a * Math.PI) / 180),
  hall.z + r * Math.cos((a * Math.PI) / 180),
]
function roundHall(f: Form) {
  const outer = hall.r + hall.wall
  for (const [p, q] of arcs) {
    const n = Math.max(4, Math.round((q - p) / 5))
    const line = (r: number) => Array.from({ length: n + 1 }, (_, i) => polar(p + ((q - p) * i) / n, r))
    const wall = (r: number, inward: number, top: number) => {
      const pts = line(r)
      skin(
        f,
        [0, top].map((y) => pts.map(([x, z]): XYZ => [x, y, z])),
        ([x, , z]) => [inward * (hall.x - x), 0, inward * (hall.z - z)],
      )
    }
    f.use('limewash', trowelled)
    wall(hall.r, 1, hall.spring)
    f.use('stucco', plaster, 0.98)
    wall(outer, -1, 3.2)
    for (const [a, s] of [
      [p, 1],
      [q, -1],
    ]) {
      const [[x0, z0], [x1, z1]] = [polar(a, hall.r), polar(a, outer)]
      const jamb: XYZ[] = [
        [x0, 0, z0],
        [x1, 0, z1],
        [x1, 3.2, z1],
        [x0, 3.2, z0],
      ]
      if (s < 0) jamb.reverse()
      f.quad(jamb[0], jamb[1], jamb[2], jamb[3])
    }
  }
  // Lintels over both ways in, and the half dome that rests on them.
  f.use('limewash', trowelled)
  for (const [p, q, low] of [
    [-70, -40, 2.35],
    [-16, 16, high],
  ]) {
    const pts = (r: number) => Array.from({ length: 7 }, (_, i) => polar(p + ((q - p) * i) / 6, r))
    const [a, b] = [pts(hall.r), pts(outer)]
    skin(
      f,
      [low, 3.2].map((y) => a.map(([x, z]): XYZ => [x, y, z])),
      ([x, , z]) => [hall.x - x, 0, hall.z - z],
    )
    skin(
      f,
      [a, b].map((l) => l.map(([x, z]): XYZ => [x, low, z])),
      () => [0, -1, 0],
    )
    skin(
      f,
      [low, 3.2].map((y) => b.map(([x, z]): XYZ => [x, y, z])),
      ([x, , z]) => [x - hall.x, 0, z - hall.z],
    )
  }
  const [m, n] = [18, 40]
  f.use('limewash', trowelled, 1.02)
  const dome = Array.from({ length: m + 1 }, (_, i) => {
    const up = (i / m) * (Math.PI / 2)
    return Array.from({ length: n + 1 }, (_, j): XYZ => {
      const [x, z] = polar(rear.bearing * -1 - 92 + (184 * j) / n, hall.r * Math.cos(up) + 0.001)
      // Towards the front the low roof passes over the hall, and the dome bends down to stay below it.
      const y = hall.spring + hall.r * Math.sin(up)
      const roof = ridge - ((ridge - eave.y) * Math.abs(x)) / eave.x - 0.3
      const k = Math.min(1, Math.max(0, 0.5 + (y - roof) / 0.9))
      return [x, z < rear.z - 0.2 ? y : y + (roof - y) * k - 0.225 * k * (1 - k), z]
    })
  })
  skin(f, dome, ([x, y, z]) => [hall.x - x, hall.spring - y, hall.z - z])
  // The floor, and the round basin of plan VI. Only its two rings are known.
  f.use('tile', 0xa59683)
  const disc = (r: number, y: number, x: number, z: number, sides = 48) => {
    for (let i = 0; i < sides; i++) {
      const [a, b] = [i, i + 1].map((k) => (k / sides) * 2 * Math.PI)
      f.tri(
        [x, y, z],
        [x + r * Math.sin(a), y, z + r * Math.cos(a)],
        [x + r * Math.sin(b), y, z + r * Math.cos(b)],
      )
    }
  }
  disc(hall.r + 0.35, 0.012, hall.x, hall.z)
  f.use('stone', 0xcfc6b5)
  f.lathe(
    basin.x,
    basin.z,
    [
      [0, basin.r],
      [0.4, basin.r],
      [0.4, basin.r],
      [0.43, basin.r - 0.03],
      [0.43, basin.r - 0.03],
      [0.43, basin.r - 0.2],
      [0.43, basin.r - 0.2],
      [0.05, basin.r - 0.22],
    ],
    48,
  )
  f.use('glaze', 0x2c3634)
  disc(basin.r - 0.2, 0.33, basin.x, basin.z)
  f.use('stone', 0xcfc6b5, 0.98)
  f.lathe(
    basin.x,
    basin.z,
    [
      [0.1, 0.16],
      [0.5, 0.13],
      [0.62, 0.3],
      [0.7, basin.inner],
      [0.7, basin.inner],
      [0.74, basin.inner],
      [0.74, basin.inner],
      [0.74, basin.inner - 0.06],
      [0.68, basin.inner - 0.1],
      [0.66, 0.1],
    ],
    40,
  )
  f.use('glaze', 0x33403d)
  disc(basin.inner - 0.09, 0.71, basin.x, basin.z, 36)
}

function rearFront(f: Form) {
  f.at(rear.x, 0, rear.z, rear.bearing, () => {
    f.use('stucco', plaster)
    const hole = ring(rear.arch, hall.spring).map(([x, y]) => [x + rear.off, y])
    f.slab(full(rearGable), -rear.thick, rear.thick, [hole], true)
    edging(f, rearGable, shoulder.rear, rear.thick, { behind: true })
  })
}

// Upright walls along a line, with a flat coping.
function wall(f: Form, [a, b]: readonly Point[], low: number, top: number, t = 0.28) {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
  const l = Math.hypot(dx, dz)
  f.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, (Math.atan2(dz, dx) * 180) / Math.PI, () =>
    f.box(0, low, 0, l + t, top - low, t),
  )
}
function prism(f: Form, line: readonly Point[], low: number, top: number, cap = true) {
  let area = 0
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    area += a * d - c * b
  })
  const pts = area > 0 ? [...line].reverse() : line
  pts.forEach(([a, b], i) => {
    const [c, d] = pts[(i + 1) % pts.length]
    f.quad([a, low, b], [c, low, d], [c, top, d], [a, top, b])
  })
  // The top is a slab laid on its back: x stays, y runs away from the viewer.
  if (cap)
    f.at(0, top, 0, 0, () => {
      const flat = new Form(1)
      flat.slab(
        pts.map(([x, z]) => [x, -z]),
        0,
        0,
      )
      const p = [...flat.parts.values()][0]
      for (let i = 0; i < p.count; i += 3) {
        const v = [0, 1, 2].map((k): XYZ => [p.p[(i + k) * 3], 0, -p.p[(i + k) * 3 + 1]])
        f.tri(v[0], v[1], v[2])
      }
    })
}
// A shut door of plain boards in a wall that runs from a to b.
function shut(f: Form, a: Point, b: Point, at: number, y: number, h: number, w = 0.95) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  f.at(
    a[0] + ((b[0] - a[0]) * at) / l,
    y,
    a[1] + ((b[1] - a[1]) * at) / l,
    (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
    () => {
      f.use('wood', blue)
      for (const x of [-w / 2 - 0.04, w / 2 + 0.04]) f.box(x, 0, 0.02, 0.09, h + 0.09, 0.09, 0.006)
      f.box(0, h, 0.02, w, 0.09, 0.09, 0.006)
      const n = 6
      for (let i = 0; i < n; i++) {
        f.use('wood', blue, 0.92 + 0.08 * f.random())
        f.box(-w / 2 + ((i + 0.5) * w) / n, 0.02, 0.012, w / n - 0.006, h - 0.02, 0.05, 0.004)
      }
      f.use('metal', 0x3a3a38)
      f.tube(
        [
          [w / 2 - 0.1, 1.02, 0.03],
          [w / 2 - 0.1, 1.02, 0.08],
          [w / 2 - 0.2, 1.02, 0.085],
        ],
        0.01,
        6,
      )
    },
  )
}

function court(f: Form) {
  const y = terrace
  f.use('stucco', plaster)
  wall(f, west, 0, wallTop)
  wall(f, westEnd, 0, wallTop)
  // The way in between them.
  wall(f, [west[1], westEnd[0]], 2.95, wallTop)
  prism(f, shed, 0, wallTop - 0.05)
  prism(f, north, 0, wallTop)
  f.use('stucco', plaster, 0.99)
  prism(f, kitchen, 0, 3.4)
  prism(f, annexe, 0, 3.12)
  shut(f, shed[1], shed[0], 0.95, 0.05, 2.2, 0.62)
  shut(f, kitchen[1], kitchen[0], 4.1, y, 2.2)
  shut(f, annexe[5], annexe[4], 1.2, y, 2.2)
  // The roof runs on over the posts to the north block.
  f.use('wood', timber[1])
  const cover: Point[] = [
    westEnd[0],
    westEnd[1],
    north[11],
    north[8],
    north[7],
    posts[1],
    posts[0],
    kitchen[1],
    kitchen[2],
  ]
  prism(f, cover, 3.2, 3.42)
  f.use('limewash', trowelled, 0.95)
  prism(
    f,
    cover.map(([a, b]): Point => [a, b]),
    3.18,
    3.2,
  )
  for (const p of posts) post(f, p, 3.2 - y)
  // A flat coping over every wall top.
  f.use('stone', 0xb7afa0)
  for (const line of [west, westEnd, [west[1], westEnd[0]]]) wall(f, line, wallTop, wallTop + 0.05, 0.36)
  // Five steps to the court, between the pier of the gable and the wall.
  f.at(rear.x, 0, rear.z, rear.bearing, () => {
    f.use('stone', 0xc9c0ae)
    const [l, r] = [-4.35, 4.6]
    for (let k = 0; k < flight.count; k++) {
      const z = flight.from - flight.tread * k
      const h = (terrace / flight.count) * (k + 1)
      f.box(
        (l + r) / 2,
        0,
        z - 0.25 - (k === flight.count - 1 ? 0.2 : 0),
        r - l,
        h,
        k === flight.count - 1 ? 0.9 : 0.5,
        0.012,
      )
    }
  })
  f.use('stone', 0xbfb6a5)
  const [a, b] = [trough.a, trough.b]
  wall(f, [a, b], y - 0.1, y + 0.45, trough.w)
  f.use('mud', 0x3b2f25)
  wall(f, [a, b], y + 0.45, y + 0.46, trough.w - 0.16)
}
function post(f: Form, [x, z]: Point, h: number) {
  f.use('limewash', 0xdcd5c7, f.vary(0.02))
  f.lathe(
    x,
    z,
    [
      [terrace, 0.17],
      [terrace + 0.06, 0.17],
      [terrace + 0.06, 0.17],
      [terrace + 0.09, 0.125],
      [terrace + h - 0.1, 0.112],
      [terrace + h - 0.1, 0.112],
      [terrace + h - 0.08, 0.15],
      [terrace + h, 0.15],
    ],
    20,
  )
}
// Two arms of a pergola meet at the corner of the court. Only the columns are on the plan.
function walk(f: Form) {
  const top = terrace + 2.5
  for (const [p, q] of pergola) {
    post(f, p, 2.5)
    post(f, q, 2.5)
  }
  f.use('wood', 0xa9a290)
  const rail = (a: Point, b: Point, y: number, w: number, d: number, over: number) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    f.bar([a[0] - u[0] * over, y, a[1] - u[1] * over], [b[0] + u[0] * over, y, b[1] + u[1] * over], w, d)
  }
  const [in4, out4] = [pergola[3][0], pergola[3][1]]
  rail(pergola[0][0], in4, top + 0.07, 0.1, 0.14, 0.4)
  rail(pergola[0][1], out4, top + 0.07, 0.1, 0.14, 0.4)
  rail(pergola[2][0], pergola[5][0], top + 0.07, 0.1, 0.14, 0.4)
  rail(in4, pergola[5][1], top + 0.07, 0.1, 0.14, 0.4)
  const across = (a: readonly [Point, Point], b: readonly [Point, Point], n: number) => {
    for (let i = 0; i <= n; i++) {
      const mix = (p: Point, q: Point): Point => [
        p[0] + ((q[0] - p[0]) * i) / n,
        p[1] + ((q[1] - p[1]) * i) / n,
      ]
      f.use('wood', 0xa9a290, f.vary(0.06))
      rail(mix(a[0], b[0]), mix(a[1], b[1]), top + 0.19, 0.06, 0.1, 0.35)
    }
  }
  across(pergola[0], pergola[3], 14)
  across(pergola[4], pergola[5], 5)
}

// Pictures and plants, in the frame of the building.
export function moranceGarden() {
  const hang = (name: string, line: number[][], tone: number) =>
    painting(
      name,
      line.map(([x, y]): [number, number] => [x, y]),
      0,
      0,
      -0.026,
      { tone },
    )
  hang('morance-fresque', boxes.fresque, 0xc9a78d)
  hang('morance-editions', boxes.editions, 0xc8aa91)
  hang('morance-fondeurs', boxes.fondeurs, 0xc9ae95)
  prints.forEach(([l, r, b, t], i) =>
    painting(
      'morance-print-' + (i + 1),
      rect(l - half, r - half, b, t) as [number, number][],
      0,
      0,
      -0.1,
      { tone: 0x9d978a },
    ),
  )
  for (const [x, z, r, h] of shrubs) bush(x, z, r, h)
  // Four bay trees stand clipped in low tubs.
  tubs.forEach(([x, z], i) => group(x, 0, z, 40 * i, () => bay(i)))
}
const bayHead = [
  { w: 0.58, h: 0.52, y: 1.05 },
  { w: 0.56, h: 0.5, y: 1.02 },
  { w: 0.6, h: 0.54, y: 1.05 },
  { w: 0.58, h: 0.52, y: 1.07 },
]
function bay(i: number) {
  const { w, h, y } = bayHead[i]
  globe(0, 0, w, h, y)
}
// Two tables and bentwood chairs of the coffee house stand by the lamp on the right.
function terraceSeats(f: Form) {
  for (const [x, z] of cafe.tables) {
    f.use('wood', 0x6b4636)
    f.lathe(
      x,
      z,
      [
        [0.7, 0],
        [0.7, 0.29],
        [0.7, 0.29],
        [0.715, 0.3],
        [0.728, 0.29],
        [0.73, 0],
      ],
      28,
    )
    f.use('metal', 0x2f302e)
    f.lathe(
      x,
      z,
      [
        [0, 0.2],
        [0.03, 0.17],
        [0.08, 0.035],
        [0.66, 0.026],
        [0.7, 0.09],
      ],
      16,
    )
  }
  for (const [x, z, turn] of cafe.chairs)
    f.at(x, 0, z, turn, () => {
      f.use('wood', 0x7a5c41)
      f.lathe(
        0,
        0,
        [
          [0.43, 0],
          [0.43, 0.18],
          [0.43, 0.18],
          [0.445, 0.195],
          [0.46, 0.185],
          [0.455, 0],
        ],
        24,
      )
      const leg = (a: number, b: number) =>
        f.tube(
          [
            [a * 0.13, 0.44, b * 0.13],
            [a * 0.16, 0.22, b * 0.165],
            [a * 0.18, 0, b * 0.2],
          ],
          0.012,
          7,
        )
      for (const e of [-1, 1]) (leg(e, 1), leg(e, -1))
      const loop = Array.from({ length: 15 }, (_, i): XYZ => {
        const t = (i / 14) * Math.PI
        return [0.165 * Math.cos(t), 0.45 + 0.44 * Math.sin(t) ** 0.7, -0.15 - 0.09 * Math.sin(t)]
      })
      f.tube(loop, 0.0125, 7)
      f.tube(
        loop.map(([a, b, c]): XYZ => [a * 0.62, 0.45 + (b - 0.45) * 0.72, c * 0.97]),
        0.0095,
        7,
      )
      f.tube(
        Array.from({ length: 17 }, (_, i): XYZ => [
          0.145 * Math.cos((i / 8) * Math.PI),
          0.23,
          0.15 * Math.sin((i / 8) * Math.PI),
        ]),
        0.007,
        6,
      )
    })
}
function tub(f: Form, x: number, z: number, i: number) {
  const [r, h] = [0.165, 0.19]
  const n = 14
  for (let k = 0; k < n; k++) {
    const [a, b] = [k, k + 1].map((e) => (e / n) * 2 * Math.PI)
    const at = (t: number, w: number, y: number): XYZ => [
      x + Math.sin(t) * r * w,
      y,
      z + Math.cos(t) * r * w,
    ]
    f.use('wood', 0x77705f, f.vary(0.14))
    f.quad(at(a + 0.02, 0.86, 0), at(b - 0.02, 0.86, 0), at(b - 0.02, 1, h), at(a + 0.02, 1, h))
    f.quad(at(a, 1, h), at(b, 1, h), at(b, 0.88, h), at(a, 0.88, h))
    f.quad(at(b, 0.88, h - 0.05), at(a, 0.88, h - 0.05), at(a, 0.88, h), at(b, 0.88, h))
  }
  f.use('metal', 0x3a3733)
  for (const y of [0.05, 0.2])
    f.lathe(
      x,
      z,
      [
        [y, r * (0.875 + 0.5 * y)],
        [y + 0.022, r * (0.89 + 0.5 * y)],
      ],
      18,
    )
  f.use('mud', 0x3b2f25)
  f.lathe(
    x,
    z,
    [
      [h - 0.045, r * 0.9],
      [h - 0.035, 0],
    ],
    14,
  )
  f.use('wood', 0x5d4e3d)
  f.tube(
    [
      [x, h - 0.05, z],
      [x + 0.012, 0.62, z],
      [x - 0.006, bayHead[i].y + 0.2, z],
    ],
    0.021,
    8,
  )
}
