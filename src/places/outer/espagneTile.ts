import { Color, Vector3 } from 'three'
import type { Finish, Form, XYZ } from '../cours/form.ts'
import type { P } from './alsace.ts'
import { weathered } from './masonry.ts'

// Shared parts of the Spanish pavilion: roughcast walls with shaped openings, round roof
// tiles, the glazed lions, painted tiles, ironwork and leaded glass. The drawing of each is
// read from RP-F-2012-96-156, A45542S, A45544, A45637, A45645S and A47116S.
export const white = 0xdddedd
export const brown = 0xb3aa96
export const grey = 0xb3b8b9
export const iron = 0x23272a
export const navy = 0x23355f
export const lustre = 0x3a3230

export const box = (l: number, b: number, r: number, t: number): P[] => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]
// A round arch from its left foot over the crown to the right foot.
export function arched(half: number, b: number, spring: number, top: number, n = 22): P[] {
  const line: P[] = [[half, b]]
  for (let i = 0; i <= n; i++) {
    const a = (i * Math.PI) / n
    line.push([half * Math.cos(a), spring + (top - spring) * Math.sin(a)])
  }
  line.push([-half, b])
  return line
}
// An outline symmetrical about x = 0 from [half width, height] pairs, foot to head.
export const stepped = (side: P[], x = 0): P[] => [
  ...side.map(([w, y]): P => [x + w, y]),
  ...[...side].reverse().map(([w, y]): P => [x - w, y]),
]
export const move = (line: readonly P[], x: number, y = 0): P[] => line.map(([p, q]) => [p + x, q + y])
const turnsLeft = (line: readonly P[]) =>
  line.reduce((n, [x, y], i) => {
    const [X, Y] = line[(i + 1) % line.length]
    return n + x * Y - X * y
  }, 0) > 0

// Rain, dust and the trowel: an uneven tone that stays put for a given place.
export const worn =
  (seed: number, foot = 0, streaks: readonly (readonly [number, number, number, number])[] = []) =>
  (x: number, y: number) => {
    let k =
      0.955 +
      0.022 * Math.sin(1.7 * x + seed) * Math.sin(1.1 * y + 2 * seed) +
      0.018 * Math.sin(4.3 * x + 2.1 * y + seed) +
      0.012 * Math.sin(9.7 * x - 1.3 * y + 3 * seed)
    if (y < foot + 0.55) k *= 0.86 + 0.14 * Math.sqrt(Math.max(0, (y - foot) / 0.55))
    // Runs of dirt that hang from a ledge: from x to X, below y, and how far they reach.
    for (const [l, r, top, reach] of streaks)
      if (x > l - 0.05 && x < r + 0.05 && y < top + 0.02) {
        const run = 0.35 + 0.65 * Math.abs(Math.sin(5.1 * x + seed) * Math.sin(11.3 * x + 2 * seed))
        k *= 1 - 0.17 * run * Math.max(0, 1 - (top - y) / (reach * (0.45 + run)))
      }
    return k
  }
// A wall whose front lies on z = 0 of the frame, with openings of any outline cut to `deep`.
export function cut(
  f: Form,
  area: readonly [number, number, number, number],
  holes: readonly P[][],
  deep: number,
  tone: (x: number, y: number) => number,
  colour = white,
  inner?: number,
  finish: Finish = 'stucco',
) {
  const [l, b, r, t] = area
  const edge = 0.06
  const boxes = holes.map((line) => {
    const xs = line.map((p) => p[0]),
      ys = line.map((p) => p[1])
    return [
      Math.max(l, Math.min(...xs) - edge),
      Math.max(b, Math.min(...ys) - edge),
      Math.min(r, Math.max(...xs) + edge),
      Math.min(t, Math.max(...ys) + edge),
    ] as const
  })
  f.use(finish, colour)
  weathered(f, area, 0, colour, boxes, tone, 0.22)
  holes.forEach((hole, i) => {
    const line = turnsLeft(hole) ? hole : [...hole].reverse()
    const [L, B, R, T] = boxes[i]
    const low = Math.min(...line.map((p) => p[1]))
    f.paint(new Color(colour).multiplyScalar(tone((L + R) / 2, (B + T) / 2)).getHex())
    if (low - b < 0.001) {
      // A doorway: one outline that runs round the opening.
      const over = line.filter((p) => p[1] > low + 1e-6)
      const feet = line.filter((p) => p[1] <= low + 1e-6).sort((p, q) => p[0] - q[0])
      const crown = [feet[feet.length - 1], ...over, feet[0]]
      f.slab(
        [[R, b], [R, T], [L, T], [L, b], ...[...crown].reverse()].map(([x, y]) => [x, y]),
        0,
        0,
      )
    } else
      f.slab(
        box(L, B, R, T).map(([x, y]) => [x, y]),
        0,
        0,
        [line.map(([x, y]) => [x, y])],
      )
    if (inner !== undefined) f.paint(inner)
    jamb(f, line, 0, -deep, low - b < 0.001)
    if (inner !== undefined) f.paint(colour)
  })
}
// Faces of an opening between two depths, seen from within it.
export function jamb(f: Form, hole: readonly P[], from: number, to: number, open = false) {
  const line = turnsLeft(hole) ? hole : [...hole].reverse()
  const low = Math.min(...line.map((p) => p[1]))
  line.forEach((a, i) => {
    const c = line[(i + 1) % line.length]
    if (open && a[1] <= low + 1e-6 && c[1] <= low + 1e-6) return
    f.quad([a[0], a[1], from], [c[0], c[1], from], [c[0], c[1], to], [a[0], a[1], to])
  })
}
export const plate = (
  f: Form,
  line: readonly P[],
  z: number,
  deep: number,
  holes: readonly P[][] = [],
) =>
  f.slab(
    line.map(([x, y]) => [x, y]),
    z,
    deep,
    holes.map((h) => h.map(([x, y]) => [x, y])),
  )
// A moulding that follows an open line on the wall, with a rounded face.
export function mould(f: Form, line: readonly P[], z: number, wide = 0.1, out = 0.06) {
  const end = line.length - 1
  for (const [w, d] of [
    [wide, out * 0.55],
    [wide * 0.56, out],
  ])
    for (let i = 0; i < end; i++) {
      const [a, b] = [line[i], line[i + 1]]
      const flat = Math.abs(a[1] - b[1]) < 1e-6
      const [l, r] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])],
        [lo, hi] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])]
      if (flat) f.box((l + r) / 2, lo - w / 2, z + d / 2, r - l + w, w, d, 0.008)
      else f.box(l, lo + w / 2, z + d / 2, w, Math.max(0.01, hi - lo - w), d, 0.008)
    }
}

// Round tiles in rows up a slope. The frame has the eave along x at z = 0, y = 0. The slope
// rises to -z. `reach` gives its length at a place along the eave.
const glaze = [0x2c3331, 0x353c39, 0x262b2b, 0x3e4440, 0x30383a, 0x454840]
export function pantiles(
  f: Form,
  half: number,
  pitch: number,
  reach: (x: number) => number,
  colours = glaze,
) {
  const wide = 0.158,
    long = 0.34,
    n = Math.round((2 * half) / wide),
    step = (2 * half) / n
  const [c, s] = [Math.cos(pitch), Math.sin(pitch)]
  for (let i = 0; i < n; i++) {
    const x = -half + (i + 0.5) * step,
      far = reach(x)
    for (let d = -0.05; d < far; d += long) {
      const e = Math.min(far + 0.03, d + long + 0.03)
      if (e - d < 0.05) continue
      f.use('tile', colours[Math.floor(f.random() * colours.length)], f.vary(0.12))
      const lift = 0.022 + 0.006 * f.random(),
        skew = 0.008 * (f.random() - 0.5)
      const at = (a: number, q: number, up: number, r: number): XYZ => {
        const v = r * Math.sin(a) + up
        return [x + skew + r * Math.cos(a) * 1.02, q * s + v * c, -q * c + v * s]
      }
      const m = 6,
        [r, R] = [step * 0.53, step * 0.46]
      for (let k = 0; k < m; k++) {
        const [a, b] = [(k * Math.PI) / m, ((k + 1) * Math.PI) / m]
        const way = (t: number) => new Vector3(Math.cos(t), Math.sin(t) * c, Math.sin(t) * s)
        const [p, q, u, v] = [at(a, d, lift, r), at(b, d, lift, r), at(b, e, 0, R), at(a, e, 0, R)]
        f.tri(p, v, u, [way(a), way(a), way(b)])
        f.tri(p, u, q, [way(a), way(b), way(b)])
        // The thickness of the clay shows at the mouth of each tile.
        const [g, h] = [at(a, d, lift, r - 0.016), at(b, d, lift, r - 0.016)]
        f.quad(g, p, q, h)
        if (d < 0) f.quad(at(a, d + 0.1, lift, r - 0.016), g, h, at(b, d + 0.1, lift, r - 0.016))
      }
    }
  }
}
// A four-sided tiled roof with its boarded eaves, rafter ends and finial.
export function cap(
  f: Form,
  x: number,
  y: number,
  z: number,
  half: number,
  rise: number,
  wall: number,
  rod: number,
) {
  const slope = Math.atan2(rise, half),
    long = Math.hypot(rise, half)
  for (let k = 0; k < 4; k++)
    f.at(x, y, z, 90 * k, () => {
      f.use('plaster', 0x2b2d2a)
      f.tri([-half, 0, half], [half, 0, half], [0, rise, 0])
      f.at(0, 0, half, 0, () => pantiles(f, half, slope, (u) => long * (1 - Math.abs(u) / half)))
      // Edge board and the eaves behind it.
      f.use('plaster', 0x2c302d)
      f.box(0, -0.055, half - 0.035, 2 * half - 0.05, 0.05, 0.03, 0.006)
      f.use('plaster', 0x37342d)
      f.quad([-half, -0.012, half], [-wall, -0.012, wall], [wall, -0.012, wall], [half, -0.012, half])
      f.use('plaster', 0x4b483e)
      for (let i = 0; i < 5; i++)
        corbel(f, -wall * 0.82 + (i * wall * 1.64) / 4, -0.15, wall, half - wall - 0.13, 0.11, 0.13)
      // Tiles in mortar along the hip.
      for (let d = 0.05; d < 0.98; d += 0.16) {
        f.use('tile', glaze[Math.floor(f.random() * glaze.length)], f.vary(0.1))
        const e = Math.min(1, d + 0.18)
        const p = (t: number, up: number): XYZ => [half * (1 - t), rise * t + 0.05 + up, half * (1 - t)]
        f.tube([p(d - 0.05, 0.02), p(e - 0.05, 0)], 0.075, 8)
      }
    })
  f.use('tile', 0x323a3a)
  const top = y + rise
  f.lathe(
    x,
    z,
    [
      [top - 0.05, 0.16],
      [top + 0.1, 0.13],
      [top + 0.13, 0.08],
      [top + 0.3, 0.07],
      [top + 0.34, 0.035],
      [top + rod - 0.22, 0.022],
      [top + rod - 0.18, 0.035],
      [top + rod - 0.15, 0.06],
      [top + rod - 0.08, 0.078],
      [top + rod - 0.02, 0.05],
      [top + rod, 0.01],
    ],
    14,
  )
}
// The stepped end of a beam that carries out over a wall. Its top lies at y + high.
export function corbel(
  f: Form,
  x: number,
  y: number,
  z: number,
  out: number,
  wide: number,
  high: number,
) {
  const n = 4
  const line: number[][] = [
    [z - 0.1, y],
    [z - 0.1, y + high],
    [z + out, y + high],
  ]
  for (let i = 0; i < n; i++) {
    const p = z + out - (i * out * 0.62) / n
    line.push(
      [p, y + high - ((i + 1) * high * 0.96) / n],
      [p - (out * 0.62) / n, y + high - ((i + 1) * high * 0.96) / n],
    )
  }
  f.at(x, 0, 0, -90, () =>
    f.slab(
      line.map(([a, b]) => [-a, b]),
      -wide / 2,
      wide,
      [],
      true,
    ),
  )
}
export const corbelBeam = (f: Form, y: number, from: number, to: number, wide: number, high: number) => {
  // A beam along z whose two ends are both stepped.
  const mid = (from + to) / 2
  f.box(0, y, mid, wide, high, to - from - 0.02, 0.006)
  corbel(f, 0, y, to - 0.02, 0.34, wide, high)
  f.at(0, 0, 0, 180, () => corbel(f, 0, y, -from - 0.02, 0.34, wide, high))
}

// A seated lion that holds a shield before it, cast in glazed ware. The body is a smooth union
// of rounded volumes, read from the two on the porch columns and those of the side fronts.
type Lump = readonly [x: number, y: number, z: number, a: number, b: number, c: number]
const flesh: Lump[] = [
  [0, 0.05, 0, 0.13, 0.05, 0.13],
  [0.062, 0.12, -0.02, 0.055, 0.095, 0.105],
  [-0.062, 0.12, -0.02, 0.055, 0.095, 0.105],
  [0.085, 0.045, 0.1, 0.04, 0.035, 0.07],
  [-0.085, 0.045, 0.1, 0.04, 0.035, 0.07],
  [0, 0.3, -0.03, 0.088, 0.17, 0.085],
  [0.09, 0.33, 0.045, 0.035, 0.1, 0.05],
  [-0.09, 0.33, 0.045, 0.035, 0.1, 0.05],
  [0.072, 0.265, 0.115, 0.03, 0.03, 0.05],
  [-0.072, 0.265, 0.115, 0.03, 0.03, 0.05],
  [0, 0.42, -0.005, 0.12, 0.09, 0.105],
  [0, 0.485, 0.005, 0.105, 0.085, 0.09],
  [0, 0.505, 0.06, 0.062, 0.065, 0.07],
  [0, 0.478, 0.12, 0.04, 0.03, 0.045],
  [0.068, 0.57, 0.01, 0.022, 0.026, 0.016],
  [-0.068, 0.57, 0.01, 0.022, 0.026, 0.016],
  [0.03, 0.528, 0.105, 0.018, 0.012, 0.02],
  [-0.03, 0.528, 0.105, 0.018, 0.012, 0.02],
]
function depth(x: number, y: number, z: number) {
  let sum = 0
  for (const [u, v, w, a, b, c] of flesh) {
    const [p, q, r] = [(x - u) / a, (y - v) / b, (z - w) / c]
    const m = Math.sqrt(p * p + q * q + r * r)
    sum += Math.exp(-((m - 1) * Math.min(a, b, c)) / 0.0065)
  }
  let d = -0.0065 * Math.log(sum + 1e-30)
  // The shield: a flat board with a pointed foot and a raised rim.
  const edge = Math.max(
    Math.abs(x) - (y < 0.12 ? 0.066 * Math.sqrt(Math.max(0, (y - 0.03) / 0.09)) : 0.066),
    y - 0.27,
    0.03 - y,
  )
  const face = 0.146 - 0.9 * x * x + (edge > -0.012 ? 0.006 : 0)
  d = Math.min(d, Math.max(edge, z - face, 0.08 - z))
  // Locks of the mane, in curved tufts that cross at two scales, and shorter fur below.
  const a = Math.atan2(x, z + 0.02)
  const mane =
    Math.min(1, Math.hypot(x, z) / 0.06) *
    Math.min(1, Math.max(0, (y - 0.3) / 0.06)) *
    (z < 0.09 || y < 0.44 ? 1 : 0.25)
  if (z < 0.13)
    d +=
      mane *
        (0.0075 * Math.abs(Math.sin(9 * a + 38 * y + 1.6 * Math.sin(5 * a - 22 * y))) +
          0.003 * Math.sin(31 * a - 95 * y)) +
      (1 - mane) * 0.0016 * Math.sin(14 * a + 70 * y + 3 * Math.sin(40 * y))
  // Studs round the shield and a charge in low relief upon it.
  if (z > 0.1 && edge < 0)
    d -= 0.0035 * Math.max(0, Math.sin(95 * x + 20 * y) * Math.sin(80 * y - 25 * x))
  return d
}
type Cast = { p: XYZ[][]; n: Vector3[][]; k: number[][] }
const casts = new Map<number, Cast>()
function cast(sides: number): Cast {
  const known = casts.get(sides)
  if (known) return known
  const rows = Math.round(sides * 1.25)
  let top = 0.61
  while (top > 0.4 && depth(0, top, 0) > 0) top -= 0.002
  const p: XYZ[][] = [],
    n: Vector3[][] = [],
    k: number[][] = []
  for (let j = 0; j <= rows; j++) {
    const row = 0.004 + (0.606 * j) / rows
    p.push([])
    n.push([])
    k.push([])
    for (let i = 0; i <= sides; i++) {
      const a = (i * 2 * Math.PI) / sides,
        [s, c] = [Math.sin(a), Math.cos(a)]
      let r = 0.22
      while (r > 0.002 && depth(r * s, row, r * c) > 0) r -= 0.007
      let [lo, hi] = [r, r + 0.007]
      if (r > 0.002)
        for (let m = 0; m < 5; m++)
          if (depth(((lo + hi) / 2) * s, row, ((lo + hi) / 2) * c) > 0) hi = (lo + hi) / 2
          else lo = (lo + hi) / 2
      r = Math.max(0.002, lo)
      // Above the crown of the head the rows close on one point.
      const y = r > 0.002 || !j ? row : Math.min(row, top)
      const [x, z] = [r * s, r * c],
        e = 0.004
      const g = new Vector3(
        depth(x + e, y, z) - depth(x - e, y, z),
        depth(x, y + e, z) - depth(x, y - e, z),
        depth(x, y, z + e) - depth(x, y, z - e),
      )
      if (g.lengthSq() < 1e-12) g.set(s, 0.2, c)
      g.normalize()
      p[j].push([x, y, z])
      n[j].push(g)
      // Hollows keep less light.
      const open = depth(x + g.x * 0.03, y + g.y * 0.03, z + g.z * 0.03) / 0.03
      k[j].push(0.45 + 0.55 * Math.min(1, Math.max(0, open)))
    }
  }
  const made = { p, n, k }
  casts.set(sides, made)
  return made
}
export function lion(
  f: Form,
  x: number,
  y: number,
  z: number,
  high: number,
  colour: number,
  sides = 20,
) {
  const { p, n, k } = cast(sides),
    m = high / 0.592
  const base = new Color(colour)
  f.use('glaze', colour)
  const point = ([a, b, c]: XYZ): XYZ => [x + a * m, y + b * m, z + c * m]
  const tint = (s: number): XYZ => [base.r * s, base.g * s, base.b * s]
  for (let j = 1; j < p.length; j++)
    for (let i = 1; i < p[j].length; i++) {
      const q = [
        [j - 1, i - 1],
        [j - 1, i],
        [j, i],
        [j, i - 1],
      ] as const
      for (const t of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const [a, b, c] = t.map((v) => q[v])
        f.tri(
          point(p[a[0]][a[1]]),
          point(p[b[0]][b[1]]),
          point(p[c[0]][c[1]]),
          [n[a[0]][a[1]], n[b[0]][b[1]], n[c[0]][c[1]]],
          undefined,
          [tint(k[a[0]][a[1]]), tint(k[b[0]][b[1]]), tint(k[c[0]][c[1]])],
        )
      }
    }
}
// Round shaft of glazed drums. Eight or more flutes are cut in it, with pale joints between.
export function shaft(
  f: Form,
  x: number,
  z: number,
  from: number,
  to: number,
  r: number,
  colours: number[],
  drums: number | readonly number[],
  flutes = 12,
) {
  const w = (y: number) => r * (1 - (0.14 * (y - from)) / (to - from))
  // Hollow flutes that meet in narrow rounded ridges. The normals follow the hollows.
  const per = r > 0.12 ? 10 : 8,
    n = flutes * per
  const ring = Array.from({ length: n + 1 }, (_, i) => {
    const a = (i * 2 * Math.PI) / n,
      cut_ = (b: number) => 1 - 0.085 * Math.abs(Math.sin((b * flutes) / 2))
    const k = cut_(a),
      slope = (cut_(a + 0.004) - cut_(a - 0.004)) / 0.008 / k
    const q = Math.max(-1.3, Math.min(1.3, slope))
    const nn = new Vector3(
      Math.sin(a) - q * Math.cos(a),
      0.02,
      Math.cos(a) + q * Math.sin(a),
    ).normalize()
    return { s: Math.sin(a) * k, c: Math.cos(a) * k, k, nn }
  })
  const beds =
    typeof drums === 'number'
      ? Array.from({ length: drums + 1 }, (_, j) => from + ((to - from) * j) / drums)
      : drums
  for (let j = 0; j + 1 < beds.length; j++) {
    const [a, b] = [beds[j] + 0.0035, beds[j + 1] - 0.0035]
    const base = new Color(colours[j % colours.length]).multiplyScalar(f.vary(0.09))
    f.use('glaze', 0xffffff)
    // Glaze runs thin and pale on the ridges and pools dark in the hollows.
    const tint = (k: number): XYZ => {
      const t = (k - 0.915) / 0.085,
        m = 0.7 + 0.35 * t + 0.3 * t ** 8
      return [base.r * m + 0.03 * t ** 8, base.g * m + 0.035 * t ** 8, base.b * m + 0.035 * t ** 8]
    }
    for (let i = 0; i < n; i++) {
      const [p, q] = [ring[i], ring[i + 1]]
      const at = (o: typeof p, y: number): XYZ => [x + o.s * w(y), y, z + o.c * w(y)]
      const [A, B, C, D] = [at(p, a), at(q, a), at(q, b), at(p, b)]
      f.tri(A, B, C, [p.nn, q.nn, q.nn], undefined, [tint(p.k), tint(q.k), tint(q.k)])
      f.tri(A, C, D, [p.nn, q.nn, p.nn], undefined, [tint(p.k), tint(q.k), tint(p.k)])
    }
    f.use('plaster', 0xb9b8ae)
    f.lathe(
      x,
      z,
      [
        [b - 0.0005, w(b) * 0.9],
        [b, w(b) * 0.995],
        [b + 0.007, w(b) * 0.995],
        [b + 0.0075, w(b) * 0.9],
      ],
      36,
    )
  }
}
export function urn(f: Form, x: number, y: number, z: number, k = 1) {
  f.use('plaster', 0xbdb5a4)
  f.box(x, y, z, 0.2 * k, 0.06 * k, 0.2 * k, 0.01)
  // Slender, with a square-edged band round the bowl and a long stopper (A45542S).
  const line = [
    [0.06, 0.085],
    [0.09, 0.06],
    [0.15, 0.038],
    [0.2, 0.04],
    [0.22, 0.062],
    [0.24, 0.045],
    [0.27, 0.08],
    [0.33, 0.1],
    [0.4, 0.105],
    [0.405, 0.12],
    [0.49, 0.12],
    [0.495, 0.1],
    [0.54, 0.075],
    [0.6, 0.045],
    [0.63, 0.04],
    [0.64, 0.056],
    [0.67, 0.056],
    [0.68, 0.036],
    [0.76, 0.045],
    [0.8, 0.032],
    [0.82, 0.018],
    [0.85, 0.03],
    [0.88, 0.022],
    [0.9, 0.004],
  ]
  f.lathe(
    x,
    z,
    line.map(([h, r]) => [y + h * k, r * k]),
    22,
  )
}

// A ribbon of paint on a tiled face: a curl that winds in, from its root.
export function curl(
  f: Form,
  x: number,
  y: number,
  z: number,
  r: number,
  from: number,
  turns: number,
  wide: number,
  colours: readonly number[],
) {
  const n = Math.max(10, Math.round(Math.abs(turns) * 22))
  const at = (t: number, k: number): XYZ => {
    const a = from + turns * 2 * Math.PI * t,
      q = r * (1 - 0.86 * t) + k * wide * (1 - 0.75 * t) * Math.min(1, 6 * t + 0.25)
    return [x + q * Math.cos(a), y + q * Math.sin(a), z]
  }
  const bands = colours.length
  colours.forEach((colour, b) => {
    f.use('tile', colour)
    const [u, v] = [b / bands - 0.5, (b + 1) / bands - 0.5]
    for (let i = 0; i < n; i++) {
      const [p, q, s, t] = [at(i / n, u), at(i / n, v), at((i + 1) / n, v), at((i + 1) / n, u)]
      if (turns > 0) f.quad(p, q, s, t)
      else f.quad(t, s, q, p)
    }
  })
}
// Grid of square tiles over a shape: the joints are thin dark lines.
export function joints(
  f: Form,
  l: number,
  b: number,
  r: number,
  t: number,
  z: number,
  size: number,
  colour: number,
) {
  f.use('tile', colour)
  const n = Math.round((r - l) / size),
    m = Math.round((t - b) / size)
  for (let i = 1; i < n; i++) f.box(l + ((r - l) * i) / n, b, z, 0.006, t - b, 0.004)
  for (let j = 1; j < m; j++) f.box((l + r) / 2, b + ((t - b) * j) / m - 0.003, z, r - l, 0.006, 0.004)
}
// Raised fruit and leaves in glazed ware, crowded along a band or within a shape.
export function fruit(
  f: Form,
  x: number,
  y: number,
  z: number,
  r: number,
  colours: readonly number[],
  leaves = 4,
) {
  const turn = f.random() * 6
  for (let i = 0; i < leaves; i++) {
    const a = turn + (i * 2 * Math.PI) / leaves
    const tip: XYZ = [x + r * 2 * Math.cos(a), y + r * 2 * Math.sin(a), z + r * 0.35]
    const side = r * 0.62
    f.use('glaze', colours[1 + (i % (colours.length - 1))], f.vary(0.16))
    const p: XYZ = [
        x + r * Math.cos(a) - side * Math.sin(a),
        y + r * Math.sin(a) + side * Math.cos(a),
        z,
      ],
      q: XYZ = [x + r * Math.cos(a) + side * Math.sin(a), y + r * Math.sin(a) - side * Math.cos(a), z],
      m: XYZ = [x + r * Math.cos(a), y + r * Math.sin(a), z + r * 0.75],
      o: XYZ = [x, y, z + r * 0.2]
    f.tri(o, q, m)
    f.tri(q, tip, m)
    f.tri(tip, p, m)
    f.tri(p, o, m)
  }
  f.use('glaze', colours[0], f.vary(0.16))
  f.at(x, y, z, 0, () =>
    f.at(
      0,
      0,
      0,
      0,
      () =>
        f.lathe(
          0,
          0,
          [
            [0, r * 0.78],
            [r * 0.4, r * 0.7],
            [r * 0.7, r * 0.42],
            [r * 0.85, 0.001],
          ],
          8,
        ),
      Math.PI / 2,
    ),
  )
}

// Wrought iron before a window, drawn from RP-F-2012-96-156 and A45542S: thin bars at the sides
// and one up the middle, with lines beside it that step out to a crossbar and back in. A close
// band of curls crowns it, a bowed basket of rods stands below, and a flower ends the crest.
export function grille(f: Form, b: number, t: number, half: number, out = 0.13) {
  const high = t - b,
    y = (k: number) => b + high * k
  const rod = (x: number, from: number, to: number, w = 0.012) => f.box(x, from, out, w, to - from, w)
  f.use('metal', iron)
  for (const s of [-1, 1]) {
    rod(s * half, y(0.1), t, 0.018)
    rod(s * half * 0.8, y(0.115), y(0.862), 0.008)
    for (const k of [0.115, 0.98]) f.box(s * half, y(k), out / 2, 0.016, 0.016, out)
    // The stepped line, above and below the crossbar.
    const steps: [number, number][] = [
      [0.02, 0.77],
      [0.17, 0.77],
      [0.17, 0.685],
      [0.36, 0.685],
      [0.36, 0.585],
      [0.58, 0.585],
      [0.58, 0.492],
      [0.58, 0.41],
      [0.36, 0.41],
      [0.36, 0.305],
      [0.17, 0.305],
      [0.17, 0.21],
      [0.02, 0.21],
    ]
    for (let i = 1; i < steps.length; i++) {
      const [[p, q], [u, v]] = [steps[i - 1], steps[i]]
      const [x0, x1] = [s * p * half, s * u * half]
      if (q === v) f.box((x0 + x1) / 2, y(q) - 0.0045, out, Math.abs(x1 - x0) + 0.009, 0.009, 0.009)
      else rod(x0, y(v), y(q), 0.009)
    }
    // The crest: a post that bends in and up to the flower.
    f.tube(
      [
        [s * half * 0.9, t, out],
        [s * half * 0.9, y(1.065), out],
        [s * half * 0.62, y(1.087), out],
        [s * half * 0.6, y(1.1), out],
        [s * half * 0.16, y(1.107), out],
      ],
      0.0075,
      6,
    )
    // Feet that step in to a low bar and end in points.
    f.tube(
      [
        [s * half, y(0.0), out + 0.03],
        [s * half, y(-0.045), out + 0.02],
        [s * half * 0.72, y(-0.05), out],
        [s * half * 0.72, y(-0.17), out],
      ],
      0.0085,
      6,
    )
    f.lathe(
      s * half * 0.72,
      out,
      [
        [y(-0.2), 0.001],
        [y(-0.17), 0.011],
        [y(-0.16), 0.006],
      ],
      6,
    )
    f.box(s * half * 0.72, y(-0.1), out / 2, 0.012, 0.012, out)
  }
  rod(0, y(0.1), t, 0.013)
  f.box(0, y(0.492), out, 2 * half, 0.016, 0.016)
  for (const k of [0.53, 0.45])
    f.at(0, y(k), out, 0, () =>
      f.lathe(
        0,
        0,
        [
          [-0.022, 0.004],
          [-0.01, 0.017],
          [0.01, 0.017],
          [0.022, 0.004],
        ],
        8,
      ),
    )
  f.box(0, y(-0.1), out, 2 * half * 0.76, 0.018, 0.012)
  // Rails, and the flat shelf that overhangs both sides.
  f.box(0, t, out - 0.02, 2 * half + 0.13, 0.014, 0.075, 0.003)
  f.box(0, y(0.862), out, 2 * half, 0.012, 0.014)
  f.box(0, y(0.925), out, 2 * half, 0.007, 0.01)
  // Two rows of curls back to back, close as lace.
  const n = 7
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1])
      for (const row of [0.892, 0.957]) {
        const x = -half + (2 * half * (i + 0.5)) / n,
          w = (half / n) * 0.52,
          tall = high * 0.027
        const line: XYZ[] = []
        for (let k = 0; k <= 12; k++) {
          const a = (k / 12) * 1.55 * 2 * Math.PI,
            r = 1 - (0.75 * k) / 12
          line.push([
            x + s * w * (1 - r * Math.cos(a)) - s * w * 0.1,
            y(row) + tall * r * Math.sin(a),
            out,
          ])
        }
        f.tube(line, 0.0036, 4)
      }
  for (let i = 1; i < n; i++) rod(-half + (2 * half * i) / n, y(0.862), t, 0.006)
  // The basket bows forward between two rails.
  const bow = [
    [0.115, 0],
    [0.095, 0.045],
    [0.06, 0.062],
    [0.025, 0.05],
    [0, 0.012],
  ] as const
  for (const k of [0.115, 0]) f.box(0, y(k) - 0.006, out + 0.006, 2 * half + 0.03, 0.014, 0.024, 0.002)
  for (let i = 0; i <= 13; i++) {
    const x = -half + (2 * half * i) / 13
    f.tube(
      bow.map(([k, d]): XYZ => [x, y(k), out + d]),
      i % 13 ? 0.0052 : 0.009,
      5,
    )
  }
  for (const s of [-1, 1])
    for (const d of [0.35, 0.7])
      f.tube(
        bow.map(([k, q]): XYZ => [s * (half + 0.012), y(k), out * d + q * d]),
        0.005,
        5,
      )
  // Flower: a stalk with two leaves, a cup, and petals that lie open.
  f.lathe(
    0,
    out,
    [
      [t, 0.006],
      [y(1.09), 0.006],
      [y(1.1), 0.02],
      [y(1.115), 0.026],
      [y(1.125), 0.012],
      [y(1.132), 0.03],
      [y(1.137), 0.034],
      [y(1.139), 0.001],
    ],
    10,
  )
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      [c, d] = [Math.cos(a), Math.sin(a)]
    f.tube(
      [
        [0, y(1.118), out],
        [0.03 * c, y(1.135), out + 0.03 * d],
        [0.055 * c, y(1.13), out + 0.045 * d],
        [0.066 * c, y(1.118), out + 0.05 * d],
      ],
      0.0065,
      5,
    )
  }
  for (const s of [-1, 1])
    f.tube(
      [
        [0, y(1.02), out],
        [s * 0.024, y(1.045), out + 0.008],
        [s * 0.014, y(1.075), out + 0.004],
        [0, y(1.085), out],
      ],
      0.0055,
      5,
    )
}
// Muslin that hangs in loose folds just behind the glass.
export function muslin(f: Form, l: number, b: number, r: number, t: number, z: number, colour: number) {
  const n = 40
  const at = (i: number): [number, number, Vector3] => {
    const u = i / n,
      a = 26 * u + 1.7 * Math.sin(7 * u + l * 9)
    const slope = 0.011 * Math.cos(a) * (26 + 11.9 * Math.cos(7 * u + l * 9))
    return [l + (r - l) * u, z + 0.011 * Math.sin(a), new Vector3(-slope / (r - l), 0, 1).normalize()]
  }
  const base = new Color(colour)
  f.use('plaster', colour)
  for (let i = 0; i < n; i++) {
    const [[x0, z0, n0], [x1, z1, n1]] = [at(i), at(i + 1)]
    const [p, q] = [z0, z1].map((d): XYZ => {
      const k = 0.72 + 0.28 * Math.max(-1, Math.min(1, (d - z) / 0.011))
      return [base.r * k, base.g * k, base.b * k]
    })
    f.tri([x0, b, z0], [x1, b, z1], [x1, t, z1], [n0, n1, n1], undefined, [p, q, q])
    f.tri([x0, b, z0], [x1, t, z1], [x0, t, z0], [n0, n1, n0], undefined, [p, q, p])
  }
}
// Lead lines of a window: open runs of points, in metres from the middle of its foot.
export function leads(
  f: Form,
  lines: readonly (readonly number[])[],
  z: number,
  r = 0.0075,
  colour = 0xb9bcb4,
) {
  f.use('metal', colour)
  for (const l of lines) {
    const points: XYZ[] = []
    for (let i = 0; i < l.length; i += 2) points.push([l[i], l[i + 1], z])
    f.tube(points, r, 4)
  }
}
