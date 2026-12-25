import * as T from 'three'
import type { XYZ } from '../cours/form.ts'
import { arc, curve, lobe, run, type Mason, type Point } from './mould.ts'
import { vestibule as V } from './plan.ts'

// The great entrance hall. Widths and depths are on Brasini's plan, heights
// were solved from A47910 and plate 18 of La Construction moderne together.
// The painted frieze of silvered orange branches by Costantini and the bowl by
// Tolleri are lifted from A47910, see tools/italyFrieze.py. Metres above the
// floor of the hall, in the pavilion's plan frame.
const both = [-1, 1]
const { back, front, half, axis, apse, greca, sill } = V
const white = 0xe3e0da,
  dark = 0x20262b,
  green = 0x8c978d,
  ochre = 0xb98a45,
  // Yellow marble of Siena at the foot of the walls, and the pale veined marble
  // of the steps.
  yellow = 0xbfae98,
  step = 0xe9dcc6
const rect = (l: number, b: number, r: number, t: number) => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]
// Height of the main vault, and its half width at a height.
const crown = (x: number) => V.vault.y + Math.sqrt(Math.max(0, V.vault.r ** 2 - x * x))
const spanAt = (y: number) => Math.sqrt(Math.max(0, V.vault.r ** 2 - (y - V.vault.y) ** 2))
// Half opening of the side vaults at a height.
const sideAt = (y: number) =>
  y < V.side.spring
    ? V.side.half
    : V.side.half * Math.sqrt(Math.max(0, 1 - ((y - V.side.spring) / V.side.rise) ** 2))

// Charts of the painted sheet are stored in 32nds of its upper square. Above 36
// the chart is in metres and repeats the open foliage from the lower part.
const S = 32
const wallChart = (x: number, y: number) => [
  (S * (7.5 - Math.abs(x)) * 273.07) / 2048,
  S * (1 - ((7.298 - y) * 273.07) / 2048),
]
const loose = (a: number, b: number) => [a, 42 + b]
// The wall round the arched window lies on its side in the sheet, and the short
// wall next to it stands beside that. Both start at the end with the bowl.
const spot = (column: number, row: number) => [(S * column) / 2048, S * (1 - row / 2048)]
const windowChart = (x: number, y: number) =>
  spot(1024 + (V.greca + 5.8 - y) * 130, 1537 + (V.side.half - Math.abs(x)) * 129.4)
const bayChart = (x: number, y: number) =>
  spot(1787 + (V.length / 2 - Math.abs(x)) * 130, 1537 + (V.greca + 2.46 - y) * 129)

// Triangles over an outline with holes, charted point by point.
function sheet(
  f: Mason,
  outline: number[][],
  holes: number[][][],
  at: (x: number, y: number) => XYZ,
  chart: (x: number, y: number) => number[],
) {
  const ring = (p: number[][], clockwise: boolean) => {
    const v = p.map(([x, y]) => new T.Vector2(x, y))
    if (T.ShapeUtils.isClockWise(v) !== clockwise) v.reverse()
    return v
  }
  const o = ring(outline, false),
    h = holes.map((p) => ring(p, true))
  const all = [...o, ...h.flat()]
  for (const t of T.ShapeUtils.triangulateShape(o, h)) {
    const [a, b, c] = t.map((i) => all[i])
    f.tri(at(a.x, a.y), at(b.x, b.y), at(c.x, c.y), undefined, [
      ...chart(a.x, a.y),
      ...chart(b.x, b.y),
      ...chart(c.x, c.y),
    ])
  }
}
// Four corners in order round the patch, turned to face a point.
function facing(f: Mason, inside: XYZ, p: XYZ[], uv?: number[]) {
  const v = p.map((q) => new T.Vector3(...q))
  const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]))
  if (n.dot(new T.Vector3(...inside).sub(v[0])) > 0) return f.quad(p[0], p[1], p[2], p[3], uv)
  const c = uv && [0, 3, 2, 1].flatMap((i) => [uv[2 * i], uv[2 * i + 1]])
  f.quad(p[0], p[3], p[2], p[1], c)
}
// A smooth patch over a grid. `at` gives the point, `out` the side it faces.
function skin(
  f: Mason,
  nu: number,
  nv: number,
  at: (u: number, v: number) => XYZ,
  inside: XYZ,
  chart?: (u: number, v: number, p: XYZ) => number[],
) {
  const p = (u: number, v: number) => new T.Vector3(...at(u, v))
  const normal = (u: number, v: number) => {
    const e = 1e-3
    const a = p(Math.min(1, u + e), v).sub(p(Math.max(0, u - e), v)),
      b = p(u, Math.min(1, v + e)).sub(p(u, Math.max(0, v - e)))
    const n = a.cross(b)
    if (n.lengthSq() < 1e-16) n.set(inside[0], inside[1], inside[2]).sub(p(u, v))
    n.normalize()
    return n.dot(new T.Vector3(...inside).sub(p(u, v))) < 0 ? n.negate() : n
  }
  const grid = Array.from({ length: nv + 1 }, (_, j) =>
    Array.from({ length: nu + 1 }, (_, i) => {
      const q = at(i / nu, j / nv)
      return { q, n: normal(i / nu, j / nv), c: chart?.(i / nu, j / nv, q) }
    }),
  )
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const [a, b, c, d] = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]
      const face = new T.Vector3(...b.q)
        .sub(new T.Vector3(...a.q))
        .cross(new T.Vector3(...c.q).sub(new T.Vector3(...a.q)))
      const flip = face.dot(a.n) + face.dot(c.n) < 0
      const put = (x: typeof a, y: typeof a, z: typeof a) =>
        f.tri(x.q, y.q, z.q, [x.n, y.n, z.n], x.c && [...x.c, ...y.c!, ...z.c!])
      if (flip) {
        put(a, c, b)
        put(a, d, c)
      } else {
        put(a, b, c)
        put(a, c, d)
      }
    }
}
// Flat inlay on a wall, straight or bent: strokes, spirals and filled shapes.
type Wall = (x: number, y: number, out: number) => XYZ
function stroke(f: Mason, wall: Wall, path: number[][], w: number, out = 0.006) {
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (l < 1e-6) continue
    const u = [((b[0] - a[0]) / l) * w * 0.5, ((b[1] - a[1]) / l) * w * 0.5]
    const p = (q: number[], s: number, e: number) =>
      wall(q[0] - u[1] * s + u[0] * e, q[1] + u[0] * s + u[1] * e, out)
    f.quad(p(a, -1, -0.8), p(b, -1, 0.8), p(b, 1, 0.8), p(a, 1, -0.8))
  }
}
const spiral = (x: number, y: number, r: number, from: number, hand: number, turns = 1.9) =>
  Array.from({ length: Math.round(turns * 14) + 1 }, (_, i) => {
    const t = i / Math.round(turns * 14),
      a = from + hand * t * turns * 2 * Math.PI,
      q = r * (1 - 0.86 * t)
    return [x + q * Math.cos(a), y + q * Math.sin(a)]
  })
function fill(f: Mason, wall: Wall, outline: number[][], out = 0.004, holes: number[][][] = []) {
  sheet(
    f,
    outline,
    holes,
    (x, y) => wall(x, y, out),
    (x, y) => [x, y],
  )
}
const disc = (x: number, y: number, r: number, h = r, n = 20) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n
    return [x + r * Math.cos(a), y + h * Math.sin(a)]
  })

// The green key pattern that runs round the whole hall under the frieze.
function key(f: Mason, wall: Wall, from: number, to: number) {
  const n = Math.max(1, Math.round((to - from) / 0.31)),
    w = (to - from) / n
  f.use('inlay', green)
  const y0 = greca - 0.31,
    h = 0.215
  for (const y of [y0 - 0.035, y0 + h + 0.035])
    for (let i = 0; i < n; i++)
      stroke(
        f,
        wall,
        [
          [from + i * w, y],
          [from + (i + 1) * w, y],
        ],
        0.008,
      )
  for (let i = 0; i < n; i++) {
    const x = (u: number) => from + (i + 0.06 + u * 0.88) * w,
      y = (v: number) => y0 + v * h
    const line = [
      [0, 0],
      [0, 1],
      [0.92, 1],
      [0.92, 0.12],
      [0.24, 0.12],
      [0.24, 0.74],
      [0.68, 0.74],
      [0.68, 0.38],
      [0.46, 0.38],
    ].map(([u, v]) => [x(u), y(v)])
    stroke(f, wall, line, 0.0095)
    stroke(
      f,
      wall,
      [
        [from + (i + 1) * w, y0 - 0.03],
        [from + (i + 1) * w, y0 + h + 0.03],
      ],
      0.006,
    )
  }
}
const cornice = (y: number): Point[] => [
  [0, y - 0.16],
  [0.012, y - 0.15],
  [0.012, y - 0.1],
  ...curve([0.02, y - 0.095], [0.06, y - 0.045], 0.2, 3),
  [0.07, y - 0.04],
  [0.07, y],
  [-0.02, y + 0.012],
]

export function vestibule(f: Mason) {
  f.at(0, V.floor, 0, 0, () => {
    f.at(0, 0, back, 0, () => {
      endWall(f)
      niche(f)
      // Four columns for the four bronzes, all at this end: A47910 was taken
      // from where a column on the side of the door would stand.
      for (const s of both)
        for (const x of [axis.inner, axis.outer]) f.at(s * x, 0, axis.out, 0, () => pillar(f))
      for (const s of both) f.at(s * axis.arch, 0, 0, 0, () => corridor(f))
      windows(f)
    })
    f.at(0, 0, front, 180, () => {
      endWall(f)
      lobby(f)
      for (const s of both) f.at(s * axis.arch, 0, 0, 0, () => urnNiche(f))
      f.use('plaster', white)
      sheet(
        f,
        gable(),
        [],
        (x, y) => [x, y, 0],
        (x, y) => [x, y],
      )
    })
    for (const s of both) f.at(s * half, 0, (back + front) / 2, s * 90, () => sideWall(f))
    vault(f)
    floor(f)
    dais(f)
    bowl(f)
    for (const [x, z, turn] of V.chairs) f.at(x, 0, z, turn, () => chair(f))
  })
}

// Bare plaster above the frieze, up to the vault.
const gable = () => [
  [-V.high.half, V.high.top],
  [-V.high.half, V.low],
  ...both.flatMap((s) =>
    Array.from({ length: 19 }, (_, i) => {
      const t = i / 18
      const x = s < 0 ? -spanAt(V.low) * (1 - t) : spanAt(V.low) * t
      return [x, Math.abs(x) > spanAt(V.low) - 0.01 ? V.low : crown(x) + 0.12]
    }).slice(s < 0 ? 0 : 1),
  ),
  [V.high.half, V.low],
  [V.high.half, V.high.top],
]
function endWall(f: Mason) {
  const R = apse.r,
    A = axis.arch,
    r = V.arch.r,
    y = V.arch.spring
  // White plaster to the foot of the frieze.
  f.use('plaster', white)
  for (const s of both) {
    const [l, o] = s < 0 ? [-half, -R] : [R, half]
    // The opening reaches the floor, so the outline steps round it.
    f.slab(
      [
        [l, 0],
        [s * A - r, 0],
        ...arc(s * A, y, r, Math.PI, 0, 24),
        [s * A + r, 0],
        [o, 0],
        [o, greca],
        [l, greca],
      ],
      -0.12,
      0.12,
    )
  }
  // The painted frieze steps up over the middle and is cut by the great arch.
  f.use('frieze', 0xffffff)
  for (const s of both) {
    const arch = Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * (Math.PI / 2)
      return [s * R * Math.cos(a), greca + apse.rise * Math.sin(a)]
    })
    const outline = [
      [s * half, greca],
      ...arch,
      [0, V.high.top],
      [s * V.high.half, V.high.top],
      [s * V.high.half, V.low],
      [s * half, V.low],
    ]
    sheet(f, outline, [], (x, h) => [x, h, 0], wallChart)
  }
  // A narrow fillet along the arris of the great arch.
  f.use('plaster', white)
  f.tube(
    Array.from({ length: 41 }, (_, i): XYZ => {
      const a = (i / 40) * Math.PI
      return [R * Math.cos(a), greca + apse.rise * Math.sin(a), 0]
    }),
    0.022,
    8,
  )
  for (const s of both) f.box(s * (R + 0.01), 0, 0.002, 0.05, greca, 0.05, 0.02)
  const flat: Wall = (x, h, o) => [x, h, o]
  for (const s of both) {
    const [a, b] = [R + 0.06, axis.inner - 0.3],
      [c, d] = [axis.outer + 0.32, half]
    for (const [l, r] of [
      [a, b],
      [c, d],
    ])
      if (r - l > 0.2) key(f, flat, s < 0 ? -r : l, s < 0 ? -l : r)
    f.at(s * A, 0, 0, 0, () => portal(f, s))
    // Dado moulding and yellow plinth, broken by the portal.
    for (const [l, r] of [
      [R, A - r2],
      [A + r2, half],
    ]) {
      const path: Point[] =
        s < 0
          ? [
              [-r, 0],
              [-l, 0],
            ]
          : [
              [l, 0],
              [r, 0],
            ]
      f.use('carrara', white)
      run(f, path, cornice(sill))
      f.use('sienna', yellow)
      run(f, path, [
        [0.03, 0],
        [0.03, 0.33],
        [0.015, 0.345],
        [0, 0.35],
      ])
    }
  }
}
const r2 = V.arch.r + 0.46

// Two rings of thin gilded Roman bricks over a pair of marble jambs.
function portal(f: Mason, hand: number) {
  const { r, spring } = V.arch
  for (const [a, b, n] of [
    [r, r + 0.215, 66],
    [r + 0.225, r + 0.45, 84],
  ]) {
    // Dark mortar behind the joints.
    f.use('inlay', 0x3a352d)
    f.slab(
      [...arc(0, spring, b, 0, Math.PI, 48), ...arc(0, spring, a + 0.008, Math.PI, 0, 48)],
      0,
      0.028,
    )
    for (let i = 0; i < n; i++) {
      const p = ((i + 0.07) / n) * Math.PI,
        q = ((i + 0.93) / n) * Math.PI
      const tint = 0.74 + 0.36 * f.random()
      f.use('voussoir', 0xffffff, tint)
      const z = 0.035 + 0.008 * f.random()
      const at = (e: number, u: number, d: number): XYZ => [e * Math.cos(u), spring + e * Math.sin(u), d]
      f.quad(at(a, p, z), at(b, p, z), at(b, q, z), at(a, q, z))
      f.quad(at(b, p, 0), at(b, q, 0), at(b, q, z), at(b, p, z))
      f.quad(at(a, q, -0.12), at(a, p, -0.12), at(a, p, z), at(a, q, z))
      f.quad(at(a, p, 0), at(b, p, 0), at(b, p, z), at(a, p, z))
      f.quad(at(b, q, 0), at(a, q, 0), at(a, q, z), at(b, q, z))
    }
  }
  for (const s of both) {
    const x = s * (r + 0.23)
    f.use('carrara', white)
    f.box(x, 0.36, -0.02, 0.46, spring - 0.5, 0.14, 0.012)
    f.box(x, spring - 0.15, 0.0, 0.52, 0.05, 0.24, 0.012)
    f.box(x, spring - 0.1, 0.01, 0.58, 0.09, 0.3, 0.016)
    f.use('sienna', yellow)
    f.box(x, 0, -0.01, 0.5, 0.36, 0.2, 0.012)
  }
  // Marble beam between the two columns, with its ticks and hidden lamps.
  const w = axis.outer - axis.inner - 0.5
  f.use('carrara', white)
  f.box(0, greca - 0.02, 0.03, w, 0.36, 0.2, 0.012)
  f.box(0, greca + 0.34, 0.04, w, 0.06, 0.26, 0.012)
  f.use('inlay', green)
  for (let i = -3; i <= 3; i++) f.box(i * 0.4, greca + 0.2, 0.131, 0.012, 0.11, 0.004)
  f.box(0, greca + 0.12, 0.131, w - 0.02, 0.009, 0.004)
  const flat: Wall = (x, h, o) => [x, h, o]
  key(f, flat, -w / 2, -0.62)
  key(f, flat, 0.62, w / 2)
  for (const s of both)
    for (let i = 0; i < 2; i++)
      stroke(f, flat, spiral(s * (0.3 + i * 0.2), greca - 0.23, 0.095, 0, s, 1.6), 0.011)
  for (let i = -4; i <= 4; i++) f.box(i * 0.035, greca - 0.13, 0.004, 0.018, 0.05, 0.006)
  // One dark and one pale stone disc over the haunches.
  for (const s of both) {
    f.use('inlay', s === hand ? dark : 0xb8bcbb)
    f.at(s * 1.42, 3.05, 0, 0, () => f.slab(disc(0, 0, 0.15, 0.15, 28), 0, 0.018))
  }
}
// Fluted column on a yellow block, with a square flaring capital and the
// plinth of the bronze that stood on it.
function pillar(f: Mason) {
  f.use('sienna', yellow)
  f.box(0, 0, 0, 0.66, 0.33, 0.66, 0.016)
  f.use('carrara', white)
  f.box(0, 0.33, 0, 0.62, 0.09, 0.62, 0.012)
  const torus = (y: number, r: number, h: number) =>
    Array.from({ length: 7 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 6
      return [y + h / 2 + (h / 2) * Math.sin(a), r + (h / 2) * Math.cos(a)]
    })
  f.lathe(
    0,
    0,
    [
      ...torus(0.42, 0.25, 0.09),
      [0.51, 0.262],
      [0.53, 0.262],
      ...torus(0.53, 0.245, 0.05),
      [0.58, 0.262],
      [0.62, 0.262],
    ],
    36,
  )
  const flutes = 28,
    cut = 4,
    lo = 0.62,
    hi = 4.1
  const point = (i: number, t: number): XYZ => {
    const a = (i / (flutes * cut)) * 2 * Math.PI,
      k = Math.sin((Math.PI * (i % cut)) / cut)
    const r = 0.25 - 0.03 * t ** 1.5 - 0.014 * k * Math.min(1, 26 * t, 26 * (1 - t))
    return [r * Math.sin(a), lo + (hi - lo) * t, r * Math.cos(a)]
  }
  const levels = [0, 0.015, 0.04, 0.35, 0.68, 0.96, 0.985, 1]
  for (let j = 1; j < levels.length; j++)
    for (let i = 0; i < flutes * cut; i++)
      f.quad(
        point(i, levels[j - 1]),
        point(i + 1, levels[j - 1]),
        point(i + 1, levels[j]),
        point(i, levels[j]),
      )
  const w = 0.22
  run(
    f,
    [
      [-w, w],
      [w, w],
      [w, -w],
      [-w, -w],
    ],
    [
      [-0.1, 4.08],
      [0.012, 4.09],
      [0.012, 4.13],
      [0, 4.14],
      [0, 4.24],
      ...curve([0.012, 4.26], [0.115, 4.39], -0.2, 6),
      [0.125, 4.4],
      [0.125, 4.43],
      [0.145, 4.44],
      [0.145, 4.56],
      [-w, 4.57],
    ],
    true,
  )
  f.box(0, 4.56, 0, 0.48, 0.1, 0.48, 0.012)
}

// The great niche behind the bowl.
function niche(f: Mason) {
  const R = apse.r,
    step = V.dais[1].top
  const bent =
    (centre: number): Wall =>
    (x, y, out) => {
      const a = centre + x / R
      return [(R - out) * Math.sin(a), y, -(R - out) * Math.cos(a)]
    }
  // A flat slab set into the curve, clear of the wall over its whole width.
  const set = (c: number, w: number): Wall => {
    const q = R - (w * w) / (2 * R) - 0.004
    return (x, y, out) => [
      (q - out) * Math.sin(c) + x * Math.cos(c),
      y,
      -(q - out) * Math.cos(c) + x * Math.sin(c),
    ]
  }
  const bays = [-72, -36, 0, 36, 72].map((d) => (d * Math.PI) / 180)
  const w = 0.31,
    spring = 2.76
  const smooth = (a: number, b: number, y: number, Y: number, n: number) =>
    skin(
      f,
      n,
      1,
      (u, v) => bent(0)((a + (b - a) * u) * R, y + (Y - y) * v, 0),
      [0, (y + Y) / 2, 0],
      (u, _, p) => [(a + (b - a) * u) * R, p[1]],
    )
  f.use('carrara', white)
  smooth(-Math.PI / 2, Math.PI / 2, step + 0.34, sill, 48)
  f.use('sienna', yellow)
  smooth(-Math.PI / 2, Math.PI / 2, step, step + 0.34, 48)
  // Wall above the ledge, open at the five small arches.
  f.use('plaster', white)
  let from = -Math.PI / 2
  for (const c of [...bays, Infinity]) {
    const to = Math.min(Math.PI / 2, c - w / R)
    smooth(from, to, sill, greca, 6)
    from = c + w / R
    if (c === Infinity) break
    for (let i = 0; i < 16; i++) {
      const x = (k: number) => -w * Math.cos((k / 16) * Math.PI),
        y = (k: number) => spring + w * Math.sin((k / 16) * Math.PI)
      const at = bent(c)
      f.quad(at(x(i), y(i), 0), at(x(i + 1), y(i + 1), 0), at(x(i + 1), greca, 0), at(x(i), greca, 0))
    }
  }
  const arcPath = Array.from({ length: 49 }, (_, i): Point => {
    const a = -Math.PI / 2 + (i / 48) * Math.PI
    return [R * Math.sin(a), -R * Math.cos(a)]
  })
  f.use('carrara', white)
  run(f, arcPath, cornice(sill))
  key(f, bent(0), -R * (Math.PI / 2 - 0.02), R * (Math.PI / 2 - 0.02))
  for (const c of bays)
    f.at(R * Math.sin(c), 0, -R * Math.cos(c), (c * 180) / Math.PI, () => {
      // A hollow of dark gilded brick with a lamp vase.
      f.use('gilded', 0xffffff, 0.36)
      skin(
        f,
        14,
        1,
        (u, v) => {
          const a = Math.PI * u
          return [-w * Math.cos(a), sill + (spring - sill) * v, -0.34 * Math.sin(a)]
        },
        [0, 2.4, 0.4],
        (u, _, p) => [u * 1, p[1]],
      )
      skin(
        f,
        14,
        6,
        (u, v) => {
          const a = Math.PI * u,
            e = (Math.PI / 2) * v
          return [
            -w * Math.cos(a) * Math.cos(e),
            spring + w * Math.sin(e),
            -0.34 * Math.sin(a) * Math.cos(e),
          ]
        },
        [0, 2.6, 0.4],
        (u, v) => [u * 1, spring + v * 0.5],
      )
      for (let i = 0; i < 22; i++) {
        const [p, q] = [((i + 0.06) / 22) * Math.PI, ((i + 0.92) / 22) * Math.PI]
        f.use('voussoir', 0xffffff, 0.75 + 0.25 * f.random())
        const at = (e: number, u: number, z: number): XYZ => [
          -e * Math.cos(u),
          spring + e * Math.sin(u),
          z,
        ]
        f.quad(at(w, p, 0.03), at(w, q, 0.03), at(w + 0.055, q, 0.02), at(w + 0.055, p, 0.02))
        f.quad(at(w, q, 0.03), at(w, p, 0.03), at(w, p, -0.04), at(w, q, -0.04))
      }
      lampVase(f)
    })
  const piers = [-90, -54, -18, 18, 54, 90].map((d) => (d * Math.PI) / 180)
  piers.forEach((c, k) => {
    const edge = k === 0 ? 1 : k === 5 ? -1 : 0
    const at = bent(c)
    const wide = edge ? 0.13 : 0.225
    const off = edge * 0.17
    // Pier between two arches: a white field, dark corners and a lozenge.
    f.use('carrara', white)
    f.at(...at(off, 2.7, 0.0), ((c + off / R) * 180) / Math.PI, () => {
      f.box(0, 0, 0, 2 * wide + 0.09, 0.035, 0.09, 0.008)
      f.box(0, 0.035, 0, 2 * wide + 0.13, 0.05, 0.13, 0.01)
    })
    if (edge) {
      f.use('inlay', dark)
      for (const [a, b] of [
        [2.14, 2.64],
        [1.36, 1.86],
        [0.78, 1.3],
      ]) {
        stroke(f, at, [...rect(off - 0.045, a, off + 0.045, b), [off - 0.045, a]], 0.012)
        fill(f, at, rect(off - 0.026, a + 0.03, off + 0.026, b - 0.03))
      }
      return
    }
    lozenge(f, set(c, 0.21), 0, 2.1, 2.68, 0.19)
    lozenge(f, set(c, 0.21), 0, 0.76, 1.3, 0.21)
    quatrefoil(f, set(c, 0.21), 0, 1.6, 0.21)
    f.use('inlay', 0x59646c)
    fill(f, set(c, 0.13), disc(0, 3.06, 0.13, 0.13, 24), 0.008)
  })
  for (const c of bays) capitalPanel(f, set(c, 0.26), 0.26, 0.76, 1.84)
  // Half dome with the painted branches.
  f.use('frieze', 0xffffff)
  skin(
    f,
    64,
    24,
    (u, v) => {
      const a = -Math.PI / 2 + Math.PI * u,
        e = (Math.PI / 2) * v
      return [
        R * Math.sin(a) * Math.cos(e),
        greca + apse.rise * Math.sin(e),
        -R * Math.cos(a) * Math.cos(e),
      ]
    },
    [0, greca, 0.01],
    // The outer seven degrees were not seen and fold back.
    (u, v) => [
      (S * Math.min(0.998, 0.002 + 0.996 * (1 - Math.abs(1 - Math.abs((u * 180 - 7) / 166))))) / 2,
      S * 0.5 * Math.min(0.998, Math.max(0.002, (v * 90 - 0.5) / 82)),
    ],
  )
}
function lozenge(f: Mason, wall: Wall, x: number, a: number, b: number, w: number) {
  const m = (a + b) / 2,
    h = (b - a) / 2
  f.use('inlay', dark)
  fill(f, wall, rect(x - w, a, x + w, b), 0.003)
  f.use('inlay', white)
  for (const s of both)
    stroke(
      f,
      wall,
      [
        [x - w, m - s * h],
        [x + w, m + s * h],
      ],
      0.024,
      0.005,
    )
  stroke(f, wall, [...rect(x - w, a, x + w, b), [x - w, a]], 0.008, 0.005)
  fill(
    f,
    wall,
    [
      [x - w * 0.86, m],
      [x, m - h * 0.94],
      [x + w * 0.86, m],
      [x, m + h * 0.94],
    ],
    0.007,
  )
  f.use('inlay', dark)
  fill(f, wall, disc(x, m, w * 0.46, h * 0.2), 0.009)
  for (const [u, v] of [
    [0.7, 0],
    [-0.7, 0],
    [0, 0.6],
    [0, -0.6],
  ])
    fill(f, wall, disc(x + u * w, m + v * h, 0.011, 0.011, 8), 0.009)
}
function quatrefoil(f: Mason, wall: Wall, x: number, y: number, w: number) {
  f.use('inlay', dark)
  const r = 0.088
  for (const s of both)
    for (const t of both)
      stroke(f, wall, spiral(x + s * 0.112, y + t * 0.115, r, s > 0 ? Math.PI : 0, s * t), 0.017)
  stroke(
    f,
    wall,
    [
      [x - w, y + 0.13],
      [x - w * 0.55, y + 0.24],
      [x + w * 0.55, y + 0.24],
      [x + w, y + 0.13],
    ],
    0.014,
  )
  stroke(
    f,
    wall,
    [
      [x - w, y - 0.25],
      [x + w, y - 0.25],
    ],
    0.014,
  )
  const star = Array.from({ length: 33 }, (_, i) => {
    const a = (i / 32) * 2 * Math.PI
    const k = 0.075 / (Math.abs(Math.cos(a)) ** 0.62 + Math.abs(Math.sin(a)) ** 0.62) ** 1.6
    return [x + k * Math.cos(a), y + 1.15 * k * Math.sin(a)]
  }).slice(0, 32)
  f.use('inlay', 0x4a2a22)
  fill(f, wall, star)
  f.use('inlay', dark)
  for (const [u, v] of [
    [0, 0.17],
    [0, -0.17],
    [0.18, 0],
    [-0.18, 0],
  ])
    fill(f, wall, disc(x + u, y + v, 0.01, 0.01, 8))
  for (const s of both)
    fill(f, wall, [
      [x + s * w, y - 0.24],
      [x + s * w, y - 0.15],
      [x + s * (w - 0.09), y - 0.24],
    ])
}
// Four volutes round a field of yellow marble with teeth.
function capitalPanel(f: Mason, wall: Wall, w: number, a: number, b: number) {
  const m = (a + b) / 2
  f.use('inlay', dark)
  const n = w * 0.62
  const outline = [
    [-w, a],
    [-n, a],
    [-n, a + 0.025],
    [n, a + 0.025],
    [n, a],
    [w, a],
    [w, b],
    [n, b],
    [n, b - 0.025],
    [-n, b - 0.025],
    [-n, b],
    [-w, b],
    [-w, a],
  ]
  stroke(f, wall, outline, 0.015)
  const r = 0.093
  for (const s of both)
    for (const t of both)
      stroke(
        f,
        wall,
        spiral(s * (w - 0.125), m + t * ((b - a) / 2 - 0.135), r, s > 0 ? 0 : Math.PI, s * t),
        0.017,
      )
  for (const t of both) {
    const y = m + t * ((b - a) / 2 - 0.09)
    fill(f, wall, [
      [-0.085, y],
      [0.085, y],
      [0, y - t * 0.14],
    ])
  }
  const [l, h] = [w - 0.055, (b - a) / 2 - 0.255]
  fill(f, wall, rect(-l, m - h, l, m + h), 0.003)
  const teeth = 5
  const edge = (t: number) =>
    Array.from({ length: teeth * 2 + 1 }, (_, i) => {
      const u = -l * 0.88 + (i / (teeth * 2)) * 2 * l * 0.88
      return [u, m + t * (h * (i % 2 ? 0.86 : 0.56))]
    })
  f.use('inlay', ochre)
  const waist = [
    [l * 0.88, 0.3 * h],
    [l * 0.62, 0],
    [l * 0.88, -0.3 * h],
  ]
  fill(
    f,
    wall,
    [
      ...edge(-1),
      ...waist.map(([x, y]) => [x, m - y]),
      ...edge(1).reverse(),
      ...waist.map(([x, y]) => [-x, m + y]),
    ],
    0.006,
  )
  f.use('inlay', dark)
  fill(f, wall, disc(0, m, 0.048, h * 0.36), 0.009)
}
function lampVase(f: Mason) {
  f.use('patina', 0x6b4a2c)
  const y = sill
  f.lathe(
    0,
    -0.1,
    [
      [y, 0.075],
      [y + 0.02, 0.075],
      [y + 0.04, 0.04],
      [y + 0.07, 0.035],
      [y + 0.12, 0.075],
      [y + 0.2, 0.1],
      [y + 0.28, 0.105],
      [y + 0.33, 0.1],
      [y + 0.35, 0.115],
      [y + 0.365, 0.115],
      [y + 0.37, 0.09],
    ],
    20,
  )
  f.use('gold', 0xffffff)
  lobe(f, 0, y + 0.22, 0.0, 0.045, 0.05, 0.022, 14, 4)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * Math.PI
    f.use('patina', 0x3d3024)
    f.lathe(
      0.07 * Math.sin(a),
      -0.1 + 0.07 * Math.cos(a),
      [
        [y + 0.35, 0.009],
        [y + 0.55, 0.009],
        [y + 0.555, 0],
      ],
      8,
    )
    f.use('glow', 0xffe2ae, 0.22)
    f.lathe(
      0.07 * Math.sin(a),
      -0.1 + 0.07 * Math.cos(a),
      [
        [y + 0.55, 0.004],
        [y + 0.57, 0.012],
        [y + 0.6, 0],
      ],
      8,
    )
  }
}
// The slanting passages to the waiting room and the commissioner's office.
// Grey velvet closed them.
function corridor(f: Mason) {
  const { r, spring } = V.arch,
    d = -0.8
  for (const s of both)
    for (const [colour, y, Y] of [
      [0xa9a79c, 0, 1.72],
      [0xc9c6bc, 1.72, spring],
    ]) {
      f.use('plaster', colour)
      facing(
        f,
        [0, 1, d / 2],
        [
          [s * r, y, -0.12],
          [s * r, y, d],
          [s * r, Y, d],
          [s * r, Y, -0.12],
        ],
      )
    }
  // The barrel is lined with the thin bricks of the arch. Behind it a smaller
  // arch frames a painted lunette.
  f.use('gilded', 0xffffff, 0.8)
  skin(
    f,
    24,
    1,
    (u, v) => [-r * Math.cos(Math.PI * u), spring + r * Math.sin(Math.PI * u), -0.12 + (d + 0.12) * v],
    [0, 1, -0.8],
    (u, v) => [v * 1.63, u * 3.2],
  )
  f.use('plaster', 0xc9c6bc)
  f.slab([...arc(0, spring, r, 0, Math.PI, 24), ...arc(0, spring, 0.84, Math.PI, 0, 24)], d, d + 0.14)
  f.use('frieze', 0xffffff)
  sheet(
    f,
    [[-r, spring], [r, spring], ...arc(0, spring, r, 0, Math.PI, 20)],
    [],
    (x, y) => [x, y, d],
    (x, y) => loose(x + 1.1, y),
  )
  f.use('plaster', white)
  f.quad([-r, 1.72, d], [r, 1.72, d], [r, spring, d], [-r, spring, d])
  f.use('velvet', 0x3f4039)
  f.quad([-r, 0, d], [r, 0, d], [r, 1.72, d], [-r, 1.72, d])
  // Folded velvet, hung on a rod.
  f.use('velvet', 0x77796f)
  skin(
    f,
    96,
    2,
    (u, v) => {
      const x = -r + 2 * r * u
      return [
        x,
        0.02 + 1.68 * v,
        d + 0.09 + 0.035 * Math.sin(x * 34 + 0.6 * Math.sin(x * 7)) * (1.1 - 0.3 * v),
      ]
    },
    [0, 1, 0],
    (u, v) => [u * 2, v * 1.7],
  )
  f.use('silver', 0x9a9a92)
  f.tube(
    [
      [-r, 1.7, d + 0.12],
      [r, 1.7, d + 0.12],
    ],
    0.014,
    8,
  )
}
// On the street side the arches hold niches of gilded brick with great vases.
function urnNiche(f: Mason) {
  const { r, spring } = V.arch
  f.use('gilded', 0xffffff, 0.92)
  skin(
    f,
    24,
    1,
    (u, v) => [
      -r * Math.cos(Math.PI * u),
      0.35 + (spring - 0.35) * v,
      -0.1 - 0.78 * Math.sin(Math.PI * u),
    ],
    [0, 1, 1],
    (u, _, p) => [u * 2.8, p[1]],
  )
  skin(
    f,
    24,
    10,
    (u, v) => {
      const a = Math.PI * u,
        e = (Math.PI / 2) * v
      return [
        -r * Math.cos(a) * Math.cos(e),
        spring + r * Math.sin(e),
        -0.1 - 0.78 * Math.sin(a) * Math.cos(e),
      ]
    },
    [0, 2, 1],
    (u, v) => [u * 2.8, spring + v * 1.6],
  )
  f.use('sienna', yellow)
  f.slab(rect(-r, 0, r, 0.35), -0.12, 0.12)
  f.at(
    0,
    0.35,
    0,
    0,
    () =>
      f.slab(
        [[-r, 0], [r, 0], ...arc(0, 0.1, r, 0, Math.PI, 20).map(([x, y]) => [x, y * 0.78])],
        0,
        0.001,
      ),
    -Math.PI / 2,
  )
  f.use('sienna', yellow)
  f.box(0, 0.35, -0.36, 0.52, 0.3, 0.52, 0.015)
  // Ceramic vase by Chini, glazed white with blue bands. Its pattern is not on record.
  const y = 0.65
  f.use('glaze', 0xdfe3dc)
  f.lathe(
    0,
    -0.36,
    [
      [y, 0.17],
      [y + 0.03, 0.17],
      [y + 0.06, 0.12],
      [y + 0.12, 0.13],
      [y + 0.3, 0.26],
      [y + 0.52, 0.345],
      [y + 0.72, 0.36],
      [y + 0.88, 0.32],
      [y + 0.98, 0.22],
      [y + 1.04, 0.16],
      [y + 1.12, 0.15],
      [y + 1.2, 0.2],
      [y + 1.22, 0.205],
      [y + 1.215, 0.18],
      [y + 1.1, 0.12],
    ],
    40,
  )
}
// Lobby between the street door and the hall, vaulted like the great niche.
function lobby(f: Mason) {
  const R = apse.r,
    // The foot of the street columns stands in the corners behind the jog.
    jog = -1,
    w = 1.62,
    top = 4.75,
    d = front - V.door.back
  const sides = (x: number, h: number, a: number, b: number) => {
    for (const s of both) {
      const p: XYZ[] = [
        [s * x, 0, a],
        [s * x, 0, b],
        [s * x, h, b],
        [s * x, h, a],
      ]
      if (s > 0) p.reverse()
      f.quad(p[0], p[1], p[2], p[3])
    }
  }
  f.use('plaster', white)
  sides(R, greca, 0, jog)
  sides(w, top, jog, d)
  f.quad([-w, top, jog], [-w, top, d], [w, top, d], [w, top, jog])
  f.use('frieze', 0xffffff)
  skin(
    f,
    36,
    1,
    (u, v) => [-R * Math.cos(Math.PI * u), greca + apse.rise * Math.sin(Math.PI * u), jog * v],
    [0, 2, jog / 2],
    (u, v) => loose(u * 6.2, v),
  )
  const rise = arc(0, 0, 1, 0, Math.PI, 30)
    .slice(1, -1)
    .map(([x, y]) => [x * R, greca + apse.rise * y])
  sheet(
    f,
    [[-R, greca], [-w, greca], [-w, top], [w, top], [w, greca], [R, greca], ...rise],
    [],
    (x, y) => [x, y, jog],
    (x, y) => loose(x + 2.1, y),
  )
  const { half: h, top: head } = V.door
  f.use('plaster', white)
  for (const s of both) f.slab(rect(s < 0 ? -R : w, 0, s < 0 ? -w : R, greca), jog - 0.001, 0.001)
  for (const s of both) f.slab(rect(s < 0 ? -w : h, 0, s < 0 ? -h : w, top), d - 0.001, 0.001)
  f.slab(rect(-h, head, h, top), d - 0.001, 0.001)
  f.use('olive', 0x8a6334)
  for (const s of both) f.box(s * (h + 0.1), 0, d + 0.02, 0.2, head + 0.2, 0.08, 0.015)
  f.box(0, head, d + 0.02, 2 * h, 0.2, 0.08, 0.015)
  f.use('sienna', yellow)
  for (const s of both) f.box(s * (R - 0.02), 0, jog / 2, 0.04, 0.35, -jog, 0.008)
}
// Three leaded lights above the great niche.
function windows(f: Mason) {
  const { half: w, sill: a, head: b, pitch } = V.clere
  const holes = [-1, 0, 1].map((i) => rect(i * pitch - w, a, i * pitch + w, b))
  f.use('plaster', white)
  sheet(
    f,
    gable(),
    holes,
    (x, y) => [x, y, 0],
    (x, y) => [x, y],
  )
  for (let i = -1; i <= 1; i++)
    f.at(i * pitch, 0, 0, 0, () => {
      f.use('plaster', white)
      const d = -0.22
      f.quad([-w, a, 0], [w, a, 0], [w, a, d], [-w, a, d])
      f.quad([w, a, 0], [w, b, 0], [w, b, d], [w, a, d])
      f.quad([-w, b, 0], [-w, a, 0], [-w, a, d], [-w, b, d])
      f.quad([w, b, 0], [-w, b, 0], [-w, b, d], [w, b, d])
      // The three upper lights are nearly dark in the plate.
      pane(f, rect(-w, a, w, b), d, 0.16)
      f.use('patina', 0x2b2721)
      f.box(0, a, d + 0.015, 0.022, b - a, 0.02)
      for (const y of [0.33, 0.66]) f.box(0, a + (b - a) * y, d + 0.015, 2 * w, 0.02, 0.02)
    })
}
function pane(f: Mason, outline: number[][], z: number, light = 1) {
  f.use('glow', 0xffffff, light)
  sheet(
    f,
    outline,
    [],
    (x, y) => [x, y, z],
    (x, y) => [x, 20 + y],
  )
}

// One end of the hall: a large arched light in gilded brick between two
// blocks of Carrara marble, under its own vault.
function sideWall(f: Mason) {
  const L = V.length / 2,
    w = V.side.half,
    deep = -V.side.deep
  const flat =
    (z: number): Wall =>
    (x, y, o) => [x, y, z + o]
  for (const s of both) {
    const [a, b] = s < 0 ? [-L, -w] : [w, L]
    f.use('plaster', white)
    f.slab(rect(a, 0, b, greca), -0.1, 0.1)
    f.use('frieze', 0xffffff)
    sheet(f, rect(a, greca, b, V.side.spring), [], (x, y) => [x, y, 0], bayChart)
    f.use('frieze', 0xffffff)
    const p: XYZ[] = [
      [s * w, greca, 0],
      [s * w, greca, deep],
      [s * w, V.side.spring, deep],
      [s * w, V.side.spring, 0],
    ]
    facing(
      f,
      [0, 2, 0],
      p,
      p.flatMap(([, y, z]) => loose(2 + z, y)),
    )
    f.use('plaster', white)
    facing(
      f,
      [0, 2, 0],
      p.map(([x, y, z]): XYZ => [x, y === greca ? 0 : greca, z]),
    )
    key(f, flat(0), a + 0.02, b - 0.02)
    key(f, (z, y, o) => [s * w - s * o, y, z], deep + 0.02, -0.02)
  }
  const { r, spring, sill: foot } = V.light
  const opening = [[-r, foot], [r, foot], ...arc(0, spring, r, 0, Math.PI, 36)]
  const edge = Array.from({ length: 37 }, (_, i) => {
    const a = (i / 36) * Math.PI
    return [w * Math.cos(a), V.side.spring + V.side.rise * Math.sin(a)]
  })
  f.use('plaster', white)
  f.at(0, 0, deep, 0, () =>
    f.slab(
      [
        [-w, 0],
        [w, 0],
        [w, greca],
        [r, greca],
        [r, foot],
        [-r, foot],
        [-r, greca],
        [-w, greca],
      ],
      -0.001,
      0.001,
    ),
  )
  for (const s of both) key(f, flat(deep), s < 0 ? -w + 0.02 : r + 0.1, s < 0 ? -r - 0.1 : w - 0.02)
  f.use('frieze', 0xffffff)
  // The arch cuts through, so the sheet runs round it in two halves.
  for (const s of both)
    sheet(
      f,
      [
        [s * w, greca],
        ...edge.slice(0, 19).map(([x, y]) => [s * x, y]),
        ...arc(0, spring, r, Math.PI / 2, 0, 18).map(([x, y]) => [s * x, y]),
        [s * r, greca],
      ],
      [],
      (x, y) => [x, y, deep],
      windowChart,
    )
  const back = deep - 0.34
  f.use('gilded', 0xffffff, 0.95)
  const rim = [[r, foot], [r, spring], ...arc(0, spring, r, 0, Math.PI, 36).slice(1), [-r, foot]]
  let run0 = 0
  for (let i = 1; i < rim.length; i++) {
    const [a, b] = [rim[i - 1], rim[i]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    f.tri([a[0], a[1], deep], [b[0], b[1], deep], [b[0], b[1], back], undefined, [
      0,
      run0,
      0,
      run0 + l,
      0.34,
      run0 + l,
    ])
    f.tri([a[0], a[1], deep], [b[0], b[1], back], [a[0], a[1], back], undefined, [
      0,
      run0,
      0.34,
      run0 + l,
      0.34,
      run0,
    ])
    run0 += l
  }
  const g = V.glass
  const glass = [[-g.half, g.sill], [g.half, g.sill], ...arc(0, g.spring, g.half, 0, Math.PI, 24)]
  sheet(
    f,
    opening,
    [glass],
    (x, y) => [x, y, back],
    (x, y) => [x, y],
  )
  pane(f, glass, back - 0.12)
  f.use('olive', 0xa07a42)
  const frame = (o: number, z: number, t: number) =>
    f.tube(
      [
        [-g.half + o, g.sill, z],
        [-g.half + o, g.spring, z],
        ...arc(0, g.spring, g.half - o, Math.PI, 0, 24)
          .slice(1, -1)
          .map(([x, y]): XYZ => [x, y, z]),
        [g.half - o, g.spring, z],
        [g.half - o, g.sill, z],
      ],
      t,
      6,
    )
  frame(-0.02, back + 0.01, 0.05)
  f.box(0, g.sill - 0.1, back + 0.05, 2 * g.half + 0.3, 0.1, 0.16, 0.012)
  f.box(0, g.sill, back - 0.08, 0.05, g.spring + g.half - g.sill, 0.04, 0.008)
  f.box(0, g.spring - 0.02, back - 0.08, 2 * g.half, 0.05, 0.04, 0.008)
  f.use('gold', 0xffffff)
  for (const s of both)
    f.at(s * 0.4, 3.4, back - 0.06, 0, () => {
      f.slab(disc(0, 0, 0.13, 0.13, 24), 0, 0.012)
      f.tube(
        [...disc(0, 0, 0.125, 0.125, 24), [0.125, 0]].map(([x, y]): XYZ => [x, y, 0.014]),
        0.01,
        6,
      )
    })
  // Two steps and a landing of yellow marble below the light.
  f.use('sienna', yellow)
  f.box(0, 0, (back + 0.45) / 2, 2 * r, 0.17, 0.45 - back, 0.02)
  f.box(0, 0.17, (back + 0.12) / 2, 2 * r, 0.17, 0.12 - back, 0.02)
  for (const s of both) {
    const [a, b] = s < 0 ? [-L, -r] : [r, L]
    const c = (a + b) / 2,
      out = V.dado.out
    f.use('sienna', yellow)
    f.box(c, 0, (deep + out) / 2, b - a + 0.03, 0.35, out - deep + 0.03, 0.014)
    f.use('carrara', white)
    f.box(c, 0.35, (deep + out) / 2, b - a, sill - 0.5, out - deep, 0.012)
    const path: Point[] =
      s < 0
        ? [
            [a, out],
            [b, out],
            [b, deep],
          ]
        : [
            [a, deep],
            [a, out],
            [b, out],
          ]
    run(f, path, cornice(sill))
    f.box(c, sill, (deep + out) / 2, b - a, 0.012, out - deep)
    hound(f, c + s * 0.14, out, s)
    vase(f, s * (r + 0.46), sill + 0.012, -0.2)
    f.use('inlay', dark)
    f.at(s * (r + 0.2), 1.17, out, 0, () => f.slab(disc(0, 0, 0.13, 0.13, 28), 0, 0.012))
  }
}
// The lying greyhound carved in low relief on each block, after A47910.
function hound(f: Mason, x: number, z: number, hand: number) {
  type Limb = { path: number[][]; lift: number; join: number }
  // Traced from A47910: metres from the free end of the block, height, radius.
  const limbs: Limb[] = [
    [
      [0.72, 0.85, 0.026],
      [0.5, 0.822, 0.021],
      [0.28, 0.812, 0.018],
      [0.13, 0.81, 0.02],
    ],
    [
      [0.87, 0.96, 0.128],
      [1.1, 0.905, 0.13],
      [1.35, 0.892, 0.104],
      [1.6, 0.92, 0.106],
      [1.82, 0.9, 0.11],
    ],
    [
      [0.79, 1.385, 0.062],
      [0.822, 1.24, 0.07],
      [0.86, 1.09, 0.092],
      [0.885, 0.97, 0.124],
    ],
    [
      [0.8, 1.41, 0.07],
      [0.69, 1.42, 0.064],
      [0.56, 1.408, 0.041],
      [0.43, 1.415, 0.026],
    ],
    [
      [0.75, 1.462, 0.014],
      [0.82, 1.45, 0.026],
      [0.89, 1.41, 0.02],
      [0.93, 1.365, 0.007],
    ],
    [
      [0.84, 0.93, 0.085],
      [0.72, 0.83, 0.046],
      [0.44, 0.788, 0.028],
      [0.12, 0.776, 0.022],
      [0.01, 0.772, 0.026],
    ],
    [
      [1.87, 0.87, 0.118],
      [1.74, 0.885, 0.126],
      [1.64, 0.83, 0.075],
      [1.6, 0.79, 0.04],
    ],
    [
      [1.72, 0.79, 0.038],
      [1.5, 0.776, 0.026],
      [1.32, 0.77, 0.022],
      [1.2, 0.77, 0.024],
    ],
    [
      [1.93, 0.82, 0.045],
      [2.06, 0.768, 0.017],
      [2.26, 0.764, 0.012],
      [2.44, 0.784, 0.008],
    ],
  ].map((path, i) => ({
    path: new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)))
      .getSpacedPoints(26)
      .map((p) => p.toArray()),
    lift: [0.001, 0.004, 0.005, 0.008, 0.021, 0.012, 0.012, 0.006, 0.002][i],
    join: [0.002, 0.002, 0.014, 0.012, 0.0015, 0.006, 0.003, 0.002, 0.004][i],
  }))
  const height = (u: number, v: number) => {
    let h = -0.007
    for (const { path, lift, join } of limbs) {
      let q = 9,
        r = 0
      for (let i = 1; i < path.length; i++) {
        const [a, b] = [path[i - 1], path[i]]
        const [p, w] = [b[0] - a[0], b[1] - a[1]]
        const t = T.MathUtils.clamp(((u - a[0]) * p + (v - a[1]) * w) / (p * p + w * w), 0, 1)
        const k = a[2] + (b[2] - a[2]) * t
        const d = Math.hypot(u - a[0] - p * t, v - a[1] - w * t) / k
        if (d < q) [q, r] = [d, k]
      }
      if (q > 1.12) continue
      const g =
        q < 1
          ? lift + 0.026 * Math.sqrt(r / 0.12) * Math.sqrt(1 - q * q)
          : lift - ((q - 1) / 0.12) * (lift + 0.007)
      const e = Math.max(0, 1 - Math.abs(h - g) / join)
      h = Math.max(h, g) + (e * e * join) / 4
    }
    // Eye, ribs and the line of the jaw are cut in.
    const cut = (d: number, w: number, deep: number) => {
      if (h > 0) h -= deep * Math.exp(-((d / w) ** 2))
    }
    cut(Math.hypot((u - 0.655) / 1.5, v - 1.432), 0.007, 0.006)
    if (u > 0.43 && u < 0.6) cut(v - 1.398 - (u - 0.43) * 0.03, 0.004, 0.003)
    for (let i = 0; i < 5; i++)
      if (v > 0.83 && v < 0.97) cut(u - 1.02 - i * 0.062 - (v - 0.9) * 0.5, 0.009, 0.0022)
    return h
  }
  const [U, W] = [178, 64]
  const [w, t] = [2.5 / U, 0.8 / W]
  const grid = Array.from({ length: W + 1 }, (_, j) =>
    Array.from({ length: U + 1 }, (_, i) => {
      const [u, v] = [-0.04 + i * w, 0.735 + j * t]
      const e = 0.004,
        h = height(u, v)
      const n = new T.Vector3(
        (-hand * (height(u + e, v) - height(u - e, v))) / (2 * e),
        -(height(u, v + e) - height(u, v - e)) / (2 * e),
        1,
      ).normalize()
      return { q: [x + hand * (u - 1.59), v, z + h] as XYZ, n, h }
    }),
  )
  f.use('carrara', white)
  for (let j = 0; j < W; j++)
    for (let i = 0; i < U; i++) {
      const c = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]
      if (c.every((p) => p.h < -0.0065)) continue
      for (const k of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const [a, b, d] = (hand > 0 ? k : [k[0], k[2], k[1]]).map((m) => c[m])
        f.tri(a.q, b.q, d.q, [a.n, b.n, d.n])
      }
    }
  // The ground it lies on and the joints of the marble facing.
  f.use('inlay', 0x8d897f)
  const face: Wall = (u, v, o) => [x + u, v, z + o]
  stroke(
    f,
    face,
    [
      [-1.48, 0.742],
      [1.48, 0.742],
    ],
    0.005,
    0.002,
  )
  stroke(
    f,
    face,
    [
      [-1.48, 1.875],
      [1.48, 1.875],
    ],
    0.004,
    0.002,
  )
  stroke(
    f,
    face,
    [
      [hand * -0.635, 1.875],
      [hand * -0.635, 1.3],
    ],
    0.004,
    0.002,
  )
}
// Beaten copper vase with a spray of Venetian glass.
function vase(f: Mason, x: number, y: number, z: number) {
  f.at(x, y, z, 0, () => {
    f.use('patina', 0x6c675b)
    f.lathe(
      0,
      0,
      [
        [0, 0.205],
        [0.03, 0.21],
        [0.05, 0.2],
        [0.08, 0.13],
        [0.11, 0.115],
        [0.14, 0.14],
        [0.2, 0.225],
        [0.3, 0.3],
        [0.42, 0.348],
        [0.53, 0.366],
        [0.56, 0.36],
        [0.575, 0.375],
        [0.6, 0.378],
        [0.615, 0.392],
        [0.645, 0.392],
        [0.655, 0.37],
        [0.6, 0.33],
        [0.59, 0],
      ],
      48,
    )
    // Handles spring from the belly and roll over the rim.
    for (const s of both) {
      f.tube(
        [
          [s * 0.33, 0.36, 0],
          [s * 0.4, 0.42, 0],
          [s * 0.455, 0.52, 0],
          ...spiral(s * 0.42, 0.62, 0.068, s > 0 ? -0.5 : Math.PI + 0.5, s, 1.5).map(([u, v]): XYZ => [
            u,
            v,
            0,
          ]),
        ],
        0.015,
        8,
      )
      lobe(f, s * 0.42, 0.62, 0.01, 0.026, 0.026, 0.02, 10, 4)
    }
    // One stem with sheaths of narrow leaves. From each sheath four arms curl
    // back on themselves, smaller towards the top, each round a glass bead.
    const metal = 0x9a9484
    f.use('patina', metal)
    f.tube(
      [
        [0, 0.55, 0],
        [0, 1.2, 0],
        [0, 2.02, 0],
      ],
      (t) => 0.02 - 0.012 * t,
      8,
    )
    const tiers = 7
    for (let k = 0; k < tiers; k++) {
      const t = k / (tiers - 1)
      const foot = 0.66 + 1.12 * t,
        size = 0.1 - 0.045 * t,
        out = 0.29 - 0.15 * t
      for (let q = 0; q < 4; q++) {
        const turn = q * 90 + (k % 2) * 45
        f.at(0, 0, 0, turn, () => {
          f.use('patina', metal, 0.9 + 0.2 * f.random())
          const curl = spiral(out, foot + 0.1, size, Math.PI * 0.85, -1, 1.55)
          f.tube(
            [
              [0.012, foot - 0.1, 0] as XYZ,
              [out * 0.3, foot + 0.03, 0] as XYZ,
              ...curl.map(([u, v]): XYZ => [u, v, 0]),
            ],
            (e) => 0.0105 - 0.006 * e,
            6,
          )
          // Thin leaves stand up round the stem.
          for (const [a, l] of [
            [0.2, 0.15],
            [0.42, 0.1],
          ])
            f.tube(
              [
                [0.01, foot - 0.06, 0],
                [0.02 + a * 0.06, foot - 0.06 + l * 0.6, 0],
                [0.03 + a * 0.18, foot - 0.06 + l, 0],
              ],
              (e) => 0.009 * (1 - e) + 0.001,
              5,
            )
          f.use('glaze', q % 2 ? 0xb9a78a : 0xa86a40)
          for (const g of both)
            lobe(f, out, foot + 0.1, 0, size * 0.27, size * 0.27, g * size * 0.27, 10, 4)
        })
      }
    }
  })
}

// Coffered barrel over the hall. The two side vaults cut into it.
function vault(f: Mason) {
  const { r, y: base } = V.vault
  const mid = (back + front) / 2
  const a0 = Math.asin((V.low - base) / r)
  const rows = 14,
    cols = 7,
    da = (Math.PI - 2 * a0) / rows,
    dz = V.length / cols
  const at = (a: number, z: number, up = 0): XYZ => [
    -(r + up) * Math.cos(a),
    base + (r + up) * Math.sin(a),
    z,
  ]
  // Distance up the barrel from the nearer springing.
  const up = (a: number) => Math.min(a, Math.PI - a) * r
  const cut = (a: number) => sideAt(base + r * Math.sin(a))
  const smooth = (
    a: number,
    b: number,
    za: (a: number) => number,
    zb: (a: number) => number,
    n: number,
    chart?: (u: number, v: number, p: XYZ) => number[],
  ) =>
    skin(
      f,
      1,
      n,
      (u, v) => {
        const t = a + (b - a) * v
        return at(t, za(t) + (zb(t) - za(t)) * u)
      },
      [0, base + 1, mid],
      chart,
    )
  for (let i = 0; i < rows; i++) {
    const a = a0 + i * da,
      b = a + da
    const low = Math.sin(a) < Math.sin(b) ? a : b
    const open = cut(low)
    for (let j = 0; j < cols; j++) {
      const z = back + j * dz,
        near = Math.min(Math.abs(z - mid), Math.abs(z + dz - mid))
      const over = Math.max(Math.abs(z - mid), Math.abs(z + dz - mid))
      if (near >= open - 1e-6 || open === 0) {
        coffer(f, at, a, b, z, z + dz)
        continue
      }
      // Painted foliage fills what is left between the coffers and the groin.
      if (over <= Math.min(cut(a), cut(b))) continue
      const left = z + dz / 2 < mid
      f.use('frieze', 0xffffff)
      smooth(
        a,
        b,
        (t) => (left ? z - 0.06 : Math.max(z, mid + cut(t) - 0.03)),
        (t) => (left ? Math.max(z, Math.min(z + dz, mid - cut(t) + 0.03)) : z + dz + 0.06),
        8,
        (u, v, p) => loose(p[2] - back, up(a + (b - a) * v)),
      )
    }
  }
  // Below the first coffers the barrel runs on to the side walls.
  const foot = Math.acos(half / r)
  f.use('frieze', 0xffffff)
  for (const [a, b] of [
    [foot, a0],
    [Math.PI - a0, Math.PI - foot],
  ])
    for (const s of both)
      smooth(
        a,
        b,
        () => (s < 0 ? back : mid + V.side.half),
        () => (s < 0 ? mid - V.side.half : front),
        3,
        (_u, v, p) => loose(p[2] - back, up(a + (b - a) * v)),
      )
  // The jamb of each side bay follows the barrel where it leans in.
  for (const s of both)
    for (const q of both)
      for (let i = 0; i < 6; i++) {
        const [a, b] = [i, i + 1].map((k) => 5.4 + ((V.side.spring + 0.02 - 5.4) * k) / 6)
        const p = [
          [half + 0.01, a],
          [spanAt(a) - 0.01, a],
          [spanAt(b) - 0.01, b],
          [half + 0.01, b],
        ].map(([X, Y]): XYZ => [s * X, Y, mid + q * V.side.half])
        facing(
          f,
          [0, 6, mid],
          p,
          p.flatMap(([X, Y]) => loose(2 + half - Math.abs(X), Y)),
        )
      }
  // The side vaults themselves, from the window wall to the groin.
  for (const s of both) {
    const wall = half + V.side.deep
    const n = 48
    // A plaster bead along the groin, where the two vaults meet.
    f.use('plaster', 0x9b9a94)
    f.tube(
      Array.from({ length: n + 1 }, (_, i): XYZ => {
        const a = (i / n) * Math.PI,
          y = V.side.spring + V.side.rise * Math.sin(a)
        return [s * Math.min(half, spanAt(y)), y, mid - V.side.half * Math.cos(a)]
      }),
      0.028,
      6,
    )
    f.use('frieze', 0xffffff)
    skin(
      f,
      6,
      n,
      (u, v) => {
        const a = v * Math.PI,
          y = V.side.spring + V.side.rise * Math.sin(a),
          z = mid - V.side.half * Math.cos(a)
        const inner = Math.min(half, spanAt(y))
        return [s * (wall + (inner - wall) * u), y, z]
      },
      [s * 6.6, V.side.spring, mid],
      (u, v, p) => loose(Math.abs(p[0]), v * 10.2),
    )
  }
}
function coffer(
  f: Mason,
  at: (a: number, z: number, up?: number) => XYZ,
  a: number,
  b: number,
  z: number,
  w: number,
) {
  f.use('plaster', white)
  const [ma, mz] = [(a + b) / 2, (z + w) / 2]
  const ring = (k: number, up: number) => {
    const [ha, hz] = [((b - a) / 2) * k, ((w - z) / 2) * k]
    return [
      at(ma - ha, mz - hz, up),
      at(ma - ha, mz + hz, up),
      at(ma + ha, mz + hz, up),
      at(ma + ha, mz - hz, up),
    ]
  }
  const steps: [number, number][] = [
    [1, 0],
    [0.8, 0],
    [0.8, 0.07],
    [0.64, 0.07],
    [0.64, 0.14],
    [0.48, 0.14],
    [0.48, 0.21],
  ]
  for (let i = 1; i < steps.length; i++) {
    const [p, q] = [ring(...steps[i - 1]), ring(...steps[i])]
    f.use('plaster', white, i % 2 ? 1 : 0.93)
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4
      f.quad(p[n], p[k], q[k], q[n])
    }
  }
  const p = ring(...steps.at(-1)!)
  f.use('plaster', white, 0.96)
  f.quad(p[3], p[2], p[1], p[0])
}

function floor(f: Mason) {
  // Tiles everywhere, then the bands of yellow marble edged in brown.
  const X = half + V.side.deep + 0.4
  f.use('tiles', 0xffffff)
  f.quad(
    [-X, 0, V.door.back + 0.05],
    [X, 0, V.door.back + 0.05],
    [X, 0, back - 1.9],
    [-X, 0, back - 1.9],
  )
  const band = (x0: number, z0: number, x1: number, z1: number, lift = 0.004) => {
    f.use('sienna', 0x6e6357)
    f.quad([x0, lift, z1], [x1, lift, z1], [x1, lift, z0], [x0, lift, z0])
    const e = 0.045
    f.use('sienna', yellow)
    f.quad(
      [x0 + e, lift + 0.003, z1 - e],
      [x1 - e, lift + 0.003, z1 - e],
      [x1 - e, lift + 0.003, z0 + e],
      [x0 + e, lift + 0.003, z0 + e],
    )
  }
  const t = 0.3
  const [ix, iz0, iz1] = [3.55, -9.15, -4.05],
    [ox, oz0, oz1] = [5.45, -10.6, -2.6]
  for (const [x, z0, z1] of [
    [ix, iz0, iz1],
    [ox, oz0, oz1],
  ]) {
    for (const z of [z0, z1 - t]) band(-x, z, x, z + t)
    for (const s of both) band(s < 0 ? -x : x - t, z0, s < 0 ? -x + t : x, z1, 0.005)
  }
  // Short bars divide the border into panels.
  for (const x of [-3.7, -1.1, 1.1, 3.7]) {
    band(x - 0.12, oz0 + t, x + 0.12, iz0, 0.0045)
    band(x - 0.12, iz1, x + 0.12, oz1 - t, 0.0045)
  }
  for (const z of [-8.5, -6.6, -4.7])
    for (const s of both) band(s < 0 ? -ox + t : ix, z - 0.12, s < 0 ? -ix : ox - t, z + 0.12, 0.0045)
}
// Two steps of pale veined marble with rounded ends carry the bowl.
function dais(f: Mason) {
  let foot = 0
  for (const { top, half: w, out, round } of V.dais) {
    const path: Point[] = [
      [-w - round, back],
      ...arc(-w, back + out - round, round, Math.PI, Math.PI / 2, 8).map(([x, z]): Point => [x, z]),
      ...arc(w, back + out - round, round, Math.PI / 2, 0, 8).map(([x, z]): Point => [x, z]),
      [w + round, back],
    ]
    f.use('carrara', step)
    run(f, path, [
      [-0.03, foot],
      [-0.03, top - 0.09],
      [-0.02, top - 0.085],
      [-0.02, top - 0.062],
      [-0.008, top - 0.052],
      [-0.012, top - 0.046],
      ...Array.from({ length: 6 }, (_, i): Point => {
        const a = -Math.PI / 2 + (i / 5) * Math.PI
        return [-0.018 + 0.02 * Math.cos(a), top - 0.022 + 0.022 * Math.sin(a)]
      }),
    ])
    const outline = path.map(([x, z]) => [x * 0.996, -(z - 0.014)])
    const apseFloor = arc(0, 0, apse.r, Math.PI, 2 * Math.PI, 30).map(([x, z]) => [-x, -(back + z)])
    sheet(
      f,
      foot ? [...outline, ...apseFloor.map(([x, y]) => [x, y])] : outline,
      [],
      (x, y) => [x, top, -y],
      (x, y) => [x, y],
    )
    foot = top
  }
}
// Tolleri's bowl of milky glass, held by silvered iron.
export const profile: Point[] = [
  [1.0, 1.31],
  [0.955, 1.24],
  [0.88, 1.12],
  [0.77, 0.99],
  [0.62, 0.86],
  [0.45, 0.75],
  [0.3, 0.68],
]
function bowl(f: Mason) {
  const { a, b, z } = V.bowl,
    base = V.dais[1].top
  const wave = (u: number) => 0.012 * Math.sin(u * 24)
  const point = (u: number, k: number, y: number): XYZ => [
    a * k * Math.sin(u),
    y,
    z + b * k * Math.cos(u),
  ]
  const on = (v: number) => {
    const k = Math.min(profile.length - 1.0001, v * (profile.length - 1)),
      i = Math.floor(k),
      e = k - i
    return [
      profile[i][0] + (profile[i + 1][0] - profile[i][0]) * e,
      profile[i][1] + (profile[i + 1][1] - profile[i][1]) * e,
    ]
  }
  f.use('bowl', 0xffffff)
  const n = 96,
    m = 12
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const corner = (p: number, q: number) => {
        const u = (p / n) * 2 * Math.PI,
          v = q / m,
          [k, y] = on(v)
        // Fold the stretch of the bowl that the plate shows, eight times round.
        const g = (p / n) * 8,
          t = Math.floor(g) % 2 ? 1 - (g % 1) : g % 1
        const s = p % (n / 8) === 0 ? (Math.round(g) % 2 ? 1 : 0) : t
        return {
          p: point(u, k, y + (q === 0 ? wave(u) : 0)),
          n: new T.Vector3(Math.sin(u) * b, -0.55 * a, Math.cos(u) * a).normalize(),
          c: [S * (0.5 + 0.5 * (0.3 + 0.36 * s)), S * (0.5 - 0.25 * Math.min(0.995, v + 0.004))],
        }
      }
      const [A, B, C, D] = [corner(i, j + 1), corner(i + 1, j + 1), corner(i + 1, j), corner(i, j)]
      f.tri(A.p, B.p, C.p, [A.n, B.n, C.n], [...A.c, ...B.c, ...C.c])
      f.tri(A.p, C.p, D.p, [A.n, C.n, D.n], [...A.c, ...C.c, ...D.c])
    }
  f.use('glaze', 0xe9e4d2)
  // Broad lip with a scalloped edge, rolled over and down to the water. Each
  // point of the section has its height, and the way it faces out and up.
  const lip: [number, (t: number) => number, number, number][] = [
    [0.985, () => 1.3, -0.3, -1],
    [1.02, (t) => 1.248 - 0.024 * Math.abs(Math.sin(t * 24)), 0.5, -0.9],
    [1.034, (t) => 1.268 - 0.018 * Math.abs(Math.sin(t * 24)), 1, 0],
    [1.034, () => 1.325, 1, 0.35],
    [1.02, () => 1.342, 0.5, 0.9],
    [0.995, () => 1.345, 0, 1],
    [0.968, () => 1.335, -0.6, 0.8],
    [0.945, () => 1.3, -0.85, 0.5],
    [0.9, () => 1.22, -0.8, 0.6],
  ]
  const turns = 384
  for (let i = 0; i < turns; i++)
    for (let j = 1; j < lip.length; j++) {
      const corner = (p: number, q: number) => {
        const u = (p / turns) * 2 * Math.PI,
          [k, y, o, h] = lip[q]
        return {
          p: point(u, k, y(u) + (q > 2 && q < 7 ? 0.35 * wave(u) : 0)),
          n: new T.Vector3(o * Math.sin(u), h, o * Math.cos(u)).normalize(),
        }
      }
      const [A, B, C, D] = [corner(i, j - 1), corner(i + 1, j - 1), corner(i + 1, j), corner(i, j)]
      f.tri(A.p, B.p, C.p, [A.n, B.n, C.n])
      f.tri(A.p, C.p, D.p, [A.n, C.n, D.n])
    }
  // A waved line of lead follows the lip, with a seam at every rib.
  f.use('inlay', 0x55504a)
  const lipped: Wall = (x, h, out) => point(x, 1.036 + out, h)
  stroke(
    f,
    lipped,
    Array.from({ length: 577 }, (_, i) => [
      (i / 576) * 2 * Math.PI,
      1.288 - 0.007 * Math.sin((i / 576) * 2 * Math.PI * 48),
    ]),
    0.006,
    0.002,
  )
  for (let i = 0; i < 28; i++)
    f.tube([point((i * Math.PI) / 14, 1.037, 1.262), point((i * Math.PI) / 14, 1.037, 1.33)], 0.002, 4)
  leading(f, (x, h, out) => {
    const [k, y] = on(1 - h)
    return point(x, k + out, y - out)
  })
  f.use('pool', 0x9fb8b0)
  sheet(
    f,
    disc(0, 0, a * 0.905, b * 0.905, 48),
    [],
    (x, y) => [x, 1.235, z - y],
    (x, y) => [x, y],
  )
  f.at(0, 0, z, 0, () => {
    f.use('glaze', 0xd8d6c4)
    f.lathe(
      0,
      0,
      [
        [base, 0.24],
        [base + 0.03, 0.24],
        [base + 0.05, 0.225],
        [0.67, 0.25],
        [0.7, 0.3],
      ],
      48,
    )
    f.use('inlay', 0x4a443c)
    for (let j = 0; j < 5; j++)
      stroke(
        f,
        (x, y, o) => {
          const k = 0.228 + 0.025 * ((y - base) / 0.31) + o
          return [k * Math.sin(x / 0.24), y, k * Math.cos(x / 0.24)]
        },
        Array.from({ length: 145 }, (_, i) => [
          (i / 144) * 2 * Math.PI * 0.24,
          base + 0.08 + j * 0.052 + 0.011 * Math.sin((i / 144) * 2 * Math.PI * 18),
        ]),
        0.013,
        0.002,
      )
    f.use('silver', 0xa39473)
    // Ribs over the glass, then the four great arms.
    for (let i = 0; i < 28; i++) {
      const u = (i / 28) * 2 * Math.PI
      f.tube(
        Array.from({ length: 9 }, (_, j): XYZ => {
          const [k, y] = on(j / 8)
          return [a * (k + 0.004) * Math.sin(u), y - 0.002, b * (k + 0.004) * Math.cos(u)]
        }),
        0.0035,
        4,
      )
    }
    // Six feet stand round the drum. Five arms rise from them, and the one
    // towards the door is left out: A47910 shows its foot and bare glass above.
    for (let q = 0; q < 6; q++) {
      const u = (q * Math.PI) / 3
      const e = (k: number, y: number, side = 0): XYZ => [
        a * k * Math.sin(u) + side * Math.cos(u),
        y,
        b * k * Math.cos(u) - side * Math.sin(u),
      ]
      const coil = (
        k: number,
        y: number,
        r: number,
        from: number,
        hand: number,
        turns: number,
        side: number,
        t: number,
      ) =>
        f.tube(
          spiral(k, y, r, from, hand, turns).map(([p, h]) => e(p, h, side)),
          t,
          6,
        )
      for (const side of [-0.062, 0.062]) {
        // A great coil rolls on the marble, with a bead curl over its shoulder
        // and a small coil towards the drum.
        coil(0.43, base + 0.142, 0.142, 1.9, -1, 2.9, side, 0.0115)
        coil(0.255, base + 0.062, 0.06, 1.2, 1, 1.9, side, 0.008)
        coil(0.52, base + 0.315, 0.036, -2.4, 1, 1.3, side, 0.008)
        f.tube(
          [e(0.385, base + 0.275, side), e(0.42, base + 0.3, side), e(0.485, base + 0.295, side)],
          0.011,
          6,
        )
        f.tube([e(0.36, base + 0.27, side), e(0.32, base + 0.32, side), e(0.36, 0.71, side)], 0.011, 6)
        if (!q) continue
        const arm = Array.from({ length: 13 }, (_, j) => {
          const [k, y] = on(1 - j / 12)
          return e(k + 0.055, y - 0.035, side)
        })
        const roll = spiral(0.985, 1.43, 0.12, -0.5, 1, 2.6).map(([k, y]) => e(k, y, side))
        f.tube([...arm, e(1.09, 1.33, side), ...roll], 0.0115, 6)
        coil(0.922, 1.545, 0.026, -1.2, 1, 1.3, side, 0.006)
      }
      f.tube([e(0.43, base + 0.142, -0.066), e(0.43, base + 0.142, 0.066)], 0.012, 6)
      if (!q) continue
      f.tube([e(0.985, 1.43, -0.066), e(0.985, 1.43, 0.066)], 0.01, 6)
      // Between the two bars, pairs of small coils back to back.
      for (let j = 0; j < 11; j++) {
        const [k, y] = on(1 - (j + 0.5) / 11)
        const [K, Y] = on(1 - (j + 0.9) / 11.5)
        for (const s of both)
          f.tube(
            spiral(0, 0, 0.029, s > 0 ? Math.PI : 0, s * (j % 2 ? 1 : -1), 1.6).map(([p, h]) => {
              const t = h / 0.075
              return e(k + 0.055 + (K - k) * t, y - 0.035 + (Y - y) * t, s * 0.03 + p)
            }),
            0.0048,
            4,
          )
      }
    }
  })
}
// Lead lines and coloured pieces on the bowl, after A47910: curls and leaves
// under the rim, five waves, then torn patches of amber. The picture behind them
// is the plate's own. `wall` takes the angle and the share of the height.
function leading(f: Mason, wall: Wall) {
  const n = 28,
    w = (2 * Math.PI) / n
  const lead = 0x453f38
  const round = (y: (x: number) => number, t: number) => {
    const k = 576
    stroke(
      f,
      wall,
      Array.from({ length: k + 1 }, (_, i) => [(i / k) * 2 * Math.PI, y((i / k) * 2 * Math.PI)]),
      t,
      0.007,
    )
  }
  f.use('inlay', lead)
  for (const y of [0.685, 0.405, 0.15]) round(() => y, 0.005)
  for (let j = 0; j < 5; j++) round((x) => 0.445 + j * 0.047 + 0.009 * Math.sin(x * 72), 0.0065)
  // A leaf: pointed at both ends, bent to one side.
  const leaf = (x: number, y: number, l: number, turn: number, fat: number) =>
    Array.from({ length: 14 }, (_, i) => {
      const t = i < 7 ? i / 7 : (14 - i) / 7,
        s = i < 7 ? 1 : -0.45
      const p = l * (t - 0.5),
        q = l * fat * s * Math.sin(Math.PI * t) ** 0.8
      return [x + p * Math.cos(turn) - q * Math.sin(turn), y + p * Math.sin(turn) + q * Math.cos(turn)]
    })
  const shades = [0x8d7654, 0x77705c, 0xa88a62, 0x6d6a5a]
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w,
      r = () => f.random()
    const s = r() < 0.5 ? 1 : -1
    // Curls of unequal size grow out of one bent stem.
    const big = 0.04 + 0.014 * r(),
      low = 0.755 + 0.02 * r(),
      high = 0.9 - 0.025 * r()
    f.use('inlay', lead)
    stroke(f, wall, spiral(x - s * 0.055, low, big, s > 0 ? 0.4 : Math.PI - 0.4, s, 1.5), 0.0075, 0.008)
    stroke(
      f,
      wall,
      spiral(x + s * 0.045, high - 0.02, big * 0.85, s > 0 ? Math.PI : 0, s, 1.4),
      0.0075,
      0.008,
    )
    stroke(
      f,
      wall,
      spiral(x + s * 0.075, low - 0.005, 0.022, s > 0 ? Math.PI / 2 : 0.6, -s, 1.2),
      0.0065,
      0.008,
    )
    stroke(
      f,
      wall,
      curve([x - s * 0.02, low + 0.01], [x + s * 0.015, high - 0.03], 0.25 * s, 8).map(([p, q]) => [
        p,
        q,
      ]),
      0.0075,
      0.008,
    )
    for (let k = 0; k < 2; k++) {
      const shape = leaf(
        x + (k ? -s : s) * (0.03 + 0.045 * r()),
        (k ? high : low) + 0.035 * (r() - 0.3),
        0.1 + 0.05 * r(),
        0.5 + 2.2 * r(),
        0.17 + 0.1 * r(),
      )
      f.use('inlay', shades[Math.floor(4 * r())])
      fill(f, wall, shape, 0.003)
      f.use('inlay', lead)
      stroke(f, wall, [...shape, shape[0]], 0.0035, 0.007)
    }
    // Amber glass in torn pieces, large ones between small.
    const large = i % 3 !== 1
    const patch = (cx: number, cy: number, rx: number, ry: number) => {
      const phase = 6 * r()
      return Array.from({ length: 16 }, (_, j) => {
        const a = (j / 16) * 2 * Math.PI,
          k = 1 + 0.2 * Math.sin(3 * a + phase) + 0.12 * Math.sin(5 * a - 2 * phase)
        return [cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)]
      })
    }
    const pieces = large
      ? [patch(x, 0.29 + 0.02 * r(), w * 0.32, 0.062)]
      : [patch(x - w * 0.2, 0.33, w * 0.14, 0.032), patch(x + w * 0.18, 0.24, w * 0.16, 0.035)]
    for (const p of pieces) {
      f.use('inlay', [0xb9763f, 0xa8683c, 0xc08a52][Math.floor(3 * r())], 0.9 + 0.2 * r())
      fill(f, wall, p, 0.003)
      f.use('inlay', lead)
      stroke(f, wall, [...p, p[0]], 0.004, 0.007)
    }
  }
}
// Low black chair with a bent back rail, after A47910.
function chair(f: Mason) {
  f.use('olive', 0x2a1c15)
  const w = 0.21
  f.tube(
    [
      [-w, 0.44, 0.2],
      [w, 0.44, 0.2],
      [w, 0.44, -0.2],
      [-w, 0.44, -0.2],
      [-w, 0.44, 0.2],
    ],
    0.018,
    6,
  )
  f.use('velvet', 0x8f9088)
  f.box(0, 0.435, 0, 2 * w - 0.02, 0.04, 0.38, 0.015)
  f.use('olive', 0x2a1c15)
  for (const s of both) {
    f.tube(
      [
        [s * w, 0.44, 0.2],
        [s * (w + 0.005), 0.25, 0.215],
        [s * (w + 0.03), 0, 0.27],
      ],
      0.016,
      6,
    )
    f.tube(
      [
        [s * (w + 0.03), 0, -0.29],
        [s * w, 0.24, -0.22],
        [s * w, 0.44, -0.2],
        [s * (w + 0.01), 0.62, -0.215],
        [s * (w + 0.03), 0.76, -0.24],
      ],
      0.016,
      6,
    )
  }
  const rail = (y: number): XYZ[] =>
    Array.from({ length: 11 }, (_, i): XYZ => {
      const a = (i / 10 - 0.5) * 2.1
      return [0.29 * Math.sin(a), y, -0.05 - 0.27 * Math.cos(a) + 0.03]
    })
  f.tube(rail(0.77), 0.02, 6)
  f.tube(rail(0.81), 0.02, 6)
  f.box(0, 0.5, -0.215, 0.07, 0.26, 0.014, 0.004)
}
