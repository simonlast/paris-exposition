import { cloud } from './greceStain.ts'
import { wear } from './wear.ts'
import { Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { paper } from '../../kit/paintings.ts'
import { grow } from '../../plants/bedding.ts'
import { dice } from '../../plants/gardens.ts'
import { fromHome, gangway, house, upper, walkLevel } from '../../world/sunkenGarden.ts'

// The house of the Home du Jour, G 78 on plan VII, by the Société pour toutes constructions d'art
// moderne et pratique. The front, the dome of painted glass over the porch, the terrace, the boat
// and the gangway were measured in A45450 with the camera solved on the plan. Of the sides only the
// right one shows, edge on. Its openings are those of the plan. The left side, the back and the
// roof behind the gable are inferred, and the doors are shut.
const ochre = 0xc79340,
  cap = 0xe7d6aa,
  white = 0xe6dfcf,
  oak = 0x8a5a2c,
  dark = 0x1c1a17,
  blue = 0x55588a
type P = readonly [number, number]
// The outline of the gable, read off the plate: x to the right of the middle, and height.
const gable: P[] = [
  [-3.6, 5.62],
  [-3.4, 5.76],
  [-3.0, 5.87],
  [-2.26, 5.93],
  [-1.91, 5.94],
  [-1.64, 6.0],
  [-1.38, 6.16],
  [-1.03, 6.43],
  [-0.58, 6.64],
  [-0.14, 6.76],
  [0.3, 6.8],
  [0.75, 6.78],
  [1.1, 6.68],
  [1.46, 6.54],
  [1.77, 6.36],
  [1.99, 6.28],
  [2.28, 6.22],
  [2.6, 6.13],
  [2.89, 6.1],
  [3.2, 6.04],
  [3.47, 5.9],
  [3.6, 5.72],
]
const along = (line: readonly P[], x: number) => {
  const i = Math.max(1, line.findIndex(([a]) => a >= x) || 1)
  const [[a, b], [c, d]] = [line[i - 1], line[i]]
  return b + ((d - b) * (x - a)) / (c - a)
}
const clamp = (t: number) => Math.max(0, Math.min(1, t))
const smooth = (t: number) => t * t * (3 - 2 * t)
const { half, deep, floor, terrace, round, middle } = house
const bed = -2.5

// A plastered skin of upright strips. `at` gives its surface by place along and height, `holes` the
// openings of a strip as [foot, head]. An opening is a hole with sides `thick` deep.
function skin(
  f: Form,
  marks: number[],
  foot: number,
  head: (s: number) => number,
  at: (s: number, y: number) => XYZ,
  inward: (s: number, y: number) => XYZ,
  holes: { from: number; to: number; low: number; high: (s: number) => number }[] = [],
) {
  const stops = [...new Set([...marks, ...holes.flatMap((h) => [h.from, h.to])])].sort((a, b) => a - b)
  const inner = (s: number, y: number): XYZ => {
    const [p, q] = [at(s, y), inward(s, y)]
    return [p[0] + q[0], p[1] + q[1], p[2] + q[2]]
  }
  const normal = (s: number, y: number) => {
    const e = 0.04
    const [a, b, c, d] = [at(s - e, y), at(s + e, y), at(s, y - e), at(s, y + e)].map(
      (p) => new Vector3(...p),
    )
    return b.sub(a).cross(d.sub(c)).normalize()
  }
  const patch = (s: number, t: number, low: P, high: P) => {
    // Rows at the same heights in every strip, so that neighbours share their corners.
    const rows: P[] = [low]
    for (let y = -4; y < Math.min(...high) - 0.02; y += 0.5)
      if (y > Math.max(...low) + 0.02) rows.push([y, y])
    rows.push(high)
    for (let k = 1; k < rows.length; k++) {
      const spots: P[] = [
        [s, rows[k - 1][0]],
        [t, rows[k - 1][1]],
        [t, rows[k][1]],
        [s, rows[k][0]],
      ]
      const [a, b, c, d] = spots.map(([u, v]) => at(u, v)),
        [na, nb, nc, nd] = spots.map(([u, v]) => normal(u, v))
      const uv = spots.flatMap(([u, v]) => [u, v])
      f.tri(a, b, c, [na, nb, nc], uv.slice(0, 6))
      f.tri(a, c, d, [na, nc, nd], [uv[0], uv[1], uv[4], uv[5], uv[6], uv[7]])
    }
  }
  for (let i = 1; i < stops.length; i++) {
    const [s, t] = [stops[i - 1], stops[i]]
    if (t - s < 1e-5) continue
    const mid = (s + t) / 2
    let low: P = [foot, foot]
    for (const h of holes.filter((h) => h.from < mid && h.to > mid).sort((a, b) => a.low - b.low)) {
      patch(s, t, low, [h.low, h.low])
      low = [h.high(s), h.high(t)]
      f.quad(at(s, h.low), at(t, h.low), inner(t, h.low), inner(s, h.low))
      f.quad(inner(s, low[0]), inner(t, low[1]), at(t, low[1]), at(s, low[0]))
      if (h.from >= s - 1e-6) f.quad(at(s, h.low), inner(s, h.low), inner(s, low[0]), at(s, low[0]))
      if (h.to <= t + 1e-6) f.quad(inner(t, h.low), at(t, h.low), at(t, low[1]), inner(t, low[1]))
    }
    patch(s, t, low, [head(s), head(t)])
  }
}
const range = (a: number, b: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
// The plaster was laid by hand: broad swells of a centimetre.
const swell = (s: number, y: number) =>
  0.012 * Math.sin(1.7 * s + 0.9 * y) + 0.008 * Math.sin(3.1 * y - 2.3 * s + 1.1)
// None at the corners, where two walls have to meet without a gap.
const sideSwell = (s: number, y: number) => swell(s, y) * clamp(s / 0.3) * clamp((deep - 0.14 - s) / 0.3)

const porch = { left: -1.21, right: 1.31, back: -1.48, high: 2.42 }
const window = { left: 2.1, right: 2.76, low: 1.51, high: 2.2 }
// The right side swells out round its window like a bay. How far is read from A45450, along it from the plan.
const bay = { from: 0.35, to: 8.2, out: 1.05 }
const bulge = (v: number, y: number) => {
  const t = clamp((-v - bay.from) / (bay.to - bay.from))
  const top = clamp((y - 4.1) / 2.1)
  return bay.out * smooth(Math.min(1, 2 * Math.min(t, 1 - t) * 1.25)) * Math.sqrt(1 - 0.92 * top * top)
}
const arch = { from: 3.72, to: 5.18, low: 2.66, spring: 3.2 }
const doors = { from: 3.62, to: 5.28, low: floor, high: 2.36 }

function walls(f: Form) {
  f.use('plaster', ochre)
  const front = (s: number, y: number): XYZ => {
    // The corners are rounded.
    const e = Math.max(0, Math.abs(s) - (half - 0.16)) / 0.16
    return [s, y, -0.14 * (1 - Math.sqrt(Math.max(0, 1 - e * e))) + swell(s, y) * clamp(1 - e)]
  }
  const back = (): XYZ => [0, 0, -0.32]
  skin(
    f,
    [...gable.map(([x]) => x), ...range(-3.6, -3.44, 4), ...range(3.44, 3.6, 4)],
    bed,
    (s) => along(gable, s),
    front,
    back,
    [
      { from: porch.left, to: porch.right, low: floor, high: () => porch.high },
      { from: window.left, to: window.right, low: window.low, high: () => window.high },
      // The same room lies on the other side of the porch on the plan. Its window is inferred.
      { from: -window.right, to: -window.left, low: window.low, high: () => window.high },
    ],
  )
  // The right side, front to back.
  const right = (s: number, y: number): XYZ => [half + bulge(-s, y) + sideSwell(s, y), y, -0.14 - s]
  const eave = (s: number) => 5.72 - 0.12 * smooth(clamp(s / 2)) + 0.05 * Math.sin(s)
  const r = (arch.to - arch.from) / 2
  const over = (s: number) =>
    arch.spring + 0.62 * Math.sqrt(Math.max(0, 1 - ((s - arch.from - r) / r) ** 2))
  skin(
    f,
    [...range(0, deep - 0.14, 26), ...range(arch.from, arch.to, 10)],
    bed,
    eave,
    right,
    () => [-0.3, 0, 0],
    [
      { from: doors.from, to: doors.to, low: doors.low, high: () => doors.high },
      { from: arch.from, to: arch.to, low: arch.low, high: over },
    ],
  )
  const left = (s: number, y: number): XYZ => [-half - sideSwell(s, y), y, -deep + s]
  const wayIn = { from: deep - 5.45, to: deep - 4.45, high: 2.3 }
  skin(
    f,
    range(0, deep - 0.14, 14),
    bed,
    () => 5.62,
    left,
    () => [0.3, 0, 0],
    [{ from: wayIn.from, to: wayIn.to, low: floor, high: () => wayIn.high }],
  )
  skin(
    f,
    gable.map(([x]) => -x).reverse(),
    bed,
    (s) => along(gable, -s) - 0.3,
    (s, y) => [-s, y, -deep],
    () => [0, 0, 0.3],
  )
  // The top of the gable, its back, and the roof behind it, which follows its line.
  for (let i = 1; i < gable.length; i++) {
    const [[a, b], [c, d]] = [gable[i - 1], gable[i]]
    f.quad([a, b, 0], [c, d, 0], [c, d - 0.02, -0.34], [a, b - 0.02, -0.34])
    f.quad([c, d - 0.5, -0.34], [a, b - 0.5, -0.34], [a, b - 0.02, -0.34], [c, d - 0.02, -0.34])
    f.use('zinc', 0xa9a294)
    f.quad([a, b - 0.3, -0.34], [c, d - 0.3, -0.34], [c, d - 0.3, -deep], [a, b - 0.3, -deep])
    f.use('plaster', ochre)
  }
  // From the eave of the bay in to the roof.
  for (const [s, t] of range(0.2, deep - 0.14, 20).flatMap((s, i, all) =>
    i ? [[all[i - 1], s]] : [],
  )) {
    const [a, b] = [right(s, eave(s)), right(t, eave(t))]
    f.quad(a, b, [half - 0.2, 5.6, b[2]], [half - 0.2, 5.6, a[2]])
  }
  // Two pale caps on the shoulders, cream beside the white of the seat.
  f.use('plaster', cap)
  for (const [x, top] of [
    [-1.93, 6.55],
    [2.68, 6.9],
  ])
    f.lathe(
      x,
      -1.2,
      [
        [5.5, 0.35],
        [top - 0.52, 0.34],
        [top - 0.3, 0.23],
        [top - 0.12, 0.13],
        [top - 0.03, 0.06],
        [top, 0],
      ],
      18,
    )
  porchRoom(f)
  // The windows: brown frames, with the corners cut across by small bars.
  for (const e of [1, -1]) {
    const [a, b] = [window.left, window.right]
    const m = (e * (a + b)) / 2
    f.use('pane', dark)
    f.box(m, window.low, -0.24, b - a, window.high - window.low, 0.02)
    f.use('wood', oak, 0.8)
    for (const x of [a + 0.025, b - 0.025])
      f.box(e * x, window.low, -0.2, 0.05, window.high - window.low, 0.06)
    for (const y of [window.low, window.high - 0.05]) f.box(m, y, -0.2, b - a, 0.05, 0.06)
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        const [cx, cy] = [
          m + (x * (b - a)) / 2,
          (window.low + window.high) / 2 + (y * (window.high - window.low)) / 2,
        ]
        f.bar([cx - x * 0.2, cy - y * 0.04, -0.2], [cx - x * 0.04, cy - y * 0.2, -0.2], 0.028)
      }
  }
  // Side openings.
  {
    const x = (s: number, y: number) => right(s, y)[0] - 0.26
    f.use('pane', dark)
    const [a, b] = [arch.from, arch.to]
    for (const [s, t] of range(a, b, 10).flatMap((s, i, all) => (i ? [[all[i - 1], s]] : [])))
      f.quad(
        [x(s, 3), arch.low, -0.14 - s],
        [x(t, 3), arch.low, -0.14 - t],
        [x(t, 3), over(t), -0.14 - t],
        [x(s, 3), over(s), -0.14 - s],
      )
    f.quad(
      [x(doors.from, 1), floor, -0.14 - doors.from],
      [x(doors.to, 1), floor, -0.14 - doors.to],
      [x(doors.to, 1), doors.high, -0.14 - doors.to],
      [x(doors.from, 1), doors.high, -0.14 - doors.from],
    )
    f.use('wood', oak)
    for (const s of range(doors.from + 0.04, doors.to - 0.04, 4))
      f.box(x(s, 1) + 0.03, floor, -0.14 - s, 0.06, doors.high - floor, 0.07)
    for (const s of [a + 0.36, a + 0.73, a + 1.1])
      f.box(x(s, 3) + 0.03, arch.low, -0.14 - s, 0.05, over(s) - arch.low, 0.05)
    for (const y of [floor, 1.2, doors.high - 0.07])
      f.bar(
        [x(doors.from, 1) + 0.03, y + 0.035, -0.14 - doors.from],
        [x(doors.to, 1) + 0.03, y + 0.035, -0.14 - doors.to],
        0.07,
      )
    f.bar([x(a, 3) + 0.03, arch.spring, -0.14 - a], [x(b, 3) + 0.03, arch.spring, -0.14 - b], 0.05)
    // The balcony before them, a low wall on a slab.
    f.use('plaster', ochre)
    const edge = (k: number, out: number, y: number): XYZ => {
      const t = Math.PI * k
      return [half + 1.0 + out * Math.sin(t), y, -4.6 + 1.75 * Math.cos(t)]
    }
    const out = (k: number) => {
      const [a, b] = [1.75 * Math.sin(Math.PI * k), 1.02 * Math.cos(Math.PI * k)]
      return new Vector3(a, 0, b).normalize()
    }
    for (let i = 0; i < 28; i++) {
      const [k, l] = [i / 28, (i + 1) / 28]
      const [a, b, c, d] = [
        edge(k, 1.02, -0.35),
        edge(l, 1.02, -0.35),
        edge(l, 1.02, 1.33),
        edge(k, 1.02, 1.33),
      ]
      f.tri(a, b, c, [out(k), out(l), out(l)], [3 * k, -0.35, 3 * l, -0.35, 3 * l, 1.33])
      f.tri(a, c, d, [out(k), out(l), out(k)], [3 * k, -0.35, 3 * l, 1.33, 3 * k, 1.33])
      f.quad(edge(l, 0.88, 0.1), edge(k, 0.88, 0.1), edge(k, 0.88, 1.33), edge(l, 0.88, 1.33))
      f.quad(edge(k, 1.02, 1.33), edge(l, 1.02, 1.33), edge(l, 0.88, 1.33), edge(k, 0.88, 1.33))
      f.tri([half + 0.9, 0.1, -4.6], edge(k, 1, 0.1), edge(l, 1, 0.1))
      f.tri([half + 0.9, -0.35, -4.6], edge(l, 1.02, -0.35), edge(k, 1.02, -0.35))
    }
    // The door of the west side, shut.
    f.use('wood', oak, 0.8)
    f.box(-half + 0.24, floor, -4.95, 0.06, 2.12, 1)
    for (const z of [-5.2, -4.7]) f.box(-half + 0.2, floor + 0.2, z, 0.04, 1.7, 0.36)
  }
  // The spout at the corner of the roof and the iron scroll that held a lamp.
  f.use('plaster', ochre)
  f.tube(
    [
      [3.36, 5.4, -0.1],
      [3.52, 5.2, 0.22],
      [3.68, 4.98, 0.5],
    ],
    0.085,
    8,
  )
  f.use('metal', 0x2f2a24)
  f.tube(
    [
      [3.5, 5.22, 0.1],
      [3.45, 5.21, 0.3],
      [3.12, 5.21, 0.3],
      [3.08, 5.25, 0.3],
      [3.08, 5.6, 0.3],
      [3.12, 5.64, 0.3],
      [3.4, 5.65, 0.3],
      [3.44, 5.61, 0.3],
      [3.44, 5.42, 0.3],
      [3.4, 5.38, 0.3],
      [3.3, 5.38, 0.3],
      [3.25, 5.42, 0.3],
      [3.24, 5.47, 0.3],
    ],
    0.014,
    6,
  )
}
// The porch goes a metre and a half into the house, to three glazed doors.
function porchRoom(f: Form) {
  const { left, right, back, high } = porch
  f.use('plaster', ochre)
  f.quad([left, floor, 0], [left, floor, back], [left, high, back], [left, high, 0])
  f.quad([right, floor, back], [right, floor, 0], [right, high, 0], [right, high, back])
  f.quad([left, high, back], [right, high, back], [right, high, 0], [left, high, 0])
  f.quad([left, 2.2, back], [right, 2.2, back], [right, high, back], [left, high, back])
  f.use('stone', 0xb9a98a)
  f.quad([left, floor, 0], [right, floor, 0], [right, floor, back], [left, floor, back])
  // The room behind is nearly black in A45450. Under the panes the doors are closed with boards.
  for (const [finish, tone, y0, y1, z] of [
    ['plaster', 0x12100d, floor, 2.2, back - 0.12],
    ['pane', dark, 0.9, 2.2, back - 0.05],
    ['wood', 0x9a6a30, floor, 0.9, back - 0.03],
  ] as const) {
    f.use(finish, tone)
    f.quad([left, y0, z], [right, y0, z], [right, y1, z], [left, y1, z])
  }
  f.use('wood', 0x9a6a30, 0.9)
  for (const x of [left + 0.05, -0.41, 0.07, 0.85, right - 0.05]) f.box(x, floor, back, 0.1, 2.02, 0.09)
  for (const y of [floor, 0.86, 2.12]) f.box((left + right) / 2, y, back, right - left, 0.09, 0.08)
}
const rim = (r: number, a: number, y: number): XYZ => [middle + r * Math.cos(a), y, r * Math.sin(a)]
// The quarter dome over the porch: a ring, five ribs, and glass painted with birds between leaves.
const dome = { foot: 2.7, rise: 1.77, r: 1.96, under: 2.43 }
const ribs = [0.06, 0.968, Math.PI / 2, Math.PI - 0.968, Math.PI - 0.06]
const shell = (a: number, b: number, more = 0): XYZ => [
  middle + (dome.r + more) * Math.cos(b) * Math.cos(a),
  dome.foot + (dome.rise + more) * Math.sin(b),
  (dome.r + more) * Math.cos(b) * Math.sin(a),
]
function cover(f: Form) {
  const n = 40
  // Ring and ribs have the ochre of the wall (A45450), and are round, without a corner.
  f.use('plaster', ochre)
  const round = (q: XYZ[], n: XYZ[]) => {
    const m = n.map((v) => new Vector3(...v).normalize())
    f.tri(q[0], q[1], q[2], [m[0], m[1], m[2]])
    f.tri(q[0], q[2], q[3], [m[0], m[2], m[3]])
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = [(Math.PI * i) / n, (Math.PI * (i + 1)) / n]
    const [out, ins] = [2.12, 1.8]
    const [na, nb]: XYZ[] = [a, b].map((t): XYZ => [Math.cos(t), 0, Math.sin(t)])
    round(
      [rim(out, b, dome.under), rim(out, a, dome.under), rim(out, a, 2.68), rim(out, b, 2.68)],
      [nb, na, na, nb],
    )
    f.quad(rim(out, b, 2.68), rim(out, a, 2.68), rim(ins, a, 2.72), rim(ins, b, 2.72))
    f.quad(
      rim(out, a, dome.under),
      rim(out, b, dome.under),
      rim(ins, b, dome.under),
      rim(ins, a, dome.under),
    )
    f.quad(rim(ins, a, dome.under), rim(ins, b, dome.under), rim(ins, b, 2.72), rim(ins, a, 2.72))
  }
  // Ribs of one width from the ring to the wall.
  for (const a of ribs) {
    const w = a === ribs[0] || a === ribs[4] ? 0.09 : 0.15
    const side = [-Math.sin(a) * w, 0, Math.cos(a) * w]
    const spot = (t: number, e: number, more: number): XYZ => {
      const p = shell(a, t, more)
      return [p[0] + e * side[0], p[1], Math.max(0.005, p[2] + e * side[2])]
    }
    const steps = range(0, 1.5, 18)
    for (let k = 1; k < steps.length; k++) {
      const [s, t] = [steps[k - 1], steps[k]]
      const [ns, nt]: XYZ[] = [s, t].map((v): XYZ => [
        Math.cos(v) * Math.cos(a),
        (Math.sin(v) * dome.r) / dome.rise,
        Math.cos(v) * Math.sin(a),
      ])
      round([spot(s, 1, 0.07), spot(s, -1, 0.07), spot(t, -1, 0.07), spot(t, 1, 0.07)], [ns, ns, nt, nt])
      for (const e of [1, -1]) {
        const q: XYZ[] = [spot(s, e, 0.07), spot(t, e, 0.07), spot(t, e, -0.06), spot(s, e, -0.06)]
        if (e > 0) q.reverse()
        f.quad(q[3], q[2], q[1], q[0])
      }
    }
  }
  // Crown where they meet at the wall.
  f.box(middle, dome.foot + dome.rise - 0.1, 0.12, 0.62, 0.16, 0.26, 0.04)
  // Leads: three uprights and five bars in each bay, as the plate has them.
  f.use('metal', 0x35333a)
  for (let i = 1; i < ribs.length; i++) {
    const [a, b] = [ribs[i - 1], ribs[i]]
    const slim = 0.011
    for (const t of [0.303, 0.5, 0.697])
      f.tube(
        range(0, 1.12, 9).map((s) => shell(a + (b - a) * t, s, 0.004)),
        slim,
        4,
      )
    for (const s of [0.143, 0.395, 0.528, 0.777, 0.912])
      f.tube(
        range(a, b, 7).map((t) => shell(t, s, 0.004)),
        slim,
        4,
      )
  }
}
export function homeGlass() {
  const p: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const [wide, high] = [8, 10]
  for (let bayAt = 1; bayAt < ribs.length; bayAt++) {
    const [a, b] = [ribs[bayAt - 1], ribs[bayAt]]
    // The picture runs from the middle rib outwards on both sides.
    const flip = bayAt > 2
    for (const side of [0.012, -0.012]) {
      const n = p.length / 3
      for (let j = 0; j <= high; j++)
        for (let i = 0; i <= wide; i++) {
          const s = (j / high) * 1.5
          p.push(...shell(a + ((b - a) * i) / wide, s, side - 0.012))
          const u = flip ? i / wide : 1 - i / wide
          uv.push(0.02 + 0.96 * u, Math.min(0.985, 0.005 + s / ((64 * Math.PI) / 180)))
        }
      for (let j = 0; j < high; j++)
        for (let i = 0; i < wide; i++) {
          const k = n + j * (wide + 1) + i
          const q = [k, k + 1, k + wide + 2, k, k + wide + 2, k + wide + 1]
          index.push(...(side > 0 ? [q[0], q[2], q[1], q[3], q[5], q[4]] : q))
        }
    }
  }
  paper('home-dome', p, uv, index, { tone: 0x4d4a43 })
}

const seat = { r: 1.78, wall: 0.16, planter: 2.34 }
// Where the four posts stand on the round of the seat.
const posts = [1.094, 1.6, 2.067, 2.508]
// A strip of a round wall about the middle, from one bearing to the next, lit as a true round.
function curved(f: Form, r: number, a: number, b: number, low: P, high: P, inner = false) {
  const n = (t: number) => {
    const [p, q] = [rim(1, t, 0), rim(2, t, 0)]
    const s = inner ? -1 : 1
    return new Vector3(s * (q[0] - p[0]), 0, s * (q[2] - p[2]))
  }
  const [s, t] = inner ? [a, b] : [b, a]
  const [ls, lt, hs, ht] = inner
    ? [low[0], low[1], high[0], high[1]]
    : [low[1], low[0], high[1], high[0]]
  const [u, v] = [-r * a, -r * b].sort((p, q) => p - q)
  const [p, q, w, o] = [rim(r, s, ls), rim(r, t, lt), rim(r, t, ht), rim(r, s, hs)]
  f.tri(p, q, w, [n(s), n(t), n(t)], [u, ls, v, lt, v, ht])
  f.tri(p, w, o, [n(s), n(t), n(s)], [u, ls, v, ht, u, hs])
}
function deck(f: Form) {
  const n = 36
  const arc = (from: number, to: number, count: number, fn: (a: number, b: number) => void) =>
    range(from, to, count).forEach((b, i, all) => i && fn(all[i - 1], b))
  // The round terrace stands in the pond, ochre with a pale edge.
  arc(0, Math.PI, n, (a, b) => {
    f.use('plaster', ochre)
    curved(f, round, a, b, [bed, bed], [terrace - 0.05, terrace - 0.05])
    f.use('stone', white, 0.95)
    curved(f, round + 0.03, a, b, [terrace - 0.05, terrace - 0.05], [terrace, terrace])
    f.tri([middle, terrace, 0], rim(round + 0.03, b, terrace), rim(round + 0.03, a, terrace))
  })
  // The seat before the porch, a step up, in a white wall with a planter at its foot.
  const [from, to] = [0.96, Math.PI - 0.96]
  f.use('limewash', white)
  const face = (r: number, low: number, high: number, a: number, b: number, inner = false) =>
    curved(f, r, a, b, [low, low], [high, high], inner)
  arc(from, to, 20, (a, b) => {
    face(seat.r, terrace, 0.33, a, b)
    face(seat.r - seat.wall, floor, 0.33, a, b, true)
    f.quad(
      rim(seat.r, b, 0.33),
      rim(seat.r, a, 0.33),
      rim(seat.r - seat.wall, a, 0.33),
      rim(seat.r - seat.wall, b, 0.33),
    )
    face(seat.planter, terrace, -0.18, a, b)
    face(seat.planter - 0.1, -0.3, -0.18, a, b, true)
    f.quad(
      rim(seat.planter, b, -0.18),
      rim(seat.planter, a, -0.18),
      rim(seat.planter - 0.1, a, -0.18),
      rim(seat.planter - 0.1, b, -0.18),
    )
    f.use('mud', 0x3a2f25)
    f.quad(
      rim(seat.planter - 0.1, b, -0.25),
      rim(seat.planter - 0.1, a, -0.25),
      rim(seat.r, a, -0.25),
      rim(seat.r, b, -0.25),
    )
    f.use('limewash', white)
  })
  // Its two ends, and the floor.
  for (const e of [1, -1]) {
    const x = (v: number) => middle + e * v
    f.box(x(1.03), terrace, 1.85, 0.12, 0.32, 0.55, 0.02)
    f.box(x(0.99), terrace, 0.95, 0.12, 0.83, 1.05, 0.02)
    // Steps from the terrace up to the landing by the door.
    const [l, r] = [1.05, 2.12]
    for (let k = 0; k < 6; k++)
      f.box(
        x((l + r) / 2),
        terrace,
        0.62 + (5 - k) * 0.135,
        r - l,
        ((k + 1) * (floor - terrace)) / 6,
        1.24 - 0,
        0.012,
      )
    // A box of flowers along the front of the house.
    f.box(x((1.1 + 3.4) / 2), terrace, 0.44, 2.3, 0.82, 0.09, 0.015)
    f.use('mud', 0x3a2f25)
    f.box(x((1.1 + 3.4) / 2), terrace, 0.2, 2.26, 0.74, 0.42)
    f.use('limewash', white)
  }
  f.use('stone', 0xb9a98a)
  arc(from - 0.35, to + 0.35, 20, (a, b) =>
    f.tri([middle, floor, 0], rim(seat.r - 0.1, b, floor), rim(seat.r - 0.1, a, floor)),
  )
  f.quad(
    [middle - 1.1, floor, 0],
    [middle + 1.1, floor, 0],
    [middle + 1.1, floor, 0.95],
    [middle - 1.1, floor, 0.95],
  )
  // Four round-headed posts with two rails between them, not evenly set.
  for (const a of posts) {
    const [x, , z] = rim(seat.r - seat.wall / 2, a, 0)
    f.use('limewash', white)
    f.lathe(
      x,
      z,
      [
        [0.3, 0.21],
        [0.36, 0.195],
        [0.42, 0.183],
        [0.5, 0.175],
        [0.7, 0.168],
        [1.08, 0.165],
        [1.15, 0.153],
        [1.2, 0.125],
        [1.232, 0.08],
        [1.245, 0],
      ],
      16,
    )
  }
  f.use('metal', 0x24221f)
  posts.forEach((b, i) => {
    if (!i) return
    const a = posts[i - 1]
    for (const y of [0.98, 0.42])
      f.tube(
        range(a, b, 4).map((t) => rim(seat.r - 0.08, t, y)),
        0.012,
        5,
      )
    for (const t of range(a, b, 6).slice(1, -1))
      f.tube([rim(seat.r - 0.08, t, 0.42), rim(seat.r - 0.08, t, 0.98)], 0.007, 4)
  })
  // The high wall that closes the terrace on the right, round at its end.
  f.use('plaster', ochre)
  const high = (a: number) => {
    const t = clamp((0.84 - a) / 0.16)
    return terrace + 0.42 + 0.44 * Math.sqrt(1 - (1 - t) ** 2)
  }
  arc(-0.02, 0.84, 17, (a, b) => {
    const [p, q] = [high(a), high(b)]
    curved(f, round + 0.04, a, b, [bed, bed], [p, q])
    curved(f, round - 0.14, a, b, [terrace, terrace], [p, q], true)
    f.quad(
      rim(round + 0.04, b, q),
      rim(round + 0.04, a, p),
      rim(round - 0.14, a, p),
      rim(round - 0.14, b, q),
    )
  })
  f.quad(
    rim(round - 0.14, 0.84, terrace),
    rim(round + 0.04, 0.84, terrace),
    rim(round + 0.04, 0.84, high(0.84)),
    rim(round - 0.14, 0.84, high(0.84)),
  )
  for (const x of [-0.42, 0.42]) chair(f, x + 0.03, 0.85, x * 30)
}
// Two round-backed armchairs of cane behind the rail. Only their backs show.
function chair(f: Form, x: number, z: number, bearing: number) {
  f.at(x, floor, z, bearing, () => {
    f.use('wood', 0x9a8562)
    const hoop = range(0, Math.PI, 12).map((t): XYZ => [
      0.27 * Math.cos(t),
      0.55 + 0.42 * Math.sin(t),
      0.22,
    ])
    f.tube([[0.27, 0, 0.2], ...hoop, [-0.27, 0, 0.2]], 0.014, 6)
    for (const t of range(0.5, Math.PI - 0.5, 6))
      f.tube(
        [
          [0.2 * Math.cos(t), 0.42, 0.2],
          [0.27 * Math.cos(t), 0.55 + 0.42 * Math.sin(t), 0.22],
        ],
        0.006,
        4,
      )
    f.lathe(
      0,
      0,
      [
        [0.38, 0],
        [0.38, 0.26],
        [0.42, 0.27],
        [0.43, 0.25],
        [0.43, 0],
      ],
      16,
    )
    for (const e of [-1, 1])
      f.tube(
        [
          [e * 0.22, 0, -0.2],
          [e * 0.23, 0.4, -0.18],
        ],
        0.014,
        6,
      )
  })
}
const rope = (f: Form, a: XYZ, b: XYZ, sag: number, r = 0.008) =>
  f.tube(
    range(0, 1, 9).map((t): XYZ => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t),
      a[2] + (b[2] - a[2]) * t,
    ]),
    r,
    5,
  )
function bridge(f: Form) {
  const [l, r, near, far] = gangway.landing
  const { top, start, foot, wide } = gangway
  const [, end] = fromHome(...foot)
  const low = walkLevel(end) + 0.05
  // Worn planks with a finger's gap between them, no two alike.
  const plank = () => f.use('wood', 0xcfc7b4, 0.86 + 0.24 * f.random())
  for (const z of range(near + 0.06, far - 0.06, 11)) {
    plank()
    f.box((l + r + 0.55) / 2, top - 0.03, z, r - l + 0.55, 0.03, 0.094, 0.004)
  }
  f.use('wood', 0xcfc7b4)
  f.box((l + r) / 2, top - 0.17, far - 0.05, r - l, 0.14, 0.07)
  const [dx, dz] = [foot[0] - start[0], foot[1] - start[1]]
  const long = Math.hypot(dx, dz)
  const [ux, uz] = [dx / long, dz / long]
  const spot = (t: number, s: number, up = 0): XYZ => [
    start[0] + ux * t - uz * s,
    top + ((low - top) * t) / long + up,
    start[1] + uz * t + ux * s,
  ]
  for (let k = 0; k * 0.113 < long; k++) {
    const t = k * 0.113 + 0.055
    plank()
    f.bar(spot(t - 0.046, 0, -0.015), spot(t + 0.046, 0, -0.015), wide + 0.03 * f.random(), 0.03)
  }
  f.use('wood', 0x9c937f)
  for (const s of [-0.4, 0.4]) f.bar(spot(0, s, -0.09), spot(long, s, -0.09), 0.07, 0.12)
  f.use('wood', 0xe3ddcf)
  const posts: XYZ[] = [
    [0.93, top, far - 0.06],
    [1.9, top, near + 0.3],
    spot(0.95, wide / 2 - 0.02),
    spot(1.0, -wide / 2 + 0.02),
  ]
  const heads = posts.map(([x, y, z], i): XYZ => [x + (i > 1 ? 0.05 : 0), y + 0.97, z])
  posts.forEach(([x, y, z], i) => f.bar([x, y - 0.05, z], heads[i], 0.085))
  // White ropes. As cloth they came out black.
  f.use('plaster', 0xe6e0d2)
  const tie = (i: number): XYZ => [heads[i][0], heads[i][1] - 0.06, heads[i][2]]
  rope(f, tie(0), tie(2), 0.09, 0.012)
  rope(f, tie(1), tie(3), 0.1, 0.012)
  rope(f, tie(2), spot(long - 0.1, wide / 2 - 0.05), 0.02, 0.01)
  rope(f, tie(3), spot(long - 0.1, -wide / 2 + 0.05), 0.02, 0.01)
  // Two blue mooring posts with dented iron caps.
  for (const [x, z] of [
    [1.51, 4.75],
    [2.64, 3.3],
  ]) {
    // Painted thickly, without grain on the plate.
    f.use('plaster', blue)
    f.box(x, bed, z, 0.12, 1.02 - bed, 0.12, 0.012)
    f.use('metal', 0x2a2422)
    f.box(x, 1.0, z, 0.128, 0.2, 0.128, 0.005)
    f.box(x, 1.2, z, 0.2, 0.03, 0.2, 0.006)
  }
}
// The small sailing boat along the terrace, of varnished planks, with its mast raked.
function boat(f: Form) {
  const [stern, bow] = [-1.0, 1.8]
  const water = upper.level
  const z0 = 4.95
  const beam = (t: number) =>
    0.56 * (0.72 + 0.28 * Math.sin(Math.min(1, t * 1.7) * Math.PI * 0.5)) * Math.sqrt(1 - t ** 3.2)
  // The end to the left stands a hand higher, read at three places along the gunwale.
  const sheer = (t: number) => -0.74 - 0.33 * t + 0.06 * (2 * t - 1) ** 2
  const planks = 7
  const hull = (t: number, k: number, e: number): XYZ => {
    const s = k / planks
    const y = sheer(t) - (sheer(t) - (water - 0.14)) * (1 - Math.cos((s * Math.PI) / 2)) * 1
    return [
      stern + (bow - stern) * t + 0.12 * s * (t > 0.9 ? -1 : (1 - t) ** 3),
      sheer(t) - (sheer(t) - (water - 0.14)) * s,
      z0 + e * beam(t) * Math.sqrt(1 - s ** 2.6) * (y ? 1 : 1),
    ]
  }
  const ts = range(0, 0.999, 18)
  for (const e of [1, -1])
    for (let k = 0; k < planks; k++) {
      f.use('oak', k ? 0x9a7443 : 0x74451f, f.vary(0.08))
      for (let i = 1; i < ts.length; i++) {
        const [s, t] = [ts[i - 1], ts[i]]
        const lap = (p: XYZ, d: number): XYZ => [p[0], p[1], p[2] + e * d]
        const q: XYZ[] = [
          lap(hull(s, k + 1, e), 0.012),
          lap(hull(t, k + 1, e), 0.012),
          hull(t, k, e),
          hull(s, k, e),
        ]
        if (e < 0) q.reverse()
        // Bent planks: lit by the run of the hull, not face by face.
        const lit = (u: number) => {
          const [a, b] = [
            hull(Math.max(0, u - 0.03), k + 0.5, e),
            hull(Math.min(1, u + 0.03), k + 0.5, e),
          ]
          const [c, d] = [hull(u, k + 1, e), hull(u, k, e)]
          const n = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
          n.cross(new Vector3(d[0] - c[0], d[1] - c[1], d[2] - c[2])).normalize()
          return n.z * e < 0 ? n.negate() : n
        }
        const [ns, nt] = [lit(s), lit(t)]
        const nq = e > 0 ? [ns, nt, nt, ns] : [ns, nt, nt, ns].reverse()
        const along = (i: number) => [q[i][0], q[i][1]]
        f.tri(q[0], q[1], q[2], [nq[0], nq[1], nq[2]], [...along(0), ...along(1), ...along(2)])
        f.tri(q[0], q[2], q[3], [nq[0], nq[2], nq[3]], [...along(0), ...along(2), ...along(3)])
        q.reverse()
        const inn = q.map((p): XYZ => lap(p, -0.02))
        f.quad(inn[0], inn[1], inn[2], inn[3])
      }
    }
  f.use('wood', 0xb08a54)
  // Transom, deck forward and gunwale.
  for (let k = 0; k < planks; k++) {
    const [a, b, c, d] = [hull(0, k + 1, -1), hull(0, k + 1, 1), hull(0, k, 1), hull(0, k, -1)]
    f.quad(a, b, c, d)
    f.quad(d, c, b, a)
  }
  // The corners where the planks end, or light shows between their laps.
  f.use('oak', 0x74451f)
  for (const e of [1, -1])
    f.tube(
      range(0, planks, 2 * planks).map((k) => hull(0, k, e)),
      0.02,
      6,
    )
  f.use('wood', 0xa06a36)
  for (let i = 8; i < ts.length; i++) {
    const [s, t] = [ts[i - 1], ts[i]]
    const top = (t: number, e: number): XYZ => [hull(t, 0, e)[0], sheer(t) - 0.02, hull(t, 0, e)[2]]
    f.quad(top(s, 1), top(t, 1), top(t, -1), top(s, -1))
  }
  for (const e of [1, -1])
    f.tube(
      ts.map((t) => hull(t, 0, e)),
      0.022,
      6,
    )
  f.box(stern + 0.75, -0.98, z0, 0.24, 0.03, 0.95, 0.006)
  f.use('wood', 0xa87a42)
  const [foot, head]: XYZ[] = [
    [-0.19, -1.1, z0],
    [0.16, 2.78, z0],
  ]
  f.tube([foot, head], (t) => 0.045 - 0.018 * t, 8)
  f.use('wood', 0xded6c6)
  f.tube(
    [
      [-1.72, -0.6, z0 + 0.15],
      [-0.35, -0.72, z0 + 0.05],
    ],
    0.026,
    6,
  )
  f.use('cloth', 0xcfc6b2)
  const at = (t: number): XYZ => [
    foot[0] + (head[0] - foot[0]) * t,
    foot[1] + (head[1] - foot[1]) * t,
    z0,
  ]
  rope(f, at(0.86), [-1.55, -0.62, z0 + 0.14], 0.02, 0.009)
  rope(f, at(0.8), hull(0.48, 0, 1), 0.01, 0.008)
  rope(f, at(0.8), hull(0.21, 0, -1), 0.01, 0.008)
  // A small flag that hangs down along the mast. Its colours don't show.
  f.use('cloth', 0xa9a196)
  for (let i = 0; i < 9; i++) {
    const [y, Y] = [2.68 - i * 0.11, 2.68 - (i + 1) * 0.11]
    const w = (k: number) =>
      0.05 + 0.1 * Math.sin(Math.min(1, k / 4) * 1.57) - 0.012 * k + 0.02 * Math.sin(k * 2.1)
    const x = (yy: number) =>
      foot[0] + ((head[0] - foot[0]) * (yy - foot[1])) / (head[1] - foot[1]) + 0.03
    for (const s of [0, 1]) {
      const dz = (j: number) => 0.025 * Math.sin(3 * j + 2 * s)
      const q: XYZ[] = [
        [x(Y) + s * w(i + 1) * 0.5, Y, z0 + dz(i + 1)],
        [x(Y) + (s + 1) * w(i + 1) * 0.5, Y, z0 - dz(i + 1)],
        [x(y) + (s + 1) * w(i) * 0.5, y, z0 - dz(i)],
        [x(y) + s * w(i) * 0.5, y, z0 + dz(i)],
      ]
      f.quad(q[0], q[1], q[2], q[3])
      f.quad(q[3], q[2], q[1], q[0])
    }
  }
}
export function homeDuJour() {
  const f = new Form(78)
  walls(f)
  cover(f)
  deck(f)
  bridge(f)
  boat(f)
  stained(f)
  return f
}
// The white terrace is no longer clean on the plate: grey clouds, splashes of earth at the foot of each
// wall and under the planters, and rain that ran from the edges.
function stained(f: Form) {
  const step = (a: number, b: number, v: number) => Math.min(1, Math.max(0, (v - a) / (b - a)))
  for (const finish of ['limewash', 'stone'] as const)
    wear(f, finish, 0.16, (x, y, z, up) => {
      const u = x * 1.13 + z * 1.37 + 40
      const wide = step(0.42, 0.7, cloud(u * 1.6, y * 1.9 + 5))
      const fine = step(0.5, 0.72, cloud(u * 7.3 + 29, y * 6.1 + 17))
      const run = step(0.46, 0.7, cloud(u * 6.5 + 13, y * 0.8 + 3))
      const wall = 1 - Math.min(1, Math.abs(up) * 1.4)
      return 1.0 - 0.22 * wide - 0.2 * fine - 0.28 * run * wall
    })
}
// Violets and pansies in the planters, more leaf than flower, and roses up the posts.
export function homePlants() {
  const r = dice(78, 7)
  const violet = [0x5b4a86, 0x6d5a9c, 0x4a3d74, 0x8b7bb0]
  // Both stand a foot high and lean over the edge (A45450).
  const spots: XYZ[] = []
  for (let i = 0; i < 66; i++)
    spots.push(rim(seat.r + 0.12 + 0.34 * r(), 0.95 + (Math.PI - 1.9) * ((i + 0.5) / 66), -0.27))
  for (const e of [1, -1])
    for (let i = 0; i < 40; i++)
      spots.push([middle + e * (1.15 + 2.2 * ((i + 0.5) / 40)), 0.23, 0.1 + 0.28 * r()])
  grow(
    'petunia',
    spots
      .filter((_, i) => i % 7 < 1)
      .map(([x, y, z], i) => ({
        x,
        y,
        z,
        size: 0.55 + 0.25 * r(),
        height: 0.8 + 0.55 * r(),
        turn: 6.3 * r(),
        shade: 0.35 + 0.3 * r(),
        colour: violet[i % 4],
      })),
  )
  grow(
    'foliage',
    spots
      .filter((_, i) => i % 7 > 0)
      .map(([x, y, z]) => ({
        x,
        y,
        z,
        size: 0.46 + 0.22 * r(),
        height: 0.6 + 0.4 * r(),
        shade: 0.7 + 0.3 * r(),
        turn: 6.3 * r(),
      })),
  )
  grow(
    'ivy',
    spots
      .filter((_, i) => i % 3 === 0)
      .map(([x, y, z]) => ({
        x,
        y: y + 0.02,
        z: z + 0.04,
        size: 0.5 + 0.3 * r(),
        shade: 0.6 + 0.35 * r(),
        turn: 6.3 * r(),
      })),
  )
  // Thin strands climb the post on the right to its head and its outer side is in leaves, the left one is barer, and a few
  // sprigs start on the inner ones (A45450).
  posts.forEach((a, i) => {
    const [high, count] = [
      [1.05, 40],
      [0.4, 9],
      [0.45, 9],
      [1.05, 26],
    ][i]
    for (let k = 0; k < count; k++) {
      const t = r()
      // Wide at its foot, and round the post at its outer side.
      const across = (i ? 0.2 : 0.26) * (1.25 - 0.7 * t) * (r() - 0.5) - (i ? 0 : 0.055)
      const [x, y, z] = rim(seat.r + 0.13 - 1.2 * Math.abs(across), a + across, -0.2 + (high + 0.2) * t)
      grow('ivy', [
        { x, y, z, size: 0.3 + 0.2 * r(), shade: 0.35 + 0.5 * r(), turn: 0.9 * (r() - 0.5) - across },
      ])
    }
  })
}
