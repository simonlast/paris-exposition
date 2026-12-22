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
const mix = (a, b, t) =>
  [16, 8, 0].reduce((n, k) => {
    const [u, v] = [(a >> k) & 255, (b >> k) & 255]
    return n | (Math.round(u + (v - u) * Math.max(0, Math.min(1, t))) << k)
  }, 0)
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

  // A part has points, triangles and a colour for what no camera saw, plain or
  // given point by point.
  const parts = []
  const add = (
    p,
    index,
    hue,
    { spread = 1.9, both = false, error = 0.002, print = true, limits } = {},
  ) => parts.push({ p, index, hue, spread, both, print, limits: limits ?? [[index.length, error]] })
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
      (empty ? 0.0048 : 0.0056) * size,
      hue,
      { error: 0.001 },
    )
  }
  // Head of a wax figure: the long narrow face of 1925, built as in max.mjs.
  // `c` is the middle of the skull, `turn` the yaw. Only what shows is kept.
  function head(c, turn, nod, hue) {
    const E = (x, y, z, a, b, d) => egg(V(x, y, z), V(a, b, d)),
      C = (a, b, r, t) => capsule(V(...a), V(...b), r, t),
      mirrored = (f) => (p) => f(V(Math.abs(p.x), p.y, p.z))
    const place = (x, y, z) =>
      V(x * 0.93, y * 1.035, z + 0.07)
        .applyAxisAngle(V(1, 0, 0), nod)
        .applyAxisAngle(V(0, 1, 0), turn)
        .add(c)
    const inv = (p) => {
      const q = p
        .clone()
        .sub(c)
        .applyAxisAngle(V(0, 1, 0), -turn)
        .applyAxisAngle(V(1, 0, 0), -nod)
      return V(q.x / 0.93, q.y / 1.035, q.z - 0.07)
    }
    const skull = blend(
      0.022,
      E(0, 0.026, -0.076, 0.07, 0.092, 0.092),
      E(0, -0.012, -0.05, 0.062, 0.082, 0.066),
      E(0, -0.066, -0.034, 0.041, 0.042, 0.05),
      E(0, -0.088, -0.012, 0.0165, 0.014, 0.016),
      mirrored(E(0.033, -0.026, -0.02, 0.02, 0.018, 0.018)),
      mirrored(C([0.012, 0.02, 0.006], [0.043, 0.015, -0.013], 0.0075, 0.0065)),
    )
    const nose = blend(
      0.007,
      C([0, 0.013, 0.006], [0, -0.024, 0.024], 0.0048, 0.0058),
      E(0, -0.0272, 0.0225, 0.0066, 0.0062, 0.0082),
      mirrored(E(0.0088, -0.0285, 0.0095, 0.0052, 0.0052, 0.0062)),
    )
    const mouth = blend(
      0.0035,
      mirrored(C([0.002, -0.0482, 0.0118], [0.0165, -0.0512, 0.0035], 0.0036, 0.0018)),
      C([-0.007, -0.0562, 0.0098], [0.007, -0.0562, 0.0098], 0.0045),
    )
    const lids = mirrored(E(0.031, 0.0022, -0.0078, 0.0142, 0.0102, 0.0112)),
      sockets = mirrored(E(0.031, 0.003, 0.016, 0.0165, 0.0106, 0.0146))
    const base = blend(0.009, skull, nose)
    const flesh = (q) => {
      const hollow = Math.max(base(q), -sockets(q))
      return blend(
        0.007,
        () => hollow,
        () => lids(q),
        () => mouth(q),
      )(q)
    }
    // Rouge on the cheeks and a warm shade round the eyes, as wax was tinted.
    const bloom = (p) => {
      const q = inv(p),
        x = Math.abs(q.x)
      const cheek = Math.exp(-(((x - 0.041) / 0.017) ** 2) - ((q.y + 0.028) / 0.015) ** 2),
        lid = Math.exp(-(((x - 0.031) / 0.018) ** 2) - ((q.y - 0.007) / 0.009) ** 2)
      const front = Math.max(0, Math.min(1, (q.z + 0.05) / 0.03))
      return mix(mix(hue, 0xc97565, 0.62 * cheek * front), 0x9a6a58, 0.12 * lid * front)
    }
    solid((p) => flesh(inv(p)), [c.clone()], 0.135, 0.005, bloom, { print: false, error: 0.0005 })
    // The face is one finer sheet, so that eyes and lips are paint on the skin
    // and not pieces laid over it. It takes the place of the coarse front.
    const half = 0.047,
      chin = -0.09,
      brow = 0.036
    const front = parts.at(-1),
      hidden = front.p.map((p) => {
        const q = inv(p)
        return q.z > -0.03 && Math.abs(q.x) < half - 0.007 && q.y > chin + 0.007 && q.y < brow - 0.007
      })
    front.index = front.index.filter((_, i) => {
      const t = i - (i % 3)
      return ![0, 1, 2].every((k) => hidden[front.index[t + k]])
    })
    front.limits = [[front.index.length, 0.0005]]
    const skin = (x, y) => {
      let a = 0.05,
        b = -0.09
      for (let i = 0; i < 18; i++) {
        const m = (a + b) / 2
        if (flesh(V(x, y, m)) > 0) a = m
        else b = m
      }
      return b + 0.0008
    }
    // How much of a point lies inside, over a soft edge of a millimetre.
    const cover = (d, soft = 0.001) => Math.max(0, Math.min(1, 0.5 - d / soft))
    const stroke = (d, w, soft) => cover(Math.abs(d) - w, soft)
    const paint = (sx, y, p) => {
      const x = Math.abs(sx)
      let tone = bloom(p)
      // An almond a little higher at its outer corner, under a painted lid.
      const u = (x - 0.0165) / 0.029,
        inside = u > 0 && u < 1,
        bulge = inside ? Math.sin(Math.PI * u) : 0
      const upper = 0.0005 + 0.0018 * u + 0.0064 * bulge ** 0.8,
        lower = 0.0005 + 0.0018 * u - 0.0046 * bulge
      if (u > -0.1 && u < 1.2) {
        const rim = Math.min(1, Math.max(0, u + 0.05) * 6, Math.max(0, 1.18 - u) * 6)
        tone = mix(tone, 0x9a6d5b, 0.75 * rim * stroke(y - upper - 0.0042, 0.0004, 0.001))
        if (inside) {
          const eye = cover(Math.max(y - upper, lower - y))
          const iris = Math.hypot(x - 0.0312, y - 0.0016)
          const ball = mix(0xe6dcd0, 0xb7a79c, cover(Math.abs(y - upper) - 0.0012, 0.0016))
          const deep = mix(ball, 0x54483c, cover(iris - 0.0054))
          tone = mix(tone, mix(deep, 0x0f0c0c, cover(iris - 0.0025)), eye)
          tone = mix(tone, 0x7a5447, 0.6 * stroke(y - lower, 0.0003, 0.0008))
        }
        const lash = 0.0006 + 0.0007 * Math.max(0, Math.min(1, u))
        tone = mix(tone, 0x1b1313, rim * stroke(y - upper, lash, 0.0006))
      }
      // Brows were plucked to a thin arch.
      const w = (x - 0.011) / 0.041
      if (w > 0 && w < 1)
        tone = mix(
          tone,
          0x3b281e,
          0.9 *
            stroke(
              y - 0.0188 - 0.0052 * Math.sin(Math.PI * (0.22 + 0.68 * w)) + 0.0018 * w,
              0.0013 * (1.15 - 0.6 * w),
            ),
        )
      // A small mouth in deep red, with a bow.
      const k = x / 0.0185,
        part = -0.0522 - 0.0012 * k * k
      if (k < 1) {
        const bow = part + 0.0074 * (1 - k ** 1.7) * (1 - 0.32 * Math.exp(-((k / 0.16) ** 2))),
          full = part - 0.0078 * Math.sqrt(1 - Math.min(1, k / 0.9) ** 2)
        tone = mix(tone, y > part ? 0x932c2e : 0xaa4240, cover(Math.max(y - bow, full - y)))
        tone = mix(tone, 0x4a181a, 0.9 * stroke(y - part, 0.0004, 0.0007))
      }
      const nostril = Math.hypot((x - 0.0062) / 1.5, y + 0.0322)
      return mix(tone, 0x5a3228, 0.8 * cover(nostril - 0.0015, 0.001))
    }
    const nx = 144,
      ny = 192,
      spots = []
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++)
        spots.push([half * ((2 * i) / nx - 1), brow + ((chin - brow) * j) / ny])
    const sheet = new Map(),
      deep = spots.map(([x, y]) => skin(x, y))
    const at3 = spots.map(([x, y], i) => {
      const p = place(x, y, deep[i])
      sheet.set(p, paint(x, y, p))
      return p
    })
    // Paint needs small triangles, and plain cheek does not.
    const fine = [],
      plain = []
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i,
          b = a + nx + 1,
          [x, y] = spots[a]
        // It ends before the skin turns away under the jaw.
        if ([a, a + 1, b, b + 1].some((k) => deep[k] < -0.042)) continue
        const eyes = Math.abs(Math.abs(x) - 0.031) < 0.022 && y > -0.008 && y < 0.03,
          mouth = Math.abs(x) < 0.022 && y > -0.064 && y < -0.042
        ;(eyes || mouth ? fine : plain).push(a, b, b + 1, a, b + 1, a + 1)
      }
    add(at3, [...fine, ...plain], (p) => sheet.get(p), {
      print: false,
      limits: [
        [fine.length, 0.00022],
        [plain.length, 0.0007],
      ],
    })
    // Shingled hair shows at the cheeks and the nape.
    const hair = blend(
      0.012,
      mirrored(E(0.0575, 0.006, -0.062, 0.0145, 0.046, 0.036)),
      C([-0.034, -0.05, -0.142], [0.034, -0.05, -0.142], 0.022),
      E(0, -0.01, -0.12, 0.066, 0.058, 0.05),
    )
    solid(
      (p) => {
        const q = inv(p)
        return hair(q) + 0.0016 * Math.sin(q.y * 170 + 5 * Math.atan2(q.x, q.z + 0.07))
      },
      [c.clone()],
      0.14,
      0.0068,
      0x7d4628,
      { print: false, error: 0.0007 },
    )
    return { place, inv }
  }
  // A cloche of felt, pulled down to the brows, with a narrow brim and a ribbon.
  function cloche(h, hue, ribbon, { tall = 0.1, brim = 0.0065, flat = 0 } = {}) {
    const crown = egg(V(0, 0.04, -0.076), V(0.0845, tall, 0.106))
    // Lower at the nape than over the eyes.
    const edge = (q) => 0.024 + 0.24 * (q.z + 0.076) - 4.5 * q.x * q.x - q.y
    const top = (q) => (flat ? Math.max(crown(q), q.y - flat) : crown(q))
    const felt = (q) => {
      const e = edge(q)
      // The brim runs out over the last centimetre and a half.
      const out = Math.max(0, 1 + e / 0.022)
      const dent = 0.0015 * Math.sin(3 * Math.atan2(q.x, q.z + 0.076) + 1) * Math.max(0, q.y * 8)
      const a = top(q) - brim * Math.min(1, out) ** 2 + dent
      // Felt turns over at its edge.
      const h = Math.max(0, 1 - Math.abs(a - e) / 0.007)
      return (Math.max(a, e) + (h * h * 0.007) / 4) * 0.85
    }
    solid((p) => felt(h.inv(p)), [h.place(0, 0.03, -0.07)], 0.15, 0.0046, hue, {
      spread: 1.3,
      error: 0.0006,
    })
    solid(
      (p) => {
        const q = h.inv(p),
          e = -edge(q)
        const rise = (t) => {
          const k = Math.max(0, Math.min(1, t))
          return k * k * (3 - 2 * k)
        }
        // Outside its two edges the ribbon sinks into the felt.
        return Math.max(
          top(q) + 0.002 - 0.0055 * rise((e - 0.02) / 0.008) * rise((0.052 - e) / 0.008),
          0.012 - e,
        )
      },
      [h.place(0, 0.03, -0.07)],
      0.15,
      0.0046,
      ribbon,
      { spread: 1.25, error: 0.0006 },
    )
  }
  // A dressed body from its two outlines in the plate: rows of height, left and
  // right, on the picture plane. The cloth falls in folds that open downwards.
  function dressed(rows, z, hue, { deep = 0.74, folds = 0.05, phase = 0, opts } = {}) {
    const soft = (k, y) => {
      let i = 0
      while (i < rows.length - 2 && y < rows[i + 1][0]) i++
      const g = (n) => rows[Math.max(0, Math.min(rows.length - 1, n))]
      const [o, a, b, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
      const t = Math.max(0, Math.min(1, (a[0] - y) / (a[0] - b[0])))
      return (
        0.5 *
        (2 * a[k] +
          (b[k] - o[k]) * t +
          (2 * o[k] - 5 * a[k] + 4 * b[k] - d[k]) * t * t +
          (3 * a[k] - o[k] - 3 * b[k] + d[k]) * t ** 3)
      )
    }
    const high = rows[0][0],
      low = rows.at(-1)[0]
    // `turn` is measured from the front, towards the right.
    const skin = (y, turn, out = 0) => {
      const [l, r] = [at(soft(1, y), y, z), at(soft(2, y), y, z)]
      const c = l.clone().add(r).multiplyScalar(0.5),
        half = l.distanceTo(r) / 2
      const down = (high - y) / (high - low),
        gather =
          folds *
            Math.min(1, down * 2.2) *
            (0.6 * Math.sin(9 * turn + phase + 3 * down) +
              0.4 * Math.sin(17 * turn - 2 * phase - 5 * down)) +
          0.02 * noise(turn * 0.9 + phase, y * 3, phase)
      const reach = half * (1 + gather) + out
      return V(c.x + reach * Math.sin(turn), c.y, c.z + reach * deep * Math.cos(turn))
    }
    grid(84, 52, (u, v) => skin(high + (low - high) * v, Math.PI * (2 * u - 1)), hue, opts)
    return skin
  }
  // A coat open on a pale front, which narrows down to the button between two
  // turned lapels.
  function front(skin, top, drop, lean, cloth) {
    const open = (v) => 0.5 * (1 - v) + 0.02
    grid(16, 20, (u, v) => skin(top - drop * v, lean + open(v) * (2 * u - 1), 0.005), 0xe2d6c2)
    for (const t of [-1, 1])
      grid(
        8,
        20,
        (u, v) => {
          const wide = 0.3 * Math.sin(Math.PI * Math.min(1, 0.25 + 0.75 * (1 - v))) + 0.04
          const k = t < 0 ? 1 - u : u
          return skin(
            top + 0.005 - (drop + 0.01) * v,
            lean + t * (open(v) + wide * k),
            0.013 - 0.007 * k,
          )
        },
        cloth,
        { both: true, spread: 1.3 },
      )
  }
  // An arm in a sleeve that creases at the elbow, and a glove drawn up over it.
  function arm(shoulder, elbow, wrist, to, palm, cloth, leather, { size = 0.86, fan = 0.06 } = {}) {
    const full = elbow.clone().lerp(wrist, 0.28),
      cuff = elbow.clone().lerp(wrist, 0.42),
      run = wrist.clone().sub(elbow).normalize()
    const sleeve = blend(
      0.025,
      capsule(shoulder, elbow, 0.052, 0.036),
      capsule(elbow, full, 0.036, 0.041),
      capsule(full, wrist, 0.039, 0.022),
    )
    const near = (p) => Math.exp(-((p.distanceTo(elbow) / 0.075) ** 2))
    const beyond = (p, q) => p.clone().sub(q).dot(run)
    solid(
      (p) =>
        Math.max(
          // Slack cloth: long slanting folds, pinched at the elbow and the cuff.
          sleeve(p) -
            0.005 * near(p) -
            0.008 *
              (1 -
                Math.abs(Math.sin(p.y * 43 + p.x * 35 + 30 * p.z + 2.6 * noise(p.x * 2, p.y * 2)))) **
                1.5 -
            0.009 * near(p) * (1 - Math.abs(Math.sin(p.y * 88 - p.x * 60 + 45 * p.z))) ** 1.4,
          p.distanceTo(wrist) < p.distanceTo(shoulder) ? beyond(p, cuff) : -1,
        ),
      [shoulder, elbow, cuff],
      0.075,
      0.0066,
      cloth,
    )
    // Long kid gloves were worn pushed down into soft rings.
    solid(
      (p) => {
        const a = beyond(p, cuff) + 0.022
        return Math.max(
          sleeve(p) -
            0.006 -
            0.005 * Math.exp(-a / 0.03) +
            0.0026 * Math.sin(a * 300 + 55 * p.z + 3 * noise(p.x * 5, p.z * 5)) * Math.exp(-a / 0.12),
          -a,
          beyond(p, wrist) - 0.012,
        )
      },
      [cuff, wrist],
      0.075,
      0.0056,
      leather,
    )
    glove(wrist, to, palm, { size, hue: leather, fan, cuff: 0.02 })
  }
  // A neck from under the jaw to the pit of the throat, widening into the
  // shoulders. The two long muscles run from behind the ears to the pit.
  const throat = (from, to, hue, turn = 0) => {
    const down = to.clone().sub(from),
      l = down.length(),
      d = down.clone().normalize()
    const front = V(Math.sin(turn), 0, Math.cos(turn)),
      side = V(front.z, 0, -front.x)
    const f = (t, a, b) =>
      from
        .clone()
        .addScaledVector(d, t * l)
        .addScaledVector(side, a)
        .addScaledVector(front, b)
    const shape = blend(
      0.016,
      capsule(f(-0.2, 0, -0.006), f(0.75, 0, -0.004), 0.0425, 0.044),
      capsule(f(0.75, 0, -0.01), f(1.2, 0, -0.012), 0.044, 0.04),
      ...[-1, 1].flatMap((k) => [
        capsule(f(-0.1, k * 0.04, -0.018), f(1, k * 0.012, 0.038), 0.009, 0.0075),
      ]),
    )
    solid(shape, [from, f(1.2, 0, 0)], 0.12, 0.006, hue, { print: false, error: 0.0006 })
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
      // A soft curve through the points, with no corners at them.
      const g = (n) => line[Math.max(0, Math.min(line.length - 1, n))],
        t = s - i
      return line[i].map((a, k) => {
        const [o, b, d] = [g(i - 1)[k], g(i + 1)[k], g(i + 2)[k]]
        return (
          0.5 *
          (2 * a + (b - o) * t + (2 * o - 5 * a + 4 * b - d) * t * t + (3 * a - o - 3 * b + d) * t ** 3)
        )
      })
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
  // A dressed skin thrown down on the floor of the window. Supple leather lies
  // flat between a few narrow ridges, which run together where it was dropped.
  function heap(x, z, w, d, hue, { lift = 0.05, seed = 1, turn = 0 } = {}) {
    const c = Math.cos(turn),
      s = Math.sin(turn)
    const fold = (a, b, way, close, k) => {
      const run = a * Math.cos(way) + b * Math.sin(way),
        side = b * Math.cos(way) - a * Math.sin(way)
      const wave = Math.hypot(
        Math.sin(run * close + 1.3 * Math.sin(side * 2.3 + k) + 0.5 * Math.sin(side * 4.9 - 2 * k) + k),
        0.13,
      )
      // Ridges rise and die away along their length.
      return Math.max(0, 1 - wave) ** 1.35 * (0.55 + 0.45 * Math.sin(side * 3.7 + 2.3 * k))
    }
    grid(
      132,
      64,
      (u, v) => {
        const a = 2 * u - 1,
          b = 2 * v - 1
        const round = Math.atan2(b, a)
        // An uneven outline, like a hide.
        const edge = 0.86 + 0.09 * Math.sin(3 * round + seed) + 0.07 * Math.sin(7 * round - 2 * seed)
        // Squeeze the square sheet into it.
        const far = Math.max(Math.abs(a), Math.abs(b)),
          l = Math.hypot(a, b) || 1e-6
        const m = (far / l) * edge,
          px = a * m,
          py = b * m,
          out = far
        const body = 1 - out ** 2.6
        const slack =
          0.95 * fold(px, py, seed * 1.3, 3.1, seed) +
          0.55 * fold(px, py, seed * 1.3 + 0.55, 5.7, seed * 2.1) +
          0.22 * fold(px, py, seed * 1.3 - 0.4, 11, seed * 0.7)
        const h = body * (0.018 + lift * 0.44) * (0.22 + 0.9 * slack) + 0.012 * out * slack
        const i = (px * w) / 2,
          j = (py * d) / 2
        return V(
          Math.max(room.left + 0.01, Math.min(room.right - 0.01, x + c * i - s * j)),
          FLOOR + 0.003 + h,
          Math.max(room.back + 0.02, Math.min(room.front - 0.004, z + s * i + c * j)),
        )
      },
      hue,
      { both: true, spread: 1.5, error: 0.002 },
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

  const wax = 0xd6ab92,
    kid = 0xe2d6c2,
    buff = 0xc0a98a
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
    // First figure in a pale cloche, leaning on one long glove.
    {
      const z = -0.2,
        grey = 0xcfc3bd
      const skin = dressed(
        [
          [1.475, -0.5, -0.41],
          [1.43, -0.57, -0.36],
          [1.36, -0.6, -0.3],
          [1.28, -0.595, -0.285],
          [1.2, -0.57, -0.3],
          [1.1, -0.535, -0.33],
          [1, -0.515, -0.36],
          [0.84, -0.52, -0.35],
        ],
        z,
        grey,
        { phase: 1, folds: 0.075, opts: { spread: 1.3 } },
      )
      throat(at(-0.475, 1.6, z), at(-0.455, 1.47, z), wax)
      // A narrow band finishes the neck.
      grid(60, 4, (u, v) => skin(1.476 - 0.02 * v, Math.PI * (2 * u - 1), 0.004), 0x8f7f76, {
        both: true,
      })
      arm(
        skin(1.4, 0.95, -0.045),
        at(-0.285, 1.16, z + 0.06),
        at(-0.45, 0.95, z + 0.14),
        V(-0.8, -0.42, 0.42),
        V(0.1, -1, 0.1),
        grey,
        kid,
      )
      const h = head(at(-0.515, 1.645, z + 0.01), -1.05, 0.3, wax)
      cloche(h, 0xcbb898, 0x75604c)
      // The end of a pale strip of kid stands behind it.
      band(
        [
          [-0.74, 1.25, -0.2],
          [-0.62, 1.15, -0.22],
          [-0.51, 1.07, -0.25],
        ],
        [
          [-0.74, 1.215, -0.18],
          [-0.64, 1.09, -0.2],
          [-0.51, 1.0, -0.23],
        ],
        kid,
        { folds: 0.5, deep: 0.006, nx: 26, ny: 10 },
      )
    }
    // The second has a high collar and rests both gloves on the floor.
    {
      const z = -0.27,
        pearl = 0xc6c8d2
      const skin = dressed(
        [
          [1.5, -0.13, 0],
          [1.45, -0.18, 0.04],
          [1.38, -0.2, 0.085],
          [1.3, -0.185, 0.1],
          [1.2, -0.165, 0.095],
          [1.1, -0.145, 0.05],
          [1, -0.13, 0.01],
          [0.84, -0.14, 0.02],
        ],
        z,
        pearl,
        { phase: 2.6, folds: 0.075, opts: { spread: 1.3 } },
      )
      throat(at(-0.13, 1.6, z), at(-0.08, 1.47, z), wax)
      // One deep collar of short fur, lower and fuller in front.
      const c = at(-0.085, 1.52, z)
      const ring = Array.from({ length: 21 }, (_, i) => {
        const a = (i / 20) * 2 * Math.PI,
          front = 0.5 - 0.5 * Math.sin(a - 0.5)
        return [
          V(
            c.x + 0.066 * Math.sin(a),
            c.y + 0.018 * Math.sin(a) - 0.012 * front,
            c.z + 0.058 * Math.cos(a),
          ),
          0.036 + 0.012 * front,
        ]
      })
      const roll = blend(
        0.03,
        ...ring.slice(1).map(([b, w], i) => capsule(ring[i][0], b, ring[i][1], w)),
      )
      solid(
        (p) => {
          const a = Math.atan2(p.z - c.z, p.x - c.x)
          // Locks fall outwards and down over the roll.
          const lock = Math.sin(a * 34 + 60 * p.y + 3 * noise(a, p.y * 9)) * 0.6
          return (roll(p) - 0.004 * lock - 0.003 * noise(p.x * 9 + p.z * 5, p.y * 8, 2)) * 0.8
        },
        ring.map(([q]) => q),
        0.06,
        0.0062,
        (p) => mix(0xb9aca0, 0xe6ddd2, 0.5 + 0.5 * noise(p.x * 11 + p.z * 7, p.y * 10, 4)),
        { error: 0.001 },
      )
      arm(
        skin(1.4, -0.75, -0.045),
        at(-0.22, 1.16, z + 0.12),
        at(-0.34, 0.955, z + 0.18),
        V(-0.6, -0.5, 0.5),
        V(0.1, -1, 0),
        pearl,
        kid,
      )
      arm(
        skin(1.4, 0.95, -0.045),
        at(0.075, 1.15, z + 0.08),
        at(-0.08, 0.95, z + 0.17),
        V(-0.9, -0.3, 0.3),
        V(0, -1, 0.2),
        pearl,
        kid,
      )
      const h = head(at(-0.185, 1.7, z + 0.02), -0.8, 0.22, wax)
      cloche(h, 0x5a5568, 0x24222c, { tall: 0.112, flat: 0.128 })
    }
    // The third wears a dark coat, open on a pale front.
    {
      const z = -0.36,
        navy = 0x2b3049
      const skin = dressed(
        [
          [1.545, 0.33, 0.42],
          [1.48, 0.31, 0.48],
          [1.4, 0.295, 0.545],
          [1.3, 0.285, 0.56],
          [1.2, 0.27, 0.57],
          [1.1, 0.26, 0.58],
          [0.84, 0.25, 0.59],
        ],
        z,
        navy,
        { phase: 4, folds: 0.035 },
      )
      throat(at(0.375, 1.64, z), at(0.375, 1.5, z), wax)
      front(skin, 1.535, 0.25, -0.32, navy)
      const h = head(at(0.385, 1.705, z + 0.01), 0.15, 0.06, wax)
      cloche(h, 0x77727a, 0x24222b, { tall: 0.118, flat: 0.132 })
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
      const z = -0.3,
        dark = 0x2f2b33
      const skin = dressed(
        [
          [1.48, 0.985, 1.06],
          [1.43, 0.965, 1.12],
          [1.35, 0.95, 1.16],
          [1.2, 0.965, 1.17],
          [1.05, 0.98, 1.17],
          [0.84, 0.97, 1.18],
        ],
        z,
        dark,
        { phase: 5.2, folds: 0.035 },
      )
      throat(at(1.02, 1.56, z), at(1.02, 1.45, z), wax)
      front(skin, 1.462, 0.3, -0.25, dark)
      arm(
        skin(1.4, -1, -0.045),
        at(0.95, 1.17, z + 0.12),
        at(0.86, 1.03, z + 0.2),
        V(-0.8, -0.35, 0.3),
        V(0, -1, 0.2),
        dark,
        kid,
      )
      const h = head(at(1.02, 1.62, z), 0.1, 0.05, wax)
      cloche(h, 0x46506b, 0x23222b)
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
    // A long pale glove stands on its form beside the second figure.
    solid(
      blend(
        0.01,
        capsule(at(0.17, 0.86, -0.12), at(0.17, 0.98, -0.12), 0.008),
        egg(at(0.17, 0.853, -0.12), V(0.05, 0.013, 0.05)),
      ),
      [at(0.17, 0.92, -0.12)],
      0.11,
      0.0075,
      0x6b5136,
    )
    glove(at(0.17, 1.07, -0.12), V(0.1, 1, 0), V(-0.35, 0, 1), {
      size: 0.95,
      hue: kid,
      fan: -0.01,
      curl: 0.08,
      cuff: 0.13,
      empty: true,
    })
    glove(at(0.36, 0.915, -0.05), V(-1, 0.02, 0.05), V(0, 1, 0.2), {
      size: 0.85,
      hue: kid,
      cuff: 0.07,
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
        q.z += 0.03 * Math.sin(u * 58 + 3 * Math.sin(u * 9))
        return q
      }
      const buckle = (i, j) => 1 + 0.05 * noise(i * 0.019, j * 0.023, 2.2)
      const sim = drape({
        nx,
        ny,
        steps: 260,
        bend: 0.12,
        at: (u, v) => {
          const q = top(u)
          q.x += v * (0.05 - 0.13 * (1 - u))
          q.y -= v * 0.86
          q.z += 0.02 + 0.12 * v + 0.008 * noise(u * 2.6, v * 1.1, 4)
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
      const z = -0.16
      dressed(
        [
          [1.165, 0.57, 0.66],
          [1.1, 0.5, 0.74],
          [1, 0.47, 0.79],
          [0.84, 0.45, 0.8],
        ],
        z,
        0x4f4a51,
        { phase: 0.4 },
      )
      const h = head(at(0.63, 1.28, z + 0.02), -0.5, 0.3, wax)
      cloche(h, 0x4a2f33, 0x6d5650)
      // A long glove hangs round its neck.
      band(
        [
          [0.5, 1.13, -0.03],
          [0.57, 1.165, -0.06],
          [0.66, 1.16, -0.06],
          [0.73, 1.03, -0.02],
        ],
        [
          [0.49, 1.07, -0.02],
          [0.575, 1.12, -0.04],
          [0.64, 1.115, -0.04],
          [0.68, 1.0, 0],
        ],
        0xe2dcd8,
        { folds: 0.8, deep: 0.004, nx: 34, ny: 10 },
      )
    }
    {
      const z = -0.26
      dressed(
        [
          [1.2, 0.82, 0.91],
          [1.14, 0.78, 0.99],
          [1, 0.76, 1.03],
          [0.84, 0.75, 1.04],
        ],
        z,
        0x272638,
        { phase: 3.3 },
      )
      const h = head(at(0.87, 1.31, z + 0.03), -0.35, 0.25, wax)
      cloche(h, 0xa08d73, 0x4a3b34)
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
  const total = { p: [], n: [], c: [], index: [], runs: [] }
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
    const dye = (hue) => [16, 8, 0].map((s) => linear((hue >> s) & 255))
    const plain = typeof part.hue === 'function' ? null : dye(part.hue)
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
      const base = plain ?? dye(part.hue(p))
      const mean = (base[0] + base[1] + base[2]) / 3
      const f = part.both ? Math.abs(facing[i]) : facing[i]
      const w = part.print && free[i] ? Math.max(0, Math.min(1, (f - 0.12) / 0.3)) : 0
      const [x, y] = seen(p),
        rgb = [0, 1, 2].map((k) => pixel(x, y, k))
      const level = (rgb[0] + rgb[1] + rgb[2]) / 3
      // Stay near the piece's own colour, so that no neighbour is printed on it.
      const held = Math.max(mean / (part.spread * 1.35), Math.min(mean * part.spread, level)) / level
      const own = part.print ? 0.86 + 0.14 * noise(p.x * 3, p.y * 3, p.z * 4) : 1
      total.p.push(p)
      total.n.push(n[i])
      // The window lies in its own shade, which the scene adds again.
      // Glare greyed the plate, so most of the hue is the piece's own.
      const tint = rgb.map((v, k) => 0.35 * v + (0.65 * level * base[k]) / mean)
      total.c.push(tint.map((v, k) => (v * held * w + base[k] * own * (1 - w)) ** 0.8 * 0.88 + 0.03))
    })
    for (const i of part.index) total.index.push(start + i)
    total.runs.push(...part.limits)
  }
  return total
}

// Drop the points that neither shape nor colour needs.
await MeshoptSimplifier.ready
function thin({ p, n, c, index, runs }) {
  const place = Float32Array.from(p.flatMap((v) => v.toArray())),
    look = Float32Array.from(p.flatMap((_, i) => [...n[i].toArray(), ...c[i].map(Math.sqrt)]))
  // Each piece has its own limit in metres: a face needs far more than a floor.
  let from = 0
  const kept = runs.flatMap(([count, error]) => {
    const [left] = MeshoptSimplifier.simplifyWithAttributes(
      Uint32Array.from(index.slice(from, (from += count))),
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
    if (process.env.PARTS) console.log(count / 3, '->', left.length / 3, error)
    return [...left]
  })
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
// The plate shows the ground among the figures paler than the wall, so the wall
// itself is kept a little below white. gant.ts gives these two panels a lighter coat.
const ground = 0.93
function panel(name) {
  const { half, low, high } = gantPanel
  const out = { p: [], n: [], c: [], index: [] }
  const shade = (t) => {
    const v = t ** 2.1
    return [v, v * (0.93 + 0.07 * t), v * (0.84 + 0.16 * t)]
  }
  const front = V(0, 0, 1)
  // Light and shade of the panel in the two averaged plates, 1 on the plain wall.
  // It fades out above the letters, which stand in the same picture.
  const plate = PNG.sync.read(readFileSync(here(`gant-${name}.png`)))
  const seen = (x, y) => {
    const px = Math.min(plate.width - 1.01, Math.max(0, (x + 1.8) * 200)),
      py = Math.min(plate.height - 1.01, Math.max(0, (1.6 - y) * 200))
    const [i, j] = [Math.floor(px), Math.floor(py)],
      at = (i, j) => plate.data[(j * plate.width + i) * 4]
    const v =
      (at(i, j) * (1 - px + i) + at(i + 1, j) * (px - i)) * (1 - py + j) +
      (at(i, j + 1) * (1 - px + i) + at(i + 1, j + 1) * (px - i)) * (py - j)
    const edge = Math.min(1, (1.8 - Math.abs(x)) / 0.25, (1.58 - y) / 0.2, (y - 0.2) / 0.07)
    return ((v - 157) / 400) * Math.max(0, edge)
  }
  // Earcut leaves long triangles. Halve the longest side of each until the tone
  // has points to stand on. Neighbours share the rule, so no seam opens.
  const fine = (first, size, tone) => {
    const mids = new Map()
    const todo = out.index.splice(first),
      done = []
    while (todo.length) {
      const t = todo.splice(-3)
      const sides = [0, 1, 2].map((i) => out.p[t[i]].distanceTo(out.p[t[(i + 1) % 3]]))
      const i = sides.indexOf(Math.max(...sides))
      if (sides[i] < size) {
        done.push(...t)
        continue
      }
      const [a, b, c] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]]
      const key = Math.min(a, b) + ' ' + Math.max(a, b)
      if (!mids.has(key)) {
        mids.set(key, out.p.length)
        const p = out.p[a].clone().add(out.p[b]).multiplyScalar(0.5)
        out.p.push(p)
        out.n.push(out.n[a])
        out.c.push(shade(tone(p.x, p.y)))
      }
      const m = mids.get(key)
      todo.push(a, m, c, m, b, c)
    }
    for (const i of done) out.index.push(i)
  }
  const plain = (x, y) => ground * (1 + 1.25 * seen(x, y))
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
  const wall = (x, y) => [0, plain(x, y)]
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
  fine(0, 0.03, plain)
  // The figure stands round inside its sunk outline. It rises from the foot of
  // the cut, quickly at first, over 3 cm or to the middle of a thin limb. In the
  // plate each piece is dark on its upper left and fades from there.
  pieces.forEach(({ ring, deep: cut, tone }, i) => {
    const deep = 0.42 * cut
    const across = ring.map(([x, y]) => 0.8 * y - 0.6 * x),
      [low, high] = [Math.min(...across), Math.max(...across)]
    const n = ring.length,
      flush = i * 0.00013
    const paint = (x, y, up) =>
      ground *
      (1 +
        0.3 * (tone - 1 + 0.1 * (0.6 - (0.8 * y - 0.6 * x - low) / (high - low))) +
        2 * seen(x, y) -
        0.05 * (1 - up))
    const inner = ring.map(([x, y], k) => {
      const a = ring[(k + n - 1) % n],
        b = ring[(k + 1) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1])
      // The ring runs anticlockwise, so the inside lies on the left.
      const [u, v] = [(a[1] - b[1]) / l, (b[0] - a[0]) / l]
      let room = 0.03
      for (let j = 0; j < n; j++) {
        const [c, d] = [ring[j], ring[(j + 1) % n]]
        if (j === k || (j + 1) % n === k) continue
        const [ex, ey] = [d[0] - c[0], d[1] - c[1]],
          det = u * ey - v * ex
        if (Math.abs(det) < 1e-12) continue
        const t = ((c[0] - x) * ey - (c[1] - y) * ex) / det,
          s = ((c[0] - x) * v - (c[1] - y) * u) / det
        if (t > 1e-6 && s >= 0 && s <= 1) room = Math.min(room, t * 0.4)
      }
      return [u * room, v * room, room]
    })
    const rise = (0.01 * deep * 0.62) / 0.03
    const rows = [0, 0.3, 0.65, 1].map((t) =>
      ring.map(([x, y], k) => {
        const [u, v, room] = inner[k]
        // The rim of a sphere, scaled to the room there is.
        const up = Math.sqrt(1 - (1 - t) ** 2)
        const z = -0.01 * deep - 0.004 - flush + up * room * rise + 0.004 * up
        const lean = (1 - t) * 0.9,
          k1 = Math.hypot(u, v) || 1
        return {
          x: x + u * t,
          y: y + v * t,
          z,
          up,
          normal: V((-u / k1) * lean, (-v / k1) * lean, 1).normalize(),
        }
      }),
    )
    const first = out.p.length
    for (const row of rows)
      for (const q of row) {
        out.p.push(V(q.x, q.y, Math.max(q.z, -0.0148)))
        out.n.push(q.normal)
        out.c.push(shade(paint(q.x, q.y, q.up)))
      }
    for (let r = 0; r < rows.length - 1; r++)
      for (let k = 0; k < n; k++) {
        const [a, b] = [first + r * n + k, first + r * n + ((k + 1) % n)]
        out.index.push(a, b, b + n, a, b + n, a + n)
      }
    const capped = []
    const cap = rows.at(-1).map(({ x, y }) => new Vector2(x, y))
    for (const t of ShapeUtils.triangulateShape(cap, []))
      capped.push(...t.map((k) => first + (rows.length - 1) * n + k))
    const from = out.index.length
    out.index.push(...capped)
    fine(from, 0.03, (x, y) => paint(x, y, 1))
  })
  const deep = -0.0148
  for (const [[ax, ay], [bx, by]] of edges) {
    const k = out.p.length,
      side = V(ay - by, bx - ax, 0).normalize()
    out.p.push(V(ax, ay, deep), V(bx, by, deep), V(bx, by, 0), V(ax, ay, 0))
    out.n.push(side, side, side, side)
    // The foot of a cut sees less of the sky than its lip.
    out.c.push(shade(0.8), shade(0.8), shade(0.92), shade(0.92))
    out.index.push(k, k + 2, k + 1, k, k + 3, k + 2)
  }
  return { ...out, runs: [[out.index.length, 0.0006]] }
}

// Kept as whole numbers: positions in 8192nds of a metre.
const chunks = [Uint32Array.of(0x444e4147)]
for (const side of ['south', 'north', 'leap', 'ridge']) {
  const carved = side === 'leap' || side === 'ridge'
  const g = carved ? thin(panel(side)) : thin(display(side)),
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
