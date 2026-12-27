import { Form, type XYZ } from '../cours/form.ts'
import { rect, wall, type P } from './alsace.ts'
import { sash } from './bretagne.ts'
import { door, hall, hut, panes } from './parkHallPlan.ts'

// The gabled hall of the amusement park. Seen in A-144_0048: the white west gable with its pairs
// of small windows and a dark post up the middle, the wide grey roof hipped at the east end, and
// the hut at the corner. The long walls are hidden by trees and stay plain. The door is inferred
// and shut.
const white = 0xe9e4d8
const lime = 0xd8d1c1
const grey = 0x8b8c89
const timber = 0x4f473d

export function parkHall() {
  const f = new Form(60)
  const { long, hip, half, eave, ridge } = hall
  f.at(0, 0, 0, 90, () => gable(f))
  // Long walls and the low end wall.
  f.use('roughcast', lime)
  for (const [x, z, w, d] of [
    [long / 2, -half + 0.15, long, 0.3],
    [long / 2, half - 0.15, long, 0.3],
    [long - 0.15, 0, 0.3, 2 * half - 0.6],
  ])
    f.box(x, -0.05, z, w, eave + 0.05, d, 0.012)
  f.use('stone', 0xa49c8c)
  for (const s of [-1, 1]) f.box(long / 2, -0.05, s * (half + 0.01), long + 0.04, 0.4, 0.06, 0.008)
  f.box(long + 0.01, -0.05, 0, 0.06, 0.4, 2 * half, 0.008)
  roof(f, [-0.3, long + 0.4], [-half - 0.45, half + 0.45], hip, eave - 0.2, ridge)
  // The hut.
  f.use('plaster', white)
  f.box(
    (hut.l + hut.r) / 2,
    -0.05,
    (hut.n + hut.s) / 2,
    hut.r - hut.l,
    hut.eave + 0.05,
    hut.s - hut.n,
    0.012,
  )
  roof(
    f,
    [hut.l - 0.25, hut.r + 0.25],
    [hut.n - 0.25, hut.s + 0.25],
    hut.r - 1.8,
    hut.eave,
    hut.top,
    hut.l + 1.8,
  )
  return f
}

function gable(f: Form) {
  const { half, eave, ridge } = hall
  const line: P[] = [
    [-half, -0.05],
    [half, -0.05],
    [half, eave],
    [0, ridge - 0.12],
    [-half, eave],
  ]
  const pairs = panes.flatMap(([x, y]) =>
    [-0.42, 0.42].map((o) => [x + o - 0.3, y, x + o + 0.3, y + 0.85]),
  )
  f.use('plaster', white)
  wall(f, line, 0, 0.3, [
    ...pairs.map(([l, b, r, t]) => rect(l, b, r, t)),
    rect(-door.half, 0.02, door.half, door.top),
  ])
  for (const p of pairs) {
    sash(f, p, -0.1, { lights: 1, cols: 1, rows: 2, colour: timber, curtain: 1, frame: 0.05 })
    f.use('stone', lime)
    f.box((p[0] + p[2]) / 2, p[1] - 0.07, 0.02, 0.72, 0.07, 0.16, 0.008)
  }
  for (const s of [-1, 1]) {
    f.use('wood', timber)
    f.box((s * door.half) / 2, 0.02, -0.16, door.half - 0.01, door.top - 0.02, 0.06, 0.004)
    for (let i = 0; i < 9; i++) {
      f.use('wood', timber, f.vary(0.1))
      f.box(s * (0.08 + i * 0.145), 0.05, -0.12, 0.138, door.top - 0.08, 0.025, 0.004)
    }
    f.use('wood', timber, 0.85)
    for (const y of [0.45, door.top - 0.55])
      f.box((s * door.half) / 2, y, -0.095, door.half - 0.1, 0.15, 0.03, 0.006)
  }
  // The post up the middle, and boards along the two slopes.
  f.use('wood', timber)
  f.box(0, door.top + 0.05, 0.07, 0.24, ridge - door.top - 0.35, 0.14, 0.01)
  f.box(0, door.top - 0.02, 0.05, 2 * door.half + 0.3, 0.2, 0.12, 0.01)
  for (const s of [-1, 1])
    f.bar([s * (half + 0.42), eave - 0.24, 0.26], [0, ridge - 0.02, 0.26], 0.22, 0.05)
  f.use('stone', 0xa49c8c)
  for (const s of [-1, 1])
    f.box((s * (half + door.half)) / 2, -0.05, 0.015, half - door.half, 0.4, 0.07, 0.008)
}

// A roof in standing seams from the gable at `ends[0]`, or from a hip that starts at `from`, to a
// hip whose ridge ends at `hip`.
function roof(
  f: Form,
  ends: [number, number],
  [n, s]: [number, number],
  hip: number,
  low: number,
  top: number,
  from = ends[0],
) {
  const mid = (n + s) / 2
  const [a, b] = ends
  const sides: [XYZ, XYZ, XYZ, XYZ][] = [
    [
      [a, low, s],
      [b, low, s],
      [hip, top, mid],
      [from, top, mid],
    ],
    [
      [b, low, n],
      [a, low, n],
      [from, top, mid],
      [hip, top, mid],
    ],
  ]
  f.use('zinc', grey)
  for (const q of sides) f.quad(...q)
  f.tri([b, low, s], [b, low, n], [hip, top, mid])
  if (from > a) f.tri([a, low, n], [a, low, s], [from, top, mid])
  // The boarded underside.
  f.use('wood', 0x8f8778)
  const under = (p: XYZ): XYZ => [p[0], p[1] - 0.1, p[2]]
  for (const [p, q, r, t] of sides) f.quad(under(q), under(p), under(t), under(r))
  f.tri(under([b, low, n]), under([b, low, s]), under([hip, top, mid]))
  if (from > a) f.tri(under([a, low, s]), under([a, low, n]), under([from, top, mid]))
  // Seams up the slopes, cut short by the hips.
  f.use('zinc', grey, 0.9)
  for (let x = a + 0.35; x < b - 0.1; x += 0.62) {
    const t = Math.min(1, x > hip ? (b - x) / (b - hip) : 1, x < from ? (x - a) / (from - a) : 1)
    if (t < 0.06) continue
    for (const z of [n, s])
      f.bar([x, low + 0.02, z], [x, low + (top - low) * t + 0.02, z + (mid - z) * t], 0.035)
  }
  f.use('zinc', grey, 1.05)
  f.bar([from, top + 0.03, mid], [hip, top + 0.03, mid], 0.16, 0.07)
  for (const z of [n, s]) {
    f.bar([hip, top + 0.02, mid], [b, low + 0.03, z], 0.1, 0.05)
    if (from > a) f.bar([from, top + 0.02, mid], [a, low + 0.03, z], 0.1, 0.05)
    f.box((a + b) / 2, low - 0.1, z, b - a, 0.12, 0.05, 0.006)
  }
  f.box(b, low - 0.1, mid, 0.05, 0.12, s - n, 0.006)
  if (from > a) f.box(a, low - 0.1, mid, 0.05, 0.12, s - n, 0.006)
}
