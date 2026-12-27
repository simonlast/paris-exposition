import type { Form } from '../cours/form.ts'
import { mosaic } from './ecolePlan.ts'

// The panels of glazed tile round the octagon of the school, laid out from the two plates, which
// were set upright and measured (/research/atlas/ecole.md). One repeat is 1.1 m: a diamond with a
// white square, and between two diamonds a fan of brick-red tiles in white joints, under a blue
// band stepped like battlements. Every tile stands out from its bed of white cement.
type V = [x: number, y: number]
const repeat = 1.1
const cream = 0xd0c8b8
const blues = [0x626a80, 0x6c7488, 0x5a6278, 0x767d8e]
const bricks = [0x946050, 0x9c6a57, 0x885444, 0xa4735f]
const middle = 0.6
const half = { x: 0.312, y: 0.342 }
const fan = { y: middle - 0.672, wide: 0.68 }

type Side = [nx: number, ny: number, c: number]
// What is left of a polygon where nx x + ny y <= c.
function cut(line: V[], [nx, ny, c]: Side): V[] {
  const out: V[] = []
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length]
    const [p, q] = [nx * a[0] + ny * a[1] - c, nx * b[0] + ny * b[1] - c]
    if (p <= 0) out.push(a)
    if (p * q < 0) out.push([a[0] + ((b[0] - a[0]) * p) / (p - q), a[1] + ((b[1] - a[1]) * p) / (p - q)])
  })
  return out
}
const area = (l: V[]) =>
  l.reduce((s, a, i) => {
    const b = l[(i + 1) % l.length]
    return s + a[0] * b[1] - b[0] * a[1]
  }, 0) / 2
// How much prouder a piece stands that lies over others.
let prouder = 0
// One tile with edges that catch the light.
function lay(f: Form, line: V[], sides: readonly Side[], hues: readonly number[]) {
  for (const s of sides) line = cut(line, s)
  if (line.length < 3 || Math.abs(area(line)) < 1.2e-4) return
  if (area(line) < 0) line = [...line].reverse()
  f.use('glaze', hues[Math.floor(f.random() * hues.length)], f.vary(0.09))
  const high = 0.009 + 0.003 * f.random() + prouder
  const m = line.reduce((s, p) => [s[0] + p[0] / line.length, s[1] + p[1] / line.length], [0, 0])
  const top = line.map(([x, y]): V => {
    const l = Math.hypot(x - m[0], y - m[1]) || 1
    return [x - ((x - m[0]) / l) * 0.003, y - ((y - m[1]) / l) * 0.003]
  })
  for (let i = 1; i < top.length - 1; i++)
    f.tri([...top[0], high], [...top[i], high], [...top[i + 1], high])
  line.forEach((a, i) => {
    const j = (i + 1) % line.length
    f.quad([...a, 0.002], [...line[j], 0.002], [...top[j], high], [...top[i], high])
  })
}
const rect = (x: number, y: number, w: number, h: number): V[] => [
  [x - w / 2, y],
  [x + w / 2, y],
  [x + w / 2, y + h],
  [x - w / 2, y + h],
]
// Outside a diamond is no convex shape, so a tile is cut on one side of its middle at a time.
const beside = (x: number, sx: number, sy: number, grow: number): Side => {
  const [a, b] = [half.x + grow, half.y + grow * 1.1]
  return [-sx / a, -sy / b, (-sx * x) / a - (sy * middle) / b - 1]
}
// A panel from l to r with diamonds at the given places.
export function panel(f: Form, l: number, r: number, diamonds: readonly number[]) {
  const [y0, y1] = mosaic.y
  f.at(0, y0, 0, 0, () => {
    const tall = y1 - y0
    f.use('plaster', cream)
    f.quad([l, 0, 0.002], [r, 0, 0.002], [r, tall, 0.002], [l, tall, 0.002])
    const edge: Side[] = [
      [-1, 0, -l],
      [1, 0, r],
    ]
    const put = (line: V[], hues: readonly number[], more: readonly Side[] = []) =>
      lay(f, line, [...edge, ...more], hues)
    const first = diamonds[0] - repeat * Math.ceil((diamonds[0] - l) / repeat)
    const count = Math.ceil((r - first) / repeat) + 1
    for (let i = 0; i <= count; i++) {
      const d = first + i * repeat
      diamond(d, put)
      fanAt(d + repeat / 2, put)
    }
    band(l, r, diamonds[0], put)
  })
}
type Put = (line: V[], hues: readonly number[], more?: readonly Side[]) => void
function diamond(x: number, put: Put) {
  // Rings from the outside: brick, blue and the white square with four red corners.
  const ring = (from: number, to: number, hues: readonly number[], pieces: number) => {
    const at = (k: number, corner: number): V => {
      const [sx, sy] = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ][corner % 4]
      return [x + sx * half.x * k, middle + sy * half.y * k]
    }
    const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    for (let c = 0; c < 4; c++)
      for (let i = 0; i < pieces; i++) {
        const [s, t] = [(i + 0.04) / pieces, (i + 0.96) / pieces]
        put(
          [
            mix(at(from, c), at(from, c + 1), s),
            mix(at(from, c), at(from, c + 1), t),
            mix(at(to, c), at(to, c + 1), t),
            mix(at(to, c), at(to, c + 1), s),
          ],
          hues,
        )
      }
  }
  ring(0.9, 0.82, bricks, 5)
  ring(0.76, 0.61, blues, 4)
  ring(0.56, 0.47, blues, 3)
  const s = 0.083
  put(rect(x, middle - s, s * 2, s * 2), [0xe0d9ca])
  for (const [u, v] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    const [a, b] = [s + 0.008, s + 0.05]
    put(
      [
        [x + u * a - v * 0.045, middle + v * a + u * 0.045],
        [x + u * b, middle + v * b],
        [x + u * a + v * 0.045, middle + v * a - u * 0.045],
      ],
      bricks,
    )
  }
}
// Rows of a fan: inner and outer radius, width of a tile, and colour.
const rows = [
  [0.82, 0.925, 0.142, bricks],
  [0.765, 0.805, 0.052, [...blues, 0x9a978f]],
  [0.638, 0.75, 0.115, bricks],
  [0.583, 0.622, 0.05, [...blues, 0x9a978f]],
  [0.468, 0.57, 0.092, bricks],
  [0.415, 0.452, 0.046, [...blues, 0x9a978f]],
  [0.292, 0.4, 0.066, bricks],
] as const
function fanAt(x: number, put: Put) {
  // A fan is cut by the diamonds on both sides, and by the band under it.
  const floor: Side = [0, -1, -0.075]
  const quarter = (sign: number, p: V): Side[] => {
    // sign +1: the diamond to the right.
    const d = x + (sign * repeat) / 2
    return p[1] > middle ? [beside(d, -sign, 1, 0.016)] : [beside(d, -sign, -1, 0.016)]
  }
  const tile = (line: V[], hues: readonly number[], roof?: Side) => {
    const m: V = [
      line.reduce((s, p) => s + p[0], 0) / line.length,
      line.reduce((s, p) => s + p[1], 0) / line.length,
    ]
    // Tiles that reach past the middle of a diamond belong to the next fan.
    if (Math.abs(m[0] - x) > repeat / 2) return
    const sides = quarter(m[0] > x ? 1 : -1, m)
    put(line, hues, roof ? [floor, roof, ...sides] : [floor, ...sides])
  }
  for (const [r0, r1, w, hues] of rows) {
    const r = (r0 + r1) / 2
    const step = w / r
    const n = Math.floor(fan.wide / step)
    for (let i = -n; i <= n; i++) {
      const [a, b] = [(i - 0.5) * step + 0.007 / r, (i + 0.5) * step - 0.007 / r]
      const at = (q: number, t: number): V => [x + q * Math.sin(t), fan.y + q * Math.cos(t)]
      tile([at(r0, b), at(r1, b), at(r1, a), at(r0, a)].reverse(), hues)
    }
  }
  // Blue ground above the fan, up to the band, with a small brick on its axis.
  const roof: Side = [0, 1, middle + 0.383]
  for (let i = -6; i < 6; i++) {
    const [a, b] = [x + i * 0.092 + 0.004, x + (i + 1) * 0.092 - 0.004]
    const arc = (v: number) => fan.y + Math.sqrt(0.945 ** 2 - (v - x) ** 2)
    const m = (a + b) / 2
    const brick = Math.abs(Math.abs(m - x) - 0.275) < 0.046
    const hi = middle + 0.383
    if (hi > Math.max(arc(a), arc(b)) + 0.01)
      // Laid in courses of about seven centimetres from the top down.
      for (let top = hi; top > Math.min(arc(a), arc(b)) + 0.004; top -= 0.074) {
        const low = (v: number) => Math.min(top, Math.max(arc(v), top - 0.068))
        const line: V[] = [
          [a, low(a)],
          [b, low(b)],
          [b, top],
          [a, top],
        ]
        tile(line, brick && top === hi ? bricks : blues, roof)
      }
  }
  // Blue corners between the foot of a diamond and the edge of the fan.
  for (const s of [-1, 1]) {
    const d = x + (s * repeat) / 2
    const dir = (q: number): V => [
      x + s * q * Math.sin(fan.wide + 0.03),
      fan.y + q * Math.cos(fan.wide + 0.03),
    ]
    for (let j = 0; j < 5; j++) {
      const [lo, hi] = [0.075 + j * 0.075, 0.075 + (j + 1) * 0.075 - 0.007]
      const at = (y: number) => dir((y - fan.y) / Math.cos(fan.wide + 0.03))[0]
      const line: V[] = [
        [at(lo), lo],
        [d, lo],
        [d, hi],
        [at(hi), hi],
      ]
      for (let k = 0; k < 6; k++) {
        const [near, far] = [k * 0.09 - 0.045 * (j % 2), (k + 1) * 0.09 - 0.045 * (j % 2) - 0.006]
        const slice: Side[] = [
          [s, 0, s * (d - s * Math.max(0, near))],
          [-s, 0, -s * (d - s * far)],
        ]
        put(line, blues, [beside(d, -s, -1, 0.016), ...slice])
      }
    }
  }
}
// The band along the top and the narrow one along the foot.
function band(l: number, r: number, x0: number, put: Put) {
  const [low, high] = [middle + 0.475, middle + 0.625]
  const unit = 0.055
  for (let x = l; x < r; x += unit) {
    const m = x + unit / 2
    // Battlements stand over the diamonds and half way between them.
    const near = Math.abs((((((m - x0) / (repeat / 2)) % 1) + 1.5) % 1) - 0.5) * (repeat / 2)
    const tooth = near < 0.11
    for (let j = 0; j < (tooth ? 4 : 3); j++) {
      const y = low - 0.012 + j * 0.047
      put(rect(m, y, unit - 0.005, 0.042), blues)
    }
    if (!tooth) put(rect(m, high - 0.018, unit - 0.004, 0.018), [0xd8d1c2])
    // Course of white dashes with flat red tiles.
    const red = near < 0.075
    put(
      rect(m, low - 0.05, unit - (red ? 0.002 : 0.006), 0.03),
      red ? bricks : near < 0.13 ? [0xd8d1c2] : blues,
    )
    put(
      rect(m, 0.034, unit - (red ? 0.002 : 0.006), 0.026),
      red ? bricks : near < 0.13 ? [0xd8d1c2] : blues,
    )
    put(rect(m, 0, unit - 0.005, 0.03), blues)
  }
  // Triangles in white outline, point up on the axes and point down between them.
  const q = repeat / 4
  for (let k = Math.floor((l - x0) / q) - 1; x0 + k * q < r + 0.1; k++) {
    const x = x0 + k * q
    const up = k % 2 === 0
    const y = low + (up ? 0.066 : 0.028)
    const s = up ? 1 : -1
    const three = (a: number): V[] => [
      [x - a, y - s * a * 0.62],
      [x + a, y - s * a * 0.62],
      [x, y + s * a * 1.05],
    ]
    raise(put, three(0.06), [0xd8d1c2])
    raise(put, three(0.036), bricks, 1)
  }
}
// Pieces laid over the band.
function raise(put: Put, line: V[], hues: readonly number[], step = 0) {
  prouder = 0.006 + step * 0.004
  put(line, hues)
  prouder = 0
}
