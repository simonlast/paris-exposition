// L'Acropole, plot 23, by Marcel Temporal. Bakes src/places/bridge/shops/acropole.bin: the two
// wrought-iron birds over the doors and what stood in the cases on 12 October
// 1925, when A47195 was taken. MAD Maciet 309-20-39, a sharper plate of another
// day, gives the shapes of the pieces that stand in both. Measured, not copied.
import { CatmullRomCurve3 } from 'three'
import { V } from './cloth.mjs'
import { pose, stock } from './parts.mjs'
import { body, egg, joined, less, limb, skin } from './figures.mjs'
import { strokes, twists, tulips, rounds } from './acropole_iron.mjs'

const kit = stock(new URL('./acropole.json', import.meta.url))
const { part, box, tube, lathe, random, bake } = kit
const both = [-1, 1]

// ---- The plate ---------------------------------------------------------------------
// A47195 in the frame of the shop, 1520 by 2048, from src/archive/matches.ts.
const eye = V(0.118, 1.703, 7.161)
const cast = (px, py) => {
  const f = 1024 / Math.tan((53.801 / 2) * (Math.PI / 180))
  const a = (-(89.026 - 90) * Math.PI) / 180,
    b = (0.116 * Math.PI) / 180
  const x = (px - 760) / f,
    y = (1024 * 1.2 - py) / f + Math.tan(b)
  return V(x * Math.cos(a) - Math.sin(a), y, -Math.cos(a) - x * Math.sin(a))
}
// Where the ray through a pixel meets a level, or an upright plane.
export const foot = (px, py, y) => {
  const d = cast(px, py)
  return eye.clone().addScaledVector(d, (y - eye.y) / d.y)
}
export const wall = (px, py, z) => {
  const d = cast(px, py)
  return eye.clone().addScaledVector(d, (z - eye.z) / d.z)
}
const bed = 0.838
// The folded front, and how far back a piece of radius r must stand from it.
const xs = [-1.76, -1.229, -0.509, 0, 0.538, 1.269, 1.766],
  zs = [0.085, -0.319, -0.319, 0.085, -0.319, -0.319, 0.085]
const behind = (p, r, deep = r) => {
  // The plate shows the front of a foot, and the axis lies deep behind it.
  p.z -= deep
  p.x = Math.max(-1.725 + r, Math.min(1.725 - r, p.x))
  for (let i = 1; i < xs.length; i++) {
    const [a, b] = [xs[i - 1], xs[i]],
      l = Math.hypot(b - a, zs[i] - zs[i - 1])
    for (const x of [p.x - 0.7 * r, p.x, p.x + 0.7 * r]) {
      if (x < a || x > b) continue
      const glass = zs[i - 1] + ((zs[i] - zs[i - 1]) * (p.x - a)) / (b - a)
      p.z = Math.min(p.z, glass - ((r + 0.022) * l) / (b - a))
    }
  }
  return p
}

// ---- Ironwork ----------------------------------------------------------------------
// The panel as drawn is 456 units wide. The visible light is 616 mm.
const unit = 0.616 / 456
function bird(side) {
  const at = (x, y, z) => {
    const mid = side < 0 ? -0.869 : 0.9035
    return V(mid - side * (x - 228) * unit, 3.257 - y * unit, z)
  }
  const face = -0.3
  let n = 0
  // A bar beaten nearly flat, its upper face crowned by the hammer.
  function strip(points, half, deep, order, wave = () => 0) {
    const o = part(['steel', 'iron', 'forge'][n++ % 3], 'iron', { fill: 0.5 })
    const rows = points.map((p, i) => {
      const a = points[Math.max(0, i - 1)],
        b = points[Math.min(points.length - 1, i + 1)]
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
      const [nx, ny] = [(-(b.y - a.y) / l) * unit, ((b.x - a.x) / l) * unit]
      const w = half * (1 + 0.09 * (random() - 0.5)),
        z = face + 0.0028 * order + wave(i),
        d = deep * (1 + 0.16 * (random() - 0.5))
      const row = [[-1, 0], [-0.86, 0.8], [0, 1.12], [0.86, 0.8], [1, 0]].map(([s, h], k) => {
        const q = at(p.x, p.y, 0)
        const flip = side < 0 ? 1 : -1
        return o.v(q.x + flip * s * w * nx, q.y - s * w * ny, z + h * d, k / 4, i / 9)
      }) // prettier-ignore
      return side < 0 ? row.reverse() : row
    })
    for (let i = 1; i < rows.length; i++)
      for (let k = 0; k < 4; k++) o.f(rows[i - 1][k], rows[i][k], rows[i][k + 1], rows[i - 1][k + 1])
    o.f(...rows[0].slice().reverse())
    o.f(...rows.at(-1))
    o.done()
  }
  const run = (points, step = 5) => {
    const c = new CatmullRomCurve3(points, false, 'centripetal')
    return c.getSpacedPoints(Math.max(4, Math.round(c.getLength() / step)))
  }
  const pairs = (list) => Array.from({ length: list.length / 2 }, (_, i) => V(list[2 * i], list[2 * i + 1], 0)) // prettier-ignore
  for (const [w, order, ...list] of strokes) strip(run(pairs(list)), w * 0.82, 0.0085, order)
  const loop = (x, y, r, w, order = 0, from = 0, to = 2 * Math.PI, wave = 0, lobes = 0) =>
    strip(
      Array.from({ length: Math.max(10, Math.ceil((r * (to - from)) / 5)) + 1 }, (_, i, all) => {
        const a = from + ((to - from) * i) / Math.max(10, Math.ceil((r * (to - from)) / 5))
        const q = r + wave * Math.cos(lobes * a)
        return V(x + q * Math.cos(a), y + q * Math.sin(a), 0)
      }),
      w,
      0.008,
      order,
    )
  for (const [x, ...c] of twists)
    for (const s of both) {
      const line = []
      for (let i = 1; i < c.length; i++)
        for (let k = i === 1 ? 0 : 1; k <= 8; k++) {
          const t = k / 8
          line.push(
            V(x + s * (i % 2 ? 6.2 : -6.2) * Math.sin(Math.PI * t), c[i - 1] + (c[i] - c[i - 1]) * t, 0),
          )
        }
      strip(line, 2, 0.005, 1, (i) => s * 0.0026 * Math.cos((Math.PI * i) / 8))
    }
  // Beaten sheet with a turned edge and a pierced crown.
  for (const outline of tulips) {
    const ring = pairs(outline)
    const mid = ring.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / ring.length)
    const o = part('steel', 'iron', { fill: 0.4 })
    const rows = [1, 0.8, 0.5, 0.2].map((k, j) =>
      [...ring, ring[0]].map((p, i) => {
        const q = p.clone().lerp(mid, 1 - k),
          c = at(q.x, q.y, 0)
        return o.v(c.x, c.y, face + 0.006 + [0.004, 0.007, 0.011, 0.013][j], i / 7, j / 4)
      }),
    )
    const m = at(mid.x, mid.y, 0),
      top = o.v(m.x, m.y, face + 0.0195, 0.5, 0.9)
    const turn = side < 0 ? (f) => f.reverse() : (f) => f
    for (let i = 0; i < ring.length; i++) {
      for (let j = 1; j < 4; j++)
        o.f(...turn([rows[j - 1][i], rows[j][i], rows[j][i + 1], rows[j - 1][i + 1]]))
      o.f(...turn([rows[3][i], top, rows[3][i + 1]]))
    }
    o.done()
    strip([...ring, ring[0]], 1.7, 0.012, 1)
    // Veins, and the rivets of the crown.
    for (const [u, v] of [
      [-0.5, -0.72],
      [0, -0.76],
      [0.5, -0.72],
    ])
      // prettier-ignore
      strip(run([V(mid.x, mid.y + 24, 0), V(mid.x + u * 12, mid.y, 0), V(mid.x + u * 42, mid.y + v * 34, 0)], 7), 1.3, 0.007, 6)
  }
  const { star, thistles, wheel } = rounds
  loop(star.x, star.y, 28, 4.6, 0, 0, 2 * Math.PI, 6, 8)
  strip(
    run([
      V(star.x - 12, star.y - 8, 0),
      V(star.x - 2, star.y - 6, 0),
      V(star.x + 3, star.y + 6, 0),
      V(star.x + 13, star.y + 10, 0),
    ]),
    3.4,
    0.008,
    0,
  )
  loop(star.x, star.y, 52, 3.4)
  loop(star.x, star.y, 65, 2.8)
  for (let i = 0; i < star.holes; i++) {
    const a = (2 * Math.PI * (i + 0.5)) / star.holes,
      [c, s] = [Math.cos(a), Math.sin(a)]
    strip(
      [
        V(star.x + 50 * c, star.y + 50 * s, 0),
        V(star.x + 58 * c, star.y + 58 * s, 0),
        V(star.x + 66 * c, star.y + 66 * s, 0),
      ],
      5.4,
      0.007,
      0,
    )
  }
  for (const { x, y, r } of thistles) {
    loop(x, y, r, 3.8, 1)
    // A thistle: ribs spread from the stalk and close at the crown.
    const k = r / 50
    const top = y - 38 * k,
      base = y + 6 * k
    for (const s of [-1, -0.5, 0, 0.5, 1])
      strip(
        run([
          V(x - 14 * k, base, 0),
          V(x - 14 * k + s * 24 * k, y - 14 * k, 0),
          V(x - 14 * k + s * 18 * k, top, 0),
        ]),
        2.2,
        0.007,
        0,
      )
    strip(
      run([V(x - 40 * k, y - 26 * k, 0), V(x - 14 * k, y - 38 * k, 0), V(x + 12 * k, y - 26 * k, 0)]),
      2.4,
      0.008,
      2,
    )
    strip(
      run([V(x - 14 * k, base, 0), V(x - 12 * k, y + 26 * k, 0), V(x - 16 * k, y + 46 * k, 0)]),
      3.6,
      0.008,
      1,
    )
    for (const s of both)
      strip(
        run([
          V(x - 13 * k, y + 26 * k, 0),
          V(x - 13 * k + s * 12 * k, y + 14 * k, 0),
          V(x - 13 * k + s * 20 * k, y + 20 * k, 0),
          V(x - 13 * k + s * 14 * k, y + 28 * k, 0),
        ]),
        2.2,
        0.007,
        1,
      )
  }
  loop(wheel.x, wheel.y, wheel.r - 3, 3.8, 1)
  loop(wheel.x, wheel.y, 9, 4.2, 2)
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI * i) / 2,
      ray = (r, b) => V(wheel.x + r * Math.cos(a + b), wheel.y + r * Math.sin(a + b), 0)
    strip([ray(6, 0), ray(34, 0), ray(62, 0)], 3.4, 0.008, 2)
    // Between the arms, a petal on each diagonal.
    strip(
      run([
        ray(9, 0.78),
        ray(30, 0.36),
        ray(50, 0.42),
        ray(57, 0.785),
        ray(50, 1.15),
        ray(30, 1.21),
        ray(9, 0.79),
      ]),
      2.6,
      0.008,
      1,
    )
  }
}
for (const side of both) bird(side)

// ---- Figures -----------------------------------------------------------------------
// solid is in centimetres. paint names the print at a point of the skin.
function figure(solid, frame, cell, region, { finish = 'wax', tint = 1, fill = 0.25, uv } = {}) {
  const { points, faces } = skin(solid, 1.3 * cell)
  const o = part(finish, region, { frame, tint, fill })
  const wrap = uv ?? ((x, y, z) => [(Math.atan2(x, z) / Math.PI + 1) * 1.5, y / 9])
  for (const [x, y, z] of points) o.v(x / 100, y / 100, z / 100, ...wrap(x, y, z))
  // An angle turns over at the back, where the mirrored print meets itself.
  for (const f of faces) o.f(...f)
  o.done()
}
// A face of height h, looking along +z before it is turned. nose, brow, eyes,
// lips and chin are carved at their own finer cell.
const face = (h, { ears = true } = {}) => {
  const q = h / 6
  const e = (x, y, z, a, b, c) => egg([x * q, y * q, z * q], [a * q, b * q, c * q])
  const l = (a, b, r, t) =>
    limb(
      a.map((c) => c * q),
      b.map((c) => c * q),
      r * q,
      t * q,
    )
  const mass = joined(
    [
      e(0, 0.5, -0.4, 2.15, 2.5, 2.55),
      e(0, -0.9, 0.45, 1.65, 1.95, 1.85),
      e(0, -2.35, 1.25, 0.72, 0.6, 0.62),
      ...both.map((s) => e(s * 1.05, -0.75, 1.25, 0.68, 0.66, 0.62)),
      l([-1.25, 0.72, 1.75], [-0.2, 0.62, 2.12], 0.27, 0.24),
      l([0.2, 0.62, 2.12], [1.25, 0.72, 1.75], 0.24, 0.27),
    ],
    0.42 * q,
  )
  const cut = less(
    mass,
    joined(
      both.map((s) => e(s * 0.82, 0.1, 2.35, 0.55, 0.3, 0.5)),
      0.05 * q,
    ),
    0.22 * q,
  )
  return joined(
    [
      cut,
      ...both.map((s) => e(s * 0.8, 0.1, 1.72, 0.46, 0.27, 0.3)),
      l([0, 0.5, 2.1], [0, -0.75, 2.62], 0.2, 0.3),
      ...both.map((s) => e(s * 0.3, -0.85, 2.25, 0.22, 0.17, 0.28)),
      l([-0.42, -1.5, 2.02], [0.42, -1.5, 2.02], 0.17, 0.17),
      l([-0.34, -1.82, 1.98], [0.34, -1.82, 1.98], 0.19, 0.19),
      ...(ears ? both.map((s) => e(s * 2.12, -0.2, -0.35, 0.24, 0.66, 0.42)) : []),
    ],
    0.13 * q,
  )
}
// Set on the neck at a point of the figure, turned and nodded.
const head = (at, h, frame, region, { turn = 0, nod = 0, tilt = 0, ears, finish = 'wax', tint = 1 } = {}) =>
  figure(face(h, { ears }), frame.clone().multiply(pose(at[0] / 100, at[1] / 100, at[2] / 100, nod, turn, tilt)), h / 44, region, { finish, tint, fill: 0.35 }) // prettier-ignore
const v = (px, py, ox, oy, z = 0, k = 0.48) => [(px - ox) * k, (oy - py) * k, z]

// The white figure in a gathered short-sleeved tunic, 45 cm. Maciet x540–580,
// y1062–1163: loose sleeves to the elbow, a band under the chest, one long fold
// between the thighs, and a hem that hangs in a full lobe over close, bare shins.
// One hand rests on the thigh. The face is turned to the left and cannot be read.
{
  const p = (x, y, z) => v(x, y, 558, 1163, z)
  const blouse = joined(
    [
      body([[31.9, -0.4, 0.15, 4.0, 2.9], [32.8, -0.4, 0.2, 4.45, 3.2], [34.4, -0.35, 0.15, 4.7, 3.25], [36.2, -0.2, -0.1, 4.5, 2.8], [37.7, 0, -0.3, 3.2, 2.2], [38.9, 0.1, -0.3, 1.7, 1.7]], [15, 0.05, 31.5, 38]), // prettier-ignore
      limb(p(551.6, 1086.8, -0.2), p(546.2, 1092.6, 0), 1.5, 1.8),
      limb([-0.6, 38.5, -0.4], [-3.4, 36.7, -0.3], 1.1, 1.4),
      limb(p(564.6, 1086.6, -0.2), p(570.6, 1093.2, -0.1), 1.5, 1.85),
      limb([0.8, 38.5, -0.4], [3.6, 36.7, -0.3], 1.1, 1.4),
    ],
    0.85,
  )
  const limbs = joined(
    [
      limb([0.1, 37.8, -0.2], [0.05, 40.6, 0.1], 1.4, 1.3),
      limb(p(545.4, 1092, 0), p(541.4, 1106, 0.2), 1.3, 1.08),
      limb(p(541.4, 1106, 0.2), p(541.9, 1118.6, 1.2), 1.08, 0.72),
      limb(p(571.4, 1093, -0.1), p(578, 1108, 0), 1.35, 1.08),
      limb(p(578, 1108, 0), p(578.8, 1119, 0.9), 1.08, 0.74),
      egg(p(543, 1121.4, 1.7), [0.8, 1.15, 0.6]),
      egg(p(578.3, 1121.6, 1.2), [0.72, 1.2, 0.85]),
    ],
    0.3,
  )
  // Relaxed hands, the fingers a little bent and just apart.
  const fingers = joined(
    [0, 1, 2, 3].flatMap((k) => [
      limb(
        p(542.1 + 1.05 * k, 1122.4 - 0.5 * k, 1.9),
        p(544.4 + 1.05 * k, 1127.6 - 0.9 * k, 2.6),
        0.24,
        0.17,
      ),
      limb(p(578.3, 1122.8, 0.45 + 0.5 * k), p(577.2, 1128 - 0.6 * k, 0.75 + 0.46 * k), 0.4, 0.28),
    ]),
    0.12,
  )
  const skirt = joined(
    [
      body([[8.6, -0.1, 0.9, 2.6, 2.3], [9.6, -0.1, 0.9, 3.35, 3.1], [12, -0.2, 0.75, 3.6, 3.2], [16, -0.35, 0.5, 3.95, 3.1], [21, -0.45, 0.15, 4.25, 3.3], [25, -0.5, 0.05, 4.1, 3.05], [29.5, -0.45, 0.15, 3.75, 2.6], [31.9, -0.4, 0.1, 3.9, 2.75]], [15, 0.055, 9, 32]), // prettier-ignore
      egg([0.3, 9.6, 1.9], [2.7, 2.5, 2.4]),
      egg([1.6, 10.3, 1.4], [2, 1.9, 2.1]),
    ],
    0.6,
  )
  const cloth = less(
    skirt,
    joined([limb([-1.3, 23, 3.75], [-1, 14.4, 4.15], 0.12, 0.5), limb([0.9, 20, 3.7], [1.6, 12.6, 4.1], 0.08, 0.24)], 0.1), // prettier-ignore
    0.35,
  )
  const legs = joined(
    both.flatMap((s) => [
      limb([s * 1.5 + 0.1, 9.5, 0.6], [s * 1.5 + 0.1, 6.2, -0.1], 1.65, 1.6),
      limb([s * 1.5 + 0.1, 6.2, -0.1], [s * 1.35 + 0.1, 1.2, -0.3], 1.6, 0.9),
      limb([s * 1.35 + 0.1, 0.75, -0.3], [s * 1.6 + 0.1, 0.5, 2.6], 0.95, 0.62),
    ]),
    0.35,
  )
  const hair = joined(
    [
      egg([0.25, 43.55, -0.45], [2.35, 2.35, 2.45]),
      egg([1.75, 42.5, -0.9], [1.25, 1.6, 1.5]),
      ...Array.from({ length: 7 }, (_, i) => {
        const a = -1.5 + 0.55 * i
        return limb([0.25 + 0.7 * Math.sin(a), 45.6, -0.5 + 0.7 * Math.cos(a)], [0.25 + 2.15 * Math.sin(a), 44, -0.45 + 2.2 * Math.cos(a)], 0.35, 0.42) // prettier-ignore
      }),
    ],
    0.25,
  )
  const spot = behind(foot(782, 1464, bed + 0.018), 0.085, 0.045)
  const frame = pose(spot.x, bed + 0.018, spot.z, 0, 0.12).scale(V(1.06, 1.06, 1.06))
  figure(joined([blouse, joined([limbs, fingers], 0.4), cloth, legs], 0.12), frame, 0.16, 'white', {
    finish: 'wax',
    tint: 1.06,
    fill: 0.35,
  })
  head([-0.05, 42.6, 0.3], 5.7, frame, 'white', { turn: -0.8, tint: 1.06 })
  figure(hair, frame, 0.17, 'white', { tint: 1 })
  box(
    pose(spot.x + 0.018, bed, spot.z + 0.004, 0, 0.05),
    0.135,
    0.018,
    0.1,
    'white',
    'white',
    0.002,
    'wax',
    1,
  )
}

// The dancer on a rock, Maciet x213–256, y1080–1168. Cold-painted metal.
{
  const p = (x, y, z) => v(x, y, 227, 1168, z)
  const flesh = joined(
    [
      body([[24.6, 1.2, 0, 2.7, 2.2], [27, 1.3, 0, 2.55, 2.05], [29.5, 1.2, 0.1, 1.75, 1.45], [32, 0.8, 0.3, 2.35, 1.7], [34, 0.7, 0.1, 2.75, 1.6], [35, 0.8, 0, 1.4, 1.1]]), // prettier-ignore
      egg([-0.5, 32.4, 1.5], [1.15, 1.05, 0.9]),
      egg([2, 32.3, 1.5], [1.15, 1.05, 0.9]),
      limb([0.8, 34.6, 0], [0.7, 36.6, 0.3], 0.75, 0.72),
      // The arm that is thrown up, and the arm held out.
      limb([-1.9, 33.6, 0], p(212.6, 1092, 0.6), 0.85, 0.62),
      limb(p(212.6, 1092, 0.6), p(214.6, 1084, 0.9), 0.62, 0.42),
      limb(p(214.6, 1084, 0.9), p(218.6, 1080.6, 1), 0.5, 0.28),
      limb([3.3, 33.5, 0], p(243.5, 1104.5, 0.8), 0.85, 0.6),
      limb(p(243.5, 1104.5, 0.8), p(251, 1110, 1.7), 0.6, 0.38),
      limb(p(251, 1110, 1.7), p(255, 1111, 2), 0.42, 0.26),
      // She stands on one leg and draws the other across it.
      limb([1.9, 25.2, 0], p(226.4, 1134, 0.4), 1.75, 1.1),
      limb(p(226.4, 1134, 0.4), p(228, 1150, -0.3), 1.12, 0.58),
      limb(p(228, 1151, -0.3), p(226, 1154.5, 1.6), 0.62, 0.42),
      limb([-0.1, 25.4, 0.7], p(217.5, 1121.5, 3), 1.75, 1.1),
      limb(p(217.5, 1121.5, 3), p(228.4, 1134, 2.2), 1.05, 0.55),
      limb(p(228.4, 1134, 2.2), p(231, 1138.5, 2.7), 0.5, 0.3),
    ],
    0.75,
  )
  const cap = joined(
    [
      egg([1, 39, -0.15], [2.55, 2.1, 2.2]),
      limb([-1.6, 37.8, 0.4], [-1.4, 36.6, 0.4], 0.75, 0.5),
      limb([3.1, 38, 0], [3, 36.7, 0], 0.75, 0.5),
    ],
    0.6,
  )
  const rock = joined(
    [
      body(
        [
          [2.6, 0, 0, 4.9, 3.6],
          [3.6, 0.2, 0.1, 5, 3.7],
          [4.6, 0.9, 0, 4, 3],
          [5.8, 1.2, -0.2, 2.9, 2.2],
          [6.5, 0.8, -0.1, 1.9, 1.5],
        ],
        [5, 0.13, 2.6, 9],
      ),
    ],
    0.5,
  )
  const spot = behind(foot(343, 1472, bed), 0.11, 0.035)
  const frame = pose(spot.x, bed, spot.z, 0, 0.1)
  figure(flesh, frame, 0.2, 'ivory', { tint: 0.92 })
  head([0.75, 38, 0.35], 4.1, frame, 'ivory', {
    turn: 0.25,
    nod: 0.12,
    tilt: 0.1,
    ears: false,
    tint: 0.95,
  })
  figure(joined([cap, body([[24.1, 1.2, 0, 3, 2.5], [25.6, 1.25, 0, 2.95, 2.45], [27.4, 1.3, 0, 2.75, 2.25]], [13, 0.05, 24, 28])], 0.2), frame, 0.24, 'gilt', { finish: 'gloss', tint: 0.85 }) // prettier-ignore
  figure(rock, frame, 0.32, 'stoneware', { tint: 1.1 })
  box(pose(spot.x, bed, spot.z, 0, 0.1), 0.088, 0.027, 0.07, 'ivory', 'ivory', 0.002, 'wax', 0.95)
}

// White porcelain couple. She turns to kiss him, his coat is black.
// Maciet x214–262, y946–998, and the same outline in A47195.
{
  const k = 0.48,
    p = (x, y, z) => v(x, y, 236, 995, z, k)
  const skirt = body([[0.2, -2.2, 0, 7.9, 6.2], [3, -2.2, 0, 7.5, 6], [7, -1.8, 0, 6.4, 5.2], [11, -1.3, 0, 4.8, 4], [14.2, -0.8, 0, 3.2, 2.6], [16.4, -0.5, 0, 2, 1.7]], [11, 0.045, 0, 15]) // prettier-ignore
  const lady = joined(
    [
      skirt,
      body([[15.6, -0.5, 0, 2, 1.7], [17.6, -0.4, 0.2, 2.5, 1.9], [19, -0.2, 0, 2.2, 1.5], [20, 0, 0, 0.9, 0.9]]), // prettier-ignore
      limb([-2.2, 18.6, 0], [-2.6, 15.4, 1.9], 0.85, 0.7),
      limb([-2.6, 15.4, 1.9], p(240, 969, 2.4), 0.7, 0.45),
      limb([0, 19.6, 0], [0.2, 21.2, 0.1], 0.7, 0.7),
      egg(p(235.2, 948, -0.5), [1.85, 1.6, 1.8]),
      egg(p(233.6, 951.5, -0.5), [0.85, 1.4, 1.2]),
      egg([5.2, 0.7, 0.4], [6.2, 0.75, 4]),
    ],
    0.6,
  )
  const limbs = joined(
    [
      limb(p(245, 960, 0), p(247, 963, 0), 0.8, 1),
      limb(p(250.4, 983, 0.8), p(250.6, 994, 0.8), 0.75, 0.52),
      limb(p(254.4, 983, -0.6), p(254.6, 994, -0.6), 0.75, 0.52),
    ],
    0.4,
  )
  const coat = joined(
    [
      body([[4.2, 8, -0.3, 2.9, 2.5], [7, 7.8, -0.2, 2.7, 2.3], [11, 7, 0, 2.2, 1.9], [14.6, 6.2, 0, 2.5, 1.9], [16.6, 5.8, 0, 2, 1.5]], [7, 0.06, 4, 12]), // prettier-ignore
      limb(p(248, 964, 0.6), p(243.6, 968, 2.4), 0.95, 0.75),
      limb(p(250, 963, 0.4), p(247, 975, 2), 1, 0.8),
      limb(p(247, 975, 2), p(242.6, 976, 2.8), 0.8, 0.7),
    ],
    0.5,
  )
  const hair = joined(
    [egg(p(241, 952.5, -0.4), [1.5, 1.5, 1.8]), egg(p(247.6, 955, -1), [1.3, 1.7, 1.4])],
    0.4,
  )
  const spot = wall(330, 1252, -0.46)
  const frame = pose(spot.x, 1.643, -0.46, 0, 0.08)
  figure(lady, frame, 0.25, 'porcelain', { finish: 'glaze', tint: 1.05, fill: 0.35 })
  figure(limbs, frame, 0.2, 'porcelain', { finish: 'gloss' })
  head(p(236.6, 951.4, 0.3), 3.9, frame, 'porcelain', {
    turn: 0.95,
    nod: -0.1,
    ears: false,
    finish: 'gloss',
  })
  head(p(244.4, 955.2, 0.5), 3.9, frame, 'skin', { turn: -0.95, nod: 0.25, finish: 'gloss' })
  figure(coat, frame, 0.24, 'lacquer', { finish: 'glaze', tint: 1.2 })
  figure(hair, frame, 0.24, 'ink', { finish: 'glaze' })
  // A black ribbon hangs in a V to a locket on her skirt.
  const drop = [p(228, 967, 3.4), p(228.6, 972, 4.6), p(229.4, 978, 5.6), p(233, 973, 4.6), p(239, 965.5, 2.9)].map(([x, y, z]) => V(x / 100, y / 100, z / 100)) // prettier-ignore
  tube(new CatmullRomCurve3(drop).getPoints(26), 0.0011, 'ink', { finish: 'gloss', sides: 5, frame })
  figure(egg(p(229.4, 978.5, 5.7), [0.75, 0.75, 0.5]), frame, 0.2, 'lacquer', { finish: 'glaze' })
}

// The lady in a skirt sewn with flowers, A47195 x1187–1248, y1160–1248.
{
  const p = (x, y, z) => v(x, y, 1218, 1247, z, 0.365)
  const print = (x, y, z) => [(Math.atan2(x, z) / Math.PI + 1) * 1, 1 - y / 17]
  const skirt = joined(
    [
      body([[0.3, 0, 0, 10.8, 8], [3, 0, 0, 10.6, 7.9], [8, 0, 0, 9.4, 7], [12.6, 0.1, 0, 7.6, 5.8], [15.8, 0.3, 0, 5.4, 4.3], [17.6, 0.5, 0, 3.4, 2.9]], [13, 0.035, 0, 18]), // prettier-ignore
      // Side breadths looped up over the hoop.
      egg([-8, 5, 1.5], [3, 6.4, 5]),
      egg([8.6, 6, 1.5], [2.6, 7, 5]),
    ],
    1.4,
  )
  const bust = joined(
    [
      body([[16.6, 0.6, 0, 2.6, 2.2], [18.6, 1, 0, 2.3, 1.9], [21, 2, 0.1, 3.3, 2.3], [23, 2.6, 0, 3, 2], [24.2, 2.6, 0, 1.4, 1.2]]), // prettier-ignore
      limb([4.6, 22.4, 0], p(1236, 1200, 1.4), 1.4, 1.05),
      limb(p(1236, 1200, 1.4), p(1224, 1204, 4), 1.05, 0.65),
      limb([-0.4, 21.8, 0], p(1209, 1200, 1.8), 1.25, 0.95),
      limb(p(1209, 1200, 1.8), p(1218, 1206, 4.4), 0.95, 0.6),
    ],
    0.8,
  )
  const neck = limb([2.2, 23.6, 0], [0.8, 25.4, 0.5], 1, 0.95)
  const hair = joined([egg([0.9, 27.6, -0.3], [2.5, 2.6, 2.4]), ...[0, 1, 2, 3].map((i) => egg([-1.6 + 0.2 * i, 25.4 - 1.5 * i, 0.3 + 0.2 * i], [1.05, 1, 1])), ...[0, 1, 2].map((i) => egg([2.8, 25.2 - 1.5 * i, -0.4], [1, 1, 1]))], 0.35) // prettier-ignore
  const spot = wall(1218, 1247, -0.4)
  const frame = pose(Math.min(spot.x, 1.632), 1.643, -0.4, 0, -0.1)
  figure(skirt, frame, 0.32, 'dress', { finish: 'glaze', tint: 1.08, fill: 0.35, uv: print })
  figure(bust, frame, 0.26, 'porcelain', { finish: 'glaze', tint: 1 })
  figure(neck, frame, 0.22, 'skin', { finish: 'gloss' })
  head([0.2, 26.3, 0.7], 4.7, frame, 'skin', { turn: -0.35, tilt: 0.2, ears: false, finish: 'gloss' })
  figure(hair, frame, 0.24, 'hair', { finish: 'gloss' })
  figure(joined([egg([1.6, 30.2, -0.6], [2.4, 1.3, 2]), limb([2.2, 30.6, -0.8], [3.4, 32.4, -1.2], 0.9, 0.5)], 0.5), frame, 0.24, 'lilac', { finish: 'glaze', tint: 0.9 }) // prettier-ignore
}

// A seated bronze nude hugs one knee. Maciet x857–889, y1135–1175.
{
  const p = (x, y, z) => v(x, y, 872, 1176, z)
  const nude = joined(
    [
      body([[2.4, 0.6, 0, 3, 2.6], [5, 0.2, 0, 2.7, 2.3], [8.4, -1, 0.2, 2, 1.6], [12, -2.2, 0.3, 2.7, 1.8], [14, -2.6, 0.2, 2.8, 1.6], [15, -2.6, 0.2, 1.1, 1]]), // prettier-ignore
      limb([-2.6, 14.8, 0.2], p(864.4, 1142, 0.6), 0.85, 0.8),
      egg(p(862.4, 1137, -0.2), [1.7, 1.7, 1.7]),
      limb([-4.8, 13.6, 0.2], p(857.5, 1150, 0.8), 0.95, 0.75),
      limb(p(857.5, 1150, 0.8), p(859.5, 1163, 1.6), 0.72, 0.42),
      limb([-0.4, 13.8, 0.6], p(874, 1144.5, 2.6), 0.95, 0.72),
      limb(p(874, 1144.5, 2.6), p(880.5, 1151, 3), 0.7, 0.42),
      limb([1.6, 3.4, 1.2], p(880.6, 1149.5, 2), 1.75, 1.15),
      limb(p(880.6, 1149.5, 2), p(888, 1163, 2), 1.1, 0.85),
      limb(p(888, 1163, 2), p(884.6, 1173.5, 2.4), 0.85, 0.5),
      limb(p(884.6, 1174, 2.4), p(889.5, 1175, 3.2), 0.55, 0.32),
      limb([1, 2.2, -0.8], p(889, 1171.5, -1.4), 1.6, 1.05),
      limb(p(889, 1171.5, -1.4), p(874, 1174, 3.6), 1, 0.5),
    ],
    0.8,
  )
  const spot = behind(foot(1206, 1466, bed + 0.02), 0.11, 0.06)
  const frame = pose(spot.x, bed + 0.02, spot.z, 0, 0.1)
  figure(nude, frame, 0.22, 'patina', { finish: 'gloss', tint: 1.25 })
  head(p(863.6, 1138.4, 0.9), 4.1, frame, 'patina', {
    turn: 0.6,
    nod: 0.25,
    finish: 'gloss',
    tint: 1.25,
  })
  box(
    pose(spot.x - 0.025, bed, spot.z, 0, 0.1),
    0.23,
    0.02,
    0.12,
    'stoneware',
    'stoneware',
    0.002,
    'wax',
    0.8,
  )
}

// ---- Chairs ------------------------------------------------------------------------
// Two upholstered chairs behind the doors. Maciet x700–800 shows the form: a back
// that rises in an ogee to 1.11 m, closed sides, a deep front and short tapered
// feet. Their places and the way they face are those of A47195.
function chair(x, z, turn) {
  const frame = pose(x, 0.227, z, 0, turn)
  // Half of the plan from the middle of the back to the end of an arm: across,
  // depth and height over the floor.
  const half = [[0, -0.35, 0.868], [0.1, -0.348, 0.852], [0.2, -0.335, 0.788], [0.29, -0.3, 0.722], [0.36, -0.235, 0.684], [0.4, -0.13, 0.67], [0.413, 0, 0.665], [0.415, 0.14, 0.66], [0.412, 0.27, 0.652]] // prettier-ignore
  const way = new CatmullRomCurve3([...half.slice(1).reverse().map(([a, b, h]) => V(-a, h, b)), ...half.map(([a, b, h]) => V(a, h, b))]).getPoints(72) // prettier-ignore
  const thick = 0.075
  const normal = (i) => {
    const [a, b] = [way[Math.max(0, i - 1)], way[Math.min(way.length - 1, i + 1)]]
    const l = Math.hypot(b.x - a.x, b.z - a.z)
    return [(b.z - a.z) / l, -(b.x - a.x) / l]
  }
  // Across the shell: up the outside, over a round top and down to the seat.
  const section = (h) => [
    [0, 0.15],
    [0.006, 0.4],
    [0.002, h - 0.06],
    ...Array.from({ length: 9 }, (_, i) => {
      const a = (Math.PI * i) / 8
      return [-thick / 2 + (thick / 2) * Math.cos(a), h - thick / 2 + (thick / 2) * Math.sin(a)]
    }),
    [-thick - 0.004, h - 0.1],
    [-thick - 0.018, 0.29],
  ]
  const shell = part('wax', 'velvet', { frame, tint: 1, fill: 0.1 })
  const rings = way.map((p, i) => {
    const [u, w] = normal(i)
    return section(p.y).map(([r, y], k) => shell.v(p.x + r * u, y, p.z + r * w, p.x * 1.3 + p.z, y * 0.9 + k * 0.01, 0.8 + 0.2 * Math.sin(k))) // prettier-ignore
  })
  for (let i = 1; i < rings.length; i++)
    for (let k = 1; k < rings[i].length; k++)
      shell.f(rings[i - 1][k - 1], rings[i][k - 1], rings[i][k], rings[i - 1][k])
  shell.f(...rings[0])
  shell.f(...rings.at(-1).slice().reverse())
  shell.done()
  // Piping follows the top on both sides.
  for (const [r, y] of [[0.001, 0.034], [-thick - 0.001, 0.034]])
    tube(way.map((p, i) => { const [u, w] = normal(i); return V(p.x + r * u, p.y - y, p.z + r * w).applyMatrix4(frame) }), 0.005, 'velvet', { finish: 'wax', sides: 6, tint: 0.55 }) // prettier-ignore
  box(frame.clone().multiply(pose(0, 0.147, 0)), 0.7, 0.13, 0.58, 'velvet', 'velvet', 0.012, 'wax', 0.85)
  box(frame.clone().multiply(pose(0, 0.272, 0.01)), 0.655, 0.085, 0.58, 'velvet', 'velvet', 0.03, 'wax', 1.05) // prettier-ignore
  for (const [a, b] of [[-0.35, 0.24], [0.35, 0.24], [-0.27, -0.26], [0.27, -0.26]]) // prettier-ignore
    lathe(frame.clone().multiply(pose(a, 0, b)), [[0, 0.155], [0.032, 0.155], [0.03, 0.12], [0.017, 0], [0, 0]], 'lacquer', 4, 'gloss', 1.5) // prettier-ignore
}
chair(-0.65, -1.5, 0.12)
chair(1.057, -1.49, 0.45)

// ---- Vases -------------------------------------------------------------------------
// Profiles are half widths and heights in pixels of the plate, from the foot.
function vase(
  px,
  py,
  floor,
  profile,
  k,
  region,
  { finish = 'glaze', tint = 1, sides = 40, y = floor, z, turn = Math.PI } = {},
) {
  const wide = k * Math.max(...profile.map((p) => p[0]))
  const spot = z === undefined ? behind(foot(px, py, floor), wide, k * profile[1][0]) : wall(px, py, z)
  const n = profile.length
  const line = new CatmullRomCurve3(profile.map(([r, h]) => V(r, h, 0)), false, 'centripetal').getPoints(n * 5) // prettier-ignore
  const high = Math.max(...line.map((p) => p.y))
  const o = part(finish, region, { frame: pose(spot.x, y, spot.z, 0, turn), tint, fill: 0.15 })
  const rows = line.map((p) =>
    Array.from({ length: sides + 1 }, (_, i) => {
      const a = (2 * Math.PI * i) / sides,
        r = Math.max(0, p.x) * k
      return o.v(r * Math.sin(a), p.y * k, r * Math.cos(a), i / sides, 1 - p.y / high)
    }),
  )
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < sides; i++) o.f(rows[j - 1][i], rows[j - 1][i + 1], rows[j][i + 1], rows[j][i])
  o.done()
  return spot
}
const m = 0.0046 // metres to a pixel of the Maciet plate, inside the cases
// White tin-glazed jar with a turned lip, left case.
vase(386, 1469, bed, [[0, 0], [9.6, 0.1], [10.2, 2.4], [13, 8], [17.8, 16], [21.4, 24], [22.4, 31], [20.6, 39], [15, 45.6], [8.8, 48.6], [8.2, 50], [9.2, 51.6], [8.9, 52.6], [7, 52], [6.6, 47], [0, 44]], m, 'tin', { finish: 'gloss', tint: 1.18 }) // prettier-ignore
// Slender white bottle, middle case.
vase(677, 1462, bed, [[0, 0], [5.8, 0.1], [6.4, 3], [7.3, 11], [7.7, 20], [7.3, 30], [5.8, 37], [4.2, 42], [3.5, 45], [3.1, 45.4], [2.6, 44], [2.4, 38], [0, 36]], m, 'porcelain', { tint: 1 }) // prettier-ignore
// The blue jar with its white collar.
vase(831, 1470, bed, [[0, 0], [8.2, 0.1], [9, 1.6], [11, 9], [12.5, 18], [13, 26], [12.2, 33], [9.4, 38.4], [5.6, 41], [3.4, 42], [3, 45], [3.4, 46.8], [2.8, 47], [2.4, 44], [0, 41]], m, 'jar', { tint: 1.05, turn: Math.PI + 0.2 }) // prettier-ignore
// Dark round pot behind the middle stile, and the black bowl before the statue.
vase(757, 1470, bed, [[0, 0], [8, 0.1], [13, 4], [16.4, 11], [16.6, 18], [13, 25], [7, 29], [5.4, 30], [5.2, 31], [4, 30.4], [0, 27]], m, 'maroon', { tint: 1, finish: 'gloss' }) // prettier-ignore
vase(787, 1473, bed, [[0, 0], [6.2, 0.1], [6.8, 1], [7.7, 5], [8.5, 8.2], [9.5, 8.9], [9.4, 9.5], [8.2, 9], [6.4, 2.4], [0, 1.8]], m, 'maroon', { tint: 0.8 }) // prettier-ignore
// Little covered dish with a knob, left case.
vase(293, 1472, bed, [[0, 0], [5.4, 0.1], [6, 1.2], [8.6, 4.4], [9.6, 8], [9, 8.8], [6, 11], [2, 12.4], [1.4, 13], [2.1, 14.2], [1.7, 15.8], [0, 16.2]], m, 'ivory', { tint: 1.1 }) // prettier-ignore
// Right case: a tall dark vase with a gilt climber, and a shouldered one.
vase(1180, 1462, bed, [[0, 0], [10, 0.1], [11, 4], [12.6, 26], [15, 60], [17.4, 100], [17, 122], [14, 134], [11.4, 140], [12.4, 145], [11.6, 146], [9.6, 141], [0, 128]], 0.0036, 'climber', { finish: 'lustre', tint: 1.15, turn: -1.5 }) // prettier-ignore
vase(1229, 1462, bed, [[0, 0], [7, 0.1], [7.6, 4], [10.4, 18], [12.2, 32], [11.8, 44], [9, 52], [4.6, 56], [3.8, 59], [6, 63], [6.4, 64.4], [5.4, 64], [2.8, 58], [0, 55]], 0.00372, 'lacquer', { tint: 1.6 }) // prettier-ignore
// Stoneware bottle on the floor behind the left door, Maciet x380–415, y1195–1234.
vase(486, 1757, 0.227, [[0, 0], [10, 0.1], [15.4, 4], [17.7, 14], [16.2, 24], [10, 31.4], [3.9, 35], [2.4, 36.4], [2.9, 38.6], [2.4, 39], [1.6, 36], [0, 33]], 0.0068, 'bottle', { finish: 'gloss', turn: -1.2, z: -1.3, y: 0.227 }) // prettier-ignore

// ---- Small things ------------------------------------------------------------------
const slab = (
  px,
  py,
  w,
  h,
  d,
  region,
  { y = bed, z, turn = 0, lean = 0, tint = 1, finish = 'wax' } = {},
) => {
  const s = z === undefined ? behind(foot(px, py, y), Math.min(w, 0.12) / 2, d / 2) : wall(px, py, z)
  box(
    pose(s.x, y, s.z, lean, turn),
    w,
    h,
    d,
    region,
    region,
    Math.min(0.0012, h / 3, d / 3),
    finish,
    tint,
  )
}
// Dark leather case propped open behind the dancer, a white label on its edge.
{
  const s = behind(foot(313, 1462, bed), 0.12, 0.014)
  const frame = pose(s.x, bed, s.z, -0.22, 0.18)
  box(frame, 0.2, 0.17, 0.028, 'leather', 'leather', 0.003, 'gloss')
  for (const x of [-0.068, -0.052, 0.034, 0.05])
    box(
      frame.clone().multiply(pose(x, 0.0006, 0)),
      0.006,
      0.1705,
      0.031,
      'ink',
      'ink',
      0.001,
      'gloss',
      1.5,
    )
  box(frame.clone().multiply(pose(-0.022, 0.148, 0.0165, 0, 0, -0.5)), 0.052, 0.011, 0.002, 'white', 'white', 0.0005, 'wax', 1.1) // prettier-ignore
}
// Cards and an open booklet on the bed of the middle case.
slab(809, 1475, 0.032, 0.036, 0.0016, 'white', { lean: -0.3, turn: 0.1, tint: 1.08 })
slab(713, 1468, 0.075, 0.004, 0.05, 'white', { turn: 0.35, tint: 1.02 })
slab(738, 1470, 0.066, 0.02, 0.045, 'ivory', { turn: -0.2, tint: 1.1 })
slab(872, 1468, 0.09, 0.004, 0.018, 'ink', { turn: 0.3, finish: 'gloss' })
// Left case, lower shelf: a card on a stand, and the row of small white boxes
// with a dark motif on each that Maciet shows at x206–278.
{
  const y = 1.391,
    z = -0.41
  for (const [px, lean] of [
    [327, 0.2],
    [343, -0.16],
  ]) {
    // prettier-ignore
    const s = wall(px, 1322, z)
    box(
      pose(s.x, y, z, -0.25, lean, lean * 0.6),
      0.062,
      0.105,
      0.006,
      'white',
      'white',
      0.0015,
      'wax',
      0.95,
    )
  }
  for (let i = 0; i < 6; i++) {
    const s = wall(310 + 12.5 * i, 1322, z + 0.07),
      frame = pose(s.x, y, z + 0.07, 0, 0.1 * Math.sin(3 * i))
    box(frame, 0.038, 0.03 + 0.004 * (i % 2), 0.03, 'white', 'white', 0.0015, 'wax', 1.02)
    figure(egg([0, 1.6, 1.46], [0.8, 0.62, 0.16]), frame, 0.12, 'lilac', { finish: 'gloss', tint: 0.7 })
  }
  // Scent flasks either side of the couple.
  for (const px of [311, 366]) {
    const s = wall(px, 1252, -0.4)
    lathe(pose(s.x, 1.643, -0.4), [[0, 0.062], [0.003, 0.061], [0.0045, 0.056], [0.003, 0.051], [0.0035, 0.04], [0.013, 0.03], [0.0155, 0.018], [0.013, 0.004], [0.012, 0], [0, 0]], 'lilac', 16, 'glaze', 0.9) // prettier-ignore
  }
}
// Right case. Little dishes at the ends of the shelves.
for (const [px, py, y] of [
  [1165, 1245, 1.643],
  [1163, 1318, 1.391],
  [1184, 1318, 1.391],
  [1233, 1320, 1.391],
]) {
  // prettier-ignore
  const s = wall(px, py, -0.4)
  lathe(pose(Math.min(s.x, 1.725), y, -0.4), [[0, 0.004], [0.012, 0.006], [0.018, 0.017], [0.019, 0.017], [0.016, 0.004], [0.011, 0], [0, 0]], 'porcelain', 18, 'glaze', 1) // prettier-ignore
}
{
  // An oval dish leans on its rim and rises to the right, in rings of lilac.
  const s = wall(1218, 1316, -0.44)
  s.x = Math.min(s.x, 1.685)
  const frame = pose(s.x, 1.391 + 0.0535, s.z, 1.32, 0, 0).multiply(pose(0, 0, 0, 0, 0.35)).scale(V(1.12, 1, 0.94)) // prettier-ignore
  const rings = [
    [0.0575, 0.012],
    [0.05, 0.0085],
    [0.04, 0.0045],
    [0.029, 0.0025],
    [0.016, 0.0015],
    [0, 0.001],
  ]
  for (let i = 1; i < rings.length; i++)
    lathe(frame, [rings[i - 1], rings[i]], ['lilac', 'porcelain', 'lilac', 'lilac', 'porcelain'][i - 1], 44, 'glaze', [1, 0.86, 0.8, 0.62, 0.8][i - 1]) // prettier-ignore
  lathe(
    frame,
    [
      [0, -0.003],
      [0.02, -0.003],
      [0.056, 0.0095],
      [0.0575, 0.012],
    ],
    'porcelain',
    44,
    'glaze',
    0.9,
  )
}
// On the dark table at the back: a black drum, a gilt nude seated against it,
// and a group of small pots. A47195 x722–865, y1355–1400.
{
  const y = 0.983,
    z = -1.72
  const at = (px) => wall(px, 1400, z).x
  lathe(pose(at(822), y, z - 0.03), [[0, 0.198], [0.09, 0.198], [0.096, 0.194], [0.097, 0.186], [0.092, 0.182], [0.092, 0.016], [0.097, 0.012], [0.097, 0], [0, 0]], 'lacquer', 44, 'lustre', 1.4) // prettier-ignore
  const k = 0.62,
    p = (x, h, d) => v(x, h, 690, 1110, d, k)
  const nude = joined(
    [
      body([[1.4, -1, 0, 2.5, 2.2], [4, -2, 0, 2.2, 2], [8, -3.4, 0, 1.8, 1.7], [11.5, -3, 0, 2.2, 1.8], [13.4, -2, 0, 1.6, 1.4], [14.2, -1.6, 0, 0.8, 0.8]]), // prettier-ignore
      limb([-1.6, 13.8, 0], p(688.6, 1088, 0.2), 0.75, 0.7),
      egg(p(685.4, 1084, -0.2), [1.8, 1.6, 1.7]),
      limb([-2.2, 12.6, 1.4], [-1.6, 7.8, 2.6], 0.8, 0.65),
      limb([-1.6, 7.8, 2.6], [1.8, 5, 2.4], 0.62, 0.4),
      limb([-0.6, 2.6, 0.8], p(696, 1101, 1.4), 1.5, 1),
      limb(p(696, 1101, 1.4), p(702, 1107, 1.6), 0.95, 0.5),
      limb(p(702, 1107, 1.6), p(706, 1108, 1.8), 0.5, 0.32),
      limb([-0.6, 2, -0.8], p(699, 1106, -0.8), 1.5, 0.9),
      limb(p(699, 1106, -0.8), p(708, 1108.4, -0.6), 0.85, 0.42),
    ],
    0.7,
  )
  const frame = pose(at(850), y + 0.012, z + 0.06, 0, -0.1)
  figure(nude, frame, 0.26, 'bronze', { finish: 'lustre', tint: 1.9 })
  head(p(689.6, 1085.6, 0.3), 4.2, frame, 'bronze', { turn: 1.1, nod: 0.2, finish: 'lustre', tint: 1.9 })
  box(pose(at(851), y, z + 0.06, 0, -0.1), 0.17, 0.012, 0.085, 'lacquer', 'lacquer', 0.002, 'glaze', 1.6)
  for (const [px, r, h, tint] of [[716, 0.036, 0.05, 1.5], [730, 0.045, 0.075, 1.2], [745, 0.034, 0.058, 1.8]]) // prettier-ignore
    lathe(pose(at(px), y, z + 0.05), [[0, h * 0.86], [r * 0.5, h * 0.9], [r * 0.6, h], [r * 0.68, h * 0.98], [r * 0.62, h * 0.86], [r, h * 0.6], [r * 0.9, h * 0.26], [r * 0.5, 0], [0, 0]], 'stoneware', 26, 'glaze', tint * 0.6) // prettier-ignore
}

// ---- Papers ------------------------------------------------------------------------
// Sprigged paper lines the niches of the rear wall and the backs of the cases.
function sheet(region, x0, x1, y0, y1, z, wide, high, { finish = 'goods', tint = 1, from = 0 } = {}) {
  const o = part(finish, region, { tint, fill: 0.1 })
  const nx = Math.max(1, Math.ceil(((x1 - x0) / wide) * 2)),
    ny = Math.max(1, Math.ceil(((y1 - y0) / high) * 2))
  kit.grid(
    o,
    nx,
    ny,
    (u, t) => [x0 + (x1 - x0) * u, y1 + (y0 - y1) * t, z],
    (u, t) => [from + ((x1 - x0) / wide) * u, ((y1 - y0) / high) * t],
  )
  o.done()
}
sheet('paper', -0.33, 0.464, 1.498, 2.42, -2.19, 0.82, 1.64)
sheet('paper', -1.17, -0.51, 1.498, 2.3, -2.155, 0.82, 1.64, { from: 0.08 })
sheet('paper', 0.64, 1.17, 1.498, 2.3, -2.155, 0.82, 1.64, { from: 0.3 })
// The printed notice on both side plinths, 330 by 240 mm.
for (const s of both) {
  const [a, b] =
    s < 0 ? [V(-1.76, 0, 0.085), V(-1.229, 0, -0.319)] : [V(1.269, 0, -0.319), V(1.766, 0, 0.085)]
  const l = a.distanceTo(b),
    w = 0.352,
    h = w * (520 / 720)
  const turn = Math.atan2(-(b.z - a.z), b.x - a.x)
  const frame = pose((a.x + b.x) / 2, 0, (a.z + b.z) / 2, 0, turn)
  const left = s < 0 ? -l / 2 + 0.07 : l / 2 - w - 0.04
  const o = part('goods', 'notice', { frame, fill: 1, tint: 1.3 })
  kit.grid(o, 1, 1, (u, t) => [left + w * u, 0.795 - h * t, 0.0016])
  o.done()
}

bake(new URL('../../src/places/bridge/shops/acropole.bin', import.meta.url), {
  finishes: ['steel', 'iron', 'forge', 'wax', 'glaze', 'gloss', 'goods', 'lustre'],
  low: V(-1.95, 0.2, -2.4),
  dims: [178, 142, 118],
  below: (q, p) => (p.y > bed - 0.01 && p.z > -0.8 ? q.y < bed - 0.03 : q.y < 0.21),
})
