// Tétard Frères, silversmiths, plot 21. Bakes src/places/bridge/shops/tetard.bin: the beaten iron
// front and the silver and crystal in the window, measured from MAD EALP 0 221,
// a plate taken square on. Nothing of the plate is copied.
import { CatmullRomCurve3, Matrix4 } from 'three'
import { V } from './cloth.mjs'
import { pose, on, stock } from './parts.mjs'
import { lattice } from './tetard_lattice.mjs'

const kit = stock(new URL('./tetard.json', import.meta.url))
const { part, grid, box, tube, random, bake } = kit
const both = [-1, 1]

// ---- The plate ---------------------------------------------------------------------
// 2000 by 1491 pixels, in the frame of the shop. See research/atlas/tetard.md.
const far = 4.9,
  f = 583 * far,
  level = 2.2627
export const at = (px, py, z = 0) =>
  V(((px - 1003) * (far - z)) / f, level + ((1221.8 - py) * (far - z)) / f, z)
const size = (n, z = 0) => (n * (far - z)) / f
const door = -0.56

// ---- Beaten iron -------------------------------------------------------------------
const forges = ['steel', 'iron', 'forge']
let turn = 0
// A bar laid along a line in the plane of the front. Every blow of the hammer
// leaves a hollow with a raised edge across it. width(t) in metres.
function beaten(
  points,
  width,
  {
    front = 0.012,
    deep = 0.02,
    blow = 0.0062,
    bite = 0.0022,
    print = 'iron',
    finish,
    wave,
    skew = 0,
    tint = 1,
  } = {},
) {
  const curve = points.length > 2 ? new CatmullRomCurve3(points, false, 'centripetal') : null
  const length = curve ? curve.getLength() : points[0].distanceTo(points[1])
  const n = Math.max(2, 2 * Math.round(length / blow))
  // Painted bar is even. On beaten iron no two blows are equally far apart or as deep.
  const plain = print === 'white' || print === 'steel'
  const line = Array.from({ length: n + 1 }, (_, i) => {
    const t = (i + (plain || !i || i === n ? 0 : 0.7 * (random() - 0.5))) / n
    return curve ? curve.getPointAt(t) : points[0].clone().lerp(points[1], t)
  })
  finish ??= forges[turn++ % 3]
  const o = part(finish, print, { fill: 0.35, tint }),
    e = part(finish, print, { fill: 0.35, tint })
  const w = typeof width === 'function' ? width : () => width
  let dent = 0
  const from = 0.4 * random()
  // The face, then its two sides, so that every arris stays sharp.
  const face = [],
    sides = [[], []]
  line.forEach((p, i) => {
    // Ridges are rubbed bright, hollows stay dark.
    const glint = plain ? 1 : i % 2 ? 0.55 + 0.4 * random() : 1.2 + 0.9 * random() ** 2
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(n, i + 1)]
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const tx = (b.x - a.x) / l,
      ty = (b.y - a.y) / l
    if (i % 2) dent = bite * (0.6 + 0.8 * random())
    const low = i % 2 ? dent : 0
    const half = (w(i / n) / 2) * (1 + (i % 2 ? 0.035 : -0.03) + 0.03 * (random() - 0.5))
    const lift = wave ? wave(i / n, length) : 0
    const v = (o, s, z, k, shade) => {
      const lean = skew * s * half
      return o.v(
        p.x - ty * s * half + tx * lean,
        p.y + tx * s * half + ty * lean,
        z,
        from + k,
        i / 26,
        shade,
      )
    }
    const top = (s) => front + lift - low * (s ? 0.55 : 1) - (s ? Math.min(0.0016, 0.12 * half) : 0)
    face.push([-1, 0, 1].map((s) => v(o, s, top(s), 0.24 * (s + 1), glint)))
    if (i % 2 && i !== n) return
    for (const k of [0, 1]) {
      const s = 2 * k - 1
      sides[k].push([v(e, s, top(s), 0, 0.9), v(e, s, front - deep, 0.2, 0.7)])
    }
  })
  for (let i = 1; i <= n; i++)
    for (let k = 0; k < 2; k++) o.f(face[i - 1][k + 1], face[i - 1][k], face[i][k], face[i][k + 1])
  for (const [k, r] of sides.entries())
    for (let i = 1; i < r.length; i++) {
      const q = [r[i - 1][0], r[i - 1][1], r[i][1], r[i][0]]
      e.f(...(k ? q.reverse() : q))
    }
  for (const i of [0, sides[0].length - 1]) {
    const q = [sides[0][i][0], sides[0][i][1], sides[1][i][1], sides[1][i][0]]
    e.f(...(i ? q : q.reverse()))
  }
  o.done()
  e.done()
}
const pairs = (list, map = (x, y) => [x, y], z = 0) =>
  Array.from({ length: list.length / 2 }, (_, i) => at(...map(list[2 * i], list[2 * i + 1]), z))
const run = (x, y, u, v, w, o = {}) => beaten([at(x, y, o.at), at(u, v, o.at)], size(w), o)

// ---- The sign ----------------------------------------------------------------------
// Canvas in the frame, lit through from the river side. The casing of the shop
// stands behind its middle and keeps the light from it, so the pale letters show
// on a dark ground. Edges of that shade, and of the darker part at the top where
// the casing slopes back, are read from the plate.
{
  const o = part('cloth', 'canvas', { fill: 0.72 })
  const [top, foot] = [176, 730]
  const through = (rows) => (y) => {
    let i = 1
    while (i < rows.length - 1 && y > rows[i][0]) i++
    const [[a, p], [b, q]] = [rows[i - 1], rows[i]]
    return p + ((q - p) * (y - a)) / (b - a)
  }
  const left = through([[176, 532], [340, 556], [470, 570], [580, 585], [730, 612]]) // prettier-ignore
  const right = through([[176, 1512], [340, 1484], [470, 1465], [580, 1444], [730, 1424]]) // prettier-ignore
  const soft = 3
  const cols = [
    ...Array.from({ length: 6 }, (_, i) => (y) => 158 + ((left(y) - soft - 158) * i) / 5),
    ...Array.from({ length: 65 }, (_, i) => (y) => left(y) + soft + ((right(y) - left(y) - 2 * soft) * i) / 64), // prettier-ignore
    ...Array.from({ length: 6 }, (_, i) => (y) => right(y) + soft + ((1848 - right(y) - soft) * i) / 5), // prettier-ignore
  ]
  const lines = [176, 230, 270, 284, 292, 300, 308, 316, 324, 332, 340, 343, 347, 380, 420, 470, 520, 580, 630, 680, 730] // prettier-ignore
  const shade = (x, y, i) => {
    if (i < 6 || i > 70) return 1
    // Where the casing slopes back it is darker still, with a slanting edge at each side.
    const slope = Math.min((x - 640) / 2.25, (1350 - x) / 2.1) + 285
    const deep = y < 344 && y < slope ? 1 : 0
    // The cloth is seamed over the two uprights behind it.
    const seam = Math.exp(-(((x - 783) / 9) ** 2)) + Math.exp(-(((x - 1216) / 9) ** 2))
    return (deep ? 0.065 : 0.125) * (1 - 0.2 * seam) * (1 + 0.08 * Math.sin(x * 0.021 + y * 0.013))
  }
  grid(o, cols.length - 1, lines.length - 1, (u, v) => {
    const i = Math.round(u * (cols.length - 1)),
      y = lines[Math.round(v * (lines.length - 1))]
    const x = cols[i](y)
    const p = at(x, y, -0.018)
    return [p.x, p.y, p.z, 0, 0, shade(x, y, i)]
  }, (u, v) => {
    const y = lines[Math.round(v * (lines.length - 1))]
    return [(4 * (cols[Math.round(u * (cols.length - 1))](y) - 158)) / 1690, (1.4 * (y - top)) / (foot - top)]
  }) // prettier-ignore
  o.done()
}
// Four mouldings step in from the masonry.
for (const [l, t, r, b, w, front] of [
  [155, 166, 1852, 733, 21, 0.034],
  [170, 183, 1838, 716, 5, 0.022],
  [176, 189, 1832, 710, 4, 0.03],
]) {
  const o = { front, deep: front + 0.02, bite: w > 10 ? 0.0022 : 0.0008 }
  run(l - w / 2, t, r + w / 2, t, w, o)
  run(l - w / 2, b, r + w / 2, b, w, o)
  run(l, t, l, b, w, o)
  run(r, t, r, b, w, o)
}
const mirror = {
  tl: (x, y) => [x, y],
  bl: (x, y) => [x, 909 - y],
  tr: (x, y) => [2009 - x, y - 5],
  br: (x, y) => [2008 - x, 908 - y],
}
const mid = [247, 277]
// How far each turn of the large scroll lies from its middle, a quarter turn
// apart: over the top, left, below, right.
const reach = [78, 72, 65.5, 56, 54, 50, 45, 39, 35, 30, 26, 20, 17, 13, 10, 7.5, 5.5, 3]
const large = [
  584, 323, 530, 313.5, 500, 305, 470, 294, 440, 281, 410, 264.5, 380, 246.5, 350, 229, 320, 215, 285,
  203.5,
]
for (let i = 0; i < reach.length * 3 - 2; i++) {
  const k = i / 3,
    j = Math.floor(k)
  const r = reach[j] + (reach[Math.min(j + 1, reach.length - 1)] - reach[j]) * (k - j)
  const a = Math.PI / 2 + (k * Math.PI) / 2
  large.push(mid[0] + r * Math.cos(a), mid[1] - r * Math.sin(a))
}
const small = [603, 303, 585, 298, 566, 289, 547, 278, 520, 261, 493, 239, 473, 220, 453, 205, 433, 197, 417, 197, 401, 205, 392, 219, 391, 234, 398, 247, 412, 253, 427, 249, 436, 236, 433, 223, 422, 216.5, 410, 221, 405, 232, 410, 241, 419, 243, 426, 237, 425, 229, 416, 227, 413, 234, 418, 237] // prettier-ignore
for (const [name, map] of Object.entries(mirror)) {
  const scroll = { front: 0.02, deep: 0.026, blow: 0.0068, bite: 0.0026 }
  beaten(
    pairs(large, map),
    (t) =>
      size(
        t < 0.09
          ? 4 + 12 * (t / 0.09) ** 0.7
          : t < 0.16
            ? 16
            : 16 - 4.2 * Math.min(1, (t - 0.16) / 0.14) - 5.5 * Math.max(0, (t - 0.68) / 0.32),
      ),
    scroll,
  )
  beaten(pairs(small, map), (t) => size(12.5 - 6.5 * Math.max(0, (t - 0.35) / 0.65)), scroll)
  // Star rings of round bar, wound like a rope and passed over and under.
  for (const [i, star] of lattice[name].entries())
    beaten(pairs(star), size(6.6), {
      front: 0.007 + 0.0022 * (i % 3),
      deep: 0.011,
      blow: 0.0074,
      bite: 0.002,
      skew: 0.5,
      wave: (t, l) => 0.0022 * Math.sin((t * l) / 0.019),
    })
}
// The field of white spirals at either end: middle, reach and turns of each.
const curls = [
  [183, 417, 14.5, 1.9], [224, 423, 20, 2.5], [264, 421, 17.5, 2.3], [289, 416, 13.5, 2], [327, 422, 20, 2.4],
  [359, 412, 12.5, 2], [390, 421, 18.5, 2.2], [184, 441, 15, 2], [214, 461, 16, 1.8], [247, 453, 19, 2],
  [293, 449, 19.5, 2.2], [325, 454, 16, 2], [361, 453, 21.5, 2.4], [395, 456, 15.5, 2], [185, 474, 16, 2],
  [235, 486, 20, 2.4], [268, 469, 15, 1.8], [307, 481, 20.5, 2.3], [348, 487, 18, 2.1], [386, 488, 20, 2.2],
  [177, 499, 9, 1], [205, 497, 13.5, 1.4], [276, 495, 13, 1.8],
] // prettier-ignore
for (const s of both)
  for (const [i, [x, y, r, turns]] of curls.entries()) {
    const n = Math.ceil(turns * 14),
      list = []
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        a = -0.45 + 2 * Math.PI * turns * t
      const q = r * (1.12 - 1.02 * t ** 0.86)
      const X = x + q * Math.cos(a),
        Y = Math.max(404, Math.min(507, y - q * Math.sin(a)))
      list.push(s < 0 ? X : 2010 - X, Y)
    }
    beaten(pairs(list), size(4.3), {
      front: 0.004 + 0.0025 * (i % 3), deep: 0.018, blow: 0.011, bite: 0.0004, print: 'white', finish: 'goods',
    }) // prettier-ignore
  }
// Rails over the whole width, beaten outside the octagon and planed inside it.
for (const y of [397, 512.5]) {
  for (const [a, b] of [[178, 498], [1510, 1830]]) run(a, y, b, y, 10.5, { front: 0.014, deep: 0.03 }) // prettier-ignore
  run(498, y, 1510, y, 10, { front: 0.011, deep: 0.027, blow: 0.09, bite: 0.0002, print: 'steel' })
}
for (const x of [416, 434, 1579, 1595])
  run(x, 402, x, 508, 6.5, { front: 0.011, deep: 0.027, bite: 0.0012 })
// White octagon, its corners mitred, and four fluted clips.
{
  const ring = [
    [497, 368], [715, 238], [1285, 238], [1510, 368], [1510, 542], [1285, 671], [715, 671], [497, 542],
  ] // prettier-ignore
  const inner = ring.map(([x, y]) => [1003.5 + (x - 1003.5) * 0.984, 454.7 + (y - 454.7) * 0.955])
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    // Between the clips the strip is a shade darker.
    const pieces = i === 1 || i === 5 ? [[0, 0.09, 1], [0.09, 0.91, 0.62], [0.91, 1, 1]] : [[0, 1, 1]] // prettier-ignore
    for (const [t, u, tint] of pieces) {
      const o = part('goods', 'white', { fill: 0.5, tint })
      const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
      const [a, b] = [mix(ring[i], ring[j], t), mix(ring[i], ring[j], u)],
        [c, d] = [mix(inner[i], inner[j], t), mix(inner[i], inner[j], u)]
      const face = 0.017
      const steps = Math.max(1, Math.round((8 * Math.hypot(b[0] - a[0], b[1] - a[1])) / 260))
      grid(o, steps, 3, (k, v) => {
        const p = mix(a, b, k), q = mix(c, d, k)
        const row = Math.round(v * 3)
        const e = at(...(row < 2 ? p : q))
        return [e.x, e.y, row === 0 || row === 3 ? -0.016 : face]
      }, (k, v) => [k * steps, v]) // prettier-ignore
      o.done()
    }
  }
  for (const [x, y] of [
    [767, 218],
    [1243, 216],
    [767, 690],
    [1244, 688],
  ])
    // prettier-ignore
    for (let i = 0; i < 3; i++) {
      const a = at(x - 10 + 10 * i, y - 28),
        b = at(x - 10 + 10 * i, y + 28)
      const o = part('goods', 'white', { fill: 0.5 })
      grid(o, 6, 1, (u, v) => {
        const t = Math.PI * u
        return [a.x - 0.0092 * Math.cos(t), v ? b.y : a.y, 0.026 + 0.009 * Math.sin(t)]
      })
      o.done()
      for (const [end, s] of [[a, 1], [b, -1]]) box(pose(a.x, end.y - (s > 0 ? 0.004 : 0), 0.0072), 0.0184, 0.004, 0.054, 'white', 'white', 0.001, 'goods') // prettier-ignore
    }
}
// Letters cut from flat silvered bar, each stroke measured on the plate.
{
  const o = { front: 0.031, deep: 0.02, bite: 0, print: 'white', finish: 'goods' }
  const stroke = (w, ...list) =>
    beaten(pairs(list), size(w), { ...o, blow: list.length > 4 ? 0.005 : 0.03 })
  const line = (w, x, y, u, v) => stroke(w, x, y, u, v)
  for (const x of [595, 821]) {
    line(9, x - 43, 409, x + 43, 409)
    line(9, x, 409, x, 508)
  }
  for (const [x, foot] of [
    [683, true],
    [1341, false],
  ]) {
    // prettier-ignore
    line(9, x, 404.5, x, 509)
    line(9, x, 409, x + 60, 409)
    line(9, x, 445, x + 53, 445)
    if (foot) line(9, x, 504.5, x + 75, 504.5)
  }
  line(9, 878, 508, 921, 405)
  line(9, 921, 405, 970, 508)
  line(8, 889, 481, 958, 481)
  line(9, 1015, 404.5, 1015, 508)
  stroke(9, 1015, 409, 1052, 409, 1068, 413, 1082, 423, 1091, 439, 1093, 452, 1089, 465, 1079, 476, 1065, 481, 1015, 481) // prettier-ignore
  stroke(8, 1059, 480, 1068, 495, 1077, 503, 1088, 508, 1097, 507, 1104, 502)
  line(9, 1151, 404.5, 1151, 509)
  stroke(9, 1151, 409, 1180, 409, 1199, 414, 1216, 427, 1226, 445, 1227, 465, 1220, 482, 1208, 495, 1187, 504, 1151, 505) // prettier-ignore
  stroke(5.5, 1424, 438, 1424, 404, 1427, 411, 1434, 405, 1442, 404, 1448, 409, 1447, 416, 1441, 416)
  stroke(5.5, 1448, 466, 1440, 469, 1431, 468, 1425, 461, 1425, 449, 1431, 441, 1440, 438, 1447, 444, 1448, 451, 1425, 451) // prettier-ignore
  stroke(5.5, 1450, 472, 1446, 467, 1438, 473, 1442, 491, 1441, 499, 1434, 506, 1426, 505, 1424, 500, 1428, 496) // prettier-ignore
}

// ---- Posts and lights below --------------------------------------------------------
const foot = 0.46
const under = (y, z = 0) => 1221.8 + ((level - y) * f) / (far - z)
const sill = under(foot)
run(147, 733, 1861, 733, 31, { front: 0.036, deep: 0.05 })
const bark = { print: 'bark', blow: 0.013, bite: 0.0038, front: 0.03, deep: 0.07 }
for (const s of both) {
  const X = (x) => (s < 0 ? x : 2008 - x)
  run(X(151), 750, X(151), sill + 60, 13, { front: 0.03, deep: 0.05 })
  run(X(163), 750, X(163), sill, 5, { front: 0.02, deep: 0.03, bite: 0.0008 })
  run(X(428), 748, X(428), sill + 60, 28, bark)
  run(X(410), 748, X(410), sill, 4, { front: 0.016, deep: 0.02, bite: 0.0006 })
  run(X(168), 757, X(408), 757, 5, { front: 0.018, deep: 0.03, bite: 0.0006 })
  // Two upright bars, and fluted strips in the head and beside them.
  for (const x of [195, 373]) run(X(x), 796, X(x), sill, 9, { ...bark, blow: 0.01, bite: 0.002, front: 0.016, deep: 0.024 }) // prettier-ignore
  const drop = (x) => 794 + 14 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - 195) / 178))) ** 1.4
  for (const x of [177, 197, 215, 232, 249.5, 267, 285, 302, 319.5, 338, 355, 372.5, 391])
    run(X(x), 760, X(x), x < 190 || x > 380 ? 982 : drop(x), 6.4, {
      front: 0.008, deep: 0.014, blow: 0.05, bite: 0.0003, print: 'white', finish: 'goods',
    }) // prettier-ignore
  for (const x of [184, 385]) run(X(x), 812, X(x), 982, 3, { front: 0.004, deep: 0.01, blow: 0.05, bite: 0.0002, print: 'white', finish: 'goods' }) // prettier-ignore
  for (const [a, b] of [[165, 192], [377, 409]]) run(X(a), 986, X(b), 986, 6, { front: 0.012, deep: 0.02, bite: 0.0012 }) // prettier-ignore
  // Carved yoke, thick in the middle, a curl at each end.
  const end = [181, 806, 188, 802, 194, 807, 186, 814, 174, 813, 167, 805, 174, 796, 187, 792.5]
  const back = Array.from({ length: 8 }, (_, i) => [569 - end[14 - 2 * i], end[15 - 2 * i]]).flat()
  const yoke = [
    ...end,
    205,
    793.5,
    232,
    800,
    258,
    807,
    284.5,
    809.5,
    311,
    807,
    337,
    800,
    364,
    793.5,
    ...back,
  ]
  beaten(
    pairs(yoke).map((p) => (s < 0 ? p : V(-p.x, p.y, p.z))),
    (t) => size(4.5 + 8 * Math.sin(Math.PI * t) ** 3),
    { front: 0.03, deep: 0.024, blow: 0.007, bite: 0.0024, print: 'bark' },
  )
  // Jambs of the door, and the bars of the slanting lights.
  const jamb = at(799.5, 0, door).x * -s
  const post = (x, z, w, d) => {
    const o = part('forge', 'bark', { fill: 0.3 })
    const n = 190
    const rows = Array.from({ length: n + 1 }, (_, i) => {
      const y = 3.06 - ((3.06 - 0.3) * i) / n
      const c = i % 2 ? 0.0032 * (0.5 + random()) : 0
      return [[-1, -1], [-1, 0.9], [-0.86, 1], [0, 1], [0.86, 1], [1, 0.9], [1, -1]].map(([u, v], k) =>
        o.v(x + (u * w) / 2, y, z + (v * d) / 2 - (v > 0 ? c * (0.6 + 0.8 * random()) : 0), k / 7, i / 18, i % 2 ? 0.72 : 1.1),
      )
    }) // prettier-ignore
    for (let i = 1; i <= n; i++) for (let k = 0; k < 6; k++) o.f(rows[i - 1][k], rows[i][k], rows[i][k + 1], rows[i - 1][k + 1]) // prettier-ignore
    o.done()
  }
  post(jamb, door + 0.012, size(27, door), 0.07)
  const a = V(s * 0.955, 0, -0.012),
    b = V(s * 0.432, 0, door + 0.02)
  // The bars run into the posts at both ends.
  const l = a.distanceTo(b) + 0.06,
    face = Math.atan2(s * (a.z - b.z), Math.abs(a.x - b.x))
  for (const [y, w, d, blow] of [
    [2.7, 0.05, 0.05, 0.0065],
    [2.668, 0.012, 0.036, 0.0065],
    [3.045, 0.03, 0.05, 0.0065],
    [3.016, 0.01, 0.036, 0.0065],
    [0.475, 0.05, 0.068, 0.0065],
  ]) {
    // prettier-ignore
    const o = part('iron', 'iron', { fill: 0.3, frame: pose((a.x + b.x) / 2, y, (a.z + b.z) / 2, 0, -s * Math.abs(face)) }) // prettier-ignore
    const n = 2 * Math.round(l / blow / 2)
    const rows = Array.from({ length: n + 1 }, (_, i) =>
      [[-1, -1], [-0.92, 1], [0.92, 1], [1, -1]].map(([v, z], k) =>
        o.v((i / n - 0.5) * l, (-v * w) / 2, (z * d) / 2 - (i % 2 && z > 0 ? 0.0022 * (0.5 + random()) : 0), k / 4, i / 20, i % 2 ? 0.72 : 1.1),
      ),
    ) // prettier-ignore
    for (let i = 1; i <= n; i++) for (let k = 0; k < 3; k++) o.f(rows[i - 1][k], rows[i - 1][k + 1], rows[i][k + 1], rows[i][k]) // prettier-ignore
    o.done()
  }
}

// ---- The door ----------------------------------------------------------------------
{
  const o = { at: door, front: door + 0.024, deep: 0.02, blow: 0.0062, bite: 0.0024 }
  const go = (w, ...l) => { for (let i = 2; i < l.length; i += 2) run(l[i - 2], l[i - 1], l[i], l[i + 1], w, o) } // prettier-ignore
  go(11.5, 950, 836.5, 1065, 836.5)
  go(7.5, 952, 836, 820, 976, 820, 1011, 948, 1153)
  go(7.5, 1062, 836, 1190, 976, 1190, 1011, 1064, 1153)
  go(12.5, 948, 1151, 1062, 1151)
  run(818, 816, 1196, 816, 12, { ...o, front: door + 0.034, deep: 0.05 })
  for (const [x, y] of [
    [951, 827.5],
    [1062, 827.5],
    [951, 1162],
    [1060, 1162],
  ])
    // prettier-ignore
    knob(at(x, y, door + 0.03), 0.0075, 'iron')
  // A dappled yoke with a curl at each end.
  const end = [838, 1164, 846, 1160, 842, 1170, 828, 1172, 818, 1163, 823, 1152, 840, 1149]
  const back = Array.from({ length: 7 }, (_, i) => [2010 - end[12 - 2 * i], end[13 - 2 * i]]).flat()
  beaten(
    pairs([...end, 880, 1152, 920, 1161, 960, 1171, 1005, 1174, 1050, 1171, 1090, 1161, 1130, 1152, ...back], undefined, door), // prettier-ignore
    (t) => size(6 + 7 * Math.sin(Math.PI * t) ** 2, door),
    { front: door + 0.036, deep: 0.03, blow: 0.0085, bite: 0.0034, skew: 0.35 },
  )
  // Round mirror in a dark band with a thin bright edge and small bosses. It hangs behind the glass of the
  // door, because the street lies over its cords in the plate, on two twisted cords.
  const hang = door - 0.036
  const c = at(1003, 1272.5, hang)
  const R = size(97, hang)
  // Its glass is the shared pane of src/places/bridge/shops/tetard.ts, silvered: it mirrors the shop opposite.
  for (const [r, w, z, print, finish] of [[R - 0.012, 0.003, 0.009, 'silver', 'steel'], [R - 0.001, 0.0095, 0.002, 'lacquer', 'gloss']]) // prettier-ignore
    tube(Array.from({ length: 145 }, (_, i) => V(c.x + r * Math.cos((i * Math.PI) / 72), c.y + r * Math.sin((i * Math.PI) / 72), c.z + z)), w, print, { finish, sides: 8 }) // prettier-ignore
  for (const a of [46, 56, 66, 114, 124, 134, 206, 217, 228, 239, 301, 312, 323, 334]) {
    const t = (a * Math.PI) / 180
    knob(V(c.x + (R + 0.001) * Math.cos(t), c.y + (R + 0.001) * Math.sin(t), c.z + 0.011), 0.0045)
  }
  // The right pair of clips sits a little lower.
  for (const [s, ys] of [
    [-1, [1259, 1281]],
    [1, [1267, 1290]],
  ]) {
    // prettier-ignore
    for (const y of ys) {
      const p = at(1003 + s * 105, y, hang - 0.002)
      box(pose(p.x, p.y - 0.007, p.z), 0.034, 0.013, 0.026, 'silver', 'silver', 0.002, 'silver')
    }
    const foot = at(1003 + s * 108, ys[1] + 18, hang)
    twisted(V(foot.x, 3.04, hang), foot, 0.0046)
    // Tied up below the clips, with the loose end left hanging in a loop.
    for (const [w, h, turn] of [
      [0.0065, 0.024, 0.1],
      [0.0045, 0.02, 0.9],
      [0.006, 0.022, -0.7],
    ])
      // prettier-ignore
      tube(
        Array.from({ length: 25 }, (_, i) => {
          const t = (i * Math.PI) / 12
          return V(
            foot.x + s * 0.002 + w * Math.sin(t) * Math.cos(turn),
            foot.y - h + h * Math.cos(t),
            hang + 0.002 + w * Math.sin(t) * Math.sin(turn),
          )
        }),
        0.0021,
        'canvas',
        { finish: 'goods', sides: 6, tint: 0.13 },
      )
  }
  // The mark of the house.
  const d = part('goods', 'diamond', { fill: 1 })
  const m = at(1003, 994, door + 0.012)
  const w = size(50, door), h = size(35, door) // prettier-ignore
  // Cut to the diamond, so that its corners stay clear.
  const q = [[0, 1], [-1, 0], [0, -1], [1, 0]].map(([x, y]) => d.v(m.x + x * w, m.y + y * h, m.z, 0.5 + x / 2, 0.5 - y / 2)) // prettier-ignore
  d.f(...q)
  d.done()
}
// Three strands laid round each other, 4 mm from one to the next in the plate.
function twisted(from, to, radius) {
  const length = from.distanceTo(to),
    n = Math.round(length / 0.00135)
  for (const start of [0, 1, 2]) {
    const strand = Array.from({ length: n + 1 }, (_, i) => {
      const a = ((i / n) * length * 2 * Math.PI) / 0.0125 + (start * 2 * Math.PI) / 3
      const p = from.clone().lerp(to, i / n)
      return p.set(p.x + 0.48 * radius * Math.cos(a), p.y, p.z + 0.48 * radius * Math.sin(a))
    })
    tube(strand, 0.52 * radius, 'canvas', { finish: 'goods', sides: 6, tint: 0.17 })
  }
}
function knob(p, r, metal = 'silver') {
  const o = part(metal, metal)
  grid(o, 10, 4, (u, v) => {
    const a = 2 * Math.PI * u, b = (v * Math.PI) / 2 // prettier-ignore
    return [p.x + r * Math.cos(a) * Math.cos(b), p.y + r * Math.sin(a) * Math.cos(b), p.z + r * 0.8 * Math.sin(b)]
  }, (u, v) => [u, v]) // prettier-ignore
  // Rows run outward to the front, so the winding is turned here.
  for (let i = 0; i < o.g.index.length; i += 3)
    [o.g.index[i], o.g.index[i + 1]] = [o.g.index[i + 1], o.g.index[i]]
  o.done()
}

// ---- Shelves -----------------------------------------------------------------------
// Two of them show in the plate, 40 cm apart, on slotted uprights.
export const depth = -0.72
const span = 583 * far / (far - depth) // prettier-ignore
const shelf = [level - (1271.5 - 1221.8) / span, level - (1478 - 1221.8) / span]
export const shelves = [shelf[0], shelf[1], 2 * shelf[1] - shelf[0], 3 * shelf[1] - 2 * shelf[0]]
for (const s of both) {
  // The shelves follow the slanting glass: pieces in the outer lights stand so far
  // to the side in the plate that they can only be close behind it.
  for (const y of shelves) {
    const plan = [[1.435, -1.45], [1.435, -0.075], [0.955, -0.075], [0.474, -0.565], [0.474, -1.45]].map(([x, z]) => V(s * x, 0, z)) // prettier-ignore
    if (s < 0) plan.reverse()
    for (const [h, tint] of [
      [0, 1],
      [-0.011, 0.6],
    ]) {
      // prettier-ignore
      const o = part('gloss', 'lacquer', { tint })
      const ids = plan.map((p) => o.v(p.x, y + h, p.z, p.x, p.z))
      o.f(...(h ? ids : ids.reverse()))
      o.done()
    }
    for (const [i, a] of plan.entries()) {
      const b = plan[(i + 1) % 5],
        o = part('gloss', 'lacquer', { tint: 1.3 })
      const q = [[a, 0], [a, -0.011], [b, -0.011], [b, 0]].map(([p, h], k) => o.v(p.x, y + h, p.z, k, 0.5)) // prettier-ignore
      o.f(...q.reverse())
      o.done()
    }
  }
  for (const x of [0.52, 0.72, 0.99, 1.4]) {
    // Punched steel standards against the back wall.
    const y0 = 0.76,
      h = 2.2
    box(pose(s * x, y0, -1.458), 0.026, h, 0.014, 'steel', 'steel', 0.001, 'steel')
    for (let y = y0 + 0.03; y < y0 + h - 0.03; y += 0.05) {
      const o = part('gloss', 'lacquer', { fill: 1, tint: 0.4 })
      grid(o, 1, 1, (u, v) => [s * x + (u - 0.5) * 0.0075, y + 0.019 * (1 - v), -1.4504])
      o.done()
    }
    for (const Y of shelves) {
      const o = part('steel', 'steel')
      // A bracket tapers from the standard to the front of the shelf.
      const a = [[-1.45, Y - 0.011], [-1.45, Y - 0.052], [-0.7, Y - 0.02], [-0.7, Y - 0.011]] // prettier-ignore
      for (const e of both) {
        const q = a.map(([z, y]) => o.v(s * x + e * 0.002, y, z, 0.5, 0.5))
        o.f(...(e > 0 ? q.reverse() : q))
      }
      o.done()
    }
  }
}

// ---- Silver and crystal ------------------------------------------------------------
// Each profile: half width and height above the shelf, in pixels of the plate.
const u = 1 / span
// Two shares of one silver, because an index reaches 65,535 corners.
let share = 'silver'
function turned(
  frame,
  profile,
  {
    lobes = 0,
    cut = 0.07,
    finish = share,
    print = 'silver',
    sides,
    from = 0,
    to = 1e9,
    tint = 1,
    round = false,
  } = {},
) {
  // prettier-ignore
  const n = sides ?? (lobes ? lobes * 4 : 24)
  const o = part(finish, print, { frame, tint })
  const curve = new CatmullRomCurve3(
    profile.map(([r, y]) => V(r, y, 0)),
    false,
    'centripetal',
  )
  const rows = curve.getPoints(profile.length * (round ? 3 : 2)).map((p) => {
    const inside = lobes && p.y >= from && p.y <= to
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = (2 * Math.PI * i) / n
      // Gadroons: full rounds that meet in a sharp groove.
      const g = inside ? cut * (1 - Math.abs(Math.sin((lobes * a) / 2)) ** 0.7) : 0
      const r = Math.max(0, p.x) * u * (1 - g)
      return o.v(
        r * Math.sin(a),
        p.y * u,
        r * Math.cos(a),
        i / n,
        p.y / 60,
        1 - (finish === 'crystal' ? 6 : 2.2) * g,
      )
    })
  })
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < n; i++) o.f(rows[j - 1][i], rows[j - 1][i + 1], rows[j][i + 1], rows[j][i])
  o.done()
}
const bow = (frame, list, r, print = 'silver', finish = share) =>
  tube(new CatmullRomCurve3(Array.from({ length: list.length / 2 }, (_, i) => V(list[2 * i] * u, list[2 * i + 1] * u, 0)), false, 'centripetal').getPoints(list.length * 2), typeof r === 'function' ? (t) => r(t) * u : r * u, print, { frame, finish, sides: 7 }) // prettier-ignore
const crystal = { finish: 'crystal', print: 'crystal' }
// z says how far behind the front row a piece stands, which is at -0.66. The front
// row keeps a hand's breadth from the glass, straight or slanting.
const place = (px, y, z, ry = 0) => {
  let x = 0,
    Z = -0.2
  for (let i = 0; i < 12; i++) {
    x = ((px - 1003) * (far - Z)) / f
    Z = -0.1 - Math.max(0, 0.96 - Math.abs(x)) * 1.0166 + (z + 0.62) * 1.05
  }
  const k = (span * (far - Z)) / f
  return pose(x, y, Z, 0, ry).multiply(new Matrix4().makeScale(k, k, k))
}

// Decanters of ribbed crystal with a silver collar.
const decanter = (m, w, h, stopper) => {
  turned(m, [[w * 0.9, 0], [w * 0.96, 4], [w, 0.24 * h], [w * 0.98, 0.45 * h], [w * 0.82, 0.68 * h], [w * 0.5, 0.82 * h], [w * 0.3, 0.88 * h], [w * 0.26, h]], { ...crystal, lobes: 12, cut: 0.1, to: 0.78 * h }) // prettier-ignore
  turned(on(m, 0, 0.94 * h * u, 0), [[w * 0.3, 0], [w * 0.34, 1], [w * 0.34, 4], [w * 0.42, 6], [w * 0.38, 7], [w * 0.1, 7]]) // prettier-ignore
  const t = on(m, 0, (0.94 * h + 7) * u, 0)
  if (stopper === 'column')
    turned(
      t,
      [
        [4.5, 0],
        [4, 1],
        [3.6, 16],
        [4.4, 18],
        [0, 19],
      ],
      { ...crystal, lobes: 6 },
    )
  else if (stopper === 'flame')
    turned(t, [[3, 0], [2.4, 2], [7, 6], [8.6, 10], [6, 14], [3, 17], [0, 19]], { ...crystal, lobes: 6, cut: 0.3 }) // prettier-ignore
  else
    turned(
      t,
      [
        [2.4, 0],
        [2.2, 3],
        [5, 6],
        [6.6, 10],
        [5, 14],
        [0, 17],
      ],
      { ...crystal, lobes: 8, cut: 0.05 },
    )
}
// Melon pots with a domed lid, a dark handle and a curved spout.
const pot = (m, w, h, { lobes = 10, low = false, handle = 'lacquer', spout = true } = {}) => {
  const p = low
    ? [[w * 0.62, 0], [w * 0.6, 3], [w * 0.82, 0.16 * h], [w, 0.42 * h], [w * 0.92, 0.66 * h], [w * 0.62, 0.84 * h]]
    : [[w * 0.72, 0], [w * 0.68, 3], [w * 0.86, 0.12 * h], [w, 0.33 * h], [w * 0.9, 0.55 * h], [w * 0.68, 0.74 * h], [w * 0.58, 0.83 * h]] // prettier-ignore
  const neck = p.at(-1)
  turned(m, p, { lobes, cut: 0.1, from: 3 })
  turned(on(m, 0, neck[1] * u, 0), [[neck[0], -1], [neck[0] * 1.13, 0], [neck[0] * 1.13, 1.6], [neck[0] * 0.92, 3], [neck[0] * 0.5, 0.09 * h], [2, 0.105 * h], [1.6, 0.12 * h], [3.2, 0.14 * h], [2.4, 0.165 * h], [0, 0.175 * h]]) // prettier-ignore
  if (spout)
    bow(
      m,
      [w * 0.86, 0.3 * h, w * 1.18, 0.42 * h, w * 1.24, 0.6 * h, w * 1.5, 0.78 * h],
      (t) => 4.4 - 2.4 * t,
    )
  if (handle) {
    for (const y of [0.34, 0.7]) bow(m, [-w * 0.8, y * h, -w * 1.12, y * h + 1], 2)
    bow(m, [-w * 1.08, 0.7 * h, -w * 1.42, 0.74 * h, -w * 1.62, 0.6 * h, -w * 1.5, 0.42 * h, -w * 1.08, 0.33 * h], handle === 'ivory' ? 3.6 : 2.6, handle, 'gloss') // prettier-ignore
  }
}
const block = (px, y, z, w, h) => {
  const m = place(px, y, z)
  box(m, w * u, h * u, w * u * 0.8, 'lacquer', 'lacquer', 0.001, 'gloss')
  return y + h * u
}
const posy = (m, h) => {
  turned(m, [[13, 0], [15, 6], [19, 20], [20.5, 0.72 * h], [22, h - 3], [23.5, h - 1], [22, h], [19, h - 3]], { lobes: 20, cut: 0.05, to: h - 6 }) // prettier-ignore
  for (let i = 0; i < 170; i++) {
    const a = i * 2.39996, r = 20 * Math.sqrt((i + 0.5) / 170) // prettier-ignore
    const q = V(r * Math.cos(a), h + 2 + 26 * Math.cos((r / 22) * 1.5) + 4 * (random() - 0.5), r * Math.sin(a)).multiplyScalar(u) // prettier-ignore
    const o = part('goods', i % 3 ? 'leaf' : 'petal', { frame: on(m, q.x, q.y, q.z, -0.5 + random(), 6 * random(), random()) }) // prettier-ignore
    const c = o.v(0, 0.4 * u, 0, 0.5, 0.5, 0.6)
    const ring = Array.from({ length: 11 }, (_, k) => {
      const b = (k * 2 * Math.PI) / 10, s = (k % 2 ? 2.6 : i % 3 ? 6.5 : 3.4) * u // prettier-ignore
      return o.v(s * Math.sin(b), (k % 2 ? 1.2 : 2.4) * u, s * Math.cos(b), 0.5 + 0.4 * Math.sin(b), 0.5 + 0.4 * Math.cos(b)) // prettier-ignore
    })
    for (let k = 0; k < 10; k++) o.f(c, ring[k], ring[k + 1])
    o.done()
  }
}
const jug = (m, w, h, handle = true) => {
  turned(m, [[w * 0.8, 0], [w * 0.8, 3], [w * 0.5, 0.12 * h], [w * 0.62, 0.17 * h], [w * 0.9, 0.34 * h], [w, 0.52 * h], [w * 0.88, 0.7 * h], [w * 0.7, 0.84 * h], [w * 0.74, 0.93 * h], [w * 0.98, h], [w * 0.92, h], [w * 0.66, 0.92 * h]], { lobes: 8, cut: 0.05, from: 0.2 * h, to: 0.85 * h }) // prettier-ignore
  for (const y of [0.115, 0.87]) turned(on(m, 0, y * h * u, 0), [[w * 0.5, -2], [w * 0.8, 0], [w * 0.5, 2]].map(([a, b]) => [y > 0.5 ? a * 0.98 : a * 0.82, b])) // prettier-ignore
  if (handle) bow(m, [w * 0.72, 0.95 * h, w * 1.3, 0.93 * h, w * 1.62, 0.72 * h, w * 1.42, 0.44 * h, w * 0.88, 0.22 * h], (t) => 2.8 - 0.8 * t) // prettier-ignore
}
const vase = (m, w, h) =>
  turned(m, [[w * 0.68, 0], [w * 0.66, 4], [w * 0.52, 0.09 * h], [w * 0.8, 0.22 * h], [w, 0.42 * h], [w * 0.94, 0.54 * h], [w * 0.68, 0.72 * h], [w * 0.62, 0.77 * h], [w * 0.8, 0.79 * h], [w * 0.8, 0.81 * h], [w * 0.68, 0.83 * h], [w * 0.74, 0.92 * h], [w * 0.92, h], [w * 0.86, h], [w * 0.6, 0.9 * h]], { lobes: 12, cut: 0.05, to: 0.72 * h }) // prettier-ignore

// What the plate shows, left window then right. The two shelves below the edge of
// the plate repeat these two.
for (const [i, y] of shelves.entries()) {
  share = i < 2 ? 'silver' : 'plate'
  if (i % 2 === 0) {
    decanter(place(221, y, -0.7), 23, 78, 'column')
    decanter(place(293, y, -0.72), 22, 76, 'flame')
    turned(
      place(264, y, -0.68),
      [
        [11, 0],
        [12, 5],
        [16, 35],
        [14.6, 35],
        [11, 6],
        [0, 5],
      ],
      { ...crystal, lobes: 8 },
    )
    {
      const top = block(336, y, -0.72, 40, 6)
      jug(place(341, top, -0.72, -0.4), 22, 46)
    }
    turned(place(500, y, -0.8), [[14, 0], [13, 3], [8, 8], [17, 15], [22, 32], [25, 45], [23, 45], [16, 17], [0, 14]], { lobes: 16 }) // prettier-ignore
    decanter(place(592, y, -0.8), 19, 82, 'column')
    vase(place(616, y, -1.0), 22, 122)
    vase(place(667, y, -0.84), 27, 126)
    turned(place(684, y, -0.66), [[9, 0], [10, 3], [16, 14], [16, 25], [11, 31], [12, 35], [10.5, 35], [8, 30]], { lobes: 8 }) // prettier-ignore
    turned(place(749, y, -0.72), [[17, 0], [20, 4], [18.5, 14], [17, 37], [18, 39], [16, 38], [15, 8], [0, 6]], { lobes: 6, cut: 0.13, sides: 36 }) // prettier-ignore

    turned(place(1281, y, -0.7), [[14, 0], [17, 3], [28, 12], [34, 24], [32, 33], [30, 33], [31, 24], [22, 10], [0, 6]], { lobes: 18, cut: 0.1 }) // prettier-ignore
    turned(place(1302, y, -0.95), [[14, 0], [14.5, 10], [13, 40], [10, 66], [6, 86], [5, 98], [8, 102], [7, 104], [3.5, 100]], { ...crystal, lobes: 8, cut: 0.06 }) // prettier-ignore
    {
      const top = block(1370, y, -0.76, 66, 16)
      jug(place(1373, top, -0.76), 23, 89)
    }
    for (const x of [1343, 1407]) turned(place(x, y, -0.68), [[7, 0], [9, 6], [9, 20], [7.6, 20], [6, 4], [0, 3]], { lobes: 8 }) // prettier-ignore
    for (const [x, h] of [[1545, 82], [1518, 62]]) turned(place(x, y, -0.7), [[12, 0], [11, 2], [2.4, 6], [1.8, 0.5 * h], [4, 0.56 * h], [11, 0.72 * h], [13, h], [12, h], [9, 0.72 * h], [0, 0.6 * h]], crystal) // prettier-ignore
    turned(place(1655, y, -0.72), [[20, 0], [17, 3], [4, 8], [2.6, 14], [2.6, 54], [6, 60], [22, 66], [30, 76], [29, 77], [20, 69], [0, 63]], crystal) // prettier-ignore
    turned(
      place(1612, y, -0.68),
      [
        [7, 0],
        [7.4, 4],
        [8.4, 36],
        [7.4, 36],
        [6, 6],
        [0, 5],
      ],
      { ...crystal, lobes: 8 },
    )
    for (const [x, z, w, h, b] of [
      [1722, -0.72, 20, 97, 14],
      [1776, -0.7, 18, 96, 0],
    ]) {
      // prettier-ignore
      const top = b ? block(x + 3, y, z, 36, b) : y
      const m = place(x, top, z)
      turned(m, [[w * 0.75, 0], [w * 0.72, 4], [w * 0.36, 12], [w * 0.46, 18], [w * 0.8, 34], [w, 62], [w * 0.95, 78], [w * 0.8, 84], [w * 0.8, 90], [w * 0.72, 92], [w * 0.72, h], [w * 0.62, h], [w * 0.6, 88]], { lobes: 10, cut: 0.045, from: 16, to: 80 }) // prettier-ignore
      bow(
        m,
        [w * 0.7, h - 3, w * 1.5, h - 5, w * 1.95, 70, w * 1.7, 40, w * 0.85, 22],
        (t) => 2.6 - 0.7 * t,
      )
    }
  } else {
    pot(place(252, y, -0.82, Math.PI - 0.4), 28, 88, { low: true, handle: 'ivory', lobes: 14 })
    pot(place(232, y, -0.64, 0.3), 19, 92, { handle: 'ivory' })
    posy(place(268, y, -1.0), 66)
    posy(place(345, y, -0.74), 62)
    pot(place(597, y, -0.76, 0.5), 19, 128)
    pot(place(655, y, -0.74, -0.3), 21, 128)
    pot(place(700, y, -0.95, 0.7), 17, 122)
    pot(place(727, y, -0.7, 2.7), 19, 105)
    pot(place(616, y, -0.66, 0.4), 17, 76, { low: true })
    pot(place(692, y, -0.64, -0.5), 15, 82)
    for (const [x, z] of [[470, -0.72], [505, -0.7], [548, -0.74]]) turned(place(x, y, z), [[10, 0], [9, 2], [3, 7], [3, 26], [9, 34], [14, 52], [15, 72], [14, 72], [12, 50], [0, 33]], crystal) // prettier-ignore

    pot(place(1328, y, -0.76, 0.6), 18, 104)
    pot(place(1395, y, -0.78, 2.6), 17, 106)
    pot(place(1352, y, -0.66, 0.3), 25, 78, { low: true, lobes: 14 })
    pot(place(1268, y, -0.72, 2.8), 24, 68, { low: true, lobes: 14 })
    pot(place(1290, y, -0.64), 15, 54, { low: true, spout: false, handle: null })
    pot(place(1432, y, -0.72, 0.2), 26, 76, { low: true, lobes: 12 })
    turned(place(1312, y, -0.98), [[14, 0], [14.6, 6], [14, 92], [10, 100], [5, 106], [5, 114], [9, 118], [8, 126], [0, 130]], { ...crystal, lobes: 8 }) // prettier-ignore
    turned(place(1530, y, -0.72), [[22, 0], [20, 4], [9, 14], [12, 20], [30, 36], [40, 54], [44, 70], [45, 74], [42, 74], [36, 52], [0, 26]], { lobes: 22, cut: 0.09, from: 16, to: 56 }) // prettier-ignore
    decanter(place(1690, y, -0.72), 17, 90, 'ball')
    decanter(place(1738, y, -0.74), 14, 88, 'ball')
    turned(
      place(1650, y, -0.7),
      [
        [14, 0],
        [18, 4],
        [24, 20],
        [26, 32],
        [24, 32],
        [18, 8],
        [0, 5],
      ],
      { lobes: 16 },
    )
    jug(place(1772, y, -0.72, 0.5), 17, 76)
  }
}

bake(new URL('../../src/places/bridge/shops/tetard.bin', import.meta.url), {
  finishes: ['steel', 'iron', 'forge', 'silver', 'plate', 'crystal', 'cloth', 'goods', 'gloss'],
  low: V(-1.6, 0.2, -1.7),
  dims: [146, 180, 82],
  below: (q) => q.y < 0.21,
})
