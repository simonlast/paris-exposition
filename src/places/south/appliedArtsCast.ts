// The cast work of the pavilion of applied arts: balustrade, monogram, coping
// and slates. The balustrade is traced from A47971S, 425 px to the unit in the
// enlargement, where the same moulds are cut to every length. Flowers too small
// to read there are filled in with plain small ones.
import * as T from 'three'
import { both } from '../../kit/kit.ts'
import { dice, ease, fuse, painted, sheet, slab, type V3 } from '../../kit/southKit.ts'
import { mix } from './faience.ts'

const pale = 0xf3efe7,
  deep = 0x8f897e
type Flat = [x: number, y: number]
// Dust and shade gather in the hollows of the casting.
const cast = (lo: number, hi: number) => (_x: number, _y: number, z: number) =>
  mix(deep, pale, ease(lo, hi, z))

// A ribbed band that follows a line, standing out from the plane of the rail.
function band(line: Flat[], width: (t: number) => number, z = 0.045, high = 0.062) {
  const curve = new T.CatmullRomCurve3(
    line.map(([x, y]) => new T.Vector3(x, y, 0)),
    false,
    'centripetal',
  )
  const n = Math.max(6, line.length * 3)
  const p = curve.getSpacedPoints(n),
    ahead = (i: number) =>
      p[Math.min(n, i + 1)]
        .clone()
        .sub(p[Math.max(0, i - 1)])
        .normalize()
  // Across the band: two hollows between three ribs, with sides to the ground.
  const across: Flat[] = [
    [-1, -1.4],
    [-1, 0.5],
    [-0.86, 1],
    [-0.62, 1],
    [-0.4, 0.45],
    [-0.12, 0.95],
    [0.12, 0.95],
    [0.4, 0.45],
    [0.62, 1],
    [0.86, 1],
    [1, 0.5],
    [1, -1.4],
  ]
  return sheet(
    across.length - 1,
    n,
    (u, v) => {
      const i = Math.round(v * n),
        [s, h] = across[Math.round(u * (across.length - 1))],
        a = ahead(i),
        half = width(v) / 2
      return [p[i].x + a.y * s * half, p[i].y - a.x * s * half, z + h * high]
    },
    cast(z + 0.4 * high, z + high),
  )
}
const arc = (x: number, y: number, r: number, from: number, to: number, n = 9): Flat[] =>
  Array.from({ length: n }, (_, i) => {
    const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })

// One petal or leaf: a boat of clay with a raised rib, tip at `angle`.
function petal(
  x: number,
  y: number,
  z: number,
  angle: number,
  from: number,
  to: number,
  wide: number,
  lift: number,
) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  return sheet(
    4,
    5,
    (u, v) => {
      const d = from + (to - from) * v,
        half = wide * Math.sin(Math.PI * (0.1 + 0.9 * v) ** 0.8) ** 0.8,
        q = (1 - 2 * u) * half,
        h =
          lift *
          (Math.sin(Math.PI * (0.12 + 0.76 * v)) * (1 - 0.75 * (2 * u - 1) ** 2) +
            0.12 * Number(u === 0.5))
      return [x + c * d + s * q, y + s * d - c * q, z + h]
    },
    cast(z, z + 0.7 * lift),
    true,
  )
}
// A domed button, grained like the eye of a sunflower.
function dome(x: number, y: number, z: number, r: number, high: number, grain = 0) {
  return sheet(
    grain ? 22 : 12,
    grain ? 7 : 4,
    (u, v) => {
      const a = -u * Math.PI * 2,
        bump = grain && v > 0 && v < 1 ? grain * ((Math.round(u * 22) + Math.round(v * 7)) % 2) : 0
      return [
        x + r * v * Math.cos(a),
        y + r * v * Math.sin(a),
        z + high * Math.sqrt(1 - 0.96 * v * v) + bump,
      ]
    },
    cast(z, z + high),
  )
}
type Kind = 'sun' | 'daisy' | 'ring' | 'rose' | 'leaves' | 'bloom'
function flower(kind: Kind, x: number, y: number, r: number, turn = 0): T.BufferGeometry[] {
  const z = 0.05,
    ring = (n: number, from: number, to: number, wide: number, lift: number, at = z, shift = 0) =>
      Array.from({ length: n }, (_, i) =>
        petal(x, y, at, turn + ((i + shift) / n) * Math.PI * 2, from * r, to * r, wide * r, lift),
      )
  // A coil of clay from the rim to the heart.
  const coil = (turns: number, from: number, thick: number) => {
    const pts = Array.from({ length: 26 }, (_, i) => {
      const t = i / 25,
        a = turn + t * turns * Math.PI * 2,
        q = r * (from - (from - 0.12) * t)
      return new T.Vector3(x + q * Math.cos(a), y + q * Math.sin(a), z + 0.02 + 0.045 * t)
    })
    return painted(
      new T.TubeGeometry(new T.CatmullRomCurve3(pts), 30, thick * r, 5),
      cast(z + 0.01, z + 0.06),
    )
  }
  if (kind === 'sun')
    return [
      ...ring(17, 0.62, 1.12, 0.12, 0.045),
      ...ring(17, 0.5, 0.94, 0.11, 0.06, z + 0.012, 0.5),
      dome(x, y, z + 0.01, 0.62 * r, 0.075, 0.008),
    ]
  if (kind === 'daisy') return [...ring(8, 0.2, 1, 0.3, 0.045), dome(x, y, z + 0.015, 0.34 * r, 0.045)]
  if (kind === 'bloom')
    return [
      ...ring(9, 0.3, 1.06, 0.29, 0.05),
      ...ring(7, 0.2, 0.74, 0.26, 0.06, z + 0.022, 0.5),
      dome(x, y, z + 0.03, 0.26 * r, 0.05),
    ]
  if (kind === 'ring') return [coil(1.1, 0.92, 0.17), dome(x, y, z, 0.42 * r, 0.085)]
  if (kind === 'rose') return [dome(x, y, z - 0.02, 0.95 * r, 0.05), coil(2.4, 0.92, 0.13)]
  // Pointed leaves in a fan about `turn`.
  return Array.from({ length: 5 }, (_, i) =>
    petal(
      x,
      y,
      z - 0.01 + 0.01 * (i % 2),
      turn + (i - 2) * 0.52,
      0.1 * r,
      (1.35 - 0.1 * Math.abs(i - 2)) * r,
      0.23 * r,
      0.05,
    ),
  )
}

const up = Math.PI / 2
// Position from the middle of the fountain, radius, and the turn of the leaves.
const bed: [Kind, number, number, number, number?][] = [
  ['ring', -2.07, 0.31, 0.075],
  ['daisy', -2.14, 0.07, 0.05],
  ['leaves', -1.97, 0.12, 0.13, 1.9],
  ['leaves', -1.76, 0.14, 0.14, 2.5],
  ['leaves', -1.68, 0.07, 0.11, 2.9],
  ['rose', -1.55, 0.18, 0.115],
  ['ring', -1.38, 0.33, 0.105, 2],
  ['daisy', -1.39, 0.09, 0.07],
  ['bloom', -1.2, 0.1, 0.105],
  ['leaves', -1.1, 0.38, 0.16, up + 0.35],
  ['leaves', -0.98, 0.42, 0.15, up - 0.35],
  ['sun', -1.02, 0.26, 0.155],
  ['daisy', -1.05, 0.07, 0.055],
  ['daisy', -0.86, 0.12, 0.06],
  ['leaves', -0.78, 0.36, 0.13, up + 0.2],
  ['bloom', -0.7, 0.32, 0.07],
  ['leaves', -0.56, 0.34, 0.1, 0.3],
  ['daisy', -0.7, 0.08, 0.07],
  ['daisy', -0.69, 0.19, 0.05],
  ['leaves', -0.55, 0.13, 0.12, 0.4],
  ['daisy', -0.54, 0.24, 0.05],
  ['ring', -0.36, 0.09, 0.055],
  ['daisy', 0.55, 0.13, 0.065],
  ['leaves', 0.6, 0.3, 0.13, 2.2],
  ['leaves', 0.7, 0.4, 0.13, up],
  ['daisy', 0.73, 0.33, 0.06],
  ['bloom', 0.87, 0.3, 0.08],
  ['daisy', 0.76, 0.09, 0.07],
  ['daisy', 0.89, 0.15, 0.055],
  ['leaves', 1.08, 0.44, 0.13, up],
  ['leaves', 1.02, 0.42, 0.11, up + 0.7],
  ['sun', 1.04, 0.26, 0.12],
  ['bloom', 1.21, 0.12, 0.1],
  ['daisy', 1.03, 0.07, 0.06],
  ['leaves', 1.24, 0.31, 0.12, 0.9],
  ['ring', 1.37, 0.31, 0.1, 1],
  ['daisy', 1.41, 0.12, 0.05],
  ['bloom', 1.52, 0.16, 0.065],
  ['leaves', 1.6, 0.24, 0.1, 0.8],
  ['daisy', 1.68, 0.28, 0.055],
  ['bloom', 1.78, 0.1, 0.075],
  ['daisy', 1.92, 0.2, 0.07],
  ['rose', 2.07, 0.34, 0.075],
  ['daisy', 2.06, 0.13, 0.06],
]
// The height of the bank under them.
const bank: Flat[] = [
  [-2.25, 0.2],
  [-1.9, 0.2],
  [-1.6, 0.27],
  [-1.35, 0.38],
  [-1.05, 0.44],
  [-0.75, 0.4],
  [-0.5, 0.33],
  [-0.4, 0.16],
  [0.4, 0.16],
  [0.55, 0.32],
  [0.75, 0.42],
  [1.05, 0.45],
  [1.35, 0.36],
  [1.6, 0.26],
  [1.85, 0.21],
  [2.25, 0.24],
]
const bankAt = (x: number) => {
  const i = Math.max(
      1,
      bank.findIndex((p) => p[0] >= x),
    ),
    [a, b] = [bank[i - 1], bank[i]]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
}

// A baluster: two round ribs side by side that part into a fork at the top.
function baluster(x: number, foot: number) {
  const top = 1.27,
    marks = [0, 0.5, (top - 0.24 - foot) / (top - foot), (top - 0.1 - foot) / (top - foot), 1]
  return sheet(
    14,
    4,
    (u, v) => {
      const t = marks[Math.round(v * 4)],
        flare = ease(marks[2] - 0.02, 1, t),
        a = Math.PI * (1.12 - 1.24 * u),
        q = Math.cos(a),
        half = 0.043 + 0.024 * flare,
        groove = (0.42 + 0.9 * flare) * Math.exp(-((q / 0.26) ** 2))
      return [x + half * q, foot + (top - foot) * t, 0.052 * (Math.sin(a) - groove)]
    },
    cast(-0.01, 0.04),
  )
}

// A length of balustrade, base at y = 0.
export function balustrade(w: number) {
  const parts: T.BufferGeometry[] = [
    slab(0, 1.305, 0.01, w, 0.06, 0.22, pale),
    slab(0, 1.25, -0.005, w, 0.056, 0.13, deep),
    slab(0, -0.03, 0.01, w, 0.05, 0.22, pale),
  ]
  const fountain = w > 2.2,
    end = w / 2 - 0.03
  // A short return carries only the right-hand bank.
  const shift = fountain ? 0 : -1.15
  const n = Math.max(3, Math.round(w / 0.2))
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * (w - 0.1)
    if (fountain && Math.abs(x) < 0.27) continue
    parts.push(baluster(x, 0.02))
  }
  if (fountain) {
    for (const s of both) {
      const m = (line: Flat[]): Flat[] => (s < 0 ? line : line.map(([x, y]) => [-x, y]))
      // The two tall loops, whose inner legs stand together as the stem.
      parts.push(
        band(
          m([
            [-0.2, 0.72],
            [-0.2, 0.9],
            ...arc(-0.114, 1.085, 0.087, 180, 0),
            [-0.028, 0.8],
            [-0.028, 0.5],
            [-0.028, 0.24],
          ]),
          (t) => 0.125 - 0.068 * ease(0.2, 0.5, t),
        ),
        // The arcs that fall outside them.
        band(
          m([[-0.65, 0.36], [-0.65, 0.6], ...arc(-0.475, 0.755, 0.175, 180, 28)]),
          (t) => 0.145 - 0.05 * ease(0.6, 1, t),
          0.03,
        ),
        // The low ones, level toward the stem.
        band(
          m([
            [-0.35, 0.22],
            [-0.35, 0.44],
            [-0.325, 0.53],
            [-0.25, 0.555],
            [-0.12, 0.548],
            [-0.04, 0.545],
          ]),
          (t) => 0.1 - 0.05 * ease(0.5, 0.8, t),
          0.055,
        ),
        band(
          m([
            [-0.165, 0.22],
            [-0.165, 0.4],
            [-0.165, 0.53],
          ]),
          () => 0.055,
          0.03,
        ),
      )
      for (const [x, y] of [
        [-0.135, 0.83],
        [-0.13, 0.74],
        [-0.13, 0.5],
      ])
        parts.push(petal(s < 0 ? x : -x, y, 0.03, s < 0 ? -0.95 : Math.PI + 0.95, 0, 0.17, 0.022, 0.045))
    }
    // The basin, with water hanging from its lip.
    parts.push(
      slab(0, 0, 0.03, 0.9, 0.24, 0.1, 0xcfc9be),
      slab(0, 0.225, 0.045, 0.96, 0.045, 0.17, pale),
    )
    for (const x of [-0.27, -0.225, 0.2, 0.25]) parts.push(slab(x, 0, 0.09, 0.028, 0.23, 0.05, pale))
    for (const [x, l] of [
      [-0.4, 0.07],
      [-0.34, 0.11],
      [-0.15, 0.12],
      [-0.1, 0.07],
      [0.02, 0.06],
      [0.08, 0.11],
      [0.135, 0.06],
      [0.33, 0.07],
      [0.39, 0.12],
    ])
      parts.push(slab(x, 0.23 - l, 0.095, 0.042, l, 0.045, pale))
  }
  // The bank itself, solid behind the flowers.
  const line = [-end, ...bank.map((p) => p[0] + shift).filter((x) => Math.abs(x) < end - 0.01), end]
  const shape = new T.Shape([
    new T.Vector2(-end, 0),
    ...line.map((x) => new T.Vector2(x, 0.86 * bankAt(x - shift))),
    new T.Vector2(end, 0),
  ])
  parts.push(
    painted(
      new T.ExtrudeGeometry(shape, { depth: 0.09, bevelEnabled: false }).translate(0, 0, -0.035),
      0xaaa498,
    ),
  )
  const laid: [number, number, number][] = []
  for (const [kind, X, y, r, turn] of bed) {
    const x = X + shift
    if (Math.abs(x) > end - 0.6 * r || (!fountain && X < 0.3)) continue
    laid.push([x, y, r])
    parts.push(...flower(kind, x, y, r, turn))
  }
  const roll = dice(Math.round(w * 100))
  for (let i = 0; i < 900; i++) {
    const x = (2 * roll() - 1) * (end - 0.05),
      r = 0.035 + 0.025 * roll(),
      y = r + roll() * bankAt(x - shift)
    if (fountain && Math.abs(x) < 0.5 + r) continue
    if (
      y > 0.9 * bankAt(x - shift) ||
      laid.some(([a, b, c]) => Math.hypot(a - x, b - y) < 0.8 * (c + r))
    )
      continue
    laid.push([x, y, r])
    parts.push(...flower(roll() < 0.7 ? 'daisy' : 'leaves', x, y, r, roll() * 6))
  }
  return fuse(...parts)
}

// The society's sign, S and two As, in one thin line: read from A47971S.
// Metres from the middle of the oval, `t` thick and standing `z` before it.
export function monogram(t: number, z: number, tone: number, feet: boolean) {
  const S: Flat[] = [
    [0.17, 0.4],
    [0.2, 0.6],
    ...arc(0.02, 0.72, 0.16, 0, 180, 9),
    [-0.13, 0.56],
    [-0.05, 0.22],
    [0.07, -0.18],
    [0.18, -0.52],
    ...arc(0.01, -0.71, 0.18, 10, -180, 10),
    [-0.16, -0.55],
    [-0.13, -0.42],
  ]
  const stroke = (line: Flat[], smooth = false) => {
    const pts = line.map(([x, y]) => new T.Vector3(x, y, 0))
    const run = smooth ? new T.CatmullRomCurve3(pts, false, 'centripetal').getSpacedPoints(64) : pts
    return sheet(
      3,
      run.length - 1,
      (u, v) => {
        const i = Math.round(v * (run.length - 1)),
          a = run[Math.min(run.length - 1, i + 1)]
            .clone()
            .sub(run[Math.max(0, i - 1)])
            .normalize(),
          s = [-1, -1, 1, 1][Math.round(u * 3)] * (t / 2),
          h = [0, 1, 1, 0][Math.round(u * 3)] * t
        return [run[i].x + a.y * s, run[i].y - a.x * s, z + h]
      },
      tone,
    )
  }
  const parts = [stroke(S, true)]
  for (const s of both) {
    const m = (line: Flat[]): Flat[] => line.map(([x, y]) => [s * x, y])
    parts.push(
      stroke(
        m([
          [0.4, -0.53],
          [0.19, 0.46],
        ]),
      ),
      stroke(
        m([
          [0.19, 0.46],
          [0.02, -0.36 + 0.24 * Number(s > 0)],
        ]),
      ),
      stroke(
        m([
          [0.28, 0.115],
          [0.04, 0.115],
        ]),
      ),
    )
    if (feet)
      parts.push(
        stroke(
          m([
            [0.32, -0.53],
            [0.48, -0.53],
          ]),
        ),
      )
  }
  return parts
}
// The dark grille of the north and side gables. The plate shows a darker rim and
// a fine mesh behind the letters, too small to read: a plain crossed mesh.
export function ovalGrille(a: number, b: number, y: number) {
  const iron = 0x8d877c
  const parts = [painted(new T.CircleGeometry(1, 48).scale(a, b, 1).translate(0, 0, 0.004), 0x2a2724)]
  const inner = 0.84
  const bar = (x0: number, y0: number, x1: number, y1: number, t: number, z: number, tone: number) =>
    parts.push(
      painted(
        new T.BoxGeometry(t, Math.hypot(x1 - x0, y1 - y0), t)
          .rotateZ(-Math.atan2(x1 - x0, y1 - y0))
          .translate((x0 + x1) / 2, (y0 + y1) / 2, z),
        tone,
      ),
    )
  // Chords of the inner oval at 45 degrees, both ways.
  const [p, q] = [a * inner, b * inner]
  for (const s of both)
    for (let c = -1.4; c <= 1.4; c += 0.075) {
      // y = s x + c within x²/p² + y²/q² = 1
      const A = 1 / p ** 2 + 1 / q ** 2,
        B = (2 * s * c) / q ** 2,
        D = B * B - 4 * A * ((c * c) / q ** 2 - 1)
      if (D <= 0) continue
      const [x0, x1] = [-1, 1].map((k) => (-B + k * Math.sqrt(D)) / (2 * A))
      bar(x0, s * x0 + c, x1, s * x1 + c, 0.013, 0.012 + 0.004 * s, iron)
    }
  const rim = (k: number, t: number, tone: number) =>
    parts.push(
      painted(new T.TorusGeometry(1, t, 5, 56).scale(a * k, b * k, 1).translate(0, 0, 0.014), tone),
    )
  rim(inner, 0.016, 0x8d877c)
  // Short spokes across the rim.
  for (let i = 0; i < 72; i++) {
    const w = (i / 72) * Math.PI * 2,
      [c, s] = [Math.cos(w), Math.sin(w)]
    bar(a * inner * c, b * inner * s, a * 0.98 * c, b * 0.98 * s, 0.013, 0.012, iron)
  }
  parts.push(...monogram(0.028, 0.02, pale, true))
  return fuse(...parts).translate(0, y, 0)
}

// The coping: a thin lip that stands out over the wall on a hollow, flat on top
// back to the slates. A47971S shows the hollow from below, CNAM-II-8 the top.
export function coping(edge: Flat[], side: number) {
  const section: Flat[] = [
    [-0.23, 0],
    [-0.2, 0.05],
    [-0.13, 0.13],
    [-0.05, 0.2],
    [0.01, 0.25],
    [0.02, 0.29],
    [0.06, 0.29],
    [0.065, 0.26],
    [0.055, -0.43],
    [-0.1, -0.43],
  ]
  const line = new T.CatmullRomCurve3(
    edge.map(([x, y]) => new T.Vector3(x, y, 0)),
    false,
    'centripetal',
  ).getSpacedPoints(44)
  const n = line.length - 1
  // One more ring at either end closes the section.
  return sheet(
    section.length - 1,
    n + 1,
    (u, v) => {
      const k = Math.round(v * (n + 1)),
        i = Math.max(0, k - 1),
        a = line[Math.min(n, i + 1)]
          .clone()
          .sub(line[Math.max(0, i - 1)])
          .normalize(),
        [out, z] = section[Math.round(u * (section.length - 1))],
        // The underside runs out to nothing at the turned-up tip.
        thin = ease(0, 0.13, i / n),
        h = k === 0 ? 0.055 : out < 0 ? 0.03 + (out - 0.03) * (0.12 + 0.88 * thin) : out
      const [nx, ny] = i === n ? [0, 1] : [a.y, -a.x]
      return [side * (line[i].x + nx * h), line[i].y + ny * h, z]
    },
    (_x, _y, z) => (z > 0.24 ? pale : 0xebe7de),
    side < 0,
  )
}

// Slates laid one at a time over any curved slope, u along and v up it.
export function slated(
  at: (u: number, v: number) => V3,
  long: number,
  high: number,
  seed: number,
  back: boolean,
  hidden: (p: V3) => boolean = () => false,
) {
  const roll = dice(seed),
    rows = Math.round(high / 0.12),
    across = Math.round(long / 0.21)
  const p: number[] = [],
    c: number[] = [],
    index: number[] = []
  const tone = new T.Color(),
    [a, b, o] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  const tones = [0x8d9198, 0x92959b, 0x898e96, 0x969a9f, 0x8f9297, 0x868b93]
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < across + (j % 2); i++) {
      const u0 = Math.max(0, (i - (j % 2) / 2) / across),
        u1 = Math.min(1, (i + 1 - (j % 2) / 2) / across),
        v0 = (j - 0.05 * roll()) / rows,
        v1 = Math.min(1, (j + 1.06) / rows)
      const middle = at((u0 + u1) / 2, (v0 + v1) / 2)
      if (hidden(middle)) {
        roll()
        roll()
        continue
      }
      const gap = 0.0018 / long
      const [q0, q1, q2, q3] = [
        at(u0 + gap, Math.max(0, v0)),
        at(u1 - gap, Math.max(0, v0)),
        at(u1 - gap, v1),
        at(u0 + gap, v1),
      ]
      a.set(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2])
      b.set(q3[0] - q0[0], q3[1] - q0[1], q3[2] - q0[2])
      o.crossVectors(a, b).normalize()
      if (back) o.negate()
      const lift = 0.016 + 0.01 * roll(),
        hue = tones[Math.floor(roll() * tones.length)]
      const put = (q: V3, h: number, k: number) => {
        p.push(q[0] + o.x * h, q[1] + o.y * h, q[2] + o.z * h)
        tone.setHex(k)
        c.push(tone.r * 255, tone.g * 255, tone.b * 255, 255)
      }
      const part = (l: V3, r: V3, R: V3, L: V3, h: number, H: number, k: number, K = k) => {
        const s = p.length / 3
        put(l, h, k)
        put(r, h, k)
        put(R, H, K)
        put(L, H, K)
        if (back) index.push(s, s + 2, s + 1, s, s + 3, s + 2)
        else index.push(s, s + 1, s + 2, s, s + 2, s + 3)
      }
      // The face in one tone, dark just under the tail of the next course.
      const t = 0.8
      const [ml, mr] = [
        q0.map((x, k) => x + (q3[k] - x) * t) as V3,
        q1.map((x, k) => x + (q2[k] - x) * t) as V3,
      ]
      part(q0, q1, mr, ml, lift, lift * (1 - t) + 0.002, hue)
      part(ml, mr, q2, q3, lift * (1 - t) + 0.002, 0.002, hue, 0x4a4f56)
      part(q0, q1, q1, q0, -0.004, lift, 0x4a4f57, 0x5a5f67)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new T.BufferAttribute(new Uint8Array(c), 4, true))
  g.setIndex(index)
  g.computeVertexNormals()
  // The tail of a slate is lit as its face, dark only by its paint. From afar it is
  // finer than a pixel, and a side of its own would glitter.
  const n = g.getAttribute('normal')
  for (let s = 0; s < n.count; s += 12)
    for (let k = 0; k < 4; k++) n.setXYZ(s + 8 + k, n.getX(s), n.getY(s), n.getZ(s))
  // Dark boards underneath, so that no sky shows through the joints.
  const boards = sheet(
    80,
    40,
    (u, v) => {
      const [x, y, z] = at(u, v)
      return [x, y - 0.025, z]
    },
    0x4a4f56,
    back,
  )
  return fuse(painted(g), boards)
}

// The iron leaf of the west door, which CNAM-II-8 shows standing open. It runs
// out from its hinge along +z. The plate reads only the pale rods, each with its
// own length; the rest is dark, and is left as plain sheet in a frame.
export function doorLeaf(w: number, h: number) {
  const iron = 0x2f2b28,
    bright = 0xb8b0a2
  const at = (z: number, y: number, dz: number, dy: number, thick: number, tone: number, x = 0) =>
    slab(x, y, z, thick, dy, dz, tone)
  const parts = [
    at(w / 2, 0.03, w, h - 0.05, 0.012, 0x211e1c),
    at(0.03, 0.03, 0.06, h - 0.05, 0.05, iron),
    at(w - 0.03, 0.03, 0.06, h - 0.05, 0.05, iron),
  ]
  for (const y of [0.03, 0.24 * h, h - 0.08]) parts.push(at(w / 2, y, w, 0.06, 0.05, iron))
  // Place across the leaf, foot and head of each rod, as shares of the leaf.
  const rods = [
    [0.31, 0.36, 0.79],
    [0.38, 0.45, 0.72],
    [0.45, 0.3, 0.87],
    [0.5, 0.36, 0.82],
    [0.56, 0.3, 0.74],
    [0.61, 0.58, 0.85],
    [0.67, 0.38, 0.62],
  ]
  for (const [z, y0, y1] of rods)
    for (const s of both) parts.push(at(z * w, y0 * h, 0.022, (y1 - y0) * h, 0.02, bright, s * 0.018))
  return fuse(...parts)
}
