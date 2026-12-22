// The two shop windows of the Pavillon du Gant. Bakes src/gantDisplay.bin,
// with the two carved panels above them.
// Every place is read in the straightened plate (gant_tone.py): at(x, y, z) is
// the point at depth z that the camera of A47967S sees at x, y in that picture.
// Metres in the frame of each window case: x right, y up, z out to the avenue.
// How far back each object stands is inferred, and so is every side away from
// the camera. Usage: node tools/storefront/gant.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { createRequire } from 'node:module'
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js'
import { ShapeUtils, Vector2 } from 'three'
import { V, drape, ellipsoid, floor } from './cloth.mjs'
import { blend, capsule, egg, mesh } from './figure.mjs'
import { animals, loops, merged, outline } from '../gant/animals.mjs'

// The plate that carries the animals, from the middle of the name.
const gantPanel = { half: 2.0325, low: -0.182, high: 2.014 }
const { PNG } = createRequire(import.meta.url)('pngjs')
const here = (name) => new URL('./' + name, import.meta.url)
const frames = JSON.parse(readFileSync(here('gant.json')))
const PLANE = -0.2,
  FLOOR = 0.85,
  // Loose things lie between the glass and the back curtain.
  room = { left: -2.02, right: 1.8, back: -0.72, front: 0.085 }
const linear = (v) => (v / 255) ** 2.2
const noise = (x, y, s = 0) =>
  Math.sin(x * 12.7 + 3.1 * Math.sin(y * 7.3 + s) + s) * 0.5 +
  Math.sin(y * 15.1 + 2.3 * Math.sin(x * 9.7 - s) + 2 * s) * 0.32 +
  Math.sin((x + y) * 27.3 + 1.9 * Math.sin((x - y) * 21 + s)) * 0.18

function display(side) {
  const plate = PNG.sync.read(readFileSync(here(`gant-${side}.png`)))
  const eye = V(...frames[side].eye)
  // Paving, plaster and glass all carry the plate's violet cast. The plaster
  // under each window is neutral, so it sets the white.
  const white = side === 'south' ? [163, 154, 160] : [152, 145, 152]
  const raw = (x, y, k) => {
    const i = Math.max(0, Math.min(919, Math.round((x + 2.3) * 200))),
      j = Math.max(0, Math.min(255, Math.round((2 - y) * 200)))
    return linear(plate.data[(j * 920 + i) * 4 + k]) / linear(white[k])
  }
  // Glare on the glass washed the colours out. Their hue is kept and deepened.
  const pixel = (x, y, k) => {
    const c = [raw(x, y, 0), raw(x, y, 1), raw(x, y, 2)],
      m = (c[0] + c[1] + c[2]) / 3 + 1e-4
    return m * Math.max(0.55, Math.min(1.6, (c[k] / m) ** 2.1))
  }
  // Where the camera's line to a point crosses the picture.
  const seen = (p) => {
    const t = (PLANE - eye.z) / (p.z - eye.z)
    return [eye.x + (p.x - eye.x) * t, eye.y + (p.y - eye.y) * t]
  }
  const at = (x, y, z = PLANE) => {
    const t = (z - eye.z) / (PLANE - eye.z)
    return V(eye.x + (x - eye.x) * t, eye.y + (y - eye.y) * t, z)
  }
  const grey = (x, y, r = 0.02) => {
    let s = 0
    for (const a of [-1, 0, 1])
      for (const b of [-1, 0, 1]) s += [0, 1, 2].reduce((n, k) => n + pixel(x + a * r, y + b * r, k), 0)
    return Math.cbrt(s / 27)
  }

  // A part has points, triangles and a plain colour for what no camera saw.
  const parts = []
  const add = (p, index, hue, { spread = 1.9, both = false } = {}) =>
    parts.push({ p, index, hue, spread, both })
  function grid(nx, ny, place, hue, opts) {
    const p = [],
      index = []
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) p.push(place(i / nx, j / ny))
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i,
          b = a + nx + 1
        index.push(a, b, b + 1, a, b + 1, a + 1)
      }
    add(p, index, hue, opts)
  }
  function solid(shape, points, margin, cell, hue, opts) {
    const low = V(9, 9, 9),
      high = V(-9, -9, -9)
    for (const q of points) {
      low.min(q)
      high.max(q)
    }
    const g = mesh(shape, low.subScalar(margin), high.addScalar(margin), cell)
    add(g.p, g.index, hue, opts)
  }
  const cloth = (sim, hue, opts) => {
    const index = []
    for (let j = 0; j < sim.ny; j++)
      for (let i = 0; i < sim.nx; i++) {
        const [a, b, c, d] = [sim.id(i, j), sim.id(i, j + 1), sim.id(i + 1, j + 1), sim.id(i + 1, j)]
        index.push(a, b, c, a, c, d)
      }
    add(sim.p, index, hue, { both: true, ...opts })
  }
  // A hand in a glove. `to` points along the fingers, `palm` out of the palm.
  function glove(wrist, to, palm, { size = 1, fan = 0.06, curl = 0.3, hue, cuff = 0.05, empty }) {
    const d = to.clone().normalize(),
      s = palm.clone().cross(d).normalize(),
      n = d.clone().cross(s)
    const f = (a, b, c = 0) =>
      wrist
        .clone()
        .addScaledVector(d, a * size)
        .addScaledVector(s, b * size)
        .addScaledVector(n, c * size)
    const finger = (b, l, r) => {
      if (empty) r *= 1.28
      const dir = (b / 0.012) * fan * 0.35
      const root = [0.09, b, 0],
        mid = [0.09 + l * 0.5, b + dir * l * 0.5, l * curl * 0.15],
        tip = [0.09 + l * 0.96, b + dir * l, l * curl * 0.7]
      return [
        capsule(f(...root), f(...mid), r * size, r * 0.92 * size),
        capsule(f(...mid), f(...tip), r * 0.92 * size, r * 0.68 * size),
      ]
    }
    const parts = [
      capsule(f(-cuff, 0), f(0.01, 0), (empty ? 0.043 : 0.03) * size, (empty ? 0.031 : 0.0255) * size),
      capsule(f(0.02, -0.014), f(0.082, -0.022), 0.017 * size, 0.0145 * size),
      capsule(f(0.02, 0.014), f(0.082, 0.02), 0.018 * size, 0.0145 * size),
      capsule(f(0.03, 0), f(0.085, 0), 0.018 * size, 0.0145 * size),
      ...finger(-0.0315, 0.062, 0.0083),
      ...finger(-0.0105, 0.08, 0.0092),
      ...finger(0.0105, 0.086, 0.0095),
      ...finger(0.0315, 0.076, 0.0092),
      capsule(f(0.02, 0.026, 0.006), f(0.066, 0.056, 0.016), 0.0135 * size, 0.0108 * size),
      capsule(f(0.066, 0.056, 0.016), f(0.102, 0.066, 0.02), 0.0108 * size, 0.0078 * size),
    ]
    const full = blend(0.009 * size, ...parts),
      q = V(0, 0, 0)
    // With no hand in it a glove lies flat, and its cuff is cut off straight.
    const limp = (p) => {
      const h = q.subVectors(p, wrist).dot(n)
      const along = q.dot(d)
      return Math.max(full(q.copy(p).addScaledVector(n, h * 1.2)) * 0.6, -cuff * size * 0.98 - along)
    }
    solid(
      empty ? limp : full,
      [f(-cuff, 0), f(0.18, 0.05), f(0.18, -0.05), f(0.1, 0.08, 0.03)],
      0.045 * size,
      (empty ? 0.0048 : 0.0062) * size,
      hue,
    )
  }
  // Head of a wax figure, after the ones Siégel made. `turn` is the yaw.
  function head(c, turn, nod, hue, k = 1.62) {
    const place = (x, y, z) => {
      const q = V(x * k, y * k, z * k)
      q.applyAxisAngle(V(1, 0, 0), nod).applyAxisAngle(V(0, 1, 0), turn)
      return q
    }
    const inv = (p) =>
      p
        .clone()
        .sub(c)
        .applyAxisAngle(V(0, 1, 0), -turn)
        .applyAxisAngle(V(1, 0, 0), -nod)
    const P = (x, y, z) => V(x * k, y * k, z * k)
    const eyes = [-1, 1].map((s) => egg(P(s * 0.0155, 0.004, 0.0425), P(0.0092, 0.0058, 0.0075)))
    const face = blend(
      0.014 * k,
      egg(P(0, 0.01, -0.004), P(0.041, 0.052, 0.048)),
      egg(P(0, -0.022, 0.012), P(0.029, 0.034, 0.033)),
      egg(P(0, -0.046, 0.024), P(0.012, 0.011, 0.012)),
      capsule(P(0, 0.008, 0.041), P(0, -0.009, 0.0525), 0.0032 * k, 0.0052 * k),
      capsule(P(-0.007, -0.0245, 0.0425), P(0.007, -0.0245, 0.0425), 0.0038 * k),
    )
    const shape = (p) => {
      const q = inv(p)
      return Math.max(face(q), -Math.min(...eyes.map((e) => e(q))) - 0.0026 * k)
    }
    solid(shape, [c.clone()], 0.078 * k, 0.0075, hue)
    // Painted brows, lashes and mouth, and a bob under the cap.
    const line = (pts, r, paint) =>
      solid(
        blend(
          0.002,
          ...pts
            .slice(1)
            .map((q, i) => capsule(place(...pts[i]).add(c), place(...q).add(c), r * k, r * k * 0.7)),
        ),
        pts.map((q) => place(...q).add(c)),
        0.006,
        0.0022,
        paint,
        { spread: 1.1 },
      )
    for (const s of [-1, 1]) {
      line(
        [
          [s * 0.0075, 0.0045, 0.0438],
          [s * 0.0155, 0.0078, 0.0428],
          [s * 0.0235, 0.0045, 0.0375],
        ],
        0.0012,
        0x2a2020,
      )
      line(
        [
          [s * 0.0075, 0.0145, 0.0445],
          [s * 0.016, 0.0175, 0.0418],
          [s * 0.026, 0.0145, 0.0345],
        ],
        0.0009,
        0x4a3426,
      )
    }
    line(
      [
        [-0.0065, -0.0241, 0.0455],
        [0, -0.0247, 0.0474],
        [0.0065, -0.0241, 0.0455],
      ],
      0.0022,
      0x8e3a34,
    )
    const bob = blend(
      0.012 * k,
      egg(P(0, 0.014, -0.012), P(0.046, 0.052, 0.047)),
      egg(P(-0.036, -0.012, -0.002), P(0.012, 0.03, 0.025)),
      egg(P(0.036, -0.012, -0.002), P(0.012, 0.03, 0.025)),
    )
    solid(
      (p) => {
        const q = inv(p)
        return (
          Math.max(bob(q), Math.min(q.z - 0.014 * k, 0.02 * k - q.y)) +
          0.0012 * Math.sin(q.y * 330 + q.x * 60)
        )
      },
      [c.clone()],
      0.075 * k,
      0.0075,
      0x33251d,
    )
    return { place: (...q) => place(...q).add(c), inv, k }
  }
  // A close cap with a shallow peak over the brow.
  function cap(h, hue, { tall = 0.047, peak = 0.02, wide = 0.0475 } = {}) {
    const { k } = h
    const P = (x, y, z) => V(x * k, y * k, z * k)
    const crown = blend(
      0.01 * k,
      egg(P(0, 0.022, -0.006), P(wide, tall, wide + 0.003)),
      egg(P(0, 0.028, 0.026), P(wide * 0.82, 0.0095, 0.026 + peak)),
    )
    const shape = (p) => {
      const q = h.inv(p)
      // It sits lower at the nape than over the eyes.
      return Math.max(crown(q), k * (0.016 + 0.35 * Math.min(0.03, q.z / k)) - q.y)
    }
    solid(shape, [h.place(0, 0.03, 0)], 0.085 * k, 0.0095, hue)
  }
  const limb = (r, ...pts) => pts.slice(1).map((p, i) => capsule(pts[i], p, r[i], r[i + 1]))
  // Neck, sloping shoulders, chest and waist of a half figure in one skin.
  function trunk(neck, sl, sr, foot, { chest = 0.1, waist = 0.082, deep = 0.72, more = [] } = {}) {
    const mid = sl.clone().add(sr).multiplyScalar(0.5),
      base = mid.clone().lerp(neck, 0.55)
    // Flatter from front to back than from side to side.
    const squash = (shape) => (p) => shape(V(p.x, p.y, mid.z + (p.z - mid.z) / deep)) * 0.86
    const flat = (q) => V(q.x, q.y, mid.z + (q.z - mid.z) / deep)
    const breast = mid.clone().lerp(foot, 0.3),
      hollow = mid.clone().lerp(foot, 0.72)
    return blend(
      0.035,
      capsule(neck.clone().setY(neck.y + 0.06), base, 0.043, 0.05),
      squash(
        blend(
          0.06,
          capsule(flat(base), flat(sl), 0.052, 0.046),
          capsule(flat(base), flat(sr), 0.052, 0.046),
          capsule(flat(mid), flat(breast), chest * 0.92, chest),
          capsule(flat(breast), flat(hollow), chest, waist),
          capsule(flat(hollow), flat(foot), waist, waist * 1.2),
        ),
      ),
      ...more,
    )
  }
  // Cloth over a body creases where it bends, a few millimetres deep. With an
  // axis it also falls in soft gathers from the shoulders down.
  const crease =
    (shape, amount, scale = 1, axis) =>
    (p) => {
      const wave = noise(p.x * 2.2 * scale + p.z, p.y * 1.1 * scale, 1.3)
      if (!axis) return shape(p) + amount * wave
      const fall = Math.max(0, Math.min(1, (axis.y - p.y) / 0.22)),
        turn = Math.atan2(p.z - axis.z, p.x - axis.x)
      return shape(p) + amount * wave + 0.003 * fall * Math.sin(turn * 11 + 2.4 * wave + 5 * p.y)
    }
  // A sheet between two edges, in folds that run along it.
  function band(top, foot, hue, { folds = 6, deep = 0.018, nx = 90, ny = 44, tone = 0.03, opts } = {}) {
    const along = (line, u) => {
      const s = u * (line.length - 1),
        i = Math.min(line.length - 2, Math.floor(s))
      return line[i].map((a, k) => a + (line[i + 1][k] - a) * (s - i))
    }
    grid(
      nx,
      ny,
      (u, v) => {
        const [a, b] = [along(top, u), along(foot, u)]
        const [x, y, z] = a.map((q, k) => q + (b[k] - q) * v)
        const f = Math.sin(v * folds * 6.28 + 1.4 * Math.sin(u * 4) + 0.8 * Math.sin(v * 9))
        return at(x, y, z + deep * f + tone * (grey(x, y) - 0.6) + deep * 0.3 * noise(u * 2, v * 4))
      },
      hue,
      { both: true, ...opts },
    )
  }
  // Something soft thrown down on the floor of the window.
  function heap(x, z, w, d, hue, { lift = 0.05, seed = 1, turn = 0 } = {}) {
    const c = Math.cos(turn),
      s = Math.sin(turn)
    const lumps = [0, 1, 2].map((i) =>
      ellipsoid(
        V(
          x + w * 0.27 * Math.sin(seed * 5 + i * 2.2),
          FLOOR,
          z + d * 0.22 * Math.cos(seed * 3 + i * 1.9),
        ),
        V(w * 0.17, 0.035 + lift * (0.75 + 0.35 * Math.sin(seed + i)), d * 0.24),
      ),
    )
    const nx = 44,
      ny = 26
    cloth(
      drape({
        nx,
        ny,
        steps: 170,
        bend: 0.05,
        at: (u, v) => {
          // Gathered as it falls, so that it lands in creases.
          const a = (u - 0.5) * w * 0.74,
            b = (v - 0.5) * d * 0.78
          return V(
            x + c * a - s * b,
            FLOOR + 0.03 + lift + 0.04 * noise(u * 1.4, v * 1.3, seed),
            Math.min(room.front - 0.01, z + s * a + c * b),
          )
        },
        rest: (i, j, n) =>
          Math.hypot(
            ((i % n) - (j % n)) * (w / nx),
            (Math.floor(i / n) - Math.floor(j / n)) * (d / ny),
          ) *
          (1 + 0.14 * noise((i % n) * 0.09, Math.floor(i / n) * 0.1, seed)),
        solids: [
          floor(FLOOR, 0.004),
          ...lumps,
          (p) => {
            p.z = Math.min(p.z, room.front)
          },
        ],
      }),
      hue,
    )
  }

  // The box itself: floor cloth, back curtain and lined ends.
  grid(
    100,
    24,
    (u, v) => {
      const x = room.left + (room.right - room.left) * u,
        z = room.back + (room.front - room.back) * v
      return V(x, FLOOR + 0.006 * noise(x * 1.7, z * 2.5) - 0.006, z)
    },
    0x9a9087,
  )
  const curtain = (a, b, n, hue) =>
    grid(
      n,
      12,
      (u, v) => {
        const p = a.clone().lerp(b, u),
          l = a.distanceTo(b) * u,
          f = 0.02 * Math.sin(l * 46 + 1.3 * Math.sin(l * 9)) + 0.008 * Math.sin(l * 101 + 2 * v)
        const out = b
          .clone()
          .sub(a)
          .cross(V(0, 1, 0))
          .normalize()
        return p.addScaledVector(out, -f).setY(1.97 - (1.97 - FLOOR) * v)
      },
      hue,
      { spread: 1.5 },
    )
  curtain(V(room.left, 0, room.front), V(room.left, 0, room.back), 60, 0x37353c)
  curtain(V(room.left, 0, room.back), V(room.right, 0, room.back), 260, 0x4b4a50)
  curtain(V(room.right, 0, room.back), V(room.right, 0, room.front), 60, 0x37353c)
  grid(
    8,
    4,
    (u, v) =>
      V(room.left + (room.right - room.left) * u, 1.96, room.front + (room.back - room.front) * v),
    0x4c4844,
  )

  const wax = 0xc9a892,
    kid = 0xd9d2c8,
    buff = 0xb9aea2
  if (side === 'south') {
    // A long pale skin drawn up to the top corner, and a second one behind it.
    band(
      [
        [-1.64, 1.88, -0.4],
        [-1.2, 1.7, -0.32],
        [-0.9, 1.56, -0.26],
        [-0.57, 1.42, -0.2],
      ],
      [
        [-1.5, 1.62, -0.36],
        [-1.3, 1.5, -0.3],
        [-0.95, 1.36, -0.24],
        [-0.57, 1.24, -0.18],
      ],
      buff,
      { folds: 5, deep: 0.014 },
    )
    band(
      [
        [-1.62, 1.9, -0.5],
        [-1.2, 1.82, -0.47],
        [-0.86, 1.79, -0.44],
        [-0.55, 1.62, -0.4],
      ],
      [
        [-1.62, 1.52, -0.5],
        [-1.3, 1.66, -0.47],
        [-0.9, 1.52, -0.44],
        [-0.55, 1.42, -0.4],
      ],
      0x8d8078,
      { folds: 3, deep: 0.012 },
    )
    band(
      [
        [-0.34, 1.76, -0.5],
        [0.14, 1.75, -0.46],
        [0.33, 1.6, -0.42],
      ],
      [
        [-0.34, 1.5, -0.5],
        [0, 1.52, -0.46],
        [0.3, 1.42, -0.42],
      ],
      0x77706e,
      { folds: 5, deep: 0.012, nx: 50 },
    )
    // First figure, leaning on one long glove and lifting the other.
    {
      const z = -0.2
      const [neck, sl, sr] = [at(-0.48, 1.47, z), at(-0.58, 1.385, z + 0.02), at(-0.36, 1.39, z - 0.04)]
      const waist = at(-0.47, 0.82, z - 0.05)
      const axis = neck.clone()
      const body = crease(
        trunk(neck, sl, sr, waist, {
          chest: 0.088,
          waist: 0.066,
          more: [
            capsule(sl, at(-0.545, 1.25, z + 0.05), 0.045, 0.048),
            capsule(sr, at(-0.32, 1.28, z), 0.046, 0.05),
          ],
        }),
        0.004,
        1.6,
        axis,
      )
      solid(body, [neck, sl, sr, waist.clone().setY(FLOOR)], 0.14, 0.0125, 0x8c8688)
      const elbow = at(-0.525, 1.05, z + 0.08),
        hand = at(-0.68, 1.185, z + 0.13)
      const arm = blend(0.02, ...limb([0.036, 0.029, 0.021], sl, elbow, hand))
      solid(arm, [sl, elbow, hand], 0.06, 0.009, kid)
      glove(hand, hand.clone().sub(elbow), V(0.4, 0.1, 1), { size: 0.62, hue: kid, fan: 0.05 })
      const e2 = at(-0.29, 1.19, z + 0.03),
        h2 = at(-0.46, 0.965, z + 0.12)
      const arm2 = blend(0.02, ...limb([0.037, 0.03, 0.021], sr, e2, h2))
      solid(arm2, [sr, e2, h2], 0.06, 0.009, kid)
      glove(h2, V(-0.8, -0.42, 0.42), V(0.1, -1, 0.1), { size: 0.85, hue: kid, fan: 0.06 })
      const h = head(at(-0.51, 1.61, z), -0.75, 0.28, wax)
      cap(h, 0xb5aca6, { tall: 0.05, peak: 0.001 })
    }
    // The second rests one gloved hand and holds the other under the chin.
    {
      const z = -0.27
      const [neck, sl, sr] = [at(-0.15, 1.55, z), at(-0.19, 1.45, z + 0.03), at(0.03, 1.42, z - 0.04)]
      const foot = at(-0.09, 0.82, z)
      const axis = neck.clone()
      const body = crease(
        trunk(neck, sl, sr, foot, {
          chest: 0.112,
          waist: 0.092,
          more: [
            capsule(sl, at(-0.2, 1.3, z + 0.07), 0.046, 0.05),
            capsule(sr, at(0.04, 1.27, z + 0.02), 0.047, 0.052),
          ],
        }),
        0.007,
        1.6,
        axis,
      )
      solid(body, [neck, sl, sr, foot], 0.17, 0.0125, 0x9a9496)
      const e1 = at(-0.21, 1.17, z + 0.1),
        h1 = at(-0.33, 0.965, z + 0.17)
      solid(blend(0.02, ...limb([0.037, 0.03, 0.021], sl, e1, h1)), [sl, e1, h1], 0.06, 0.009, kid)
      glove(h1, V(-0.6, -0.5, 0.5), V(0.1, -1, 0), { size: 0.85, hue: kid, fan: 0.07 })
      const e2 = at(0.05, 1.15, z + 0.08),
        h2 = at(-0.1, 0.955, z + 0.16)
      solid(blend(0.02, ...limb([0.039, 0.031, 0.022], sr, e2, h2)), [sr, e2, h2], 0.06, 0.009, kid)
      glove(h2, V(-0.9, -0.3, 0.3), V(0, -1, 0.2), { size: 0.95, hue: kid, fan: 0.07 })
      glove(at(-0.09, 1.46, z + 0.11), V(-0.08, 1, -0.05), V(-1, 0, -0.2), {
        size: 0.8,
        hue: 0xe6e0d6,
        fan: 0.08,
        curl: 0.5,
      })
      const h = head(at(-0.2, 1.68, z + 0.02), -0.55, 0.2, wax)
      cap(h, 0x57525a, { tall: 0.05, peak: 0.014 })
    }
    // The third wears a dark coat over a pale front.
    {
      const z = -0.36
      const [neck, sl, sr] = [at(0.37, 1.56, z), at(0.3, 1.45, z + 0.02), at(0.51, 1.43, z - 0.04)]
      const foot = at(0.42, 0.82, z)
      const axis = neck.clone()
      const coat = crease(trunk(neck, sl, sr, foot, { chest: 0.13, waist: 0.135 }), 0.007, 1.6, axis)
      solid(coat, [neck, sl, sr, foot], 0.2, 0.014, 0x34333f)
      const front = (p) => {
        const d = coat(p) - 0.007,
          v = (1.62 - p.y) / 0.34
        return Math.max(d, Math.abs(p.x - neck.x + 0.03 * v - 0.02) - 0.078 * (1 - v), 1.28 - p.y)
      }
      solid(front, [neck, at(0.33, 1.32, z + 0.1)], 0.12, 0.01, kid)
      solid(capsule(at(0.37, 1.66, z), neck.clone().setY(1.46), 0.046, 0.055), [neck], 0.17, 0.011, wax)
      const h = head(at(0.38, 1.7, z + 0.01), 0.25, 0.08, wax)
      cap(h, 0x77727a, { tall: 0.05, peak: 0.01 })
    }
    // A wire across the back with gloves and a dark dress on it.
    {
      const z = -0.42
      const [a, b] = [at(0.46, 1.655, z), at(1.1, 1.665, z)]
      solid(capsule(a, b, 0.004), [a, b], 0.012, 0.006, 0x24222a)
      const skirt = crease((p) => {
        const t = Math.max(0, Math.min(1, (1.64 - p.y) / 0.52))
        const c = at(0.87, 1.4, z)
        const a = Math.atan2(p.z - c.z, p.x - c.x)
        const r = (0.045 + 0.075 * t) * (1 + 0.16 * t * Math.sin(9 * a))
        return Math.max((Math.hypot(p.x - c.x, (p.z - c.z) * 1.5) - r) * 0.7, p.y - 1.65, 1.12 - p.y)
      }, 0.003)
      solid(skirt, [at(0.87, 1.65, z), at(0.87, 1.12, z)], 0.14, 0.011, 0x343a4e)
      const hang = V(-0.12, -1, 0.05)
      for (const [x, y, hue, s] of [
        [0.77, 1.52, 0xc9c5c4, 0.85],
        [0.8, 1.63, 0x2b2932, 0.9],
        [0.9, 1.53, 0xb99a77, 0.7],
        [0.96, 1.42, 0xd6d3d2, 0.85],
      ])
        glove(at(x, y, z + 0.09), hang, V(0.5, 0, 1), {
          size: s,
          hue,
          fan: 0.07,
          cuff: 0.12,
          empty: true,
        })
    }
    // Fourth figure at the end, half hidden from the avenue.
    {
      const z = -0.3
      const c = at(1.07, 1.3, z)
      const axis = at(1.02, 1.5, z)
      const body = crease(
        trunk(at(1.02, 1.5, z), at(0.97, 1.43, z + 0.03), at(1.17, 1.41, z - 0.03), at(1.06, 0.82, z), {
          chest: 0.115,
          waist: 0.115,
        }),
        0.006,
        1.6,
        axis,
      )
      solid(body, [at(1.01, 1.55, z), at(1.06, 0.82, z)], 0.2, 0.014, 0x4b3d3b)
      const h = head(at(1.01, 1.61, z), 0.2, 0.05, wax, 1.6)
      cap(h, 0x4c4a55, { tall: 0.049, peak: 0.012 })
    }
    // Pale leather turned over at the corner, below the dress.
    band(
      [
        [0.56, 1.4, -0.3],
        [0.69, 1.35, -0.28],
        [0.7, 1.24, -0.24],
        [0.83, 1.2, -0.2],
      ],
      [
        [0.6, 1.22, -0.3],
        [0.68, 1.18, -0.27],
        [0.75, 1.15, -0.22],
        [0.83, 1.11, -0.18],
      ],
      0x9c9797,
      { folds: 1, deep: 0.008, nx: 24, ny: 14 },
    )
    // One glove stands on a form, others lie beside it.
    glove(at(0.13, 1.05, -0.12), V(0.12, 1, 0), V(-0.3, 0, 1), {
      size: 1.05,
      hue: 0xa8a4a8,
      fan: 0.05,
      cuff: 0.14,
      empty: true,
    })
    glove(at(0.42, 0.995, -0.05), V(-1, 0.02, 0.05), V(0, 1, 0.2), {
      size: 1.15,
      hue: kid,
      cuff: 0.16,
      empty: true,
    })
    // Dark skins in a pile with pale kid thrown over.
    heap(0.62, -0.2, 0.85, 0.42, 0x5f585b, { seed: 11, lift: 0.17 })
    heap(0.8, -0.18, 0.8, 0.4, 0x7a7275, { seed: 12, lift: 0.22, turn: 0.15 })
    heap(0.75, -0.14, 0.7, 0.32, 0x4d474b, { seed: 14, lift: 0.26, turn: -0.12 })
    heap(-1.0, -0.05, 0.95, 0.36, 0xb9b2b2, { seed: 2, lift: 0.05 })
    heap(-0.35, -0.02, 0.9, 0.3, 0xaaa3a3, { seed: 3, lift: 0.03, turn: 0.1 })
    heap(0.3, -0.01, 0.85, 0.32, 0xb0aab8, { seed: 5, lift: 0.07, turn: -0.08 })
    heap(0.85, 0, 0.6, 0.32, 0xdcd6d6, { seed: 7, lift: 0.14, turn: 0.2 })
    heap(1.25, -0.01, 0.65, 0.34, 0xd2ccd0, { seed: 9, lift: 0.12, turn: -0.2 })
    heap(-1.6, -0.2, 0.5, 0.4, 0x9a9294, { seed: 4, lift: 0.03 })
  } else {
    // One great pale skin hangs from a rail and spreads over the floor. It is
    // stiff and was packed folded, so it buckles as well as hangs.
    {
      const nx = 96,
        ny = 78
      const rail = [
        at(-1.24, 1.76, -0.24),
        at(-0.95, 1.79, -0.24),
        at(-0.5, 1.71, -0.22),
        at(0.02, 1.67, -0.21),
        at(0.41, 1.68, -0.22),
      ]
      const top = (u) => {
        const t = u * 4,
          i = Math.min(3, Math.floor(t))
        const q = rail[i].clone().lerp(rail[i + 1], t - i)
        q.z += 0.022 * Math.sin(u * 31 + 2 * Math.sin(u * 9))
        return q
      }
      const buckle = (i, j) => 1 + 0.24 * noise(i * 0.019, j * 0.023, 2.2)
      const sim = drape({
        nx,
        ny,
        steps: 260,
        bend: 0.35,
        at: (u, v) => {
          const q = top(u)
          q.x += v * (0.05 - 0.13 * (1 - u))
          q.y -= v * 0.86
          q.z += 0.02 + 0.13 * v + 0.022 * noise(u * 2.6, v * 2.2, 4)
          return q
        },
        rest: (a, b, w) => {
          const [i, k] = [a % w, b % w],
            [j, l] = [Math.floor(a / w), Math.floor(b / w)]
          return (
            Math.hypot((i - k) * (1.98 / nx), (j - l) * (1.0 / ny)) * buckle((i + k) / 2, (j + l) / 2)
          )
        },
        pins: Array.from({ length: nx + 1 }, (_, i) => [i, 0]),
        solids: [
          floor(FLOOR, 0.004),
          ellipsoid(V(-0.75, 0.86, -0.12), V(0.2, 0.16, 0.12)),
          ellipsoid(V(0.1, 0.9, -0.12), V(0.16, 0.2, 0.12)),
          (p) => {
            p.z = Math.max(-0.3, Math.min(p.z, room.front))
          },
        ],
      })
      cloth(sim, kid)
    }
    const roll = (a, b, r, hue) =>
      solid(crease(capsule(a, b, r, r * 0.92), 0.008, 2.4), [a, b], r + 0.03, 0.0125, hue)
    roll(at(-0.56, 1.69, -0.25), at(0.36, 1.7, -0.25), 0.05, 0x9c9494)
    roll(at(0.03, 1.8, -0.3), at(0.36, 1.79, -0.3), 0.075, 0x9a949c)
    roll(at(-1.2, 1.81, -0.34), at(-0.56, 1.73, -0.3), 0.035, 0x8b8585)
    // A dark board leans at its left, and a white card below.
    band(
      [
        [-1.28, 1.8, -0.36],
        [-1.12, 1.8, -0.36],
      ],
      [
        [-1.44, 1.07, -0.2],
        [-1.12, 1.07, -0.2],
      ],
      0x24222a,
      { folds: 0, deep: 0.002, nx: 10, ny: 24, tone: 0 },
    )
    band(
      [
        [-1.6, 1.24, -0.4],
        [-1.42, 1.1, -0.36],
        [-1.3, 1.08, -0.3],
      ],
      [
        [-1.6, 0.86, -0.36],
        [-1.5, 0.86, -0.32],
        [-1.3, 0.86, -0.28],
      ],
      0x8d8587,
      { folds: 1, deep: 0.01, nx: 20, ny: 20 },
    )
    // Grey cloth falls beside it from the head of the window.
    band(
      [
        [0.4, 1.92, -0.34],
        [0.54, 1.92, -0.34],
      ],
      [
        [0.42, 0.88, -0.3],
        [0.58, 0.88, -0.3],
      ],
      0x7d777a,
      { folds: 0, deep: 0.004, nx: 16, ny: 40, tone: 0.03 },
    )
    band(
      [
        [0.52, 1.9, -0.32],
        [1.3, 1.9, -0.32],
      ],
      [
        [0.54, 1.5, -0.32],
        [1.3, 1.49, -0.32],
      ],
      0x201e29,
      { folds: 0, deep: 0.002, nx: 20, ny: 12, tone: 0 },
    )
    // A corner of white leather is turned forward over the dark coat.
    band(
      [
        [0.12, 1.36, -0.05],
        [0.35, 1.25, -0.07],
      ],
      [
        [0.24, 0.87, 0.04],
        [0.47, 0.87, 0],
      ],
      0xd6cfca,
      { folds: 0.4, deep: 0.01, nx: 24, ny: 32, tone: 0.02 },
    )
    // Two dressed busts side by side, the nearer one with a hand to the ear.
    {
      const z = -0.16,
        c = at(0.61, 1.02, z)
      const axis = at(0.62, 1.16, z)
      const body = crease(
        trunk(at(0.62, 1.16, z), at(0.49, 1.08, z + 0.03), at(0.75, 1.07, z - 0.03), at(0.62, 0.82, z), {
          chest: 0.13,
          waist: 0.13,
        }),
        0.009,
        1.8,
        axis,
      )
      solid(body, [at(0.45, 0.88, z), at(0.8, 1.2, z)], 0.14, 0.0125, 0x4f4a51)
      const h = head(at(0.63, 1.245, z + 0.02), -0.5, 0.3, 0x8f8079, 1.6)
      cap(h, 0x35313a, { tall: 0.049, peak: 0 })
      const elbow = at(0.47, 1.02, z + 0.12),
        wrist = at(0.545, 1.175, z + 0.13)
      solid(blend(0.02, ...limb([0.04, 0.03], elbow, wrist)), [elbow, wrist], 0.06, 0.009, 0x5a545a)
      glove(wrist, V(-0.3, 1, 0), V(0.3, 0, -1), { size: 0.7, hue: 0xe2dcd8, fan: 0.04, curl: 0.5 })
    }
    {
      const z = -0.26,
        c = at(0.9, 1.02, z)
      const axis = at(0.87, 1.2, z)
      const body = crease(
        trunk(at(0.87, 1.2, z), at(0.79, 1.12, z + 0.03), at(1, 1.1, z - 0.03), at(0.9, 0.82, z), {
          chest: 0.12,
          waist: 0.12,
        }),
        0.009,
        1.8,
        axis,
      )
      solid(body, [c], 0.24, 0.0125, 0x272638)
      const h = head(at(0.86, 1.28, z + 0.03), -0.35, 0.25, 0x877770, 1.7)
      cap(h, 0x8b8381, { tall: 0.052, peak: 0.02, wide: 0.051 })
      // A long pale glove is laid over the shoulder.
      glove(at(0.76, 1.14, z + 0.14), V(0.8, -0.5, 0.05), V(0, 0.2, 1), {
        size: 0.8,
        hue: 0xe2dcd6,
        fan: 0.04,
        cuff: 0.13,
        empty: true,
      })
    }
    // A glove stands upright on its form by the glass.
    solid(
      blend(
        0.01,
        capsule(at(1.05, 0.86, -0.1), at(1.05, 1.06, -0.1), 0.008),
        egg(at(1.05, 0.853, -0.1), V(0.055, 0.014, 0.055)),
      ),
      [at(1.05, 0.96, -0.1)],
      0.13,
      0.008,
      0x6b5136,
    )
    glove(at(1.05, 1.08, -0.08), V(0.04, 1, 0), V(-0.4, 0, 1), {
      size: 1.15,
      hue: kid,
      fan: -0.02,
      curl: 0.05,
      cuff: 0.16,
      empty: true,
    })
    glove(at(0.99, 0.905, 0), V(-1, 0.12, 0.1), V(0, 1, 0.3), {
      size: 0.95,
      hue: kid,
      fan: 0.06,
      cuff: 0.12,
      empty: true,
    })
    heap(-1.2, -0.02, 0.8, 0.34, 0xb1aaa6, { seed: 2, lift: 0.09 })
    heap(-0.55, 0.02, 0.9, 0.26, 0xa29b9b, { seed: 6, lift: 0.04, turn: -0.12 })
    heap(0.62, 0.0, 0.85, 0.3, 0xd8d3dc, { seed: 8, lift: 0.07, turn: 0.06 })
    heap(1.15, -0.03, 0.7, 0.36, 0x8f8a90, { seed: 3, lift: 0.04 })
    heap(0.05, 0.02, 0.6, 0.16, 0x8c8687, { seed: 5, lift: 0.03 })
  }
  return colour(parts, { seen, pixel, eye })
}

// Lay the plate over the display. A point takes the plate's colour where the
// camera saw it, and the usual colour of its own piece everywhere else.
function colour(parts, { seen, pixel, eye }) {
  const W = 920,
    H = 256,
    depth = new Float32Array(W * H).fill(-9)
  const cell = (p) => {
    const [x, y] = seen(p)
    return [(x + 2.3) * 200, (2 - y) * 200]
  }
  for (const part of parts) {
    part.at = part.p.map(cell)
    for (let i = 0; i < part.index.length; i += 3) {
      const t = [0, 1, 2].map((k) => part.index[i + k]),
        [a, b, c] = t.map((k) => part.at[k])
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
      if (Math.abs(area) < 1e-9) continue
      const span = (k, n) => [
        Math.max(0, Math.ceil(Math.min(a[k], b[k], c[k]))),
        Math.min(n - 1, Math.floor(Math.max(a[k], b[k], c[k]))),
      ]
      const [x0, x1] = span(0, W),
        [y0, y1] = span(1, H)
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / area,
            v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area
          if (u < 0 || v < 0 || u + v > 1) continue
          const z = part.p[t[0]].z * (1 - u - v) + part.p[t[1]].z * u + part.p[t[2]].z * v
          if (z > depth[y * W + x]) depth[y * W + x] = z
        }
    }
  }
  const total = { p: [], n: [], c: [], index: [] }
  for (const part of parts) {
    const n = part.p.map(() => V(0, 0, 0)),
      a = V(0, 0, 0),
      b = V(0, 0, 0)
    for (let i = 0; i < part.index.length; i += 3) {
      const [r, s, t] = [0, 1, 2].map((k) => part.index[i + k])
      a.subVectors(part.p[s], part.p[r])
      b.subVectors(part.p[t], part.p[r])
      a.cross(b)
      for (const k of [r, s, t]) n[k].add(a)
    }
    n.forEach((v) => v.normalize())
    const base = [16, 8, 0].map((s) => linear((part.hue >> s) & 255))
    const mean = (base[0] + base[1] + base[2]) / 3
    const facing = part.p.map((p, i) => a.subVectors(eye, p).normalize().dot(n[i]))
    const free = part.at.map(([x, y], i) => {
      // Keep off the edge of anything nearer, whose colour would bleed.
      let z = -9
      for (let v = -3; v <= 3; v++)
        for (let u = -3; u <= 3; u++) {
          const s = Math.round(x) + u,
            t = Math.round(y) + v
          if (s >= 0 && t >= 0 && s < W && t < H) z = Math.max(z, depth[t * W + s])
        }
      return x > 98 && x < W - 230 && z < part.p[i].z + 0.05
    })
    const start = total.p.length
    part.p.forEach((p, i) => {
      const f = part.both ? Math.abs(facing[i]) : facing[i]
      const w = free[i] ? Math.max(0, Math.min(1, (f - 0.12) / 0.3)) : 0
      const [x, y] = seen(p),
        rgb = [0, 1, 2].map((k) => pixel(x, y, k))
      const level = (rgb[0] + rgb[1] + rgb[2]) / 3
      // Stay near the piece's own colour, so that no neighbour is printed on it.
      const held = Math.max(mean / (part.spread * 1.35), Math.min(mean * part.spread, level)) / level
      const own = 0.86 + 0.14 * noise(p.x * 3, p.y * 3, p.z * 4)
      total.p.push(p)
      total.n.push(n[i])
      // The window lies in its own shade, which the scene adds again.
      total.c.push(rgb.map((v, k) => (v * held * w + base[k] * own * (1 - w)) ** 0.8 * 0.88 + 0.035))
    })
    for (const i of part.index) total.index.push(start + i)
  }
  return total
}

// Drop the points that neither shape nor colour needs.
await MeshoptSimplifier.ready
function thin({ p, n, c, index }, error) {
  const place = Float32Array.from(p.flatMap((v) => v.toArray())),
    look = Float32Array.from(p.flatMap((_, i) => [...n[i].toArray(), ...c[i].map(Math.sqrt)]))
  const [kept] = MeshoptSimplifier.simplifyWithAttributes(
    Uint32Array.from(index),
    place,
    3,
    look,
    6,
    [0.004, 0.004, 0.004, 0.02, 0.02, 0.02],
    null,
    0,
    error,
    ['ErrorAbsolute', 'LockBorder'],
  )
  const at = new Map(),
    out = { p: [], n: [], c: [], index: [] }
  for (const i of kept) {
    if (!at.has(i)) {
      at.set(i, out.p.length)
      out.p.push(p[i])
      out.n.push(n[i])
      out.c.push(c[i])
    }
    out.index.push(at.get(i))
  }
  return out
}

// The carved panels above the windows: flat floors with crisp edges, cut into
// a plain wall and a shade darker than it, as in the plate.
function panel(name) {
  const { half, low, high } = gantPanel
  const out = { p: [], n: [], c: [], index: [] }
  const shade = (t) => {
    const v = t ** 2.1
    return [v, v * (0.93 + 0.07 * t), v * (0.84 + 0.16 * t)]
  }
  const front = V(0, 0, 1)
  // `floor` gives the height and tone at a point.
  const flat = (rim, holes, floor, normal = front) => {
    const k = out.p.length,
      [a, ...b] = [rim, ...holes].map((ring) => ring.map(([x, y]) => new Vector2(x, y)))
    for (const { x, y } of [a, ...b].flat()) {
      const [z, tone] = floor(x, y)
      out.p.push(V(x, y, z))
      out.n.push(normal)
      out.c.push(shade(tone))
    }
    for (const t of ShapeUtils.triangulateShape(a, b)) out.index.push(...t.map((i) => k + i))
  }
  const wall = () => [0, 1]
  const pieces = animals[name].map((piece) => ({ ...piece, ring: outline(piece) }))
  const edges = merged(pieces.map((piece) => piece.ring))
  const rim = [
    [-half, low],
    [half, low],
    [half, high],
    [-half, high],
  ]
  // Lines that run the other way enclose wall left standing inside a piece.
  const lines = loops(edges).map((line) => line.map(([x, y]) => new Vector2(x, y)))
  const holes = lines.filter((line) => !ShapeUtils.isClockWise(line))
  flat(
    rim,
    holes.map((line) => line.map(({ x, y }) => [x, y])),
    wall,
  )
  for (const line of lines)
    if (ShapeUtils.isClockWise(line))
      flat(
        line.map(({ x, y }) => [x, y]),
        [],
        wall,
      )
  // A chisel goes in deep along one side of a figure and comes out shallow at
  // the other. In the plate each is dark on its upper left and fades from there.
  pieces.forEach(({ ring, deep, tone }, i) => {
    const across = ring.map(([x, y]) => 0.8 * y - 0.6 * x),
      [low, high] = [Math.min(...across), Math.max(...across)]
    const slope = (0.007 * deep) / (high - low)
    flat(
      ring,
      [],
      (x, y) => {
        const s = (0.8 * y - 0.6 * x - low) / (high - low)
        return [-0.01 * deep * (0.3 + 0.7 * s) - i * 0.00013, tone + 0.1 * (0.6 - s)]
      },
      V(-0.6 * slope, 0.8 * slope, 1).normalize(),
    )
  })
  const deep = -0.0275
  for (const [[ax, ay], [bx, by]] of edges) {
    const k = out.p.length,
      side = V(ay - by, bx - ax, 0).normalize()
    out.p.push(V(ax, ay, deep), V(bx, by, deep), V(bx, by, 0), V(ax, ay, 0))
    out.n.push(side, side, side, side)
    // The foot of a cut sees less of the sky than its lip.
    out.c.push(shade(0.74), shade(0.74), shade(0.96), shade(0.96))
    out.index.push(k, k + 2, k + 1, k, k + 3, k + 2)
  }
  return out
}

// Kept as whole numbers: positions in 8192nds of a metre.
const chunks = [Uint32Array.of(0x444e4147)]
for (const side of ['south', 'north', 'leap', 'ridge']) {
  const carved = side === 'leap' || side === 'ridge'
  const g = carved ? panel(side) : thin(display(side), 0.002),
    n = g.p.length
  const position = new Int16Array(n * 4),
    normal = new Int8Array(n * 4),
    paint = new Uint8Array(n * 4)
  g.p.forEach((p, i) => {
    position.set(
      p.toArray().map((v) => Math.round(v * 8192)),
      i * 4,
    )
    normal.set(
      g.n[i].toArray().map((v) => Math.round(v * 127)),
      i * 4,
    )
    paint.set(
      g.c[i].map((v) => Math.round(255 * Math.min(1, v))),
      i * 4,
    )
  })
  chunks.push(Uint32Array.of(n, g.index.length), position, normal, paint, Uint32Array.from(g.index))
  console.log(side, n, 'points', g.index.length / 3, 'triangles')
}
const raw = Buffer.concat(chunks.map((a) => Buffer.from(a.buffer)))
const packed = gzipSync(raw, { level: 9 })
writeFileSync(new URL('../../src/gantDisplay.bin', import.meta.url), packed)
console.log(packed.length, 'bytes')
