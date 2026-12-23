import { grow } from '../bedding.ts'
import { Form, type XYZ } from '../cours/form.ts'
import { bush, dice } from '../gardens.ts'
import { basin, fence } from './rouxSpitzPlan.ts'

export { poolLevel } from './rouxSpitzPlan.ts'

// The fountain by the architect Roux-Spitz with the sculptor Delamarre: R48 on plan VI, at the
// far end of the axis of Moser's garden. Four stepped wings of pointed reeds stand on the corners
// of a square shaft, over a basin of eight sides, before a painted trellis. Plate LXXVIII of the
// report's volume on gardens gives the shape and A45406S the height and the colours. See docs/places/ville-de-paris.md.
// Distance of a reed from the middle, and the height of its shoulder.
const reeds = [
  [0.615, 2.69],
  [0.47, 4.3],
  [0.325, 6.05],
] as const
const reed = 0.15
const face = 0.235 // of the shaft, between two wings
const cement = 0xe4dfd2
const paint = 0x8d99a5

type P = readonly [number, number]
const corner = (r: number, k: number): P => [
  r * Math.cos((k * Math.PI) / 4),
  r * Math.sin((k * Math.PI) / 4),
]

export function rouxSpitz() {
  const f = new Form(95)
  for (let k = 0; k < 4; k++)
    f.at(0, 0, 0, 90 * k, () => {
      f.use('stone', cement)
      for (const [r, h] of reeds) pointed(f, 0, r, h)
      f.at(0, 0, 0, 45, () => {
        carved(f)
        spout(f)
      })
    })
  // The shaft shuts between the wings.
  f.use('stone', cement)
  const [s, top] = [0.3, 5.98]
  for (let k = 0; k < 4; k++) {
    const [a, b] = [corner(s, 2 * k), corner(s, 2 * k + 2)]
    f.tri([a[0], top, a[1]], [0, top + 0.1, 0], [b[0], top, b[1]])
  }
  rim(f)
  trellis(f)
  return f
}

// A square reed with a low pyramid on its head.
function pointed(f: Form, x: number, z: number, h: number) {
  const [w, soft] = [reed / 2, 0.016]
  f.box(x, 0, z, reed, h + soft, reed, soft)
  const e = w - soft
  const c: XYZ[] = [
    [x - e, h + soft, z + e],
    [x + e, h + soft, z + e],
    [x + e, h + soft, z - e],
    [x - e, h + soft, z - e],
  ]
  for (let i = 0; i < 4; i++) f.tri(c[i], c[(i + 1) % 4], [x, h + 0.085, z])
}

// Dark hollows of the relief, read off the plate: where along the face, height, length, slope in
// degrees and width. Delamarre cut leaves and stems, and lower down a figure too worn by the
// screen of the print to copy. Only what the print shows as a cut is cut.
const cuts = [
  [0.4, 5.63, 0.24, 0, 0.028],
  [0.54, 5.35, 0.13, 60, 0.032],
  [0.3, 5.2, 0.11, 45, 0.026],
  [0.4, 5.14, 0.1, 40, 0.026],
  [0.11, 5.09, 0.07, 90, 0.02],
  [0.24, 5.05, 0.13, 4, 0.024],
  [0.5, 4.91, 0.21, 28, 0.036],
  [0.66, 4.8, 0.12, 60, 0.028],
  [0.44, 4.69, 0.25, 45, 0.034],
  [0.16, 4.52, 0.18, 65, 0.032],
  [0.45, 4.4, 0.1, 60, 0.028],
  [0.68, 4.58, 0.05, 0, 0.022],
  [0.03, 5.47, 0.08, 90, 0.018],
  [0.03, 5.34, 0.1, 90, 0.018],
  [0.1, 4.36, 0.11, -25, 0.024],
  [0.03, 4.22, 0.11, 80, 0.024],
  [0.16, 4.16, 0.1, 60, 0.022],
  [0.47, 4.13, 0.13, 65, 0.028],
  [0.42, 3.85, 0.09, 0, 0.024],
  [0.03, 3.62, 0.1, 90, 0.022],
  [0.02, 3.51, 0.08, 90, 0.02],
  [0.62, 2.76, 0.22, 60, 0.034],
  [0.49, 2.62, 0.18, 55, 0.022],
] as const
const half = 0.145
const relief = { low: 2.45, high: 5.68 }
function depth(x: number, y: number) {
  // Rounded between the hollows, which fall steeply into the shaft.
  let near = 1,
    lean = 0
  for (const [t, h, long, slope, wide] of cuts) {
    const a = (slope * Math.PI) / 180
    const [dx, dy] = [x + half - t * 2 * half, y - h]
    const along = dx * Math.cos(a) + dy * Math.sin(a)
    const across = -dx * Math.sin(a) + dy * Math.cos(a)
    const l = long / 2
    // A cut tapers to both ends, like a gap between two leaves.
    const w = (wide / 2) * Math.max(0.25, 1 - (along / l) ** 2)
    const d = Math.hypot(Math.max(0, Math.abs(along) - l), Math.max(0, Math.abs(across) - w))
    if (d < near) ((near = d), (lean = across))
  }
  const t = Math.min(1, near / 0.03)
  const frame = Math.min(1, Math.min(half - Math.abs(x), relief.high - y, y - relief.low) / 0.012)
  return (
    -0.085 + 0.085 * Math.sqrt(1 - (1 - t) ** 2) + 0.004 * Math.sin(lean * 60) * t * Math.max(0, frame)
  )
}
function carved(f: Form) {
  const wide = 0.2
  f.use('stone', cement, 1.02)
  const flat = (a: number, b: number, y: number, h: number) =>
    f.quad([a, y, face], [b, y, face], [b, h, face], [a, h, face])
  flat(-wide, wide, 0, relief.low)
  flat(-wide, wide, relief.high, 6)
  flat(-wide, -half, relief.low, relief.high)
  flat(half, wide, relief.low, relief.high)
  const [nx, ny] = [22, 230]
  const p = (i: number, j: number): XYZ => {
    const [x, y] = [-half + (2 * half * i) / nx, relief.low + ((relief.high - relief.low) * j) / ny]
    const rim = i === 0 || j === 0 || i === nx || j === ny
    return [x, y, face + (rim ? 0 : depth(x, y))]
  }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) f.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1))
}
// A square mouth of bronze.
function spout(f: Form) {
  const [y, w, out] = [1.44, 0.13, 0.15]
  f.use('metal', 0x3f3a31)
  f.box(0, y, face + out / 2, w, 0.022, out)
  f.box(0, y + 0.1, face + out / 2, w + 0.05, 0.02, out + 0.02)
  for (const e of [-1, 1]) f.box((e * (w - 0.02)) / 2, y, face + out / 2, 0.02, 0.1, out)
}

function rim(f: Form) {
  const { out, in: inner, high } = basin
  f.use('stone', 0xcfc8b8)
  for (let k = 0; k < 8; k++) {
    const [a, b, c, d] = [corner(out, k), corner(out, k + 1), corner(inner, k + 1), corner(inner, k)]
    const v = ([x, z]: P, y: number): XYZ => [x, y, z]
    f.quad(v(b, 0), v(a, 0), v(a, high), v(b, high))
    f.quad(v(b, high), v(a, high), v(d, high), v(c, high))
    f.quad(v(d, 0.03), v(c, 0.03), v(c, high), v(d, high))
  }
  // The floor, a hand above the gravel.
  f.use('stone', 0x6d6b60)
  for (let k = 0; k < 8; k++) {
    const [a, b] = [corner(inner, k), corner(inner, k + 1)]
    f.tri([0, 0.035, 0], [b[0], 0.035, b[1]], [a[0], 0.035, a[1]])
  }
  // Posts on every second corner, each on a slightly wider foot.
  for (const k of [1, 3, 5, 7]) {
    const [x, z] = corner((out + inner) / 2, k)
    f.at(x, 0, z, 45, () => {
      f.use('stone', cement, f.vary(0.03))
      f.box(0, 0, 0, 0.25, 0.25, 0.25, 0.008)
      f.box(0, 0.25, 0, 0.205, 0.37, 0.205, 0.01)
    })
  }
}

// Laths on posts with a square opening in every bay and a small white shelf beside it.
function trellis(f: Form) {
  const { x, from, to, high, back, bay } = fence
  const n = Math.round((to - from) / bay)
  const panel = (long: number, hole: boolean, shift: number) => {
    const [w, bottom, top] = [long / 2, 0.08, high - 0.06]
    f.use('wood', paint)
    f.box(-w, 0, 0, 0.075, high + 0.04, 0.075, 0.006)
    f.box(0, top, 0, long, 0.06, 0.06, 0.005)
    f.box(0, bottom, 0, long, 0.05, 0.04, 0.004)
    const [cx, cy, r] = [shift, 1.3, 0.215]
    const pitch = 0.118
    const across = Math.floor((long - 0.1) / pitch)
    for (let i = 0; i <= across; i++) {
      const at = (i - across / 2) * pitch
      f.paint(paint, f.vary(0.05))
      if (hole && Math.abs(at - cx) < r) {
        f.box(at, bottom, 0.008, 0.032, cy - r - bottom, 0.014)
        f.box(at, cy + r, 0.008, 0.032, top - cy - r, 0.014)
      } else f.box(at, bottom, 0.008, 0.032, top - bottom, 0.014)
    }
    const rows = Math.floor((top - bottom) / pitch)
    for (let j = 1; j <= rows; j++) {
      const y = bottom + j * pitch
      f.paint(paint, f.vary(0.05))
      if (hole && Math.abs(y - cy) < r) {
        f.box((cx - r - w) / 2, y - 0.016, -0.008, cx - r + w, 0.032, 0.014)
        f.box((cx + r + w) / 2, y - 0.016, -0.008, w - cx - r, 0.032, 0.014)
      } else f.box(0, y - 0.016, -0.008, long, 0.032, 0.014)
    }
    if (!hole) return
    for (const e of [-1, 1]) {
      f.box(cx + e * r, cy - r, 0, 0.03, 2 * r, 0.03)
      f.box(cx, cy + e * r - 0.015, 0, 2 * r, 0.03, 0.03)
    }
    f.use('wood', 0xdcd9d0)
    f.box(cx + 0.42, cy - r - 0.03, 0.09, 0.4, 0.03, 0.16, 0.004)
    f.box(cx + 0.42, cy - r - 0.09, 0.09, 0.4, 0.03, 0.12, 0.004)
  }
  // Seen from the west, so the front of a panel looks that way.
  for (let i = 0; i < n; i++)
    f.at(x, 0, from + ((i + 0.5) * (to - from)) / n, 90, () => panel((to - from) / n, true, -0.25))
  f.use('wood', paint)
  f.box(x, 0, to, 0.075, high + 0.04, 0.075, 0.006)
  f.at(x + back / 2, 0, from, 0, () => panel(back, false, 0))
  f.box(x + back, 0, from, 0.075, high + 0.04, 0.075, 0.006)
  // Pots along the foot of the trellis, and one beside the basin.
  f.use('mud', 0x7a5443)
  for (const [a, b, r] of pots) {
    f.lathe(
      a,
      b,
      [
        [0, 0.7 * r],
        [1.5 * r, r],
        [1.5 * r, r],
        [1.75 * r, 1.08 * r],
        [1.75 * r, 0.9 * r],
        [1.6 * r, 0.88 * r],
      ],
      18,
    )
    f.lathe(
      a,
      b,
      [
        [1.6 * r, 0.9 * r],
        [1.62 * r, 0],
      ],
      12,
    )
  }
}
const pots: readonly (readonly [number, number, number])[] = [
  ...Array.from(
    { length: 20 },
    (_, i) => [fence.x - 0.42 - 0.1 * (i % 2), fence.from + 0.5 + i * 0.575, 0.1] as const,
  ),
  [-0.35, 2.52, 0.15],
]

export function rouxSpitzGarden() {
  const r = dice(95, 7)
  const pink = [0xd9b3ba, 0xe2c6c8, 0xcfa0ac]
  grow(
    'rhododendron',
    pots.map(([x, z, q], i) => ({
      x,
      y: 1.4 * q,
      z,
      size: q > 0.12 ? 0.85 : 0.5 + 0.12 * r(),
      height: q > 0.12 ? 0.85 : 0.55 + 0.2 * r(),
      turn: 6.3 * r(),
      colour: pink[i % 3],
    })),
  )
  // The dark mass behind the trellis.
  for (let i = 0; i < 7; i++)
    bush(fence.x + 1.9 + 0.4 * r(), fence.from + 1.2 + 1.7 * i, 1.0, 1.9 + 0.5 * r(), 0)
}
