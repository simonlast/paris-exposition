// Boutique Simultané, plot 16. Bakes src/simultane.bin from the two period
// photographs. Coordinates are metres in the stall: x runs south, y up from the
// deck and z from the quay glass (0) back to the avenue glass (-5.5).
// Positions come from CH-Simultane through the fitted comparison camera, with
// each foot placed on the display floor. See research/storefronts.md.
import { readFileSync, writeFileSync } from 'node:fs'
import { Vector3, Matrix4, Euler, Quaternion } from 'three'
import { V, drape, floor, plane, ellipsoid, block } from './cloth.mjs'

const uvs = JSON.parse(readFileSync(new URL('./simultane.json', import.meta.url)))
export const stage = 0.47,
  depth = 5.5
let seed = 1925
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const parts = []
const pong = (t) => {
  t = Math.abs(t) % 2
  return t > 1 ? 2 - t : t
}
// One smooth part: vertices, its own normals and one region of the print atlas.
function part(finish, region, { both = false, tint = 1, frame } = {}) {
  const r = uvs[region]
  if (!r) throw Error('No print ' + region)
  const g = { p: [], uv: [], index: [], both, tint, finish }
  return {
    g,
    v(x, y, z, s, t) {
      const p = V(x, y, z)
      if (frame) p.applyMatrix4(frame)
      g.p.push(p)
      const m = 0.5 / 2048
      g.uv.push(r[0] + m + pong(s) * (r[2] - 2 * m), r[1] + m + pong(t) * (r[3] - 2 * m))
      return g.p.length - 1
    },
    f(...ids) {
      for (let i = 1; i < ids.length - 1; i++) g.index.push(ids[0], ids[i], ids[i + 1])
    },
    done() {
      parts.push(g)
      return g
    },
  }
}
const pose = (x, y, z, rx = 0, ry = 0, rz = 0) =>
  new Matrix4().compose(
    V(x, y, z),
    new Quaternion().setFromEuler(new Euler(rx, ry, rz, 'YXZ')),
    V(1, 1, 1),
  )
// u to the right, v downward, seen from +z.
function grid(o, nx, ny, at, uv = (u, v) => [u, v]) {
  const rows = []
  for (let j = 0; j <= ny; j++) {
    rows.push([])
    for (let i = 0; i <= nx; i++) rows[j].push(o.v(...at(i / nx, j / ny), ...uv(i / nx, j / ny)))
  }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) o.f(rows[j][i], rows[j + 1][i], rows[j + 1][i + 1], rows[j][i + 1])
}
// A box whose worn arrises catch the light. Base at y = 0, front at +z.
function box(frame, w, h, d, side, face = side, bevel = 0.003, finish = 'goods', tint = 1) {
  const b = Math.min(bevel, w / 3, h / 3, d / 3)
  for (const [n, sw, sh, sd] of [
    [0, w, h, d],
    [Math.PI / 2, d, h, w],
    [Math.PI, w, h, d],
    [-Math.PI / 2, d, h, w],
  ]) {
    const m = frame.clone().multiply(new Matrix4().makeRotationY(n))
    const o = part(finish, n ? side : face, { frame: m, tint })
    const k = 0.12
    grid(
      o,
      1,
      1,
      (u, v) => [(u - 0.5) * (sw - 2 * b), b + (1 - v) * (sh - 2 * b), sd / 2],
      (u, v) => (n || face === side ? [(u * sw) / k, (v * sh) / k] : [u, v]),
    )
    o.done()
    const e = part(finish, side, { frame: m, tint: tint * 1.18 })
    grid(e, 1, 1, (u, v) => [sw / 2 - b + u * b, b + (1 - v) * (sh - 2 * b), sd / 2 - u * b])
    e.done()
  }
  for (const s of [1, -1]) {
    const o = part(finish, side, { frame, tint: s > 0 ? tint : tint * 0.6 })
    const y = s > 0 ? h : 0
    const outer = [],
      inner = []
    for (const [x, z] of [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      outer.push([x * (w / 2 - b), y - s * b, (z * d) / 2, x * (w / 2), y - s * b, z * (d / 2 - b)])
      inner.push(o.v(x * (w / 2 - b), y, z * (d / 2 - b), x + 1, z + 1))
    }
    s > 0 ? o.f(...inner) : o.f(...inner.reverse())
    if (s < 0) inner.reverse()
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        z = i % 2 === 0
      const a = o.v(...(z ? outer[i].slice(0, 3) : outer[i].slice(3)), 0, 0),
        c = o.v(...(z ? outer[j].slice(0, 3) : outer[j].slice(3)), 1, 0)
      s > 0 ? o.f(a, c, inner[j], inner[i]) : o.f(c, a, inner[i], inner[j])
    }
    o.done()
  }
}
function tube(points, radius, region, { finish = 'goods', sides = 7, tint = 1, frame, rough = 0 } = {}) {
  const o = part(finish, region, { tint, frame })
  const r = typeof radius === 'function' ? radius : () => radius
  let u = V(0, 0, 1)
  const rings = []
  points.forEach((p, i) => {
    const t = V(0, 0, 0)
      .subVectors(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)])
      .normalize()
    if (Math.abs(t.dot(u)) > 0.95) u = V(1, 0, 0)
    const b = t.clone().cross(u).normalize()
    u = b.clone().cross(t).normalize()
    const ring = []
    for (let k = 0; k <= sides; k++) {
      const a = (2 * Math.PI * k) / sides,
        s = r(i / (points.length - 1), a) * (1 + rough * (random() - 0.5))
      const q = p
        .clone()
        .addScaledVector(u, Math.cos(a) * s)
        .addScaledVector(b, Math.sin(a) * s)
      ring.push(o.v(q.x, q.y, q.z, k / sides, i / 4))
    }
    rings.push(ring)
  })
  for (let i = 1; i < rings.length; i++)
    for (let k = 0; k < sides; k++)
      o.f(rings[i - 1][k], rings[i][k], rings[i][k + 1], rings[i - 1][k + 1])
  for (const [ring, flip] of [
    [rings[0], 0],
    [rings.at(-1), 1],
  ]) {
    const ids = ring.slice(0, sides)
    o.f(...(flip ? ids.reverse() : ids))
  }
  return o.done()
}
function lathe(frame, profile, region, sides = 18, finish = 'goods', tint = 1) {
  const o = part(finish, region, { frame, tint })
  const rows = profile.map(([r, y], j) =>
    Array.from({ length: sides + 1 }, (_, i) => {
      const a = (2 * Math.PI * i) / sides
      return o.v(r * Math.cos(a), y, r * Math.sin(a), (2 * i) / sides, j / profile.length)
    }),
  )
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < sides; i++) o.f(rows[j - 1][i], rows[j][i], rows[j][i + 1], rows[j - 1][i + 1])
  return o.done()
}
// One face per sheet. The cloth finish is drawn from both sides.
function emit(sim, region, uv, { finish = 'cloth', tint = 1 } = {}) {
  const { p, nx, ny, w, id, closed } = sim
  const n = p.map(() => V(0, 0, 0)),
    a = V(0, 0, 0),
    b = V(0, 0, 0)
  const each = (f) => {
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) f(id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j), i, j)
  }
  each((k, l, m, o) => {
    a.subVectors(p[m], p[k])
    b.subVectors(p[o], p[l])
    const c = a.clone().cross(b)
    for (const x of [k, l, m, o]) n[x].add(c)
  })
  n.forEach((v) => v.normalize())
  {
    const o = part(finish, region, { tint })
    const ids = []
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const k = id(closed && i === nx ? 0 : i, j)
        ids.push(o.v(...p[k], ...uv(i / nx, j / ny)))
      }
    const at = (i, j) => ids[j * (nx + 1) + i]
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]
        o.f(...q)
      }
    o.done()
  }
  return n
}

// The folding screen stands across the middle of the stall. Each photograph
// sees three of its cloths, with the same cloth on both faces.
const posts = [
  [-1.865, -1.85, 2.622],
  [-1.29, -2.5, 2.567],
  [-0.45, -2.32, 2.625],
  [0.2, -2.9, 2.527],
  [0.95, -2.45, 2.53],
]
const cloths = ['stairs', 'triangles', 'plaid', 'zigzag']
for (const [i, [x, z, h]] of posts.entries()) {
  const [a, b] = [posts[Math.max(0, i - 1)], posts[Math.min(4, i + 1)]]
  const t = V(b[0] - a[0], 0, b[1] - a[1]).normalize()
  for (const s of [-1, 1])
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
    const e = [0.03, length - 0.03].map((s) =>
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
    grid(o, 26, 30, (u, v) => {
      const a = s > 0 ? u : 1 - u,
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
    })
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
  x: -0.93,
  z: -1.12,
  height: 0.69,
  waist: 0.19,
  hem: 0.47,
  full: 1.14,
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
      c = V(-0.93, p.y, -1.12)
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
ruff(-0.93, stage + 0.695, -1.12, 0.19, 0.033, 'fur')
// Heim's fur, broad and dark against the pale return wall.
const fur = garment({
  x: 0.36,
  z: -1.32,
  height: 0.84,
  waist: 0.16,
  hem: 0.46,
  full: 1.02,
  region: 'fur',
  uv: twill(7, 3),
  solids: wall,
  body: { x: 0.34, y: 0.3, z: 0.25, drop: 0.31 },
  nx: 80,
  ny: 30,
})
ruff(0.36, stage + 0.85, -1.32, 0.15, 0.055, 'fur', 0.85)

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
hung([V(-1.88, 1.47, -1.02), V(-1.5, 1.45, -0.94)], 0.95, 1.06, 'felt', twill(9, 10))
hung([V(-1.62, 1.12, -0.8), V(-1.36, 1.05, -0.86)], 0.62, 0.72, 'silk', (u, v) => [u, v * 1.4], {
  every: 4,
})

// The easel at the left edge, a painted board with two dark cases on it.
const easel = pose(-1.5, stage, -0.27, -0.16, 0.42, 0.045)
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
const on = (m, ...p) => m.clone().multiply(pose(...p))
box(on(easel, 0.012, 0.29, 0.02, 0, 0, -0.07), 0.158, 0.125, 0.018, 'hide', 'hide', 0.005, 'gloss')
box(on(easel, 0.022, 0.09, 0.021, 0, 0, -0.1), 0.166, 0.15, 0.02, 'leather', 'leather', 0.005, 'gloss')
for (const [y, h] of [
  [0.29, 0.125],
  [0.09, 0.15],
])
  box(
    on(easel, 0.014, y + h * 0.42, 0.032, 0, 0, -0.08),
    0.024,
    0.016,
    0.004,
    'brass',
    'brass',
    0.001,
    'gloss',
  )

// The striped silk: gathered over the easel, it falls and slides away to the
// right across the floor, as in the photograph.
{
  const nx = 26,
    ny = 76,
    width = 0.36,
    length = 1.32
  const path = [
    V(-1.61, 0.93, -0.33),
    V(-1.55, 1.07, -0.29),
    V(-1.42, 0.99, -0.27),
    V(-1.3, 0.84, -0.27),
    V(-1.18, 0.7, -0.28),
    V(-1.05, 0.57, -0.29),
    V(-0.93, 0.5, -0.28),
    V(-0.78, 0.49, -0.25),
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
      [2, 62],
      [9, 64],
      [17, 63],
      [24, 62],
    ],
    solids: [
      ground,
      block(V(-1.5, stage + 0.27, -0.28), V(0.09, 0.29, 0.012), 0.42),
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
        -1.3 + 0.45 * u + 0.02 * Math.sin(v * 9),
        stage + 0.05 + 0.05 * Math.sin(u * 21 + v * 4) + 0.07 * Math.sin(u * 3),
        -0.07 - 0.17 * v + 0.015 * Math.sin(u * 30),
      ),
    rest: (a, b, w) =>
      Math.hypot(
        ((a % w) - (b % w)) * (0.74 / 44),
        (Math.floor(a / w) - Math.floor(b / w)) * (0.3 / 26),
      ),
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
crumple(-0.69, -0.12, 0.3, 0.17, 'meander', (u, v) => [u * 0.7, v * 0.5], 0.6)
crumple(-1.24, -0.075, 0.13, 0.1, 'crepe', twill(1, 1), 0.6, 2)

// Scent bottle, hexagonal pouch and purse.
lathe(
  pose(-1.525, stage, -0.12),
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
  const m = pose(-1.375, stage, -0.12, -0.3, 0.12, 0.02)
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
  const m = pose(-0.385, stage, -0.12, -0.2, 0.06, 0.02)
  box(m, 0.2, 0.142, 0.026, 'calf', 'purse', 0.005, 'gloss')
  tube([V(-0.094, 0.146, 0), V(0.094, 0.146, 0)], 0.0045, 'brass', { frame: m, finish: 'gloss' })
  lathe(
    on(m, 0, 0.146, 0),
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
  pose(-0.02, stage, -0.14, -0.35, 0.05, -0.02),
  0.158,
  0.098,
  0.017,
  'leather',
  'leather',
  0.005,
  'gloss',
)
box(pose(-0.135, stage, -0.1, 0, 0.5), 0.09, 0.02, 0.05, 'hide', 'hide', 0.006, 'gloss')

// Delaunay's album stands open on its own boards, tilted back.
{
  const w = 0.335,
    h = 0.49
  const m = pose(-0.445, stage + 0.012, -0.235, -0.17, 0.095, 0.028)
  for (const s of [-1, 1]) {
    // Each leaf bellies out from the gutter and lies back at the fore-edge.
    const curl = (u) => 0.016 * Math.sin(Math.PI * u ** 0.62) * (1 - 0.35 * u) + 0.03 * u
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
      on(m, (s * (w + 0.006)) / 2, -0.006, -0.002, 0, -s * 0.09),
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
  box(pose(0.02 + s * 0.028, stage, -0.52, -0.05, s * 1.05), 0.075, 0.2, 0.002, 'paper', 'paper', 0.0005)

// The handbag and the scarf thrown over it.
{
  const m = pose(0.255, stage, -0.31, -0.06, 0.16)
  box(m, 0.232, 0.19, 0.075, 'calf', 'handbag', 0.007, 'gloss')
  box(on(m, 0, 0.187, 0), 0.22, 0.018, 0.05, 'ink', 'ink', 0.005, 'gloss')
  const arch = Array.from({ length: 17 }, (_, i) =>
    V(-0.085 * Math.cos((Math.PI * i) / 16), 0.198 + 0.125 * Math.sin((Math.PI * i) / 16) ** 0.8, 0),
  )
  tube(arch, 0.0075, 'ink', { frame: m, finish: 'gloss', sides: 8 })
  const nx = 24,
    ny = 84,
    width = 0.44,
    length = 1.34
  const path = [
    V(0.11, 0.84, -0.4),
    V(0.2, 0.86, -0.36),
    V(0.33, 0.85, -0.33),
    V(0.43, 0.76, -0.3),
    V(0.46, 0.62, -0.25),
    V(0.47, 0.51, -0.18),
    V(0.4, 0.5, -0.11),
    V(0.25, 0.5, -0.09),
    V(0.15, 0.5, -0.09),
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
      block(V(0.255, stage + 0.1, -0.31), V(0.12, 0.105, 0.042), 0.16),
      ellipsoid(V(0.255, stage + 0.2, -0.31), V(0.09, 0.122, 0.03)),
      plane(V(0, 0, -1), 0.032),
      ...wall,
    ],
  })
  emit(sim, 'meander', (u, v) => [0.1 + u * 0.75, v * 2.4])
}
// Sample folder propped against the white return.
box(pose(0.61, stage, -0.12, -0.22, -0.42, -0.1), 0.115, 0.2, 0.008, 'paper', 'samples', 0.001)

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
      const r = 0.058 + wrinkle + 0.02 * under * (0.3 + sag)
      return [
        x0 + (x1 - x0) * u + 0.018 * Math.sin(a),
        3.565 - 0.032 * u + r * Math.sin(a),
        0.1 + r * 1.02 * Math.cos(a),
      ]
    },
    (u, v) => [u * 1.0 + 0.02 * Math.sin(v * 6.28), v],
  )
  o.done()
  tube([V(x0 - 0.03, 3.565, 0.1), V(x1 + 0.03, 3.533, 0.1)], 0.018, 'cream', { sides: 10 })
  for (const x of [x0 - 0.02, 0.742]) {
    box(pose(x, 3.5, 0.06), 0.02, 0.09, 0.16, 'ink')
    tube([V(x, 3.5, 0.09), V(x + 0.004, 3.05, 0.075), V(x, 2.52, 0.068)], 0.009, 'ink')
    tube([V(x, 2.52, 0.068), V(x, 1.5, 0.066)], 0.006, 'cord')
  }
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

// Occlusion. Rays march through a 2 cm grid of every surface above.
const cell = 0.022,
  low = V(-2.1, 0, -5.8),
  dims = [180, 180, 276]
const grid3 = new Uint8Array(dims[0] * dims[1] * dims[2])
const key = (p) => {
  const i = Math.floor((p.x - low.x) / cell),
    j = Math.floor((p.y - low.y) / cell),
    k = Math.floor((p.z - low.z) / cell)
  return i < 0 || j < 0 || k < 0 || i >= dims[0] || j >= dims[1] || k >= dims[2]
    ? -1
    : i + dims[0] * (j + dims[1] * k)
}
const q = V(0, 0, 0)
for (const g of parts)
  for (let i = 0; i < g.index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => g.p[g.index[i + k]])
    const n = Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / cell) + 1
    for (let s = 0; s <= n; s++)
      for (let t = 0; t <= n - s; t++) {
        q.copy(a)
          .multiplyScalar(1 - (s + t) / n)
          .addScaledVector(b, s / n)
          .addScaledVector(c, t / n)
        const k = key(q)
        if (k >= 0) grid3[k] = 1
      }
  }
const rays = Array.from({ length: 40 }, (_, i) => {
  const a = i * 2.39996,
    r = Math.sqrt((i + 0.5) / 40)
  return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]
})
function open(p, n) {
  const u = (Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).cross(n).normalize(),
    w = n.clone().cross(u)
  let sum = 0
  for (const [a, b, c] of rays) {
    let t = cell * 1.9,
      clear = 1
    for (; t < 0.85; t += cell * 0.8) {
      q.copy(p)
        .addScaledVector(u, a * t)
        .addScaledVector(w, b * t)
        .addScaledVector(n, c * t)
      if (q.y < stage && p.y >= stage && q.z < -0.03 && q.x < 0.69) {
        clear = Math.min(1, t / 0.5)
        break
      }
      const k = key(q)
      if (k >= 0 && grid3[k]) {
        clear = Math.min(1, t / 0.75) ** 1.3
        break
      }
    }
    sum += clear
  }
  return sum / rays.length
}

const packs = {}
for (const finish of ['cloth', 'goods', 'gloss']) {
  const list = parts.filter((g) => g.finish === finish)
  const count = list.reduce((n, g) => n + g.p.length, 0),
    tris = list.reduce((n, g) => n + g.index.length, 0)
  if (count > 65535) throw Error(finish + ' has ' + count + ' vertices')
  const position = new Int16Array(count * 4),
    normal = new Int8Array(count * 4),
    uv = new Uint16Array(count * 2),
    index = new Uint16Array(tris)
  let v = 0,
    f = 0
  for (const g of list) {
    const n = g.p.map(() => V(0, 0, 0)),
      a = V(0, 0, 0),
      b = V(0, 0, 0)
    for (let i = 0; i < g.index.length; i += 3) {
      const [r, s, t] = [0, 1, 2].map((k) => g.index[i + k])
      a.subVectors(g.p[s], g.p[r])
      b.subVectors(g.p[t], g.p[r])
      a.cross(b)
      for (const k of [r, s, t]) n[k].add(a)
    }
    // Close the seam where a ring or tube meets itself.
    const seam = new Map()
    g.p.forEach((p, i) => {
      const k = p
        .toArray()
        .map((x) => Math.round(x * 2e4))
        .join()
      if (!seam.has(k)) seam.set(k, n[i].clone())
      else seam.get(k).add(n[i])
    })
    g.p.forEach((p, i) => {
      const m = seam
        .get(
          p
            .toArray()
            .map((x) => Math.round(x * 2e4))
            .join(),
        )
        .clone()
        .normalize()
      const k = v + i
      position.set(
        [p.x, p.y, p.z].map((x) => Math.round((x / 6) * 32767)),
        k * 4,
      )
      normal.set(
        [m.x, m.y, m.z].map((x) => Math.round(x * 127)),
        k * 4,
      )
      const light = Math.min(1, (0.16 + 0.98 * open(p, m)) * g.tint * 0.84)
      normal[k * 4 + 3] = Math.round(light * 127)
      uv.set([Math.round(g.uv[2 * i] * 65535), Math.round((1 - g.uv[2 * i + 1]) * 65535)], k * 2)
    })
    for (const i of g.index) index[f++] = v + i
    v += g.p.length
  }
  packs[finish] = { count, tris, position, normal, uv, index }
}
const header = new Uint32Array(7)
header[0] = 0x31544c53
Object.values(packs).forEach((p, i) => {
  header[1 + 2 * i] = p.count
  header[2 + 2 * i] = p.tris
})
const chunks = [Buffer.from(header.buffer)]
for (const p of Object.values(packs)) {
  for (const a of [p.position, p.normal, p.uv, p.index]) chunks.push(Buffer.from(a.buffer))
  if (p.index.byteLength % 4) chunks.push(Buffer.alloc(2))
}
const { gzipSync } = await import('node:zlib')
const raw = Buffer.concat(chunks)
writeFileSync(new URL('../../src/simultane.bin', import.meta.url), gzipSync(raw, { level: 9 }))
console.log(
  Object.entries(packs)
    .map(([k, p]) => `${k} ${p.count} vertices ${p.tris / 3} triangles`)
    .join(', '),
  raw.length,
  'bytes',
)
