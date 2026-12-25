// The carved stones of Roubaix-Tourcoing by De Feure, cut in real depth. Their
// drawing was traced on A46211S: tulips between fluted bells on the steps of the
// gable, bells on the uprights, sheaves beside the sign and iron tulips round a
// boss in the middle. Lengths are in metres, outward is +z.
import * as T from 'three'
import { fuse, painted, sheet, slab, type V3 } from '../../kit/southKit.ts'
import { mix } from './plumet.ts'

type P = [number, number]
type Form = (x: number, y: number) => number
const light = 0xf0eadd,
  // Limestone in the sun of A46211S and A45557S: even the hollows are pale.
  hollow = 0xc4bcae
// How far the forms stand out. On A45557S they are a fine drawing on a white stone,
// with no hollow darker than the joint under a step.
const proud = 0.62

// A bud or a petal: an ellipse leaning by tilt, swelling to h.
const bud =
  (cx: number, cy: number, rx: number, ry: number, tilt: number, h: number, flutes = 0): Form =>
  (x, y) => {
    const dx = x - cx,
      dy = y - cy
    const u = (dx * Math.cos(tilt) + dy * Math.sin(tilt)) / rx,
      v = (dy * Math.cos(tilt) - dx * Math.sin(tilt)) / ry
    const q = 1 - u * u - v * v
    if (q <= 0) return 0
    const across = Math.max(-1, Math.min(1, u / Math.sqrt(Math.max(1e-3, 1 - v * v))))
    return (
      h * Math.pow(q, 0.42) * (1 - (flutes ? 0.34 * Math.cos(Math.asin(across) * 2 * flutes) ** 2 : 0))
    )
  }
// A bell that hangs from the edge above, narrowing to its stem, with flutes round it.
const bell =
  (cx: number, y0: number, y1: number, r: number, lean: number, h: number, flutes = 3): Form =>
  (x, y) => {
    const t = (y - y0) / (y1 - y0)
    if (t <= 0 || t > 1.02) return 0
    const wide = r * Math.sin(Math.min(1, 0.12 + t * 1.05) * (Math.PI / 2)) ** 0.8
    const u = (x - cx - lean * (1 - t) ** 1.5) / wide
    if (Math.abs(u) >= 1) return 0
    return (
      h *
      Math.pow(1 - u * u, 0.45) *
      (0.7 + 0.3 * Math.cos(Math.asin(u) * 2 * flutes)) *
      Math.min(1, 6 * t)
    )
  }
// A stem or a rib along a bent line.
const stem = (a: P, b: P, c: P, r: number, h: number, end = r): Form => {
  const line = Array.from({ length: 21 }, (_, i) => {
    const t = i / 20
    return [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k])
  })
  return (x, y) => {
    let best = 0
    for (let i = 0; i < 20; i++) {
      const [ax, ay] = line[i],
        dx = line[i + 1][0] - ax,
        dy = line[i + 1][1] - ay
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
      const w = r + ((end - r) * (i + t)) / 20,
        q = 1 - ((x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2) / (w * w)
      if (q > 0) best = Math.max(best, h * Math.pow(q, 0.8))
    }
    return best
  }
}
const both = (make: (s: number) => Form[]) => [...make(-1), ...make(1)]

// A stone w wide with its forms on it. Where two forms meet a groove is left between them.
function stone(w: number, h: number, forms: Form[], nu: number, nv: number) {
  const depth = (x: number, y: number) => {
    let a = 0,
      b = 0
    for (const f of forms) {
      const d = f(x, y)
      if (d > a) [a, b] = [d, a]
      else if (d > b) b = d
    }
    return a - 0.45 * b * Math.exp(-(a - b) / 0.004)
  }
  const inset = 0.004
  return sheet(
    nu,
    nv,
    (u, v): V3 => {
      const x = (u - 0.5) * w,
        y = v * h
      const rim = u && v && u < 1 && v < 1
      return [x, y, rim ? proud * depth(x, y) : -inset]
    },
    (x, y, z) => {
      // Hollows beside a form keep the dust and see less sky.
      let near = 0
      for (const [dx, dy] of [
        [0.016, 0],
        [-0.016, 0],
        [0, 0.022],
      ])
        near = Math.max(near, proud * depth(x + dx, y + dy))
      return mix(light, hollow, Math.max(0, Math.min(0.5, (near - Math.max(z, 0)) * 16)))
    },
  )
}

// Under the cap of a step: an open tulip, or two closed ones side by side.
const corner = (w: number, h: number) =>
  both((s) => [
    bell(s * (w / 2 - 0.1), 0.44 * h, h, 0.092, -s * 0.03, 0.05),
    stem(
      [s * (w / 2 - 0.13), 0.5 * h],
      [s * (w / 2 - 0.16), 0.12 * h],
      [s * 0.03, 0.02],
      0.017,
      0.022,
      0.012,
    ),
  ])
export function open(w = 0.6, h = 0.4, fine = 1) {
  return stone(
    w,
    h,
    [
      ...corner(w, h),
      ...both((s) => [bud(s * 0.082, 0.56 * h, 0.062, 0.5 * h, s * 0.2, 0.048)]),
      bud(0.012, 0.6 * h, 0.045, 0.42 * h, 0, 0.034, 2),
      stem([0, 0], [0.004, 0.05], [0.004, 0.12], 0.018, 0.028),
    ],
    Math.round(48 * fine),
    Math.round(34 * fine),
  )
}
export function closed(w = 0.6, h = 0.4, fine = 1) {
  return stone(
    w,
    h,
    [
      ...corner(w, h),
      ...both((s) => [
        bud(s * 0.088, 0.49 * h, 0.062, 0.41 * h, -s * 0.05, 0.046),
        stem([s * 0.018, h], [s * 0.012, 0.5 * h], [s * 0.03, 0.03], 0.01, 0.02),
      ]),
    ],
    Math.round(48 * fine),
    Math.round(34 * fine),
  )
}
// The top stone: a dark fluted tulip between pale petals, on curling leaves.
export function crown(w = 1.18, h = 0.53) {
  return stone(
    w,
    h,
    [
      ...both((s) => [
        bell(s * 0.42, 0.46 * h, h, 0.1, s * 0.02, 0.055),
        stem([s * 0.44, 0.54 * h], [s * 0.4, 0.1 * h], [s * 0.26, 0.02], 0.02, 0.026),
        stem([s * 0.56, h], [s * 0.54, 0.2 * h], [s * 0.36, 0.02], 0.016, 0.024),
        bud(s * 0.215, 0.54 * h, 0.082, 0.47 * h, s * 0.08, 0.052),
        stem([s * 0.3, 0.92 * h], [s * 0.36, 0.4 * h], [s * 0.2, 0.02], 0.016, 0.024),
        stem([s * 0.02, 0.18 * h], [s * 0.06, 0], [s * 0.13, 0.07], 0.018, 0.028),
      ]),
      bud(0, 0.64 * h, 0.1, 0.4 * h, 0, 0.06, 3),
    ],
    88,
    40,
  )
}
// Bells at the upper corners of an upright.
export const capital = (w = 0.45, h = 0.42) =>
  stone(
    w,
    h,
    both((s) => [
      bell(s * (w / 2 - 0.085), 0.52 * h, 0.94 * h, 0.075, -s * 0.02, 0.05),
      stem([s * 0.12, 0.56 * h], [s * 0.1, 0.4 * h], [s * 0.02, 0.34 * h], 0.012, 0.014, 0.006),
    ]).concat(stem([-w / 2, 0.97 * h], [0, 0.97 * h], [w / 2, 0.97 * h], 0.014, 0.03)),
    36,
    32,
  )
// Beside the medallion, one bell and one fan of three folds. s turns it round.
export const corbel = (s: number, w = 0.46, h = 0.21) =>
  stone(
    w,
    h,
    [
      bell(-s * 0.135, 0.2 * h, 0.93 * h, 0.075, s * 0.01, 0.05),
      stem([-s * 0.13, 0.26 * h], [-s * 0.05, 0.02], [s * 0.03, 0.4 * h], 0.012, 0.018),
      ...[0, 1, 2].map((k) =>
        stem(
          [s * (0.05 + 0.055 * k), 0.88 * h],
          [s * (0.09 + 0.05 * k), 0.6 * h],
          [s * (0.09 + 0.05 * k), 0.2 * h],
          0.026,
          0.04,
        ),
      ),
      stem([s * 0.02, 0.13 * h], [s * 0.12, 0.12 * h], [s * 0.21, 0.13 * h], 0.014, 0.036),
    ],
    40,
    20,
  )
// A sheaf tied at the waist that holds the sign, its head at the far end from the wall.
export const clamp = (s: number, w = 0.62, h = 0.21) =>
  stone(
    w,
    h,
    [
      ...[0.3, 0.52, 0.74].map((y, k) =>
        stem(
          [-s * 0.3, y * h - 0.02],
          [-s * 0.1, y * h - 0.02],
          [s * 0.06, (0.52 + 0.06 * k) * h],
          0.02,
          0.028,
          0.013,
        ),
      ),
      ...[0.2, 0.5, 0.86].map((y, k) =>
        stem(
          [s * 0.02, (0.5 + 0.06 * k) * h],
          [s * 0.13, (0.35 + 0.2 * k) * h],
          [s * 0.26, y * h],
          0.013,
          0.03,
          0.021,
        ),
      ),
      bud(s * 0.265, 0.5 * h, 0.04, 0.42 * h, 0, 0.05, 2),
    ],
    48,
    20,
  )

const iron = 0x5d5b57,
  berry = 0x47443f
// Iron stems with round heads on a pale ground, about a boss cut like a gem.
export function medallion(w = 1.07, h = 1.17) {
  const parts: T.BufferGeometry[] = [slab(0, 0, -0.02, w, h, 0.05, 0xe6e0d2)]
  const X = (x: number) => ((x - 280) / 440) * w,
    Y = (y: number) => ((525 - y) / 489) * h
  const rod = (points: P[], r = 0.0125) =>
    parts.push(
      painted(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(
            points.map(([x, y], i) => new T.Vector3(X(x), Y(y), 0.018 + 0.012 * Math.sin(i * 1.9))),
          ),
          points.length * 5,
          r,
          6,
        ),
        iron,
      ),
    )
  const head = (x: number, y: number, r: number) => {
    const g = new T.SphereGeometry(r, 12, 9).scale(1, 1.08, 0.75).translate(X(x), Y(y), 0.03)
    parts.push(painted(g, berry))
  }
  // Rails outside and in.
  for (const [x0, x1, y0, y1] of [
    [62, 498, 37, 524],
    [158, 402, 130, 430],
  ]) {
    for (const y of [y0, y1])
      parts.push(slab(X((x0 + x1) / 2), Y(y) - 0.009, 0.012, X(x1) - X(x0) + 0.02, 0.018, 0.034, iron))
    for (const x of [x0, x1]) parts.push(slab(X(x), Y(y1), 0.012, 0.018, Y(y0) - Y(y1), 0.034, iron))
  }
  for (const s of [-1, 1]) {
    const x = (d: number) => 280 + s * d
    // Over the boss, and under it.
    rod([
      [x(146), 122],
      [x(100), 80],
      [x(58), 52],
      [x(22), 50],
      [x(4), 78],
      [x(20), 106],
      [x(50), 98],
    ])
    rod([
      [x(12), 442],
      [x(40), 470],
      [x(92), 502],
      [x(150), 512],
      [x(204), 496],
    ])
    rod([
      [x(204), 448],
      [x(150), 512],
      [x(92), 508],
      [x(46), 470],
      [x(10), 446],
    ])
    rod([
      [x(6), 440],
      [x(28), 480],
      [x(14), 512],
      [x(0), 518],
    ])
    // Up the sides.
    rod([
      [x(204), 150],
      [x(196), 120],
      [x(168), 92],
      [x(150), 78],
    ])
    rod([
      [x(132), 178],
      [x(160), 160],
      [x(196), 190],
      [x(182), 236],
    ])
    rod([
      [x(208), 190],
      [x(150), 214],
      [x(136), 268],
      [x(168), 330],
      [x(204), 380],
      [x(196), 440],
    ])
    rod([
      [x(136), 262],
      [x(190), 286],
      [x(206), 330],
      [x(170), 384],
      [x(138), 420],
      [x(160), 470],
    ])
    rod([
      [x(172), 262],
      [x(150), 320],
      [x(150), 372],
      [x(182), 430],
      [x(150), 486],
    ])
    head(x(148), 74, 0.05)
    head(x(180), 242, 0.05)
    head(x(142), 484, 0.05)
    head(x(50), 100, 0.022)
    head(x(46), 446, 0.022)
  }
  // The boss: four slopes up to a small flat. Its light comes from above.
  const [a, b, c, d] = [X(166), X(394), Y(424), Y(136)]
  const [e, f, g, i] = [X(212), X(300), Y(338), Y(200)]
  const rise = 0.075,
    z = 0.012
  const face = (p: V3, q: V3, r: V3, t: V3, tone: number) =>
    parts.push(
      sheet(
        1,
        1,
        (u, v) =>
          p.map((k, n) => (k * (1 - u) + q[n] * u) * (1 - v) + (t[n] * (1 - u) + r[n] * u) * v) as V3,
        tone,
      ),
    )
  const A: V3 = [a, c, z],
    B: V3 = [b, c, z],
    C: V3 = [b, d, z],
    D: V3 = [a, d, z]
  const E: V3 = [e, g, z + rise],
    F: V3 = [f, g, z + rise],
    G: V3 = [f, i, z + rise],
    H: V3 = [e, i, z + rise]
  face(A, B, F, E, 0xb9a878)
  face(B, C, G, F, 0xd9d3c0)
  face(C, D, H, G, 0xe6e2d6)
  face(D, A, E, H, 0xe0dbcd)
  face(E, F, G, H, 0xf1eee6)
  return fuse(...parts)
}
