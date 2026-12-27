import type { Form } from '../cours/form.ts'
import { paper } from '../../kit/paintings.ts'
import { both, paint } from './parts.ts'

// Two board arches papered with painted flowers. Half widths against height,
// read on A47245S laid flat (tools/toyArch.py), then scaled to the size that all
// eight plates agree on. A second, smaller arch stands
// behind the first and shows as a step inside it.
type Curve = number[][]
const outer: Curve = [
  [3.24, 0],
  [3.24, 1.73],
  [3.17, 2.1],
  [3.04, 2.53],
  [2.8, 3.39],
  [2.47, 3.95],
  [2.1, 4.41],
  [1.77, 4.77],
  [1.12, 5.24],
  [0.5, 5.49],
  [0, 5.55],
]
const inner: Curve = [
  [2.05, 0],
  [2.03, 1.23],
  [1.97, 1.83],
  [1.85, 2.44],
  [1.73, 2.86],
  [1.57, 3.35],
  [1.39, 3.85],
  [1.12, 4.25],
  [0.73, 4.61],
  [0.35, 4.8],
  [0, 4.86],
]
for (const c of [outer, inner])
  for (const p of c) {
    p[0] *= 1.03
    p[1] *= 1.066
  }
const second = inner.map(([x, y]) => [x * 0.84, y * 0.93])
const step = 0.82,
  deep = 1.6,
  plinth = 0.28
// Resample to n points, softened between the measured ones.
function run(c: Curve, n: number) {
  const at = [0]
  for (let i = 1; i < c.length; i++)
    at.push(at[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]))
  const total = at[at.length - 1]
  return Array.from({ length: n + 1 }, (_, k) => {
    const s = (k / n) * total
    let i = 1
    while (i < at.length - 1 && at[i] < s) i++
    const t = (s - at[i - 1]) / (at[i] - at[i - 1]),
      p = c[Math.max(0, i - 2)],
      a = c[i - 1],
      b = c[i],
      q = c[Math.min(c.length - 1, i + 1)]
    const mix = (m: number) => {
      // The apex keeps a tangent that is nearly level, and the legs stay plumb.
      const u = (b[m] - p[m]) / 2,
        v = (q[m] - a[m]) / 2,
        t2 = t * t,
        t3 = t2 * t
      return (
        a[m] * (2 * t3 - 3 * t2 + 1) + u * (t3 - 2 * t2 + t) + b[m] * (3 * t2 - 2 * t3) + v * (t3 - t2)
      )
    }
    return i === 1 ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] : [mix(0), mix(1)]
  })
}
const rows = 40
const curves = { outer: run(outer, rows), inner: run(inner, rows), second: run(second, rows) }

export function archPapers() {
  const at: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const strip = (pairs: (readonly [number[], number[], number[], number[]])[]) => {
    const from = at.length / 3
    for (const [p, q, a, b] of pairs) {
      at.push(...p, ...q)
      uv.push(...a, ...b)
    }
    for (let i = 0; i < pairs.length - 1; i++) {
      const a = from + 2 * i
      index.push(a, a + 1, a + 3, a, a + 3, a + 2)
    }
  }
  // The picture is 6.6 m wide and 5.5 m high.
  const chart = (x: number, y: number) => [(x / 1.03 + 3.3) / 6.6, y / 1.066 / 5.5]
  const face = (a: number[][], b: number[][], z: number, front: boolean) => {
    for (const s of both) {
      const [p, q] = s > 0 === front ? [b, a] : [a, b]
      strip(
        p.map((_, i) => {
          const [x, y] = p[i],
            [X, Y] = q[i]
          return [[s * x, y, z], [s * X, Y, z], chart(s * x, y), chart(s * X, Y)] as const
        }),
      )
    }
  }
  const { outer: o, inner: n, second: m } = curves
  face(o, n, 0, true)
  face(n, m, -step, true)
  face(o, m, -deep, false)
  paper('jouet-arch-1', at.splice(0), uv.splice(0), index.splice(0), { tone: paint.blue })
  // Edges and reveals. The sheet is 1.42 m wide and 3.7 m high.
  const edge = (c: number[][], z0: number, z1: number, out: boolean) => {
    for (const s of both) {
      let l = 0
      strip(
        c.map(([x, y], i) => {
          if (i) l += Math.hypot(x - c[i - 1][0], y - c[i - 1][1])
          const [a, b] = s > 0 === out ? [z0, z1] : [z1, z0]
          return [
            [s * x, y, a],
            [s * x, y, b],
            [a / 1.42, l / 3.7],
            [b / 1.42, l / 3.7],
          ] as const
        }),
      )
    }
  }
  edge(o, 0, -deep, true)
  edge(n, 0, -step, false)
  edge(m, -step, -deep, false)
  // Low walls beside the legs carry the same flowers.
  for (const s of both) {
    const [a, b] = s > 0 ? [3.3, 4] : [-4, -3.3]
    strip([
      [
        [a, 0, -0.3],
        [b, 0, -0.3],
        [a / 1.42, 0],
        [b / 1.42, 0],
      ],
      [
        [a, 1.78, -0.3],
        [b, 1.78, -0.3],
        [a / 1.42, 0.48],
        [b / 1.42, 0.48],
      ],
    ])
    strip([
      [
        [b, 0, -0.42],
        [a, 0, -0.42],
        [b / 1.42, 0],
        [a / 1.42, 0],
      ],
      [
        [b, 1.78, -0.42],
        [a, 1.78, -0.42],
        [b / 1.42, 0.48],
        [a / 1.42, 0.48],
      ],
    ])
  }
  paper('jouet-reveal-1', at, uv, index, { tone: paint.blue, mirror: true })
}

export function arch(f: Form) {
  // Pale green foot, just proud of the paper.
  f.use('plaster', 0xb0b89a)
  for (const s of both) {
    f.box(s * 2.725, 0, -step / 2, 1.25, plinth, step + 0.03, 0.006)
    f.box(s * 2.555, 0, -(step + deep) / 2 - 0.01, 1.59, plinth, deep - step + 0.02, 0.006)
    f.use('plaster', paint.blue, 0.9)
    f.box(s * 3.65, 1.78, -0.36, 0.76, 0.03, 0.16, 0.004)
    f.use('plaster', 0xb0b89a)
    f.box(s * 3.65, 0, -0.36, 0.74, plinth, 0.15, 0.006)
  }
}

// Leaf of white pickets with a round head, as at the way in and the way out.
export function leaf(f: Form, x: number, z: number, w: number, h: number) {
  const n = 7
  for (let i = 0; i < n; i++) {
    const u = -w / 2 + 0.04 + ((w - 0.08) * i) / (n - 1),
      t = h - 0.24 * Math.pow(Math.abs(u) / (w / 2), 2)
    f.use('plaster', paint.white, f.vary(0.05))
    f.box(x + u, 0.06, z, 0.072, t - 0.06, 0.024, 0.005)
  }
  f.use('plaster', paint.white, 0.97)
  for (const y of [0.22, h - 0.62]) f.box(x, y, z - 0.03, w, 0.08, 0.036, 0.004)
  for (const e of both) f.box(x + e * (w / 2 - 0.02), 0, z - 0.04, 0.07, h - 0.42, 0.07, 0.006)
}
export function shutters(f: Form) {
  // Four leaves close the north arch, as on 14 October.
  for (const x of [-1.33, -0.4, 0.53, 1.46]) {
    leaf(f, x, -1.15, 0.84, 1.7)
    f.use('plaster', paint.white, 0.98)
    f.box(x + 0.465, 0, -1.17, 0.1, 1.3, 0.09, 0.012)
  }
}
