// The window of Ferronnerie Paul Kiss, pont Alexandre III, 1925. Clouzot,
// La ferronnerie moderne, pl. 32, shows the grille, two stands and the table
// "ensemble de la boutique du pont Alexandre III". Fine rods come from
// kiss-iron.json, traced on the plates and on the surviving grille by
// kiss_trace.py. The wall lights and chandelier follow pl. 33 of the same
// book; that they hung here is inferred. Usage: node tools/storefront/kiss.mjs
import { readFileSync } from 'node:fs'
import { CatmullRomCurve3 } from 'three'
import { smithy } from '../../src/kissPlan.ts'
import { V } from './cloth.mjs'
import { on, pose, stock } from './parts.mjs'

const s = stock(new URL('./kiss.json', import.meta.url))
const { part, grid, box, tube, lathe, random, bake } = s
const traced = JSON.parse(readFileSync(new URL('./kiss-iron.json', import.meta.url)))
const { x: gx, y: gy, z: gz, scale: k } = smithy.grille
const lerp = (a, b, t) => a + (b - a) * t
const tau = 2 * Math.PI

// Flat work is drawn in the plane of its own frame and faces +z.
// A path is a list of [x, y] or [x, y, z].
function frames(path) {
  let run = 0
  return path.map((p, i) => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(path.length - 1, i + 1)]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    if (i) run += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])
    return { x: p[0], y: p[1], z: p[2] ?? 0, nx: (a[1] - b[1]) / d, ny: (b[0] - a[0]) / d, run }
  })
}
// Sweep a section [[off, height], …], right to left, along a path.
function sweep(o, path, section, print = 0.12) {
  const shift = random() * 7
  const rows = frames(path).map((f, i, all) =>
    section(i / (all.length - 1), i).map(([off, up]) =>
      o.v(f.x + f.nx * off, f.y + f.ny * off, f.z + up, (f.run + shift) / print, (off + shift) / print),
    ),
  )
  for (let i = 1; i < rows.length; i++)
    for (let j = 1; j < rows[0].length; j++)
      o.f(rows[i - 1][j - 1], rows[i][j - 1], rows[i][j], rows[i - 1][j])
  return rows
}
// A forged rod, seen from the front.
const rod = (o, path, r) =>
  sweep(o, path, (t, i) => {
    const w = typeof r === 'function' ? r(t, i) : r
    return [
      [-w, -w * 0.7],
      [0, w],
      [w, -w * 0.7],
    ]
  })
// A flat bar with hammered edges. Deep bars show their sides from an angle.
function bar(o, path, w, up = 0.006, down = 0.012, rough = 0.025) {
  const rows = sweep(o, path, () => {
    const a = w * (1 + rough * (random() - 0.5) * 2),
      b = w * (1 + rough * (random() - 0.5) * 2),
      e = Math.min(w * 0.3, 0.003)
    return [
      [-a, -down],
      [-a, up - e],
      [-a + e, up],
      [b - e, up],
      [b, up - e],
      [b, -down],
    ]
  })
  o.f(...rows[0])
  o.f(...rows.at(-1).slice().reverse())
}
const line = (a, b, step = 0.05) => {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
  return Array.from({ length: n + 1 }, (_, i) => a.map((q, j) => lerp(q, b[j], i / n)))
}
function curve(points, step, closed = false) {
  const c = new CatmullRomCurve3(
    points.map(([x, y, z = 0]) => V(x, y, z)),
    closed,
    'centripetal',
  )
  return c.getSpacedPoints(Math.max(3, Math.round(c.getLength() / step))).map((p) => [p.x, p.y, p.z])
}
// A traced line steps from pixel to pixel. Ease it into the curve the smith
// drew, and let both ends run on a little so that it meets its neighbours.
function forged(path) {
  let p = path
  if (p.length > 3)
    for (let n = 0; n < 2; n++)
      p = p.map((q, i) =>
        i && i < p.length - 1 ? q.map((v, j) => 0.5 * v + 0.25 * (p[i - 1][j] + p[i + 1][j])) : q,
      )
  if (p.length > 2) p = curve(p, Math.max(0.006, frames(p).at(-1).run / (p.length * 1.3)))
  const reach = (a, b) => {
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1
    return [a[0] + ((a[0] - b[0]) / d) * 0.0035, a[1] + ((a[1] - b[1]) / d) * 0.0035, a[2]]
  }
  return [reach(p[0], p[1]), ...p.slice(1, -1), reach(p.at(-1), p.at(-2))]
}
// A beaten leaf with a rounded outline, a raised rib and a curled tip.
function blade(o, x, y, a, long, wide, up, z = 0, tipUp = 0) {
  const c = Math.cos(a),
    d = Math.sin(a)
  const at = (u, v, h) => o.v(x + c * u - d * v, y + d * u + c * v, z + h, u / 0.1 + a, v / 0.1)
  const steps = [[0, 0.15], [0.2, 0.75], [0.45, 1], [0.7, 0.8], [0.9, 0.35], [1, 0.04]] // prettier-ignore
  const rows = steps.map(([u, w]) => {
    const h = tipUp * u * u + up * Math.sin(Math.PI * Math.min(1, 0.15 + u))
    return [at(u * long, -w * wide, h - up * 0.9 * w), at(u * long, -w * wide * 0.5, h), at(u * long, 0, h + up * 0.35), at(u * long, w * wide * 0.5, h), at(u * long, w * wide, h - up * 0.9 * w)] // prettier-ignore
  })
  for (let i = 1; i < rows.length; i++)
    for (let j = 1; j < 5; j++) o.f(rows[i - 1][j - 1], rows[i][j - 1], rows[i][j], rows[i - 1][j])
}
// Leaves and petals: a ridge between two drooping edges.
function leaf(o, x, y, a, long, wide, up = 0.003, z = 0, tipUp = 0) {
  const c = Math.cos(a),
    d = Math.sin(a)
  const at = (u, v, h) => o.v(x + c * u - d * v, y + d * u + c * v, z + h, u / 0.1 + a, v / 0.1)
  const root = at(0, 0, 0),
    tip = at(long, 0, tipUp),
    r = at(long * 0.45, -wide, 0),
    l = at(long * 0.45, wide, 0),
    m = at(long * 0.5, 0, up)
  o.f(root, r, m)
  o.f(r, tip, m)
  o.f(tip, l, m)
  o.f(l, root, m)
}
function boss(o, x, y, r, z = 0, n = 7, high = 0.8) {
  const ring = (q, h) =>
    Array.from({ length: n }, (_, i) =>
      o.v(x + q * r * Math.cos((tau * i) / n), y + q * r * Math.sin((tau * i) / n), z + h * r, i / n, q),
    )
  const a = ring(1, 0),
    b = ring(0.68, high * 0.72),
    top = o.v(x, y, z + high * r, 0.5, 0.5)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    o.f(a[i], a[j], b[j], b[i])
    o.f(b[i], b[j], top)
  }
}
function spiral(x, y, r, turns = 1.7, spin = 1, start = 0, step = 0.45, inner = 0.12) {
  const n = Math.max(6, Math.ceil((turns * tau) / step))
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      q = r * lerp(1, inner, t ** 0.85),
      a = start + spin * turns * tau * t
    return [x + q * Math.cos(a), y + q * Math.sin(a), r * 0.1 * t]
  })
}
// A rod dressed with pairs of leaves that shrink towards the eye of a scroll.
function laurel(o, path, wide, thin, pitch) {
  rod(o, path, (t) => lerp(wide, thin, t) * 0.17)
  const f = frames(path)
  const total = f.at(-1).run
  for (let d = 0, i = 1; d < total;) {
    while (i < f.length - 1 && f[i].run < d) i++
    const a = f[i - 1],
      b = f[i],
      t = (d - a.run) / (b.run - a.run),
      w = lerp(wide, thin, d / total)
    const x = lerp(a.x, b.x, t),
      y = lerp(a.y, b.y, t),
      along = Math.atan2(b.y - a.y, b.x - a.x)
    for (const e of [1, -1])
      leaf(
        o,
        x,
        y,
        along + e * (0.82 + 0.16 * random()),
        w * 1.35,
        w * 0.34,
        w * 0.3,
        w * 0.12,
        w * 0.25,
      )
    d += pitch * lerp(1, 0.55, d / total)
  }
}
function flower(o, x, y, r, petals, z = 0, turn = random()) {
  for (let i = 0; i < petals; i++)
    leaf(o, x, y, turn + (tau * i) / petals, r, (r * 2.1) / petals + r * 0.1, r * 0.2, z, r * 0.12)
  boss(o, x, y, r * 0.3, z + r * 0.08, 8, 0.9)
}

// A beaten rose: three whorls of rounded, cupped petals round a folded heart.
function rose(o, x, y, r, z = 0) {
  for (const [q, n, up] of [
    [1, 7, 0],
    [0.7, 6, 0.24],
    [0.4, 4, 0.42],
  ]) {
    const turn = random() * tau
    for (let i = 0; i < n; i++) {
      const a = turn + (tau * i) / n + 0.25 * (random() - 0.5),
        long = r * q * (0.9 + 0.2 * random()),
        wide = long * Math.sin(Math.PI / n) * 1.25
      const at = (u, v, h) =>
        o.v(
          x + Math.cos(a) * u - Math.sin(a) * v,
          y + Math.sin(a) * u + Math.cos(a) * v,
          z + (up + h) * r,
          u / 0.05,
          v / 0.05 + i,
        )
      const root = at(0, 0, 0),
        mid = at(long * 0.62, 0, 0.05)
      const rim = [[0.45, -0.62, 0.1], [0.82, -0.95, 0.2], [1, -0.45, 0.13], [0.95, 0, 0.08], [1, 0.45, 0.13], [0.82, 0.95, 0.22], [0.45, 0.62, 0.1]].map(([u, v, h]) => at(long * u, wide * v, h)) // prettier-ignore
      o.f(root, rim[0], mid)
      for (let j = 1; j < 7; j++) o.f(rim[j - 1], rim[j], mid)
      o.f(rim[6], root, mid)
    }
  }
  boss(o, x, y, r * 0.16, z + 0.45 * r, 6, 1.2)
}

// The grille. Positions are pixels of plate LIII enlarged three times.
const M = (x, y, z = 0) => [gx + (x - 1350.5) * k, gy + (1896 - y) * k, z]
const flip = (x) => 2701 - x
const wall = pose(0, 0, gz)
const sides = [(x) => x, flip]
const steel = (tint = 1) => part('steel', 'steel', { frame: wall, tint, fill: 0.3 })
const iron = (tint = 1) => part('iron', 'wrought', { frame: wall, tint, fill: 0.3 })
const px = (points, side = 0, z = 0) => points.map(([x, y]) => M(sides[side](x), y, z))

{
  const o = steel()
  const upright = (x, y0, y1, w, z = 0) => bar(o, line(M(x, y1, z), M(x, y0, z)), w * k)
  const rail = (x0, x1, y, w, z = 0) => bar(o, line(M(x0, y, z), M(x1, y, z)), w * k)
  for (const f of sides) {
    // Hinge posts, then the side leaf and the middle leaf.
    upright(f(46), 352, 1890, 7)
    upright(f(60), 372, 1885, 5, -0.012)
    for (const x of [75, 595]) upright(f(x), 384, 1840, 9.5)
    for (const x of [160, 196, 475, 510]) upright(f(x), 402, 1826, 8.5, -0.004)
    upright(f(618), 384, 1893, 9.5)
    for (const x of [700, 737]) upright(f(x), 402, 1826, 8.5, -0.004)
    for (const x of [1217, 1252]) upright(f(x), 190, 1826, 8.5, -0.004)
    for (const [a, b] of [
      [66, 604],
      [609, 1330],
    ]) {
      const [l, r] = f(0) ? [f(b), f(a)] : [a, b]
      for (const [y, w, z] of [
        [393, 10, 0.004],
        [427.5, 9, 0.002],
        [1696, 8, 0.002],
        [1732, 8, 0.002],
        [1818, 10, 0.004],
      ])
        rail(l, r, y, w, z)
    }
    // Four scalloped straps a side, set on edge.
    for (const half of [0, 1])
      for (const [cusp, bulge] of [
        [206, 224],
        [237.7, 251],
        [271, 257],
        [298, 279.6],
      ]) {
        let run = []
        const flush = () => {
          if (run.length > 3) bar(o, run, 5.2 * k, 0.002, 0.018, 0.03)
          run = []
        }
        for (let y = 1692; y > 432; y -= 100.4 / 9) {
          const t = Math.abs(Math.sin((Math.PI * (y - 510)) / 100.4))
          const x0 = lerp(cusp, bulge, t ** 0.8),
            x = half ? 675.4 - x0 : x0
          const lobe = [
            [-62, 0],
            [62, 0],
            [0, -65],
            [0, 65],
          ].some(([a, b]) => Math.hypot(x - 337.7 - a, y - 716.8 - b) < 62)
          if (lobe) flush()
          else run.push(M(f(x), y, -0.004))
        }
        flush()
      }
  }
  o.done()
  // The middle upright, beaded down its length.
  const c = steel(1.04)
  bar(c, line(M(1350.5, 1893, 0.006), M(1350.5, 60, 0.006), 0.06), 19 * k, 0.006, 0.02, 0.02)
  for (const x of [1334, 1367]) rod(c, line(M(x, 1890, 0.013), M(x, 62, 0.013), 0.2), 3.5 * k)
  for (let y = 70; y < 1888; y += 12.5) boss(c, ...M(1350.5, y).slice(0, 2), 5.6 * k, 0.012, 6)
  c.done()
}

// Ribs laid across a band, from its inner to its outer edge.
function ribs(o, path, wide, pitch, z, high, closed = true) {
  const f = frames(path),
    total = f.at(-1).run,
    n = Math.round(total / pitch)
  for (let j = 0, i = 1; j < n + (closed ? 0 : 1); j++) {
    const d = (j / n) * total
    while (i < f.length - 1 && f[i].run < d) i++
    const a = f[i - 1],
      b = f[i],
      t = (d - a.run) / (b.run - a.run),
      x = lerp(a.x, b.x, t),
      y = lerp(a.y, b.y, t),
      nx = lerp(a.nx, b.nx, t),
      ny = lerp(a.ny, b.ny, t)
    rod(
      o,
      [-1, -0.6, 0.6, 1].map((e) => [
        x + nx * e * wide,
        y + ny * e * wide,
        z + (Math.abs(e) < 1 ? high : 0),
      ]),
      pitch * 0.47,
    )
  }
}
const oval = [
  [905, 540], [915, 490], [950, 465], [985, 450], [1010, 415], [1060, 385], [1120, 372], [1180, 370],
  [1240, 375], [1300, 395], [1340, 430], [1365, 460], [1400, 480], [1418, 510], [1422, 545], [1415, 585],
  [1390, 610], [1350, 625], [1325, 660], [1280, 690], [1220, 708], [1150, 712], [1080, 705], [1020, 680],
  [985, 645], [965, 620], [925, 600], [908, 570],
].map(([x, y]) => [700 + (x - 831) * 0.8368, 393 + (y - 150) * 0.841]) // prettier-ignore
const within = (x, y, shape) => {
  let odd = false
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [a, b] = shape[i],
      [c, d] = shape[j]
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd
  }
  return odd
}
for (const side of [0, 1]) {
  const o = steel(0.86)
  const ring = curve(px(oval, side), 0.012, true)
  bar(o, ring, 11.5 * k, 0.004, 0.012, 0)
  ribs(o, ring, 11 * k, 10 * k, 0.004, 0.005)
  // Woven straps behind the frame, over and under in turn.
  const cell = 56
  for (const dir of [1, -1])
    for (let n = -14; n < 34; n++) {
      let run = []
      const flush = () => {
        if (run.length > 2) {
          bar(o, run, 13.5 * k, 0.003, 0.004, 0.02)
          ribs(o, run, 12 * k, 9 * k, 0.003, 0.0035, false)
        }
        run = []
      }
      for (let t = -8; t < 40; t += 0.25) {
        // Straps run along one diagonal and are counted along the other.
        const x = 745 + (dir > 0 ? n + t : n - t + 10) * cell * 0.7071 - 180,
          y = 522 + (dir > 0 ? t - n : t + n - 10) * cell * 0.7071 + 180
        const inside = x > 750 && x < 1204 && y > 524 && y < 860 && !within(x, y, oval)
        if (inside) {
          const cross = Math.round(t) + n
          const over = Math.cos(Math.PI * (t - Math.round(t))) * (cross % 2 ? 1 : -1) * dir
          run.push(M(sides[side](x), y, -0.004 + 0.007 * over))
        } else flush()
      }
      flush()
    }
  // The frame of the lily, a quatrefoil of ribs.
  const lobes = [[-62, 0], [62, 0], [0, -65], [0, 65]] // prettier-ignore
  const quatre = Array.from({ length: 97 }, (_, i) => {
    const a = (tau * i) / 96,
      c = Math.cos(a),
      d = Math.sin(a)
    let r = 0
    for (const [x, y] of lobes) {
      const b = c * x + d * y,
        q = b * b - x * x - y * y + 54 * 54
      if (q > 0) r = Math.max(r, b + Math.sqrt(q))
    }
    return M(sides[side](337.7 + c * r), 716.8 + d * r)
  })
  bar(o, quatre, 9.5 * k, 0.004, 0.014, 0)
  ribs(o, quatre, 9 * k, 9.5 * k, 0.004, 0.005)
  // Braided clasps tie the pairs of uprights together.
  for (const [a, b] of [
    [85, 151],
    [519, 586],
    [627, 692],
    [1261, 1331],
  ]) {
    const w = b - a,
      f = sides[side]
    for (const y of [648, 797]) {
      const band = line(
        M(Math.min(f(a), f(b)) - 5, y, 0.004),
        M(Math.max(f(a), f(b)) + 5, y, 0.004),
        0.02,
      )
      bar(o, band, 8 * k, 0.004, 0.02, 0.02)
      ribs(o, band, 7.5 * k, 8 * k, 0.004, 0.004, false)
    }
    // Three strands, as on the surviving grille.
    for (const e of [0, 1, 2]) {
      const strand = Array.from({ length: 27 }, (_, i) => {
        const t = (i / 26) * 1.25 * tau + (e * tau) / 3
        return M(
          f((a + b) / 2 + Math.cos(t) * w * 0.32),
          655 + (i / 26) * 135,
          0.005 + 0.007 * Math.sin(2 * t),
        )
      })
      bar(o, strand, 8.5 * k, 0.003, 0.004, 0.02)
      ribs(o, strand, 8 * k, 8 * k, 0.003, 0.004, false)
    }
  }
  // Slanted bars and springing leaves along the foot.
  const spans = [[745, 1209, 2], [204, 467, 1]] // prettier-ignore
  for (const [a, b, n] of spans)
    for (let i = 0; i < n; i++) {
      const w = (b - a) / n,
        c = a + w * (i + 0.5),
        f = sides[side]
      for (const e of [-1, 1]) {
        for (const [j, foot] of [0.24, 0.32, 0.4].entries()) {
          const strip = line(
            M(f(c + e * w * foot), 1808, -0.002),
            M(f(c + e * w * (foot + 0.1 - j * 0.012)), 1741, -0.002),
            0.03,
          )
          bar(o, strip, 5.5 * k, 0.003, 0.01)
          if (j === 1) ribs(o, strip, 5 * k, 8 * k, 0.003, 0.003, false)
        }
        for (const [reach, high] of [
          [0.06, 1743],
          [0.15, 1745],
          [0.2, 1768],
        ])
          // prettier-ignore
          bar(o, curve([M(f(c + e * 3), 1809), M(f(c + e * w * reach * 0.45), lerp(1809, high, 0.55)), M(f(c + e * w * reach), high)], 0.02), 4.5 * k, 0.004, 0.006)
      }
      flower(o, ...M(f(c), 1797).slice(0, 2), 13 * k, 5, 0.006, 0.3)
    }
  o.done()
}

// Everything traced from the photographs keeps its own line and thickness.
const near = (points, x, y, r) => points.some(([a, b]) => Math.hypot(a - x, b - y) < r)
const S = {
  l1: [[1100,1155],[1118,1110],[1117,1060],[1095,1000],[1050,948],[1000,915],[950,907],[880,920],[835,945],[808,1000],[803,1060],[820,1115],[860,1150],[910,1160],[960,1150],[990,1120],[997,1075],[985,1040],[960,1020],[930,1012],[900,1030],[890,1060],[900,1090],[930,1098],[948,1080],[945,1060],[930,1052],[920,1065]],
  w1: [[1066,1095],[1060,1055],[1040,1010],[1000,972],[950,956],[905,970],[872,985],[850,1030],[845,1065],[860,1105],[900,1133],[935,1130],[965,1110],[976,1085],[968,1055],[940,1041],[918,1048],[908,1064],[912,1082]],
  l2: [[828,1530],[822,1480],[830,1430],[855,1385],[895,1345],[940,1325],[1000,1316],[1060,1330],[1110,1360],[1145,1405],[1158,1460],[1155,1520],[1130,1560],[1080,1590],[1020,1590],[970,1565],[940,1530],[935,1485],[950,1450],[985,1425],[1020,1421],[1060,1440],[1077,1475],[1065,1510],[1035,1522],[1000,1515],[988,1490],[998,1465],[1015,1458]],
  w2: [[876,1545],[876,1500],[882,1455],[900,1415],[940,1387],[975,1371],[1035,1367],[1075,1385],[1100,1420],[1110,1460],[1108,1505],[1080,1540],[1040,1553],[1000,1545],[972,1510],[972,1475],[990,1450],[1015,1443],[1040,1455],[1045,1480],[1030,1500]],
  l4: [[870,1650],[885,1610],[865,1590],[835,1583],[810,1595],[805,1620],[815,1637],[835,1638]],
  w3: [[1120,1350],[1150,1325],[1170,1290],[1170,1255],[1150,1215],[1115,1193],[1070,1190],[1038,1255],[1050,1275],[1080,1290],[1105,1282],[1122,1265],[1118,1245],[1100,1238],[1085,1248]],
  d3: [[1085,1225],[1130,1235],[1142,1260],[1135,1290],[1110,1305]],
  w4: [[888,1678],[905,1640],[906,1600],[885,1570],[840,1557],[800,1570],[782,1600],[782,1630],[800,1652],[830,1658],[855,1640],[858,1615],[845,1600],[825,1605],[822,1620],[835,1628]],
  L1: [[1620,970],[1650,935],[1700,912],[1760,905],[1820,920],[1870,960],[1895,1010],[1897,1060],[1880,1110],[1850,1145],[1800,1160],[1750,1145],[1715,1110],[1702,1060],[1712,1020],[1745,1000],[1790,1000],[1820,1025],[1828,1060],[1805,1088],[1775,1088],[1755,1070],[1755,1050],[1770,1040],[1790,1048]],
  W1: [[1658,1000],[1680,975],[1715,953],[1765,946],[1810,960],[1850,1000],[1860,1050],[1845,1095],[1815,1122],[1780,1122],[1740,1108],[1725,1080],[1725,1050],[1740,1025],[1765,1016],[1790,1025],[1800,1045],[1790,1068]],
  L2: [[1875,1530],[1888,1470],[1870,1400],[1840,1360],[1780,1325],[1700,1312],[1640,1322],[1580,1360],[1552,1410],[1545,1470],[1555,1520],[1590,1560],[1640,1582],[1700,1580],[1745,1555],[1767,1510],[1765,1465],[1740,1430],[1700,1415],[1660,1425],[1635,1455],[1632,1495],[1650,1520],[1685,1522],[1710,1500],[1705,1472],[1682,1462],[1665,1475]],
  W2: [[1820,1535],[1832,1500],[1820,1450],[1810,1420],[1790,1392],[1750,1370],[1710,1365],[1660,1370],[1620,1390],[1595,1430],[1585,1475],[1595,1510],[1625,1545],[1660,1553],[1700,1543],[1723,1512],[1728,1480],[1712,1455],[1685,1446],[1660,1458],[1655,1480],[1665,1503]],
  W3: [[1590,1345],[1545,1315],[1528,1275],[1530,1235],[1560,1200],[1600,1190],[1635,1207],[1650,1240],[1645,1270],[1615,1287],[1585,1275],[1575,1252],[1595,1236],[1612,1250],[1602,1262]],
  L4: [[1765,1640],[1775,1580],[1810,1550],[1870,1545],[1920,1570],[1940,1610],[1930,1650],[1895,1675]],
  W4: [[1805,1675],[1795,1630],[1800,1595],[1830,1567],[1870,1563],[1905,1585],[1915,1615],[1900,1645],[1870,1655],[1842,1635],[1845,1610],[1865,1602],[1880,1615],[1870,1628]],
  tail: [[880,1265],[850,1300],[825,1350],[808,1400],[795,1470],[788,1540],[780,1600],[765,1690]],
} // prettier-ignore
{
  const o = iron(1.05)
  const dense = (path) => curve(path, 6)
  const s1 = [...dense(S.l1), ...dense(S.w1)]
  const draw = (group, move = (x, y) => [x, y], z = 0, keep = () => true, thick = 1) => {
    for (const [w, ...q] of traced[group]) {
      const path = []
      for (let i = 0; i < q.length; i += 2)
        if (keep(q[i], q[i + 1])) path.push(M(...move(q[i], q[i + 1]), z))
      if (path.length < 2) continue
      rod(o, forged(path), Math.max(1.6, w) * thick * k)
    }
  }
  for (const f of sides) {
    for (const g of ['crest', 'band', 'fleur', 'arch']) draw(g, (x, y) => [f(x), y])
    draw('figures', (x, y) => [f(x), y], 0.004, undefined, 1.35)
    for (const y of [965, 1260, 1550]) draw('rosette', (x, v) => [f(x), v - 972 + y])
    rose(o, ...M(f(336), 480).slice(0, 2), 36 * k)
    for (let i = 0; i < 12; i++)
      rod(
        o,
        spiral(
          ...M(f(336) + 40 * Math.cos((tau * i) / 12), 480 + 40 * Math.sin((tau * i) / 12)).slice(0, 2),
          10 * k,
          1.1,
          1,
          i,
        ),
        1.6 * k,
      )
  }
  draw('corner', undefined, 0, (x, y) => !near(s1, x, y, 15))
  draw('left', undefined, 0.008, undefined, 1.45)
  draw('right', undefined, 0.008, undefined, 1.45)
  for (const [name, wide, thin] of [
    ['l1', 19, 5],
    ['l2', 20, 5],
    ['l4', 11, 5],
    ['L1', 19, 5],
    ['L2', 20, 5],
    ['L4', 12, 6],
  ])
    // prettier-ignore
    laurel(o, curve(px(S[name]), 0.012), wide * k, thin * k, 11 * k)
  for (const name of ['w1', 'w2', 'w4', 'W1', 'W2', 'W3', 'W4', 'tail', 'w3', 'd3']) {
    let path = curve(px(S[name]), 0.0075)
    // Hot iron drawn out by hand never runs quite even.
    if (name !== 'tail')
      path = frames(path).map((f, i) => [
        f.x + f.nx * 1.4 * k * Math.sin(i * 1.05),
        f.y + f.ny * 1.4 * k * Math.sin(i * 1.05),
        0.002,
      ])
    rod(o, path, (t) => lerp(3.3, 2.1, t) * k)
  }
  const scrolls = [
    [1180,935,28],[1172,1085,32],[1170,1140,28],[785,1120,32],[780,1240,32],[775,1030,30],[772,1075,22],[775,925,25],[830,1222,18],[820,1175,22],[1175,1375,28],[1178,1440,22],[1180,1490,25],[1172,1560,28],[960,1625,30],[1050,1625,28],[905,1535,16],[765,1360,20],[940,1655,20],[990,1650,20],[1090,1650,25],
    [1605,930,22],[1915,965,32],[1520,1068,30],[1520,1390,28],[1520,1440,22],[1535,1560,25],[1910,1140,30],[1925,1235,25],[1930,1265,15],[1890,1290,18],[1915,1510,30],[1525,1640,28],[1690,1630,35],[1740,1655,28],[1610,1632,18],[1895,1340,30],[1510,980,22],
    [1150,1010,16],[1185,1200,20],[1012,1210,14],[1190,1320,18],[900,1650,16],[1185,1660,18],[1130,905,14],[1060,1670,14],[1690,1210,26],[1735,1240,20],[1665,1300,15],[1860,1215,24],[1925,1400,16],[1935,1545,14],[1565,1660,18],[1650,1662,16],[1640,1170,18],
  ] // prettier-ignore
  const c = part('forge', 'wrought', { frame: wall, tint: 1.05, fill: 0.3 })
  for (const [x, y, r] of scrolls) {
    const spin = random() < 0.5 ? 1 : -1,
      start = random() * tau
    const [u, v] = M(x, y)
    rod(c, spiral(u, v, r * k, r > 24 ? 2 : 1.6, spin, start, 0.42), (t) => lerp(2.7, 1.9, t) * k)
    boss(c, u, v, r * 0.17 * k + 0.001, 0.002, 6)
    // A second tendril breaks away, tipped with a ball.
    if (r > 19) {
      const a = start + 0.6 * spin,
        q = r * 1.05
      rod(
        c,
        spiral(
          ...M(x + q * 1.1 * Math.cos(a), y - q * 1.1 * Math.sin(a)).slice(0, 2),
          r * 0.36 * k,
          1.1,
          -spin,
          a + Math.PI,
          0.6,
        ),
        1.9 * k,
      )
    }
  }
  for (const [x, y, r, n] of [
    [1103, 943, 33, 9],
    [1163, 1010, 36, 8],
    [770, 1177, 30, 9],
    [1148, 1618, 42, 5],
    [1570, 1605, 38, 12],
    [1913, 1427, 27, 8],
    [1530, 1135, 30, 9],
  ])
    // prettier-ignore
    n > 7 ? rose(o, ...M(x, y).slice(0, 2), r * 1.08 * k, 0.002) : flower(o, ...M(x, y).slice(0, 2), r * k, n, 0.004)
  // Small balls fill the gaps between scrolls.
  const taken = scrolls.concat([[1103,943,33],[1163,1010,36],[770,1177,30],[1148,1618,42],[1570,1605,38],[1913,1427,27],[1530,1135,30]]) // prettier-ignore
  const lines = ['l1','l2','l4','L1','L2','L4','w3','W3','w4','W4','tail'].flatMap((n) => dense(S[n])) // prettier-ignore
  c.done()
  let balls = 0
  for (let i = 0; i < 9000 && balls < 260; i++) {
    const right = i % 2,
      x = (right ? 1492 : 750) + random() * 452,
      y = 872 + random() * 812,
      r = 3.4 + 3.4 * random()
    if (taken.some(([a, b, c]) => Math.hypot(a - x, b - y) < c + r + 1) || near(lines, x, y, 21))
      continue
    if (
      within(x, y, (right ? S.L1 : S.l1).slice(0, 14)) ||
      within(x, y, (right ? S.L2 : S.l2).slice(0, 15))
    )
      continue
    if (traced[right ? 'right' : 'left'].some((q) => Math.hypot(q[1] - x, q[2] - y) < 9)) continue
    taken.push([x, y, r])
    boss(o, ...M(x, y).slice(0, 2), r * k, 0, 6)
    balls++
  }
  o.done()

  // Four rods sweep up from a scroll to the apex, bound at intervals.
  const a = iron(1.25)
  const arch = [[655,366],[700,377],[762,371],[830,338],[900,300],[970,263],[1040,227],[1110,199],[1185,181],[1236,180],[1252,168],[1270,125],[1300,93],[1332,76]] // prettier-ignore
  for (const side of [0, 1]) {
    const f = frames(curve(px(arch, side), 0.02))
    for (const j of [-1.5, -0.5, 0.5, 1.5]) {
      const e = side ? -1 : 1
      rod(a, f.map((q, i) => {
        const t = Math.min(1, i / 9)
        return [q.x + q.nx * e * j * 7.2 * k * t, q.y + q.ny * e * j * 7.2 * k * t, 0.004]
      }), 3.9 * k) // prettier-ignore
    }
    const scroll = Array.from({ length: 26 }, (_, i) => {
      const t = i / 25,
        q = lerp(24, 6, t),
        b = Math.PI * 0.55 + t * 1.35 * tau
      return M(sides[side](650 + q * Math.cos(b)), 345 + q * Math.sin(b), 0.004)
    })
    rod(a, scroll, (t) => lerp(7.5, 4, t) * k)
    boss(a, ...M(sides[side](650), 345).slice(0, 2), 7 * k, 0.004)
    for (const i of [0.14, 0.36, 0.56, 0.78]) {
      const q = f[Math.round(i * (f.length - 1))]
      for (const d of [-0.004, 0.004])
        rod(
          a,
          [-1, 0, 1].map((e) => [
            q.x + q.nx * e * 17 * k + q.ny * d,
            q.y + q.ny * e * 17 * k - q.nx * d,
            e ? 0.002 : 0.01,
          ]),
          3.2 * k,
        )
    }
    // The museum's photograph stops below the top of the arch.
    for (const [x, y, r] of [
      [1172, 232, 26],
      [1112, 252, 22],
      [1062, 262, 16],
      [1140, 216, 11],
      [1185, 290, 14],
    ])
      // prettier-ignore
      rod(a, spiral(...M(sides[side](x), y).slice(0, 2), r * k, 1.8, side ? 1 : -1, r, 0.42), 2.5 * k)
  }
  a.done()
}

// A square stand: ribbed corners, four openwork faces, scrolled feet, a slab of
// marble and a chamfered plinth of oak.
function stand(x, z, turn, kind) {
  const base = pose(x, smithy.stage, z, 0, turn)
  const w = 0.2,
    low = 0.155,
    high = 1.03
  const plinth = part('goods', 'oak', { frame: base })
  // Chamfered corners, broad faces.
  const plan = (h, c) => [[-h + c, h], [h - c, h], [h, h - c], [h, -h + c], [h - c, -h], [-h + c, -h], [-h, -h + c], [-h, h - c]] // prettier-ignore
  const slab = (o, h, c, y0, y1, tile) => {
    const e = 0.004
    const rings = [[h, y0], [h, y1 - e], [h - e, y1]].map(([r, y], j) => plan(r, c).map(([a, b], i) => o.v(a, y, b, i * 0.9, (y / tile) * 0.6 + j * 0.01))) // prettier-ignore
    for (let j = 1; j < 3; j++)
      for (let i = 0; i < 8; i++)
        o.f(rings[j - 1][i], rings[j - 1][(i + 1) % 8], rings[j][(i + 1) % 8], rings[j][i])
    const top = plan(h - e, c).map(([a, b]) => o.v(a, y1, b, a / tile, b / tile))
    o.f(...top)
  }
  slab(plinth, 0.205, 0.05, 0.001, 0.062, 0.24)
  plinth.done()
  const marble = part('gloss', kind ? 'grey' : 'marble', { frame: base })
  slab(marble, 0.122, 0.02, high + 0.012, high + 0.043, 0.2)
  marble.done()
  for (let n = 0; n < 4; n++) {
    const face = on(base, 0, 0, 0, 0, (n * Math.PI) / 2).multiply(pose(0, 0, w / 2))
    const o = part('forge', 'steel', { frame: face, fill: 0.15 })
    const h = w / 2
    for (const e of [-1, 1])
      bar(o, line([e * (h - 0.011), low], [e * (h - 0.011), high], 0.06), 0.011, 0.003, 0.012)
    for (const y of [low + 0.012, high - 0.01, high - 0.052])
      bar(o, line([-h, y], [h, y], 0.04), 0.009, 0.004, 0.01)
    for (const e of [-1, 1])
      ribs(
        o,
        line([e * (h - 0.011), low + 0.03], [e * (h - 0.011), high - 0.07], 0.06),
        0.009,
        0.0095,
        0.002,
        0.003,
        false,
      )
    for (let i = 0; i < 9; i++) boss(o, (i - 4) * 0.019, high - 0.031, 0.0065, 0.002, 6)
    o.done()
    const f = part('forge', 'iron', { frame: face, fill: 0.2, tint: 1.1 })
    if (!kind) {
      // One climbing stem with long buds and curled leaves.
      const stem = curve([[0.008, low + 0.02], [-0.006, 0.36], [0.01, 0.55], [-0.004, 0.76], [0.006, 0.95]], 0.03) // prettier-ignore
      rod(f, stem, 0.0085)
      for (const e of [-1, 1]) rod(f, line([e * 0.052, low + 0.02], [e * 0.052, high - 0.05], 0.03).map(([a, b], i) => [a + 0.002 * (i % 2 ? 1 : -1), b, -0.004]), 0.0042) // prettier-ignore
      for (let i = 0; i < 9; i++) {
        const y = 0.225 + i * 0.086,
          e = i % 2 ? 1 : -1
        rod(
          f,
          curve(
            [
              [0, y - 0.03],
              [e * 0.03, y - 0.012],
              [e * 0.045, y + 0.012, 0.012],
            ],
            0.012,
          ),
          0.003,
        )
        for (const [a, l] of [
          [1.2, 0.062],
          [1.62, 0.055],
          [2.05, 0.048],
          [0.78, 0.045],
        ])
          // prettier-ignore
          blade(f, e * 0.012, y - 0.01, Math.PI / 2 + e * (a - Math.PI / 2 - 0.35) * 0.75, l * 1.25, 0.013, 0.008, 0.006, 0.016)
        blade(f, 0, y + 0.02, Math.PI / 2 - e * 0.7, 0.075, 0.018, 0.009, 0.004, 0.016)
        rod(f, spiral(-e * 0.032, y + 0.028, 0.014, 1.4, e, 1), 0.0026)
      }
    } else {
      // Straight reeds with scrolls and long pointed leaves between them.
      for (const u of [-0.058, -0.03, 0.03, 0.058]) rod(f, line([u, low + 0.02], [u, high - 0.05], 0.05).map(([a, b], i) => [a + (Math.abs(u) > 0.04 ? 0.0025 * (i % 2 ? 1 : -1) : 0), b, 0]), 0.0042) // prettier-ignore
      rod(f, line([0, low + 0.02], [0, high - 0.05], 0.2), 0.005)
      for (const y of [0.3, 0.52, 0.72]) {
        for (const e of [-1, 1]) {
          rod(
            f,
            curve(
              [
                [0, y - 0.09],
                [e * 0.03, y - 0.03],
                [e * 0.012, y + 0.045],
                [e * 0.045, y + 0.1],
              ],
              0.015,
            ),
            0.0035,
          )
          blade(f, 0, y - 0.02, Math.PI / 2 + e * 0.42, 0.11, 0.017, 0.009, 0.004, 0.01)
          rod(f, spiral(e * 0.022, y + 0.052, 0.018, 1.6, e, 0), 0.003)
        }
        rose(f, 0, y, 0.027, 0.004)
      }
      for (const e of [-1, 1]) rod(f, spiral(e * 0.024, low + 0.05, 0.022, 1.7, e, 0), 0.003)
    }
    // A fan of petals drops from the top rail.
    for (let i = -3; i <= 3; i++)
      blade(
        f,
        i * 0.011,
        high - 0.06,
        -Math.PI / 2 + i * 0.2,
        0.1 - Math.abs(i) * 0.012,
        0.009,
        0.007,
        0.004,
        0.012,
      )
    f.done()
    // Leaves hang over the shoulders of the corner bars.
    const ear = part('forge', 'iron', {
      frame: on(base, 0, 0, 0, 0, (n * Math.PI) / 2 + Math.PI / 4).multiply(pose(0, 0, 0.136)),
      fill: 0.2,
      tint: 1.15,
    })
    for (const [u, l] of [[0, 0.1], [-0.016, 0.075], [0.016, 0.075]]) blade(ear, u * 0.5, high - 0.03, -Math.PI / 2 + u * 14, l, 0.013, 0.012, 0.006, 0.02) // prettier-ignore
    ear.done()
    // Each corner bar turns outward into a scroll, on the diagonal.
    const foot = on(base, 0, 0, 0, 0, (n * Math.PI) / 2 + Math.PI / 4)
    const p = [[0.1, low + 0.03], [0.133, low + 0.01], [0.142, low - 0.02], [0.165, low - 0.04], [0.2, low - 0.03]] // prettier-ignore
    const eye = [0.216, 0.062 + 0.036]
    for (let i = 0; i <= 22; i++) {
      const t = i / 22,
        a = 1.75 - t * 1.6 * tau,
        q = lerp(0.034, 0.007, t)
      p.push([eye[0] + q * Math.cos(a), eye[1] + q * Math.sin(a)])
    }
    const path = curve(p, 0.0085)
    const strap = part('forge', 'steel', { frame: foot, fill: 0.15 })
    const rows = frames(path).map(
      (f) =>
      [[-0.017, -0.004], [0.017, -0.004], [0.017, 0.004], [-0.017, 0.004], [-0.017, -0.004]].map(([a, b]) => strap.v(a, f.y + f.ny * b, f.x + f.nx * b, f.run / 0.1, a / 0.1)), // prettier-ignore
    )
    for (let i = 1; i < rows.length; i++)
      for (let j = 1; j < 5; j++) strap.f(rows[i - 1][j - 1], rows[i][j - 1], rows[i][j], rows[i - 1][j])
    strap.done()
  }
  return on(base, 0, high + 0.043, 0)
}
// The plate cuts the lamps off above their feet. Bowl and shaft are inferred.
{
  const a = stand(-1.86, -0.3, 0.34, 0)
  const cone = part('gloss', 'portor', { frame: a })
  const row = (h, y) => [[-h, h], [h, h], [h, -h], [-h, -h], [-h, h]].map(([x, z], i) => cone.v(x, y, z, i, y * 6)) // prettier-ignore
  const q = [row(0.062, 0.001), row(0.045, 0.135)]
  for (let i = 0; i < 4; i++) cone.f(q[0][i], q[0][i + 1], q[1][i + 1], q[1][i])
  cone.done()
  lathe(on(a, 0, 0.135, 0), [[0, 0], [0.034, 0.0], [0.046, 0.012], [0.082, 0.04], [0.12, 0.085], [0.142, 0.135], [0.146, 0.142], [0.139, 0.142], [0.114, 0.09], [0.07, 0.045], [0, 0.03]].map((p) => p), 'alabaster', 8, 'gloss', 1.5) // prettier-ignore
  const b = stand(-0.12, -0.42, -0.26, 1)
  for (const [r, y, h] of [[0.082, 0, 0.055], [0.06, 0.055, 0.05], [0.05, 0.105, 0.27], [0.038, 0.375, 0.05], [0.024, 0.425, 0.035]]) // prettier-ignore
    lathe(on(b, 0, y, 0, 0, Math.PI / 8), [[r, 0], [r, h - 0.006], [r - 0.006, h], [0, h]], 'alabaster', 8, 'gloss', 1.35) // prettier-ignore
}

// The round table: drum of scrolls on a tapering leg and bowed legs outside.
{
  const base = pose(-0.98, smithy.stage, 0.02, 0, 0.12)
  const top = 0.74,
    R = 0.2
  lathe(base, [[0, top - 0.012], [R - 0.01, top - 0.012], [R + 0.012, top - 0.004], [R + 0.014, top + 0.006], [R, top + 0.012], [0.165, top + 0.014], [0.165, top + 0.042], [0.158, top + 0.047]], 'iron', 40, 'forge') // prettier-ignore
  lathe(base, [[0.158, top + 0.046], [0.15, top + 0.049], [0.15, top + 0.062], [0.146, top + 0.066], [0, top + 0.066]], 'marble', 40, 'gloss') // prettier-ignore
  for (let n = 0; n < 6; n++) {
    // Panels alternate: three taper to the floor, three stop as an apron.
    const long = n % 2 === 0
    const frame = on(base, 0, 0, 0, 0, (n * tau) / 6)
    const o = part('forge', 'iron', { frame, fill: 0.2, tint: 1.15 })
    const reach = 0.166
    const lean = (y) =>
      long ? lerp(0.055, reach, Math.min(1, Math.max(0, (y - 0.09) / 0.5)) ** 0.75) : reach
    const half = (y) =>
      long ? lerp(0.03, 0.066, Math.min(1, Math.max(0, (y - 0.09) / 0.5)) ** 0.8) : 0.112
    const put = (path, r) => rod(o, path.map(([x, y, z = 0]) => [x, y, lean(y) + z]), r) // prettier-ignore
    const foot = long ? 0.1 : top - 0.135
    const back = part('forge', 'iron', { frame, tint: 0.4 })
    grid(back, long ? 2 : 14, 14, (u, v) => {
      const y = lerp(top - 0.014, foot, v)
      // The apron ends in two lobes, one under each scroll.
      const drop = long ? 0 : 0.03 * v * Math.abs(Math.sin(tau * u))
      return [(u - 0.5) * 2 * half(y), y + 0.02 * (long ? 0 : v) - drop, lean(y) - 0.012]
    }, (u, v) => [u, v * 3]) // prettier-ignore
    back.done()
    for (const e of long ? [-1, 1] : []) {
      const edge = part('forge', 'steel', { frame, fill: 0.15 })
      const path = line([0, top - 0.012], [0, foot], 0.03).map(([, y]) => [e * half(y), y, lean(y)])
      bar(edge, path, 0.0065, 0.006, 0.01)
      edge.done()
    }
    const rows = long ? [0.68, 0.6, 0.53, 0.46, 0.395, 0.335, 0.28, 0.23, 0.18, 0.135] : [0.676]
    for (const [i, y] of rows.entries()) {
      const w = half(y)
      const r = long ? Math.min(w * 0.52, 0.034) : 0.046
      for (const e of long && i % 3 === 1 ? [0] : [-1, 1]) {
        const c = e * w * 0.48,
          big = e ? r * 0.95 : r * 1.35
        put(
          spiral(c, y, big, 2.1, e || (i % 2 ? 1 : -1), e < 0 ? 0 : Math.PI, 0.42),
          long ? 0.0038 : 0.0048,
        )
        boss(o, c, y, 0.005, lean(y) + 0.002, 6)
        for (let j = 0; j < 5; j++)
          leaf(
            o,
            c + big * Math.cos(j * 1.26),
            y + big * Math.sin(j * 1.26),
            j * 1.26 + 0.9,
            0.02,
            0.005,
            0.004,
            lean(y),
            0.004,
          )
      }
      put(
        curve(
          [
            [-w * 0.85, y - 0.035],
            [-w * 0.2, y - 0.02],
            [w * 0.3, y - 0.045],
            [w * 0.85, y - 0.03],
          ],
          0.012,
        ),
        0.0025,
      )
    }
    o.done()
    if (long) continue
    // Bowed leg, then the foot scrolls that spread from its collar.
    const legs = on(frame, 0, 0, 0)
    tube(curve([[0.178, top - 0.02], [0.186, 0.58], [0.17, 0.4], [0.128, 0.22], [0.062, 0.1]], 0.03).map(([z, y]) => V(0, y, z)), 0.0105, 'steel', { finish: 'forge', frame: legs, sides: 7 }) // prettier-ignore
    boss(o, 0, 0.62, 0.012, 0.18)
  }
  for (let n = 0; n < 6; n++) {
    const a = Array.from({ length: 16 }, (_, i) => {
      const t = i / 15,
        q = lerp(0.021, 0.006, t),
        b = 1.9 - t * 1.3 * tau
      return V(0, 0.024 + q * Math.sin(b), 0.158 + q * Math.cos(b))
    })
    tube(
      [V(0, 0.105, 0.03), V(0, 0.1, 0.07), V(0, 0.075, 0.115), ...a],
      (t) => lerp(0.011, 0.006, t),
      'steel',
      {
        finish: 'forge',
        frame: on(base, 0, 0, 0, 0, ((n + 0.5) * tau) / 6),
        sides: 6,
      },
    )
  }
  lathe(base, [[0, 0.085], [0.05, 0.085], [0.064, 0.1], [0.064, 0.112], [0.05, 0.12]], 'steel', 20, 'forge') // prettier-ignore
  // The thick mottled vase stands on it in the plate.
  const vase = [[0, 0.002], [0.074, 0.002], [0.08, 0.007], [0.079, 0.02], [0.068, 0.03], [0.079, 0.042], [0.108, 0.076], [0.127, 0.12], [0.13, 0.16], [0.12, 0.2], [0.096, 0.234], [0.066, 0.256], [0.055, 0.268], [0.055, 0.284], [0.068, 0.298], [0.076, 0.303], [0.07, 0.305], [0.052, 0.286], [0.05, 0.25]] // prettier-ignore
  lathe(on(base, 0, top + 0.066, 0, 0, 1), curve(vase, 0.011), 'glass', 64, 'glaze', 1.25)
}

// Chandelier of plate 33: a cage of rods and eight tulips of pale glass.
{
  const base = pose(0.72, 2.3, -0.3)
  const reach = 0.3
  for (let n = 0; n < 6; n++) {
    const a = (n * tau) / 6
    tube([V(0.05 * Math.cos(a), 1.1, 0.05 * Math.sin(a)), V(0.05 * Math.cos(a), 0, 0.05 * Math.sin(a))], 0.006, 'steel', { finish: 'forge', sides: 5 , frame: base }) // prettier-ignore
  }
  lathe(base, [[0.052, 0.5], [0.075, 0.515], [0.08, 0.56], [0.075, 0.61], [0.052, 0.625]], 'iron', 20, 'forge', 1.3) // prettier-ignore
  lathe(base, [[0.05, 0.12], [0.066, 0.13], [0.066, 0.155], [0.05, 0.165]], 'iron', 20, 'forge', 1.3) // prettier-ignore
  tube(Array.from({ length: 41 }, (_, i) => V(0.2 * Math.cos((tau * i) / 40), 0.14, 0.2 * Math.sin((tau * i) / 40))), 0.007, 'steel', { finish: 'forge', sides: 5, frame: base }) // prettier-ignore
  for (let n = 0; n < 8; n++) {
    const f = on(base, 0, 0, 0, 0, (n * tau) / 8)
    const arm = curve([[0.05, -0.18], [0.11, -0.13], [0.17, -0.02], [0.2, 0.09], [reach - 0.03, 0.12], [reach + 0.02, 0.06], [reach + 0.03, 0.01], [reach - 0.005, -0.015], [reach - 0.03, 0.015], [reach - 0.01, 0.035]], 0.016) // prettier-ignore
    tube(
      arm.map(([z, y]) => V(0, y, z)),
      0.0052,
      'steel',
      { finish: 'forge', sides: 5, frame: f },
    )
    tube([V(0, -0.12, 0.05), V(0, -0.2, 0.06), V(0, -0.29, 0.035)], (t) => 0.007 * (1 - t) + 0.001, 'iron', { finish: 'forge', sides: 5, frame: f }) // prettier-ignore
    const cup = on(f, 0, 0.12, reach - 0.045)
    lathe(
      cup,
      [
        [0.004, -0.02],
        [0.02, 0],
        [0.022, 0.05],
        [0.018, 0.055],
      ],
      'steel',
      10,
      'forge',
    )
    lathe(cup, [[0.018, 0.052], [0.026, 0.07], [0.036, 0.11], [0.04, 0.145], [0.052, 0.175], [0.064, 0.186], [0.058, 0.184], [0.04, 0.165], [0.034, 0.12]], 'alabaster', 14, 'gloss', 1.7) // prettier-ignore
  }
}
// Fan lights of plate 33 on both cheeks of the window.
for (const [x, z, turn] of [
  [smithy.left + 0.03, -0.62, Math.PI / 2],
  [smithy.left + 0.03, 0.12, Math.PI / 2],
  [smithy.right - 0.05, -0.62, -Math.PI / 2],
  [smithy.right - 0.05, 0.02, -Math.PI / 2],
]) {
  const f = pose(x, 1.72, z, 0, turn)
  const pane = part('gloss', 'alabaster', { frame: f, tint: 1.6, fill: 0.5 })
  const shape = [[0, 0.03, 0.035], [-0.125, 0.36, 0.01], [-0.06, 0.4, 0.12], [0.06, 0.4, 0.12], [0.125, 0.36, 0.01]] // prettier-ignore
  const ids = shape.map(([a, b, c]) => pane.v(a, b, c, a * 4, b * 3))
  for (const [a, b] of [[2, 1], [3, 2], [4, 3]]) pane.f(ids[0], ids[a], ids[b]) // prettier-ignore
  pane.done()
  for (const p of shape.slice(1)) tube([V(0, -0.06, 0.05), V(...shape[0]), V(...p)], (t) => 0.009 * (1 - 0.6 * t), 'iron', { finish: 'forge', sides: 5, frame: f, tint: 1.2 }) // prettier-ignore
  tube([V(0, 0.03, 0.05), V(0, 0.28, 0.1)], 0.005, 'iron', { finish: 'forge', sides: 5, frame: f })
  lathe(on(f, 0, -0.1, 0.045), [[0, 0], [0.02, 0.012], [0.028, 0.035], [0.02, 0.06], [0.03, 0.08], [0.012, 0.1]], 'iron', 10, 'forge', 1.2) // prettier-ignore
}

// Velvet hangs behind the grille from above the window head.
{
  const o = part('cloth', 'velvet')
  const x0 = smithy.left + 0.02,
    x1 = smithy.right - 0.02
  const folds = [x0]
  while (folds.at(-1) < x1) folds.push(folds.at(-1) + 0.09 + 0.2 * random() ** 1.6)
  const deep = folds.map(() => 0.3 + 0.7 * random())
  grid(o, 330, 8, (u, v) => {
    const x = lerp(x0, x1, u),
      q = x + 0.02 * v * Math.sin(x * 5 + 1)
    let i = 0
    while (i < folds.length - 2 && folds[i + 1] < q) i++
    const g = Math.min(1, Math.max(0, (q - folds[i]) / (folds[i + 1] - folds[i])))
    const crown = Math.sin(Math.PI * g) ** 0.8 * deep[i]
    return [x, lerp(3.66, smithy.stage - 0.03, v), smithy.back + 0.05 + 0.075 * crown * (0.75 + 0.3 * v) + 0.006 * Math.sin(9 * v + i)]
  }, (u, v) => [u * 16, v * 14]) // prettier-ignore
  o.done()
}
// Platform of pale oak planks. It stops short of the door.
{
  const deep = [-1.42, 0.44]
  const span = [smithy.left + 0.02, smithy.stageEnd + 0.16]
  const boards = 7
  for (let i = 0; i < boards; i++) {
    const o = part('goods', 'oak', { tint: 0.86 + 0.14 * random() })
    const a = lerp(...deep, i / boards),
      b = lerp(...deep, (i + 1) / boards) - 0.003,
      y = smithy.stage - 0.0008 * random(),
      start = random()
    grid(o, 12, 2, (u, v) => [lerp(...span, u), y, lerp(a, b, v)], (u, v) => [start + u * 1.7, 0.1 + 0.27 * ((i * 2) % 3) + 0.26 * v]) // prettier-ignore
    grid(o, 12, 1, (u, v) => [lerp(...span, u), lerp(y, y - 0.03, v), b], (u) => [start + u * 1.7, 0.4]) // prettier-ignore
    o.done()
  }
  box(
    pose((span[1] + smithy.right) / 2, smithy.stage - 0.03, -1.0),
    smithy.right - span[1] - 0.02,
    0.03,
    0.36,
    'oak',
    'oak',
    0.003,
  )
  box(
    pose((span[1] + smithy.right) / 2, smithy.ground, -0.84),
    smithy.right - span[1] - 0.02,
    0.2,
    0.024,
    'oak',
  )
  box(
    pose(span[1] - 0.012, smithy.ground, (deep[0] + deep[1]) / 2 + 0.17),
    0.024,
    0.2,
    deep[1] - deep[0] - 0.34,
    'oak',
  )
}

// The front. Two lines of cut iron letters read on the Kahn plate.
const bowl = [[0, 1], [0.35, 1], [0.7, 0.99], [0.94, 0.9], [1, 0.75], [0.94, 0.6], [0.7, 0.51], [0.35, 0.5], [0, 0.5]] // prettier-ignore
const strokes = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.3], [0.8, 0.3]]],
  E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.52], [0.82, 0.52]]],
  F: [[[1, 1], [0, 1], [0, 0]], [[0, 0.52], [0.82, 0.52]]],
  I: [[[0.5, 0], [0.5, 1]]],
  K: [[[0, 0], [0, 1]], [[1, 1], [0.06, 0.45]], [[0.32, 0.6], [1, 0]]],
  L: [[[0, 1], [0, 0], [1, 0]]],
  N: [[[0, 0], [0, 1], [1, 0], [1, 1]]],
  O: [[[0.5, 1], [0.85, 0.94], [1, 0.76], [1, 0.24], [0.85, 0.06], [0.5, 0], [0.15, 0.06], [0, 0.24], [0, 0.76], [0.15, 0.94], [0.5, 1]]],
  P: [[[0, 0], [0, 1]], bowl],
  R: [[[0, 0], [0, 1]], bowl, [[0.52, 0.5], [1, 0]]],
  S: [[[1, 0.8], [0.86, 0.95], [0.5, 1], [0.14, 0.94], [0, 0.77], [0.12, 0.6], [0.5, 0.51], [0.88, 0.41], [1, 0.23], [0.86, 0.06], [0.5, 0], [0.14, 0.05], [0, 0.2]]],
  U: [[[0, 1], [0, 0.6], [0, 0.25], [0.15, 0.06], [0.5, 0], [0.85, 0.06], [1, 0.25], [1, 0.6], [1, 1]]],
} // prettier-ignore
const plate = pose(0, 0, 0.546)
{
  const o = part('wood', 'letter', { frame: plate })
  // Mitre each corner so that strokes meet as cut plate.
  const cut = (path, w) => {
    const closed = Math.hypot(path[0][0] - path.at(-1)[0], path[0][1] - path.at(-1)[1]) < 1e-6
    const rows = path.map((p, i) => {
      const n = path.length
      const a = i ? path[i - 1] : closed ? path[n - 2] : null,
        b = i < n - 1 ? path[i + 1] : closed ? path[1] : null
      const normal = (u, v) => {
        const d = Math.hypot(v[0] - u[0], v[1] - u[1])
        return [(u[1] - v[1]) / d, (v[0] - u[0]) / d]
      }
      const m = a ? normal(a, p) : normal(p, b),
        q = b ? normal(p, b) : m
      const x = m[0] + q[0],
        y = m[1] + q[1],
        s = Math.min(2.4, 2 / Math.max(0.3, x * x + y * y))
      return [-1, 1].map((e) => [p[0] + e * w * x * s, p[1] + e * w * y * s])
    })
    for (let i = 1; i < rows.length; i++) {
      const [[a, b], [c, d]] = [rows[i - 1], rows[i]]
      const face = (list, z) =>
        list.map(([x, y], j) => o.v(x, y, Array.isArray(z) ? z[j] : z, x / 0.3, y / 0.3))
      o.f(...face([a, c, d, b], 0.012))
      o.f(...face([a, c, c, a], [-0.012, -0.012, 0.012, 0.012]))
      o.f(...face([d, b, b, d], [-0.012, -0.012, 0.012, 0.012]))
      if (i === 1 && !closed) o.f(...face([b, a, a, b], [-0.012, -0.012, 0.012, 0.012]))
      if (i === rows.length - 1 && !closed) o.f(...face([c, d, d, c], [-0.012, -0.012, 0.012, 0.012]))
    }
  }
  const write = (word, x, y, high, slots, w) =>
    [...word].forEach((c, i) => {
      const [a, wide] = slots(i, c)
      for (const path of strokes[c]) {
        const line = path.map(([u, v]) => [x + a + w / 2 + u * (wide - w), y + w / 2 + v * (high - w)])
        cut(path.length > 5 ? curve(line, 0.03) : line, w / 2)
      }
    })
  write(
    'FERRONNERIE',
    -2.08,
    3.27,
    0.27,
    (i, c) => [i * 0.243 + (c === 'I' ? 0.04 : 0), c === 'I' ? 0.1 : 0.178],
    0.042,
  )
  const paul = { P: -2.46, A: -2.11, U: -1.73, L: -1.27 }
  write('PAUL', 0, 2.47, 0.55, (i, c) => [paul[c], { P: 0.31, A: 0.36, U: 0.4, L: 0.25 }[c]], 0.082)
  const kiss = [-0.74, -0.18, 0.17, 0.69]
  write('KISS', 0, 2.47, 0.55, (i, c) => [kiss[i], { K: 0.48, I: 0.24, S: 0.4 }[c]], 0.082)
  o.done()
  const f = part('wood', 'letter', { frame: plate })
  // Hammered frame, transom, rails behind the letters and glazing posts.
  const { left, right, apron, transom, top, posts, door } = smithy
  const flat = (a, b, w) => bar(f, line(a, b, 0.08), w, 0.006, 0.05, 0.03)
  for (const x of [left + 0.03, right - 0.03]) flat([x, 0.21], [x, top], 0.03)
  for (const x of posts) flat([x, 0.21], [x, transom], 0.024)
  flat([door + 0.02, 0.21], [door + 0.02, transom], 0.02)
  for (const [y, w] of [[3.6, 0.045], [3.215, 0.022], [3.065, 0.018], [2.42, 0.022], [0.24, 0.035]]) flat([left, y], [right, y], w) // prettier-ignore
  f.done()
  const t = part('wood', 'steel', { frame: plate, tint: 1.2, fill: 0.5 })
  bar(t, line([left, transom], [right, transom], 0.08), 0.011, 0.016, 0.02)
  bar(t, line([left, apron], [right, apron], 0.08), 0.009, 0.01, 0.02)
  t.done()
  // Kick panels: ribs over plain sheet.
  const p = part('wood', 'letter', { frame: plate, tint: 1.25 })
  grid(
    p,
    8,
    1,
    (u, v) => [lerp(left, right, u), lerp(apron, 0.24, v), -0.03],
    (u, v) => [u * 14, v],
  )
  p.done()
  // A lever of pale metal shows on the plate at the edge of the door.
  tube([V(1.045, 1.42, 0.55), V(1.045, 1.42, 0.6), V(1.03, 1.42, 0.615), V(0.945, 1.415, 0.612)], 0.009, 'steel', { finish: 'wood', sides: 8, tint: 1.4, frame: pose(0, 0, 0) }) // prettier-ignore
  const e = part('wood', 'brass', { frame: plate, tint: 1.3 })
  bar(e, line([1.045, 1.36], [1.045, 1.48], 0.05), 0.013, 0.01, 0.002)
  e.done()
}
// Clusters of coppered flowers and leaves close the upper line at both ends.
{
  const f = on(plate, 0, 0, 0.006)
  const cluster = (cx, cy, w, h, n) => {
    const place = []
    for (let i = 0; i < 900 && place.length < n; i++) {
      const a = random() * tau,
        q = Math.sqrt(random()),
        r = place.length < 5 ? 0.062 : 0.036 + 0.018 * random(),
        x = cx + w * q * Math.cos(a),
        y = cy + h * q * Math.sin(a)
      if (place.every(([u, v, s]) => Math.hypot(u - x, v - y) > (s + r) * 0.74)) place.push([x, y, r])
    }
    const g = part('wood', 'copper', { frame: f, tint: 1.1 })
    for (const [x, y, r] of place)
      for (let j = 0; j < 4; j++) leaf(g, x, y, random() * tau, r * 1.9, r * 0.42, 0.012, -0.004, 0.004)
    for (let j = 0; j < 7; j++)
      rod(
        g,
        spiral(cx + (j - 3) * w * 0.33, cy - h * (j % 2 ? 0.9 : -0.9), 0.045, 1.7, j % 2 ? 1 : -1, j),
        0.005,
      )
    g.done()
    place.forEach(([x, y, r], i) => {
      const o = part('wood', i % 3 === 1 ? 'copper' : 'rose', {
        frame: f,
        tint: i % 3 === 1 ? 1.3 : 1.2,
      })
      rose(o, x, y, r, 0.006 + 0.01 * random())
      o.done()
    })
  }
  cluster(-2.31, 3.41, 0.15, 0.17, 16)
  cluster(1.0, 3.4, 0.34, 0.2, 42)
}

// Metal takes a sharp light from the lamps behind the window head, which
// rounds every rod and picks out its upper left edge.
const lamp = V(-0.35, 0.6, 0.72).normalize()
const metal = { steel: 1, iron: 1, forge: 1 }
const relief = (n, finish) => {
  if (!metal[finish]) return 1
  const d = Math.max(0, n.dot(lamp))
  return 0.2 + 0.62 * d + 1.9 * d ** 14
}
bake(new URL('../../src/kiss.bin', import.meta.url), {
  relief,
  finishes: ['steel', 'iron', 'forge', 'wood', 'goods', 'gloss', 'glaze', 'cloth'],
  low: V(smithy.left - 0.05, 0.12, smithy.back - 0.06),
  dims: [186, 164, 100],
  below: (q) =>
    q.y < 0.2 || q.z < smithy.back || (q.z < 0.45 && (q.x < smithy.left || q.x > smithy.right)),
})
