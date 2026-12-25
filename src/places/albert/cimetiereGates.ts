import type { Form, XYZ } from '../cours/form.ts'
import { letters } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'
import { east, edge, lodge, sides, west } from './cimetierePlan.ts'

// The two ways into the graveyard. The granite arch to the village place is measured on a view
// of it from the front, the gate beside the marble mason's house on ministry notice 00159200.
const granite = [0xbab5a9, 0xc3beb2, 0xb3aea3, 0xc0bbb0, 0xb8b4aa]
const iron = 0x23241f

// Blocks of one course, each a hair apart from the next.
function stones(
  f: Form,
  l: number,
  r: number,
  y: number,
  h: number,
  z: number,
  d: number,
  joints: number[] = [],
) {
  const marks = [l, ...joints, r]
  for (let i = 0; i < marks.length - 1; i++) {
    f.use('stone', granite[Math.floor(f.random() * granite.length)], f.vary(0.03))
    f.box((marks[i] + marks[i + 1]) / 2, y, z, marks[i + 1] - marks[i] - 0.007, h - 0.007, d, 0.008)
  }
}

export function westGate(f: Form) {
  // Bearing 90: along the front to the south, which is to the right of someone coming in.
  f.at(west.x, 0, west.z, 90, () => {
    f.use('stone', 0x8d887d)
    for (const s of [-1, 1]) f.box(s * 1.75, 0, 0, 1.86, 1.3, 0.34)
    for (const s of [-1, 1]) {
      const q = (a: number, b: number): [number, number] => (s < 0 ? [-b, -a] : [a, b])
      const lay = (
        a: number,
        b: number,
        y: number,
        h: number,
        z: number,
        d: number,
        joints: number[] = [],
      ) =>
        stones(
          f,
          ...q(a, b),
          y,
          h,
          z,
          d,
          joints.map((j) => s * j),
        )
      // Jamb of the arch in six courses. Its inner edge leans back from the opening.
      const inner = (y: number) => 0.95 - Math.max(0, y - 1.0) * 0.105
      const rows = [0, 0.36, 0.73, 1.07, 1.4, 1.74, 2.05, 2.42, 2.76]
      for (let i = 0; i < rows.length - 1; i++) {
        const [a, b] = [rows[i] + 0.0035, rows[i + 1] - 0.0035]
        // Above the shoulder the pier is narrower, in a hollow curve.
        const outer = (y: number) =>
          y < 1.75 ? 1.74 : y < 2.05 ? 1.35 + 0.39 * ((2.05 - y) / 0.31) ** 1.35 : 1.35
        const mid = i < 5 && i % 2 === 0 && i !== 3 ? 1.36 : 0
        const piece = (l: (y: number) => number, r: (y: number) => number) => {
          f.use(
            'stone',
            granite[(i * 3 + (s > 0 ? 1 : 0) + (mid ? 2 : 0)) % granite.length],
            f.vary(0.03),
          )
          const steps = i === 5 ? 6 : 1
          const ys = Array.from({ length: steps + 1 }, (_, k) => a + ((b - a) * k) / steps)
          f.slab(
            [...ys.map((y) => [s * l(y), y]), ...ys.map((y) => [s * r(y), y]).reverse()],
            -0.25,
            0.5,
            [],
            true,
          )
        }
        if (mid) {
          piece(inner, () => mid - 0.0035)
          piece(() => mid + 0.0035, outer)
        } else piece(inner, outer)
      }
      // A splayed reveal inside the jamb, lighter where the chisel dressed it.
      f.use('stone', 0xc9c4b8)
      f.slab(
        [
          [s * inner(0), 0.4],
          [s * (inner(0) - 0.07), 0.4],
          [s * (inner(2.6) - 0.05), 2.62],
          [s * inner(2.6), 2.62],
        ],
        -0.12,
        0.24,
        [],
        true,
      )
      // Rounded stones that keep the carts off.
      f.use('stone', 0xbdb8ad)
      f.lathe(
        s * 0.93,
        0.3,
        [
          [0, 0.125],
          [0.36, 0.105],
          [0.44, 0.09],
          [0.485, 0.055],
          [0.5, 0],
        ],
        16,
      )
      // The wing beside it, then a lower one that stands forward.
      lay(1.75, 2.26, 0, 0.37, 0.0, 0.42)
      lay(1.75, 2.26, 0.37, 0.36, 0.0, 0.42, [1.98])
      lay(1.75, 2.26, 0.73, 0.34, 0.0, 0.42)
      lay(1.75, 2.26, 1.07, 0.34, 0.0, 0.42)
      lay(1.75, 2.26, 1.41, 0.32, 0.0, 0.42)
      lay(1.86, 2.76, 0, 0.38, 0.12, 0.5, [2.3])
      lay(1.86, 2.76, 0.38, 0.36, 0.12, 0.5)
      lay(1.86, 2.76, 0.74, 0.59, 0.12, 0.5)
      f.use('stone', 0xc6c1b6)
      f.box(s * 2.44, 1.33, 0.13, 0.68, 0.11, 0.56, 0.012)
      // A quarter round seat in the corner.
      f.at(s * 1.72, 0, 0.24, 0, () => {
        const wedge = (r: number) => [
          [0, 0],
          ...Array.from({ length: 9 }, (_, i) => [
            -s * r * Math.cos((i * Math.PI) / 16),
            r * Math.sin((i * Math.PI) / 16),
          ]),
        ]
        f.use('stone', 0xb6b1a6)
        const flat = (r: number, y0: number, y1: number) => {
          const line = wedge(r)
          const at = (i: number, y: number): XYZ => [line[i][0], y, line[i][1]]
          for (let i = 1; i < line.length - 1; i++) {
            const [a, b] = s > 0 ? [i + 1, i] : [i, i + 1]
            f.quad(at(b, y0), at(a, y0), at(a, y1), at(b, y1))
            f.quad(at(a, y0), at(b, y0), at(b, y1), at(a, y1))
            f.tri(at(0, y1), at(b, y1), at(a, y1))
            f.tri(at(0, y1), at(a, y1), at(b, y1))
          }
        }
        flat(0.36, 0, 0.35)
        f.use('stone', 0xc6c1b6)
        flat(0.43, 0.35, 0.42)
      })
    }
    // The lintel in two long stones and a raised middle.
    f.use('stone', 0xb4afa4)
    f.box(0, 2.62, 0, 1.64, 0.17, 0.46, 0.01)
    stones(f, -1.51, 1.51, 2.78, 0.2, 0.02, 0.62, [-0.86, 0.86])
    f.use('stone', 0xc2bdb1)
    f.box(0, 2.98, 0.0, 1.68, 0.095, 0.56, 0.012)
    // Two lines on the south wing are clear enough to read: the granite workers built it. The
    // names below and the notices on the jambs are not, so those stones are left blank.
    f.use('plaster', 0x5d5850)
    letters(f, 'PAR LES MEMBRES ADHERENTS', 2.31, 1.17, 0.374, 0.8, 0.035, 0.006, 0.003)
    letters(f, 'DU SYNDICAT DES GRANITIERS DE FRANCE', 2.31, 1.1, 0.374, 0.84, 0.033, 0.005, 0.003)
    // The north leaf is shut, the south one stands open into the graveyard.
    f.at(-0.9, 0, -0.05, 0, () => leaf(f, 1))
    f.at(0.9, 0, -0.05, -78, () => f.at(0, 0, 0, 180, () => leaf(f, 1)))
  })
}
// One leaf of the iron gate, hung at x 0. Hoops above, a row of rings, plain bars.
function leaf(f: Form, _side: number) {
  const w = 0.87
  f.use('metal', iron)
  const top = (x: number) => 1.6 + 0.1 * Math.sin((x / w) * Math.PI * 0.5)
  for (const x of [0.02, w]) f.box(x, 0.06, 0, 0.032, top(x) - 0.06, 0.032, 0.003)
  for (const y of [0.1, 0.42, 1.18, 1.36]) f.box(w / 2, y, 0, w, 0.022, 0.026, 0.002)
  const n = 8
  for (let i = 1; i < n; i++) f.box((i * w) / n, 0.1, 0, 0.014, top((i * w) / n) - 0.1, 0.014)
  f.tube(
    Array.from({ length: 11 }, (_, i): XYZ => [(i * w) / 10, top((i * w) / 10), 0]),
    0.013,
    6,
  )
  for (let i = 0; i < 4; i++) {
    const c = ((i + 0.5) * w) / 4
    const hoop = (y: number, r: number, from: number, to: number) =>
      f.tube(
        Array.from({ length: 13 }, (_, k): XYZ => {
          const a = from + ((to - from) * k) / 12
          return [c + r * Math.cos(a), y + r * Math.sin(a), 0.012]
        }),
        0.007,
        5,
      )
    hoop(0.44, 0.1, 0, Math.PI)
    hoop(1.27, 0.078, 0, 2 * Math.PI)
    hoop(1.38, 0.1, 0, Math.PI)
  }
}

export function eastGate(f: Form) {
  // Bearing 90 again. The face with the lanterns and the bench looks into the graveyard.
  const { pier, gate, arcade } = lodge
  f.at(east.x, 0, east.z, 90, () => {
    const render = 0xcdc7b8
    const post = (x: number) => {
      f.use('stucco', render, f.vary(0.03))
      f.box(x, 0, 0, pier, 2.12, pier, 0.015)
      f.use('stone', 0xb0aa9d)
      f.box(x, 0, 0, pier + 0.06, 0.16, pier + 0.06, 0.02)
      f.box(x, 2.12, 0, pier + 0.02, 0.16, pier + 0.02, 0.01)
      // Pointed cap.
      const r = pier / 2 + 0.035
      f.box(x, 2.28, 0, 2 * r, 0.05, 2 * r, 0.006)
      const c: XYZ[] = [
        [x - r, 2.33, r],
        [x + r, 2.33, r],
        [x + r, 2.33, -r],
        [x - r, 2.33, -r],
      ]
      for (let i = 0; i < 4; i++) f.tri(c[i], c[(i + 1) % 4], [x, 2.62, 0])
      lantern(f, x)
    }
    post(pier / 2)
    post(1.5 * pier + gate)
    // Two leaves of plain bars with sheet iron behind the lower part, shut.
    f.at(pier, 0, 0, 0, () => {
      const top = (x: number) => 1.96 + 0.09 * Math.sin((x / gate) * Math.PI)
      f.use('metal', 0x44463f)
      f.box(gate / 2, 0.1, -0.012, gate - 0.03, 1.32, 0.004)
      f.use('metal', iron)
      for (const x of [0.03, gate / 2 - 0.018, gate / 2 + 0.018, gate - 0.03])
        f.box(x, 0.06, 0, 0.032, top(x) - 0.06, 0.03, 0.003)
      for (const y of [0.1, 0.56, 1.0, 1.42, 1.7])
        f.box(gate / 2, y, 0, gate - 0.04, 0.026, 0.026, 0.002)
      for (let i = 1; i < 14; i++)
        f.box(
          (i * gate) / 14,
          i % 4 ? 1.42 : 0.1,
          0.004,
          0.013,
          top((i * gate) / 14) - (i % 4 ? 1.42 : 0.1),
          0.013,
        )
      f.tube(
        Array.from({ length: 15 }, (_, i): XYZ => [(i * gate) / 14, top((i * gate) / 14), 0]),
        0.013,
        6,
      )
    })
    // Low wall with four arched slots, and the stone bench before it.
    f.at(2 * pier + gate, 0, 0, 0, () => {
      const slot = (c: number) => {
        const r = 0.115
        return [
          [c - r, 1.1],
          [c + r, 1.1],
          ...Array.from({ length: 11 }, (_, i) => [
            c + r * Math.cos((i * Math.PI) / 10),
            1.44 + r * Math.sin((i * Math.PI) / 10),
          ]),
        ]
      }
      f.use('stucco', render)
      f.slab(
        [
          [0, 0],
          [arcade, 0],
          [arcade, 1.7],
          [0, 1.7],
        ],
        -0.15,
        0.3,
        [0.42, 0.9, 1.38, 1.86].map(slot),
        true,
      )
      f.use('stone', 0xc6c1b4)
      f.box(arcade / 2, 1.7, 0, arcade + 0.04, 0.09, 0.4, 0.015)
      f.use('stone', 0xb5afa2)
      f.box(1.15, 0.4, 0.42, 1.36, 0.09, 0.44, 0.015)
      for (const s of [-1, 1]) f.box(1.15 + s * 0.72, 0, 0.4, 0.2, 0.62, 0.5, 0.02)
      f.box(1.15, 0, 0.36, 1.24, 0.4, 0.24, 0.01)
    })
  })
}
// An iron wall lantern: six panes that narrow to a drop, under a small lid.
function lantern(f: Form, x: number) {
  const z = lodge.pier / 2 + 0.12
  const at = (i: number, r: number, y: number): XYZ => [
    x + r * Math.cos((i * Math.PI) / 3),
    y,
    z + r * Math.sin((i * Math.PI) / 3),
  ]
  f.use('milk', 0xb9b6a6)
  for (let i = 0; i < 6; i++)
    f.quad(at(i + 1, 0.05, 1.62), at(i, 0.05, 1.62), at(i, 0.105, 1.84), at(i + 1, 0.105, 1.84))
  f.use('metal', 0x1b1b19)
  for (let i = 0; i < 6; i++) f.bar(at(i, 0.052, 1.61), at(i, 0.108, 1.85), 0.012)
  f.lathe(
    x,
    z,
    [
      [1.5, 0],
      [1.54, 0.018],
      [1.6, 0.03],
      [1.62, 0.058],
      [1.625, 0],
    ],
    12,
  )
  f.lathe(
    x,
    z,
    [
      [1.84, 0.0],
      [1.84, 0.12],
      [1.865, 0.12],
      [1.93, 0.05],
      [1.95, 0.03],
      [1.99, 0.02],
      [2.0, 0],
    ],
    12,
  )
  f.bar([x, 1.9, z], [x, 1.9, lodge.pier / 2], 0.018)
}

// The fence of crossed laths in front of every hedge: posts, two rails, and a net of squares.
export function fences(f: Form) {
  const tall = 0.74
  for (const line of [edge, ...sides])
    for (let k = 0; k < line.length - 1; k++) {
      const [a, b] = [line[k], line[k + 1]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      f.at(a[0], 0, a[1], (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () => {
        const n = Math.max(1, Math.round(l / 1.24))
        for (let i = 0; i <= n; i++) {
          f.use('wood', 0x6d6a5a, f.vary(0.1))
          f.box((i * l) / n, 0, 0, 0.065, tall + 0.05, 0.065, 0.006)
        }
        f.use('wood', 0x747060, f.vary(0.06))
        for (const y of [0.05, tall - 0.05]) f.box(l / 2, y, 0.012, l, 0.055, 0.03, 0.004)
        for (let y = 0.2; y < tall - 0.08; y += 0.145) {
          f.use('wood', 0x6f6b5c, f.vary(0.08))
          f.box(l / 2, y, 0.004, l, 0.02, 0.011)
        }
        const m = Math.round(l / 0.15)
        for (let i = 1; i < m; i++) {
          f.use('wood', 0x6f6b5c, f.vary(0.08))
          f.box((i * l) / m, 0.08, -0.008, 0.02, tall - 0.12, 0.011)
        }
      })
    }
}
export const along = (line: P[]) =>
  line.slice(1).map((b, i) => {
    const a = line[i]
    return {
      a,
      b,
      l: Math.hypot(b[0] - a[0], b[1] - a[1]),
      turn: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
    }
  })
