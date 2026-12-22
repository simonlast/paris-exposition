import type { Form, XYZ } from '../cours/form.ts'
import type { P } from './alsace.ts'
import { eave, hall, outside } from './commissariatPlan.ts'

// Everything above the eaves of the tall part: a deep shaded overhang, a pale coping, a flat roof
// with a long light for the glass ceiling, and Bergue's iron parapet. The skylight is from the air
// photograph A-144_0025, the rest from notice 00159175.
const pale = 0xb9b09f
const iron = 0x232527

// The eight sides moved out by the same amount.
export function ringAt(out: number): P[] {
  const t = out * (Math.SQRT2 - 1)
  const [x, z, c] = [hall.x + out, hall.z + out, hall.cut]
  return outside.map(([a, b], i): P => {
    const onLong = i % 4 === 0 || i % 4 === 1
    return onLong
      ? [Math.sign(a) * (hall.x - c + t), Math.sign(b) * z]
      : [Math.sign(a) * x, Math.sign(b) * (hall.z - c + t)]
  })
}
export function crown(f: Form) {
  const loops: { out: number; y: number; colour: number }[] = [
    // The photograph shows one thin pale slab, far out over a deep band of shade.
    { out: 0, y: eave.low + 0.12, colour: 0x6f675a },
    { out: 0.12, y: eave.low + 0.12, colour: 0x6f675a },
    { out: 0.12, y: eave.low + 0.2, colour: 0x6f675a },
    { out: 0.98, y: eave.low + 0.2, colour: 0x6f675a },
    { out: 0.98, y: eave.low + 0.18, colour: pale },
    { out: 1.0, y: eave.low + 0.18, colour: pale },
    { out: 1.02, y: eave.low + 0.34, colour: pale },
    { out: 1.08, y: eave.low + 0.36, colour: pale },
    { out: 1.08, y: eave.high - 0.06, colour: pale },
    { out: 1.04, y: eave.high - 0.03, colour: pale },
    { out: 0.5, y: eave.high + 0.03, colour: pale },
    { out: 0.5, y: eave.high - 0.08, colour: 0x8a8880 },
  ]
  for (let k = 1; k < loops.length; k++) {
    const [lo, hi] = [loops[k - 1], loops[k]]
    const [A, B] = [ringAt(lo.out), ringAt(hi.out)]
    f.use('plaster', hi.colour)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      f.quad(
        [A[i][0], lo.y, A[i][1]],
        [A[j][0], lo.y, A[j][1]],
        [B[j][0], hi.y, B[j][1]],
        [B[i][0], hi.y, B[i][1]],
      )
    }
  }
  roofDeck(f)
  parapet(f)
}
// The roof light: 8 by 4 panes stand over the ceiling glass, in a low glazed hip.
export const light = { x: 4.1, z: 2.35, up: 0.3, ridge: 0.75 }
function roofDeck(f: Form) {
  const y = eave.high - 0.08
  const { x, z, up, ridge } = light
  f.use('zinc', 0x8b8a84)
  f.at(
    0,
    y,
    0,
    0,
    () => {
      const hole = [
        [-x, -z],
        [x, -z],
        [x, z],
        [-x, z],
      ]
      f.slab(
        ringAt(0.5).map(([a, b]) => [a, -b]),
        0,
        0,
        [hole],
        true,
      )
    },
    -Math.PI / 2,
  )
  f.use('zinc', 0x77787a)
  for (const s of [-1, 1]) {
    f.box(0, y, s * z, 2 * x + 0.08, up, 0.08)
    f.box(s * x, y, 0, 0.08, up, 2 * z)
  }
  const top: XYZ[] = [
    [-x + z, y + up + ridge, 0],
    [x - z, y + up + ridge, 0],
  ]
  const foot = (a: number, b: number): XYZ => [a, y + up, b]
  // Clear panes. The milky glass of the ceiling lies under them.
  f.use('pane', 0x9aa3a4)
  f.quad(foot(-x, z), foot(x, z), top[1], top[0])
  f.quad(foot(x, -z), foot(-x, -z), top[0], top[1])
  f.tri(foot(x, z), foot(x, -z), top[1])
  f.tri(foot(-x, -z), foot(-x, z), top[0])
  f.use('zinc', 0x6d6e70)
  f.bar(top[0], top[1], 0.07)
  const n = 10
  for (let i = 0; i <= n; i++) {
    const a = -x + (2 * x * i) / n
    const h = Math.min(1, (x - Math.abs(a)) / z)
    for (const s of [-1, 1]) f.bar(foot(a, s * z), [a, y + up + ridge * h, s * z * (1 - h)], 0.035)
  }
  for (const s of [-1, 1])
    for (const b of [-0.5, 0, 0.5])
      f.bar(
        foot(s * x, b * z),
        [s * (x - z * (1 - Math.abs(b))), y + up + ridge * (1 - Math.abs(b)), b * z],
        0.035,
      )
}
// Bergue's parapet: scrolls in two rows between rails, broken by tall panels with cut-off corners.
const rail = { y: eave.high - 0.06, foot: 0.24, mid: 1.02, top: 1.98, panel: 2.32 }
function parapet(f: Form) {
  const line = ringAt(0.25)
  for (let i = 0; i < 8; i++) {
    const a = line[i],
      b = line[(i + 1) % 8]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const bearing = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    f.at(a[0], rail.y, a[1], bearing, () => side(f, long))
  }
}
function side(f: Form, long: number) {
  const step = 3.05,
    half = 0.62
  const n = long > 10 ? 3 : 1
  const panels = Array.from({ length: n }, (_, i) => long / 2 + (i - (n - 1) / 2) * step)
  f.use('metal', iron)
  let from = 0
  for (const c of [...panels, long + half]) {
    scrolls(f, from, c - half)
    if (c < long) panel(f, c, half)
    from = c + half
  }
  f.box(0, 0, 0, 0.06, rail.top, 0.06, 0.008)
}
function scrolls(f: Form, l: number, r: number) {
  const w = r - l
  if (w < 0.15) return
  for (const y of [rail.foot, rail.mid, rail.top]) f.box((l + r) / 2, y - 0.035, 0, w, 0.07, 0.06)
  // A row of small openings runs under the lowest rail.
  const low = Math.max(1, Math.round(w / 0.34))
  for (let i = 0; i <= low; i++) f.box(l + (w * i) / low, 0, 0, 0.09, rail.foot, 0.05)
  f.box((l + r) / 2, 0, 0, w, 0.05, 0.06)
  const posts = Math.max(1, Math.round(w / 1.05))
  for (let i = 0; i <= posts; i++) f.box(l + (w * i) / posts, 0, 0, 0.055, rail.top, 0.05)
  for (let i = 0; i < posts; i++) {
    const wide = w / posts,
      x = l + wide * (i + 0.5)
    // Each row holds a pair of volutes that turn their backs to each other.
    for (const [y0, y1] of [
      [rail.foot, rail.mid],
      [rail.mid, rail.top],
    ])
      for (const s of [-1, 1])
        volute(f, x + (s * wide) / 4, (y0 + y1) / 2, Math.min(wide / 4, (y1 - y0) / 2) + 0.02, s)
  }
}
function volute(f: Form, x: number, y: number, r: number, s: number) {
  const n = 22
  const turn = Array.from({ length: n + 1 }, (_, i): XYZ => {
    const t = i / n,
      a = Math.PI * (-0.5 + 3.1 * t),
      k = r * (1 - 0.72 * t)
    return [x + s * k * Math.cos(a), y + k * Math.sin(a), 0]
  })
  f.tube(turn, (t) => 0.036 - 0.01 * t, 6)
  const end = turn[n]
  f.lathe(
    end[0],
    end[2],
    [
      [end[1] - 0.065, 0],
      [end[1], 0.065],
      [end[1] + 0.065, 0],
    ],
    8,
  )
}
// A raised panel: a frame with its upper corners cut off, filled with close slats.
function panel(f: Form, x: number, half: number) {
  const { panel: top } = rail
  const cut = 0.32
  const frame = (h: number, t: number, c: number): XYZ[] => [
    [x - h, 0, 0],
    [x - h, t - c, 0],
    [x - h + c, t, 0],
    [x + h - c, t, 0],
    [x + h, t - c, 0],
    [x + h, 0, 0],
  ]
  for (const ring of [frame(half, top, cut), frame(half - 0.15, top - 0.17, cut - 0.06)])
    ring.slice(1).forEach((b, i) => f.bar(ring[i], b, 0.075, 0.06))
  for (let i = 0; i < 3; i++) f.box(x + (i - 1) * 0.24, top - 0.16, 0, 0.035, 0.14, 0.035)
  const [w, y0, y1] = [2 * (half - 0.17), 0.16, top - 0.3]
  const slats = 17
  for (let i = 0; i < slats; i++) f.box(x, y0 + ((y1 - y0) * i) / slats, 0, w, 0.075, 0.02)
  for (const s of [-1, 0, 1]) f.box(x + s * (half - 0.2), y0, 0.012, 0.03, y1 - y0, 0.02)
}
