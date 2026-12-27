// Relief of the panels in Lalique's great vase, traced from A46182S. The plate
// shows two horse panels almost square on, one the mirror of the other: a horse
// rears over a flowering plant with its head bowed and its tail swept under it.
// Its grain hides anything finer than a centimetre. Heights run from 0 to 1.
import * as T from 'three'
import { clamp, ease } from '../../kit/southKit.ts'

type Point = [number, number]
// Across the panel and down it, both from 0 to 1. The horse looks left.
const smooth = (points: Point[], closed = true) =>
  new T.CatmullRomCurve3(
    points.map(([x, y]) => new T.Vector3(x, y, 0)),
    closed,
    'centripetal',
  )
    .getPoints(points.length * 5)
    .map((p) => [p.x, p.y] as Point)
const body = smooth([
  [0.52, -0.02],
  [0.63, 0.0],
  [0.667, 0.138],
  [0.69, 0.24],
  [0.725, 0.36],
  [0.783, 0.43],
  [0.886, 0.47],
  [0.965, 0.54],
  [0.985, 0.6],
  [0.96, 0.68],
  [0.9, 0.745],
  [0.925, 0.815],
  [0.87, 0.88],
  [0.8, 0.95],
  [0.76, 0.985],
  [0.7, 0.975],
  [0.77, 0.91],
  [0.82, 0.835],
  [0.835, 0.79],
  [0.786, 0.754],
  [0.71, 0.7],
  [0.618, 0.636],
  [0.49, 0.574],
  [0.4, 0.47],
  [0.31, 0.42],
  [0.18, 0.357],
  [0.1, 0.345],
  [0.11, 0.31],
  [0.24, 0.3],
  [0.34, 0.27],
  [0.4, 0.21],
  [0.5, 0.14],
])
const parts = {
  head: smooth([
    [0.29, -0.03],
    [0.5, -0.03],
    [0.505, 0.08],
    [0.45, 0.155],
    [0.395, 0.212],
    [0.358, 0.236],
    [0.33, 0.222],
    [0.292, 0.14],
    [0.28, 0.05],
  ]),
  shin: smooth([
    [0.065, 0.32],
    [0.12, 0.335],
    [0.115, 0.42],
    [0.15, 0.47],
    [0.075, 0.485],
    [0.06, 0.42],
  ]),
  // The other foreleg, and the other hind leg behind the tail.
  fore: smooth([
    [0.4, 0.49],
    [0.21, 0.4],
    [0.13, 0.43],
    [0.06, 0.51],
    [0.12, 0.545],
    [0.18, 0.49],
    [0.33, 0.535],
  ]),
  hind: smooth([
    [0.62, 0.65],
    [0.7, 0.705],
    [0.77, 0.755],
    [0.7, 0.79],
    [0.64, 0.72],
  ]),
}
// Hair: a middle line, how wide it is at each point and how many strands.
const hair: { line: Point[]; wide: number[]; strands: number }[] = [
  {
    line: [
      [0.27, 0.72],
      [0.4, 0.8],
      [0.56, 0.842],
      [0.72, 0.837],
      [0.86, 0.835],
    ],
    wide: [0.02, 0.062, 0.072, 0.066, 0.04],
    strands: 9,
  },
  {
    line: [
      [0.7, -0.02],
      [0.745, 0.12],
      [0.785, 0.24],
      [0.85, 0.38],
    ],
    wide: [0.055, 0.07, 0.066, 0.03],
    strands: 8,
  },
  {
    line: [
      [0.985, 0.62],
      [0.975, 0.72],
      [0.985, 0.82],
    ],
    wide: [0.014, 0.03, 0.02],
    strands: 4,
  },
]
const flowers: [number, number, number][] = [
  [0.24, 0.61, 0.052],
  [0.08, 0.6, 0.045],
  [0.155, 0.555, 0.036],
  [0.37, 0.6, 0.034],
]
// The panel is about half as wide as it is high.
const wide = 0.6
const boxes = new Map<Point[], number[]>()
function box(line: Point[]) {
  let b = boxes.get(line)
  if (!b) {
    const [x, y] = [0, 1].map((k) => line.map((p) => p[k]))
    boxes.set(line, (b = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)]))
  }
  return b
}
// The way out from the nearest point of the outline asked for last.
const toward = [0, 0]
// Distance to an outline, positive inside.
function within(line: Point[], u: number, v: number) {
  const [x0, x1, y0, y1] = box(line)
  if (u < x0 - 0.04 || u > x1 + 0.04 || v < y0 - 0.02 || v > y1 + 0.02) return -9
  let odd = false,
    near = 9
  toward[0] = toward[1] = 0
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [ax, ay] = line[i],
      [bx, by] = line[j]
    if (ay > v !== by > v && u < ((bx - ax) * (v - ay)) / (by - ay) + ax) odd = !odd
    const [dx, dy] = [(bx - ax) * wide, by - ay]
    const t = clamp(((u - ax) * wide * dx + (v - ay) * dy) / (dx * dx + dy * dy || 1))
    const [px, py] = [(u - ax) * wide - t * dx, v - ay - t * dy]
    const d = Math.hypot(px, py)
    if (d < near) {
      near = d
      toward[0] = px / (d || 1)
      toward[1] = py / (d || 1)
    }
  }
  return odd ? near : -near
}
const tresses = hair.map(({ line, wide: w, strands }) => ({
  strands,
  line: smooth(line, false).map(([x, y], i, all) => [x, y, i / (all.length - 1)] as const),
  at: (t: number) => {
    const k = clamp(t) * (w.length - 1),
      i = Math.min(w.length - 2, Math.floor(k))
    return w[i] + (w[i + 1] - w[i]) * (k - i)
  },
}))
const ground = 0.34
// Lay a raised shape on what is there. In the plate a deep groove runs under it, on
// the side of the seam; above and behind, it sinks into the ground without a line.
const lay = (h: number, d: number, high: number, round: number) =>
  d > 0
    ? ground + (high - ground) * Math.sqrt(1 - (1 - clamp(d / round)) ** 2)
    : h - (h - 0.05) * ease(0.0085, 0.001, -d) * ease(-0.1, 0.75, 0.8 * toward[1] - 0.6 * toward[0])

// A leafy stem: bright and round, with lobed leaves that rise from it by turns
// and a round pip in the crook of each. x and y in units of the row height.
function plant(x: number, y: number) {
  let h = ground
  const s = Math.abs(x)
  const shift = x > 0 ? 0 : 0.5
  for (let k = -2; k < 1; k++) {
    const t = y - Math.floor(y) - k - shift - 1
    // Middle line of the leaf from the stem up and outward.
    const line = 0.95 * s ** 0.8
    const e = Math.abs(t - line)
    const half =
      0.27 * Math.sin(Math.PI * clamp(0.16 + s * 1.05)) ** 0.6 * (0.86 + 0.14 * Math.cos(s * 24))
    if (e < half)
      h = Math.max(h, 0.42 + 0.22 * Math.sqrt(1 - (e / half) ** 2) - 0.12 * ease(0.05, 0.015, e))
    else h -= (h - 0.12) * ease(0.1, 0.02, e - half) * ease(0.85, 0.6, s)
    const pip = Math.hypot(s - 0.27, t + 0.12)
    if (pip < 0.1) h = 0.06 + 0.3 * ease(0.03, 0.1, pip)
  }
  return h
}
// One long panel of the two lower rings: a single stem from foot to head with
// pairs of curling, lobed leaves, and a small shell under the lip.
function stem(u: number, v: number, rows: number) {
  const x = (u - 0.5) * 2,
    s = Math.abs(x)
  const y = v * rows
  let h = ground
  for (let k = -3; k < 2; k++) {
    // The pairs stand not quite level, as growing leaves do.
    const t = y - Math.floor(y) - k - 0.55 - (x > 0 ? 0.1 : 0)
    // Out and up from the stem, then over and down at the tip.
    const line = 1.75 * s ** 0.85 - 0.95 * s ** 3
    const lobes = Math.abs(Math.sin(s * 15 + (t > line ? 0.9 : 0)))
    const half = (0.1 + 0.13 * lobes ** 0.7) * ease(0.05, 0.2, s) * ease(0.86, 0.6, s)
    const e = Math.abs(t - line)
    if (e < half)
      h = Math.max(h, 0.45 + 0.27 * Math.sqrt(1 - (e / half) ** 2) - 0.16 * ease(0.045, 0.01, e))
    else if (s < 0.86) h -= (h - 0.14) * ease(0.09, 0.015, e - half) * ease(0.86, 0.7, s)
    const pip = Math.hypot((s - 0.3) * 0.8, t - 0.14)
    if (pip < 0.075) h = 0.5 + 0.25 * Math.sqrt(1 - (pip / 0.075) ** 2)
  }
  h = Math.max(h, 0.95 * Math.exp(-((x / 0.075) ** 2)) * ease(0.97, 0.9, v))
  const [a, b] = [x / 0.72, (1 - v) * rows * 1.9]
  const shell = Math.hypot(a, b)
  if (shell < 1)
    h = 0.22 + 0.5 * Math.abs(Math.cos(Math.atan2(a, b) * 4)) ** 0.6 * ease(0.15, 0.9, shell)
  return h
}
// Heights are worked out once on a fine grid and softened by one cell, so that
// every edge has a slope which the surface can follow.
function press(f: (u: number, v: number) => number, nu: number, nv: number) {
  let field: Float32Array | undefined
  const W = nu + 1
  const fill = () => {
    const raw = Float32Array.from({ length: W * (nv + 1) }, (_, i) =>
      f((i % W) / nu, Math.floor(i / W) / nv),
    )
    const at = (i: number, j: number) => raw[clamp(j, 0, nv) * W + clamp(i, 0, nu)]
    return raw.map((_, k) => {
      const [i, j] = [k % W, Math.floor(k / W)]
      let sum = 0
      for (let a = -2; a <= 2; a++)
        for (let b = -2; b <= 2; b++) sum += at(i + a, j + b) * (3 - Math.abs(a)) * (3 - Math.abs(b))
      return sum / 81
    })
  }
  return (u: number, v: number) => {
    field ??= fill()
    const [x, y] = [clamp(u) * nu, clamp(v) * nv]
    const [i, j] = [Math.min(nu - 1, Math.floor(x)), Math.min(nv - 1, Math.floor(y))]
    const [a, b] = [x - i, y - j],
      k = j * W + i
    return (
      (field[k] * (1 - a) + field[k + 1] * a) * (1 - b) +
      (field[k + W] * (1 - a) + field[k + W + 1] * a) * b
    )
  }
}
export const lowerSprig = press((u, v) => stem(u, v, 6), 60, 300)
export const upperSprig = press((u, v) => stem(u, v, 5), 60, 250)
// A horse panel. u runs away from the bar it shares with its mirror image.
function rearing(u: number, up: number) {
  const v = 1 - up
  let h = ground
  // The plant in front, under the raised legs.
  if (u < 0.42 && v > 0.56) {
    const x = (u - 0.175) * 5.2
    if (Math.abs(x) < 0.95) h = plant(x * 0.85, v * -11)
    h = Math.max(h, 0.95 * Math.exp(-(((u - 0.175) / 0.014) ** 2)) * ease(0.57, 0.64, v))
  }
  for (const [a, b, r] of flowers) {
    const [dx, dy] = [(u - a) * wide, v - b]
    const d = Math.hypot(dx, dy)
    if (d > r) continue
    const petal = Math.abs(Math.cos(Math.atan2(dy, dx) * 2.5))
    h = d < r * 0.24 ? 0.08 : 0.3 + 0.38 * petal ** 0.5 * ease(r, r * 0.8, d)
  }
  for (const [line, high, round] of [
    [parts.hind, 0.42, 0.03],
    [parts.fore, 0.62, 0.05],
    [parts.shin, 0.66, 0.04],
    [body, 0.78, 0.15],
    [parts.head, 0.74, 0.07],
  ] as const) {
    const d = within(line, u, v)
    if (d > -0.018) h = lay(h, d, high, round)
  }
  // A fine line runs on from the muzzle down the chest.
  if (v > 0.23 && v < 0.33)
    h -= 0.2 * Math.exp(-((((u - 0.36) * wide) / 0.0035) ** 2)) * ease(0.33, 0.29, v)
  for (const { line, at, strands } of tresses) {
    let near = 9,
      side = 0,
      t = 0
    for (let i = 1; i < line.length; i++) {
      const [ax, ay, a] = line[i - 1],
        [bx, by, b] = line[i]
      const [dx, dy] = [(bx - ax) * wide, by - ay],
        [px, py] = [(u - ax) * wide, v - ay]
      const q = clamp((px * dx + py * dy) / (dx * dx + dy * dy))
      const d = Math.hypot(px - q * dx, py - q * dy)
      if (d < near) [near, side, t] = [d, Math.sign(px * dy - py * dx), a + (b - a) * q]
    }
    const w = at(t)
    if (near > w) continue
    const across = (side * near) / w + 0.16 * Math.sin(t * 17)
    h = 0.14 + 0.56 * (0.5 + 0.5 * Math.cos(across * strands * Math.PI)) * ease(1, 0.85, near / w)
  }
  return clamp(h)
}
export const horse = press(rearing, 200, 330)
// The tier above the horses: three slight stems to a panel, hardly raised.
export const spray = press(
  (u, v) => {
    const x = u * 3
    return 0.24 + 0.75 * (stem(x - Math.floor(x), v, 6) - 0.24)
  },
  90,
  150,
)
