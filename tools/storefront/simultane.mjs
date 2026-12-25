// Boutique Simultané, plot 16. Bakes src/places/bridge/shops/simultane.bin from the two period
// photographs. Coordinates are metres in the stall: x runs south, y up from the
// deck and z from the quay glass (0) back to the avenue glass (-5.5).
// Positions come from CH-Simultane through the fitted comparison camera, with
// each foot placed on the display floor. See research/storefronts.md.
import { Matrix4 } from 'three'
import { V, drape, floor, plane, ellipsoid, block } from './cloth.mjs'
import { on, pose, stock } from './parts.mjs'

const { parts, part, grid, box, tube, lathe, emit, random, bake } = stock(
  new URL('./simultane.json', import.meta.url),
)
export const stage = 0.47,
  depth = 5.5
// The folding screen stands across the middle of the stall. Each photograph
// sees three of its cloths, with the same cloth on both faces.
const posts = [
  [-1.786, -2.014, 2.75],
  [-1.175, -2.41, 2.75],
  [-0.36, -2.085, 2.75],
  [0.234, -2.826, 2.75],
  [1.06, -3.03, 2.75],
]
// The last cloth stops at the points of its own border. The quay plate shows
// nothing beyond them, so it is cut to that outline. Across and down the print.
const points = [
  [0, 0.21],
  [0.0525, 0.362],
  [0.118, 0.15],
  [0.137, 0.215],
  [0.147, 0.21],
  [0.169, 0.105],
]
const cut = (v) => {
  const p = 0.1742,
    t = ((v % p) + p) % p
  for (let i = 1; i <= points.length; i++) {
    const [a, x] = points[i - 1],
      [b, y] = points[i] ?? [p, 0.21 * 0.55 + 0.105 * 0.45 + 0.02]
    if (t <= b) return x + ((y - x) * (t - a)) / (b - a)
  }
}
const cloths = ['stairs', 'triangles', 'plaid', 'zigzag']
for (const [i, [x, z, h]] of posts.entries()) {
  const [a, b] = [posts[Math.max(0, i - 1)], posts[Math.min(4, i + 1)]]
  const t = V(b[0] - a[0], 0, b[1] - a[1]).normalize()
  for (const s of i < 4 ? [-1, 1] : [])
    box(
      pose(x + s * 0.0125 * t.x, stage, z + s * 0.0125 * t.z, 0, Math.atan2(-t.z, t.x)),
      0.021,
      h - stage,
      0.03,
      'cream',
    )
}
cloths.forEach((name, i) => {
  const [x0, z0, h0] = posts[i],
    [x1, z1, h1] = posts[i + 1]
  const length = Math.hypot(x1 - x0, z1 - z0),
    n = V(z0 - z1, 0, x1 - x0).divideScalar(length)
  const low = 0.49
  for (const y of [low, null]) {
    const e = [0.03, i < 3 ? length - 0.03 : 0.1].map((s) =>
      V(
        x0 + ((x1 - x0) * s) / length,
        y ?? h0 - 0.02 + ((h1 - h0) * s) / length,
        z0 + ((z1 - z0) * s) / length,
      ),
    )
    tube(e, 0.008, 'cream')
  }
  for (const s of [1, -1]) {
    const o = part('cloth', name)
    const reach = (v) => (i < 3 ? 1 : cut(v))
    grid(
      o,
      i < 3 ? 26 : 8,
      i < 3 ? 30 : 160,
      (u, v) => {
        const a = (s > 0 ? u : 1 - u) * reach(v),
          t = (0.026 + a * (length - 0.052)) / length
        const top = h0 + (h1 - h0) * t + 0.004,
          y = top + (low - top) * v
        // Hung from the rail and only lightly weighted, so shallow folds
        // start at the tie points and open out towards the foot.
        const fold =
          0.0055 * Math.sin(a * 23 + i * 1.7 + 1.1 * Math.sin(v * 2.1 + i)) * (0.35 + 0.65 * v) +
          0.004 * Math.sin(a * 41 + 4 * v + i) * Math.exp(-6 * v)
        const off = s * 0.0125 + fold * Math.sin(Math.PI * Math.min(1, 6 * a * (1 - a) + 0.05) * 0.5)
        return [x0 + (x1 - x0) * t + n.x * off, y, z0 + (z1 - z0) * t + n.z * off]
      },
      (u, v) => [s > 0 ? u * reach(v) : i < 3 ? u : (1 - u) * reach(v), v],
    )
    o.done()
  }
})

const ground = floor(stage)
// A garment on its low stand. A closed ring of cloth falls from the waist over
// a padded form, and its fullness has nowhere to go but into folds.
function garment({
  x,
  z,
  height,
  waist,
  hem,
  full,
  region,
  uv,
  solids = [],
  nx = 104,
  ny = 34,
  tint,
  finish,
  top = 0.6,
  squash = 0.72,
  turn = 0,
  body,
}) {
  const y = stage + height
  const form = ellipsoid(
    V(x, y - (body?.drop ?? 0.17), z),
    V(body?.x ?? waist * 1.3, body?.y ?? 0.17, body?.z ?? waist * 1.05),
    0.008,
  )
  const post = block(V(x, stage + height / 2 - 0.1, z), V(0.03, height / 2 - 0.1, 0.03))
  const slant = Math.hypot(height, hem - waist) * 1.01
  const sim = drape({
    nx,
    ny,
    closed: true,
    steps: 330,
    bend: 0.05,
    at: (u, v, i, j) => {
      const a = turn + 2 * Math.PI * u,
        r = waist + (hem - waist) * v
      const wave = 1 + 0.05 * v * Math.sin(a * 11 + 2 * Math.sin(a * 3)) + 0.02 * v * Math.sin(a * 17)
      return V(
        x + Math.cos(a) * r * wave,
        y - (height - 0.012) * v ** 1.05,
        z + Math.sin(a) * r * wave * (squash + (1 - squash) * v),
      )
    },
    rest: (() => {
      // Flat pattern: a cut ring of the given fullness.
      const at = (k, w) => [k % w, Math.floor(k / w)]
      return (a, b, w) => {
        const [i, j] = at(a, w),
          [k, l] = at(b, w)
        let di = Math.abs(i - k)
        di = Math.min(di, w - di)
        const v = (j + l) / 2 / ny
        const round = Math.PI * (1 + squash) * waist * (1 - v) + 2 * Math.PI * hem * full * v
        return Math.hypot((round * di) / w, ((l - j) * slant) / ny)
      }
    })(),
    pins: Array.from({ length: nx }, (_, i) => [i, 0]),
    solids: [form, post, ground, ...solids],
  })
  emit(sim, region, uv, { tint, finish })
  // Padded top of the form and its turned post.
  lathe(
    pose(x, y, z),
    [
      [0.001, 0.012],
      [waist * 0.6, 0.01],
      [waist * 0.97, 0],
      [waist * 0.97, -0.05],
    ],
    'felt',
    28,
    'cloth',
    0.8,
  )
  return sim
}
const twill = (a, b) => (u, v) => [u * a, v * b]
const wall = [plane(V(-1, 0, 0), -0.662)]

// The wool cape left of centre, piped down both edges of its opening.
const cape = garment({
  x: -0.87,
  z: -1.12,
  height: 0.765,
  waist: 0.17,
  hem: 0.46,
  full: 1.0,
  body: { x: 0.37, y: 0.3, z: 0.27, drop: 0.31 },
  region: 'wool',
  uv: twill(22, 7),
  turn: 0.35,
})
for (const [i, w] of [
  [19, 0.0045],
  [26, 0.0045],
]) {
  const line = Array.from({ length: cape.ny + 1 }, (_, j) => {
    const p = cape.p[cape.id(i, j)].clone(),
      c = V(-0.87, p.y, -1.12)
    return p.add(p.clone().sub(c).setY(0).normalize().multiplyScalar(0.004))
  })
  tube(line, w, 'ink', { finish: 'cloth', sides: 5 })
}
// Its rolled fur collar is the ragged dark line at the top.
function ruff(x, y, z, r, k, region, squash = 0.72) {
  const n = 96
  const ring = Array.from({ length: n + 1 }, (_, i) => {
    const a = (2 * Math.PI * i) / n
    return V(
      x + Math.cos(a) * r,
      y + 0.006 * Math.sin(a * 5) + 0.004 * Math.sin(a * 13),
      z + Math.sin(a) * r * squash,
    )
  })
  // Locks of fur break the outline without folding the skin over itself.
  tube(
    ring,
    (t, a) =>
      k *
      (1 + 0.1 * Math.sin(t * 251 + 2 * a) + 0.07 * Math.sin(t * 433 - 3 * a) + 0.06 * (random() - 0.5)),
    region,
    {
      finish: 'cloth',
      sides: 14,
      tint: 1.25,
    },
  )
}
ruff(-0.88, stage + 0.77, -1.12, 0.19, 0.045, 'fur')
// Heim's fur, broad and dark. It stands behind the end of the white return.
const fur = garment({
  x: 0.64,
  z: -1.34,
  height: 0.915,
  waist: 0.24,
  hem: 0.5,
  full: 1.02,
  region: 'fur',
  uv: twill(7, 3),
  body: { x: 0.42, y: 0.34, z: 0.27, drop: 0.35 },
  nx: 80,
  ny: 30,
})
ruff(0.64, stage + 0.915, -1.34, 0.22, 0.035, 'fur', 0.8)

// Dark lengths hung from the first post fall behind the near goods.
function hung(points, width, length, region, uv, opts = {}) {
  const [a, b] = points
  const nx = opts.nx ?? 26,
    ny = opts.ny ?? 34
  const sim = drape({
    nx,
    ny,
    steps: 380,
    bend: 0.05,
    at: (u, v) =>
      a
        .clone()
        .lerp(b, u)
        .add(
          V(0.02 * Math.sin(u * 19), -length * v * 0.94, 0.035 * Math.sin(u * 25 + 2 * v) + 0.02 * v),
        ),
    rest: (i, j, w) =>
      Math.hypot(
        ((i % w) - (j % w)) * (width / nx),
        (Math.floor(i / w) - Math.floor(j / w)) * (length / ny),
      ),
    pins: Array.from({ length: nx + 1 }, (_, i) => [i, 0]).filter(([i]) => i % (opts.every ?? 5) === 0),
    solids: [ground, plane(V(1, 0, 0), -1.93), ...(opts.solids ?? [])],
  })
  emit(sim, region, uv, opts)
  tube([a, b], 0.007, 'steel')
}
hung([V(-1.88, 1.52, -1.0), V(-1.47, 1.5, -0.98)], 0.95, 1.06, 'felt', twill(9, 10))

// The easel at the left edge, a painted board with two dark cases on it.
const easel = pose(-1.447, stage, -0.19, -0.05, -0.227, 0.19)
{
  const o = part('goods', 'paint', { frame: easel }),
    back = part('goods', 'paint', { frame: easel, tint: 0.7 })
  const outline = [
    [-0.1, 0],
    [-0.1, 0.5],
  ]
  for (let i = 1; i < 12; i++)
    outline.push([-0.1 * Math.cos((Math.PI * i) / 12), 0.5 + 0.07 * Math.sin((Math.PI * i) / 12)])
  outline.push([0.1, 0.5], [0.1, 0])
  const a = outline.map(([x, y]) => o.v(x, y, 0.009, x * 8, y * 3)),
    b = outline.map(([x, y]) => back.v(x, y, -0.009, x * 8, y * 3))
  const c = o.v(0, 0.3, 0.009, 0, 0.9),
    d = back.v(0, 0.3, -0.009, 0, 0.9)
  const edge = part('goods', 'paint', { frame: easel, tint: 1.05 })
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length
    o.f(c, a[j], a[i])
    back.f(d, b[i], b[j])
    const q = [
      [i, 0.009],
      [i, -0.009],
      [j, -0.009],
      [j, 0.009],
    ].map(([k, z]) => edge.v(outline[k][0], outline[k][1], z, 0.3, 0.3))
    edge.f(...q)
  }
  for (const g of [o, back, edge]) g.done()
}
for (const [x, y, z, ry, rz, w, h, region] of [
  [-1.503, 0.722, -0.155, -0.227, 0.308, 0.122, 0.118, 'hide'],
  [-1.446, 0.555, -0.165, -0.227, 0.311, 0.139, 0.105, 'leather'],
]) {
  const m = pose(x, y, z, -0.05, ry, rz)
  box(m, w, h, 0.02, region, region, 0.005, 'gloss')
  box(on(m, 0, h * 0.46, 0.012), 0.024, 0.016, 0.004, 'brass', 'brass', 0.001, 'gloss')
}

// The striped silk: gathered over the easel, it falls and slides away to the
// right across the floor, as in the photograph.
{
  const nx = 26,
    ny = 76,
    width = 0.46,
    length = 1.13
  const path = [
    V(-1.63, 0.9, -0.3),
    V(-1.58, 1.03, -0.25),
    V(-1.46, 1.0, -0.22),
    V(-1.36, 0.85, -0.23),
    V(-1.25, 0.71, -0.27),
    V(-1.13, 0.62, -0.32),
    V(-0.99, 0.54, -0.33),
    V(-0.84, 0.49, -0.29),
  ]
  const along = (t) => {
    const s = t * (path.length - 1),
      i = Math.min(path.length - 2, Math.floor(s))
    return path[i].clone().lerp(path[i + 1], s - i)
  }
  const sim = drape({
    nx,
    ny,
    steps: 460,
    bend: 0.03,
    at: (u, v) => {
      const p = along(v),
        open = 0.24 + 0.5 * v
      return p.add(
        V(
          0.03 * Math.sin(u * 31),
          0.05 + 0.03 * Math.sin(u * 27 + 5 * v),
          (0.5 - u) * width * open + 0.015 * Math.sin(u * 40),
        ),
      )
    },
    rest: (a, b, w) =>
      Math.hypot(
        ((a % w) - (b % w)) * (width / nx),
        (Math.floor(a / w) - Math.floor(b / w)) * (length / ny),
      ),
    pins: [
      [3, 11],
      [9, 12],
      [15, 11],
      [22, 12],
      [2, 60],
      [13, 62],
      [24, 60],
      [3, 74],
      [22, 74],
    ],
    solids: [
      ground,
      block(V(-1.5, stage + 0.26, -0.215), V(0.09, 0.28, 0.012), -0.227),
      plane(V(0, 0, -1), 0.035),
    ],
  })
  emit(sim, 'silk', (u, v) => [u, v * 3.1])
  // The second fold of the same scarf lies nearer the glass.
  const pool = drape({
    nx: 44,
    ny: 26,
    steps: 330,
    bend: 0.03,
    at: (u, v) =>
      V(
        -1.3 + 0.47 * u + 0.02 * Math.sin(v * 9),
        stage + 0.045 + 0.036 * Math.sin(u * 46 + v * 3) + 0.13 * Math.sin(u * 3) * v,
        -0.06 - 0.26 * v + 0.015 * Math.sin(u * 30),
      ),
    rest: (a, b, w) =>
      Math.hypot(
        ((a % w) - (b % w)) * (0.8 / 44),
        (Math.floor(a / w) - Math.floor(b / w)) * (0.36 / 26),
      ),
    // Both ends were tucked under, which keeps the folds standing.
    pins: [
      [1, 2],
      [1, 22],
      [22, 24],
      [43, 3],
      [43, 22],
    ],
    solids: [ground, plane(V(0, 0, -1), 0.035)],
  })
  emit(pool, 'silk', (u, v) => [v, u * 1.7])
}
function crumple(x, z, w, d, region, uv, squeeze = 0.55, k = 0) {
  const sim = drape({
    nx: 26,
    ny: 20,
    steps: 260,
    bend: 0.03,
    at: (u, v) =>
      V(
        x + (u - 0.5) * w * squeeze + 0.012 * Math.sin(v * 17 + k),
        stage + 0.04 + 0.035 * Math.sin(u * 17 + 5 * v + k) + 0.03 * Math.sin(v * 13 + k),
        z + (v - 0.5) * d * squeeze,
      ),
    rest: (a, b, q) =>
      Math.hypot(((a % q) - (b % q)) * (w / 26), (Math.floor(a / q) - Math.floor(b / q)) * (d / 20)),
    solids: [ground, plane(V(0, 0, -1), 0.03)],
  })
  emit(sim, region, uv)
}
crumple(-0.72, -0.1, 0.3, 0.17, 'meander', (u, v) => [u * 0.7, v * 0.5], 0.6)
crumple(-1.24, -0.075, 0.13, 0.1, 'crepe', twill(1, 1), 0.6, 2)

// Scent bottle, hexagonal pouch and purse.
lathe(
  pose(-1.504, stage, -0.17),
  [
    [0.001, 0.001],
    [0.026, 0.001],
    [0.029, 0.006],
    [0.029, 0.098],
    [0.024, 0.106],
    [0.011, 0.11],
    [0.011, 0.12],
    [0.017, 0.122],
    [0.017, 0.146],
    [0.013, 0.152],
    [0.001, 0.153],
  ],
  'cream',
  20,
  'gloss',
)
{
  const m = pose(-1.377, stage, -0.11, -0.3, 0.12, 0.16)
  for (const [z, tint] of [
    [0.016, 1],
    [-0.016, 0.7],
  ]) {
    const o = part('goods', 'leather', { frame: m, tint })
    const c = [0, 0.078, z * 0.85],
      ring = [
        [-0.045, 0.002],
        [0.05, 0.002],
        [0.078, 0.06],
        [0.058, 0.14],
        [-0.03, 0.15],
        [-0.07, 0.085],
      ].map(([x, y]) => [x, y, z * 0.4])
    // Flat panels meet at stitched seams, so they share no corners.
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % 6],
        nudge = 0.0004 * i
      const [p, q, t] = [c, a, b].map(([x, y, w]) => o.v(x + nudge, y, w, x * 5, y * 5))
      z > 0 ? o.f(p, q, t) : o.f(p, t, q)
    })
    o.done()
  }
  tube([V(-0.032, 0.151, 0), V(0.058, 0.141, 0)], 0.005, 'brass', { frame: m, finish: 'gloss' })
}
{
  const m = pose(-0.367, stage, -0.104, 0, -0.23, 0.018)
  box(m, 0.192, 0.137, 0.026, 'calf', 'purse', 0.005, 'gloss')
  tube([V(-0.09, 0.14, 0), V(0.09, 0.14, 0)], 0.0045, 'brass', { frame: m, finish: 'gloss' })
  lathe(
    on(m, 0, 0.14, 0),
    [
      [0.001, 0.012],
      [0.006, 0.009],
      [0.006, 0],
    ],
    'brass',
    10,
    'gloss',
  )
}
box(
  pose(0.006, stage, -0.162, -0.02, -0.166, 0.025),
  0.15,
  0.094,
  0.017,
  'leather',
  'leather',
  0.005,
  'gloss',
)
box(pose(-0.12, stage, -0.13, 0, 0.5), 0.09, 0.02, 0.05, 'hide', 'hide', 0.006, 'gloss')

// Delaunay's album stands open on its own boards, tilted back.
{
  const w = 0.335,
    h = 0.49
  const m = pose(-0.431, stage + 0.012, -0.237, 0, -0.117, 0.13)
  for (const s of [-1, 1]) {
    // Each leaf bellies out from the gutter and lies back at the fore-edge.
    const slope = s > 0 ? 0.092 : -0.13
    const curl = (u) => 0.016 * Math.sin(Math.PI * u ** 0.62) * (1 - 0.35 * u) + slope * u
    const o = part('cloth', 'book', { frame: m })
    grid(
      o,
      14,
      4,
      (u, v) => {
        const a = s > 0 ? u : 1 - u
        return [s * a * w, h * (1 - v), curl(a)]
      },
      (u, v) => [(s > 0 ? 0.5 : 0) + u / 2, v],
    )
    o.done()
    // Page block, then the board that carries it.
    const e = part('goods', 'paper', { frame: m, tint: 0.93 })
    for (const y of [0, h])
      grid(e, 14, 1, (u, v) => {
        const a = s > 0 === y > 0 ? u : 1 - u
        return [s * a * w, y, y ? curl(a) - 0.012 * (1 - v) : curl(a) - 0.012 * (1 - v)]
      })
    e.done()
    box(
      on(m, (s * (w + 0.006)) / 2, -0.006, slope / 2 - 0.018, 0, -s * Math.atan2(slope, w)),
      w + 0.008,
      h + 0.012,
      0.005,
      'morocco',
      'morocco',
      0.0015,
    )
  }
}
// A folded pale card stands behind it.
for (const s of [1, -1])
  box(
    pose(0.02 + s * 0.026, stage, -0.46, -0.05, s * 1.05),
    0.075,
    0.27,
    0.002,
    'paper',
    'paper',
    0.0005,
  )

// The handbag and the scarf thrown over it.
{
  const m = pose(0.297, stage, -0.375, 0, -0.127, -0.013)
  box(m, 0.238, 0.145, 0.07, 'calf', 'handbag', 0.007, 'gloss')
  box(on(m, 0, 0.143, 0), 0.23, 0.014, 0.05, 'ink', 'ink', 0.005, 'gloss')
  const arch = Array.from({ length: 17 }, (_, i) =>
    V(-0.1 * Math.cos((Math.PI * i) / 16), 0.15 + 0.13 * Math.sin((Math.PI * i) / 16) ** 0.8, 0),
  )
  tube(arch, 0.0075, 'ink', { frame: m, finish: 'gloss', sides: 8 })
  const nx = 24,
    ny = 84,
    width = 0.44,
    length = 1.34
  const path = [
    V(0.13, 0.66, -0.42),
    V(0.2, 0.82, -0.41),
    V(0.33, 0.83, -0.39),
    V(0.44, 0.79, -0.35),
    V(0.5, 0.68, -0.29),
    V(0.5, 0.54, -0.22),
    V(0.45, 0.5, -0.15),
    V(0.31, 0.5, -0.11),
    V(0.19, 0.5, -0.1),
  ]
  const sim = drape({
    nx,
    ny,
    steps: 420,
    bend: 0.03,
    at: (u, v) => {
      const s = v * (path.length - 1),
        i = Math.min(path.length - 2, Math.floor(s))
      return path[i]
        .clone()
        .lerp(path[i + 1], s - i)
        .add(
          V(
            0.02 * Math.sin(u * 33),
            0.02 + 0.025 * Math.sin(u * 29 + 6 * v),
            (0.5 - u) * width * (v < 0.6 ? 0.46 : 0.42),
          ),
        )
    },
    rest: (a, b, w) =>
      Math.hypot(
        ((a % w) - (b % w)) * (width / nx),
        (Math.floor(a / w) - Math.floor(b / w)) * (length / ny),
      ),
    pins: [
      [2, 8],
      [10, 8],
      [18, 8],
      [4, 20],
      [14, 21],
    ],
    solids: [
      ground,
      block(V(0.297, stage + 0.075, -0.375), V(0.122, 0.08, 0.04), -0.127),
      ellipsoid(V(0.297, stage + 0.15, -0.375), V(0.105, 0.135, 0.028)),
      plane(V(0, 0, -1), 0.032),
      ...wall,
    ],
  })
  emit(sim, 'meander', (u, v) => [0.1 + u * 0.75, v * 2.4])
}
// Sample folder propped against the white return.
box(pose(0.612, stage, -0.115, -0.12, -0.25, -0.3), 0.115, 0.2, 0.008, 'paper', 'samples', 0.001)

// Avenue window. Same method from the MAD plate, less sharply resolved. The
// frame turns half a circle about the middle of the stall.
{
  const start = parts.length
  garment({
    x: 1.22,
    z: -0.62,
    height: 0.82,
    waist: 0.17,
    hem: 0.42,
    full: 1.12,
    region: 'skirt',
    uv: (u, v) => [u * 2, v],
    squash: 0.78,
    turn: 0.2,
  })
  garment({
    x: 0.47,
    z: -0.72,
    height: 0.56,
    waist: 0.17,
    hem: 0.36,
    full: 1.1,
    region: 'felt',
    uv: twill(18, 6),
    nx: 88,
    ny: 26,
  })
  ruff(0.47, stage + 0.565, -0.72, 0.17, 0.018, 'fur')
  hung([V(-0.62, 1.38, -0.7), V(-0.3, 1.36, -0.78)], 0.8, 0.98, 'crepe', twill(6, 8), {
    solids: [plane(V(1, 0, 0), -0.66)],
  })
  hung([V(-0.34, 1.12, -0.52), V(-0.06, 1.1, -0.6)], 0.62, 0.78, 'meander', (u, v) => [u, v * 1.4], {
    every: 4,
    solids: [],
  })
  // Pale boxes and bottles ranged along the sill.
  const goods = [
    [-0.27, 0.1, 0.055, 0.07],
    [-0.19, 0.075, 0.1, 0.06],
    [-0.08, 0.07, 0.085, 0.06],
    [0.03, 0.13, 0.05, 0.07],
    [0.32, 0.12, 0.05, 0.07],
    [0.62, 0.075, 0.04, 0.05],
  ]
  goods.forEach(([x, w, h, d], i) => {
    box(
      pose(x, stage, -0.12 - 0.02 * (i % 2), 0, 0.2 * Math.sin(i * 2.3)),
      w,
      h,
      d,
      i % 3 ? 'cream' : 'crepe',
      undefined,
      0.003,
      'gloss',
    )
    box(
      pose(x, stage + h * 0.68, -0.12 - 0.02 * (i % 2), 0, 0.2 * Math.sin(i * 2.3)),
      w + 0.002,
      0.004,
      d + 0.002,
      ['ink', 'brass', 'morocco'][i % 3],
      undefined,
      0.0008,
    )
  })
  for (const [x, h] of [
    [0.33, 0.15],
    [0.5, 0.13],
  ])
    lathe(
      pose(x, stage + (x < 0.4 ? 0.05 : 0), -0.13),
      [
        [0.001, 0.001],
        [0.022, 0.001],
        [0.024, 0.006],
        [0.024, h * 0.7],
        [0.012, h * 0.76],
        [0.012, h * 0.8],
        [0.018, h * 0.82],
        [0.018, h * 0.97],
        [0.001, h],
      ],
      'cream',
      18,
      'gloss',
    )
  const m = pose(0.7, stage, -0.26, -0.05, -0.12)
  box(m, 0.19, 0.15, 0.06, 'calf', 'purse', 0.006, 'gloss')
  tube(
    Array.from({ length: 13 }, (_, i) =>
      V(-0.055 * Math.cos((Math.PI * i) / 12), 0.148 + 0.075 * Math.sin((Math.PI * i) / 12), 0),
    ),
    0.006,
    'ink',
    { frame: m, finish: 'gloss' },
  )
  box(pose(-0.02, stage, -0.33, -0.12, 0.15), 0.22, 0.16, 0.05, 'hide', 'handbag', 0.006, 'gloss')
  const f = pose(1.15, stage, -0.2, -0.17, -0.1)
  box(f, 0.24, 0.235, 0.014, 'brass', 'hide', 0.004, 'gloss')
  box(on(f, 0, 0.13, 0.009), 0.18, 0.085, 0.006, 'ink')
  crumple(1.52, -0.13, 0.3, 0.2, 'meander', (u, v) => [u, v * 0.7], 0.55, 1)
  const turn = new Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -depth)
  for (const g of parts.slice(start)) g.p.forEach((p) => p.applyMatrix4(turn))
}

// The side recess: a shallow lit back and an angled case, five bays high.
{
  const shelves = [0.4, 0.64, 0.89, 1.145, 1.4, 1.655]
  const c = pose(1.47, 0, -0.3, 0, -1.2)
  for (const y of shelves) {
    box(on(c, 0, y - 0.006, -0.055), 0.45, 0.007, 0.105, 'steel', undefined, 0.001, 'gloss')
    box(pose(1.09, y - 0.006 + 0.012, -0.53), 0.44, 0.012, 0.1, 'ink', undefined, 0.002)
  }
  box(on(c, 0, 0.25, -0.115), 0.46, 1.695, 0.012, 'cream')
  for (const x of [-0.237, 0.237]) box(on(c, x, 0.25, -0.055), 0.03, 1.7, 0.13, 'ink')
  box(on(c, 0, 0.25, -0.055), 0.45, 0.12, 0.12, 'ink')
  box(pose(1.09, 0.38, -0.578), 0.46, 1.56, 0.01, 'cream')
  const stock = [
    [0.66, 'hide', 0.13, 0.17],
    [0.91, 'leather', 0.135, 0.2],
    [1.165, 'hide', 0.12, 0.17],
    [1.42, 'leather', 0.105, 0.14],
    [0.42, 'hide', 0.03, 0.2],
  ]
  stock.forEach(([y, region, h, w], i) => {
    const k = on(c, [0.03, -0.02, 0.05, 0.06, 0][i], y - 0.018, -0.045, -0.2, 0.1 * Math.sin(i * 2))
    box(k, w, h, 0.03, region, undefined, 0.006, 'gloss', 1.25)
    if (h > 0.1) {
      box(on(k, 0, h * 0.5, 0.017), w * 0.96, h * 0.46, 0.008, region, undefined, 0.004, 'gloss', 1.5)
      box(on(k, 0, h * 0.47, 0.023), 0.022, 0.014, 0.005, 'brass', undefined, 0.001, 'gloss')
      tube([V(-w * 0.47, h, 0), V(w * 0.47, h, 0)], 0.004, 'brass', { frame: k, finish: 'gloss' })
    }
  })
  box(on(c, -0.1, 1.402, -0.04, -0.2, 0.3), 0.1, 0.09, 0.022, 'morocco', undefined, 0.005, 'gloss')
}

// The blind, wound loosely on its roller above the quay glass. The stripes run
// round the roll and the last turn sags between its ties.
{
  const o = part('cloth', 'awning')
  const nx = 120,
    ns = 15,
    x0 = -1.56,
    x1 = 0.79
  grid(
    o,
    nx,
    ns,
    (u, v) => {
      const a = 2 * Math.PI * v + 0.7,
        sag = Math.sin(Math.PI * ((u * 4) % 1)) ** 0.8
      const wrinkle =
        0.006 * Math.sin(u * 70 + 5 * Math.sin(a)) +
        0.005 * Math.sin(u * 163 + 3 * a) +
        0.004 * Math.sin(u * 31 - 2 * a)
      const under = Math.max(0, -Math.sin(a))
      const r = 0.072 + wrinkle + 0.022 * under * (0.3 + sag)
      return [
        x0 + (x1 - x0) * u + 0.018 * Math.sin(a),
        3.5 + r * Math.sin(a),
        0.1 + r * 1.02 * Math.cos(a),
      ]
    },
    (u, v) => [0.02 + u * 0.74 + 0.05 * v, v],
  )
  o.done()
  tube([V(x0 - 0.03, 3.5, 0.1), V(x1 + 0.03, 3.5, 0.1)], 0.018, 'cream', { sides: 10 })
  for (const x of [x0 - 0.02, 0.742]) {
    box(pose(x, 3.5, 0.06), 0.02, 0.09, 0.16, 'ink')
    tube([V(x, 3.5, 0.09), V(x + 0.004, 3.05, 0.075), V(x, 2.52, 0.068)], 0.009, 'ink')
    tube([V(x, 2.52, 0.068), V(x, 1.5, 0.066)], 0.006, 'cord')
  }
}
// The avenue blind was down when the quay plate was taken. It shows above the
// folding screen, lit through from outside. Its drop is hidden and inferred.
{
  const o = part('cloth', 'awning', { tint: 1.2 })
  grid(
    o,
    40,
    10,
    (u, v) => [-1.58 + 1.66 * u, 3.45 - 0.42 * v - 0.05 * Math.sin(Math.PI * v), -5.53 - 0.4 * v],
    (u, v) => [u * 0.6, v],
  )
  o.done()
}
// The lighting flex that loops down the white return.
tube(
  [
    [0.6, 3.36, -0.1],
    [0.62, 3.2, -0.08],
    [0.6, 3.08, -0.1],
    [0.655, 2.9, -0.13],
    [0.668, 2.72, -0.15],
    [0.66, 2.5, -0.15],
    [0.664, 2.3, -0.15],
  ].map((p) => V(...p)),
  0.006,
  'cord',
  { finish: 'cloth' },
)
// Black aggregate below each window, with the architect's line on the quay.
for (const side of [1, -1]) {
  const at = (x, y, z) => (side > 0 ? [x, y, z] : [-x, y, -depth - z])
  // The quay front ends at the lettered pier, beside the open recess.
  const [a, b] = [-1.612, side > 0 ? 0.79 : 1.612]
  const o = part('gloss', 'terrazzo')
  grid(
    o,
    2,
    1,
    (u, v) => at(a + (b - a) * u, 0.45 - 0.215 * v, 0.046),
    (u, v) => [(u * (b - a)) / 3.224, v],
  )
  grid(
    o,
    2,
    1,
    (u, v) => at(a + (b - a) * u, 0.45, -0.004 + 0.05 * v),
    (u, v) => [(u * (b - a)) / 3.224, v * 0.3],
  )
  o.done()
  const t = part('gloss', 'credit')
  const x = side > 0 ? -1.52 : 1.02 - 0.49
  grid(t, 1, 1, (u, v) => at(x + 0.49 * u, 0.425 - 0.036 * v, 0.0475))
  t.done()
}

bake(new URL('../../src/places/bridge/shops/simultane.bin', import.meta.url), {
  low: V(-2.1, 0, -5.8),
  dims: [180, 180, 276],
  below: (q, p) => q.y < stage && p.y >= stage && q.z < -0.03 && q.x < 0.69,
})
