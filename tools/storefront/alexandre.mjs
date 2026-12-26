// Gants Alexandre, plot 25, by L. Charrière-Térechtchenko. Bakes
// src/places/bridge/shops/alexandre.bin: the beaten iron front, the cloth shades, every glove, bag
// and card of EALP 0 222 at its place in the plate, and the room behind.
// alexandre_prints.py gives each piece its swell and its print.
import { readFileSync } from 'node:fs'
import { CatmullRomCurve3 } from 'three'
import { V } from './cloth.mjs'
import { pose, on, stock } from './parts.mjs'
import {
  alexandreLens as lens,
  alexandreDoor as door,
  alexandreCase,
  alexandreBow,
  alexandreHeights as at,
} from '../../src/places/bridge/shops/alexandrePlan.ts'

const kit = stock(new URL('./alexandre.json', import.meta.url))
const { part, grid, box, tube, lathe, random, bake } = kit
const meshes = JSON.parse(readFileSync(new URL('./alexandre_mesh.json', import.meta.url)))
const mix = (a, b, t) => a + (b - a) * t
const both = [-1, 1]

// ---- The plate ---------------------------------------------------------------------
const eye = V(lens.x, lens.y, lens.z)
const ray = (px, py) => V((px - lens.cx) / lens.f, (lens.cy - py) / lens.f, -1)
const flat = (px, py, z) => eye.clone().addScaledVector(ray(px, py), lens.z - z)
// One light of a case on side s, with its inward normal.
const light = (s, [a, b]) => {
  const o = V(s * a[0], 0, a[1]),
    u = V(b[0] - a[0], 0, s * (b[1] - a[1])).normalize()
  return { o, u, n: V(-u.z, 0, u.x), s }
}
const lower = both.map((s) => light(s, alexandreCase))
const upper = both.map((s) => [0, 1, 2].map((i) => light(s, alexandreBow.slice(i, i + 2))))
const hit = ({ o, n }, px, py, deep = 0) => {
  const d = ray(px, py)
  return eye.clone().addScaledVector(d, (o.clone().sub(eye).dot(n) - deep) / d.dot(n))
}
const lightAt = (px, high) => {
  const side = px < 966 ? 0 : 1
  if (!high) return lower[side]
  const x = Math.abs(hit(upper[side][1], px, 1100).x)
  return upper[side][x < alexandreBow[1][0] ? 0 : x < alexandreBow[2][0] ? 1 : 2]
}
const turn = (l) => Math.atan2(l.n.x, l.n.z)

// ---- Gloves, cuffs and bags ----------------------------------------------------------
const shelf = { high: 1.838, sill: at.sill + 0.012, low: 0.79, floor: 0.375 }
// px along the plate, where its set stands, and what carries it: foot of the
// pole, top of the pole, cross arms as [y, half width, forks up].
const sets = {
  a: { px: 200, high: 1, on: 'high', deep: 0.14, pole: [208, 850] },
  b: { px: 135, high: 1, on: 'sill', deep: 0.14, pole: [122, 1200] },
  c: { px: 300, high: 1, on: 'sill', deep: 0.14, pole: [316, 1230] },
  d: { px: 470, high: 1, on: 'high', deep: 0.12, pole: [474, 880] },
  e: { px: 505, high: 1, on: 'sill', deep: 0.13, pole: [505, 1160], bare: 1 },
  f: { px: 505, high: 1, on: 'sill', deep: 0.13, pole: [505, 1290] },
  g: { px: 235, on: 'low', deep: 0.22, pole: [240, 1690], arms: [[1662, 57, 74]], rough: 1 },
  h: { px: 485, on: 'low', deep: 0.2, pole: [493, 1570] },
  y: { px: 415, deep: 0.1 },
  i: { px: 260, deep: 0.03 },
  j: { px: 240, on: 'floor', deep: 0.16, pole: [243, 1975], arms: [[1975, 54, 0]] },
  k: { px: 470, on: 'floor', deep: 0.17, pole: [468, 1985], arms: [[2006, 38, -20]] },
  m: { px: 1820, high: 1, deep: 0.14 },
  n: { px: 1815, high: 1, deep: 0.09 },
  o: { px: 1540, high: 1, deep: 0.1 },
  p: { px: 1465, high: 1, deep: 0.13 },
  q: { px: 1560, high: 1, deep: 0.08 },
  r: { px: 1820, high: 1, deep: 0.12 },
  s: { px: 1595, on: 'low', deep: 0.18, pole: [1592, 1640] },
  t: { px: 1828, on: 'low', deep: 0.2, pole: [1828, 1690] },
  u: { px: 1825, on: 'floor', deep: 0.16, pole: [1826, 1960], arms: [[1985, 40, -14]] },
  v: { px: 1600, deep: 0.12 },
  w: { px: 1910, deep: 0.2 },
}
const { pieces } = await import('./alexandre_look.mjs')

// A piece swells toward the road. Its back closes the shape.
function piece(name, { move, tint = 1 } = {}) {
  const [set, deep, thick, look] = pieces[name],
    m = meshes[name],
    l = lightAt(sets[set].px, sets[set].high)
  const [x0, y0] = m.at,
    [w, h] = m.size,
    e = m.inset
  const mid = m.p.reduce((a, p) => a + p[0], 0) / m.p.length,
    half = Math.max(...m.p.map((p) => Math.abs(p[0] - mid)))
  // A cuff goes round the wrist, so both ends turn away from the glass.
  const bend = /cuff|petals/.test(name)
    ? 0.03 * Math.min(1, half / 60)
    : /bag|purse|glove/.test(name)
      ? 0
      : 0.006
  const finish = /cloth|silks|beads|fur|ribbon/.test(look) ? 'goods' : 'wax'
  for (const back of [0, 1]) {
    const o = part(back ? 'cloth' : finish, name, { fill: 0.22, tint: tint * (back ? 0.72 : 1.06) })
    const ids = m.p.map(([x, y, z]) => {
      const p = hit(l, x, y, deep + bend * ((x - mid) / half) ** 2)
      p.addScaledVector(l.n, back ? -0.7 * thick * z : thick * z)
      if (move) p.applyMatrix4(move)
      return o.v(p.x, p.y, p.z, (x - x0 - e) / (w - 2 * e), (y - y0 - e) / (h - 2 * e))
    })
    for (const [a, b, c] of m.f) back ? o.f(ids[a], ids[c], ids[b]) : o.f(ids[a], ids[b], ids[c])
    o.done()
  }
}
for (const name of Object.keys(pieces)) piece(name)

// ---- Stands --------------------------------------------------------------------------
// White painted wood: a square pole that tapers up from an arched foot.
function pole(frame, high, arms = []) {
  const o = part('wax', 'pole', { frame, fill: 0.2 })
  const ring = [[1, 1], [1, -1], [-1, -1], [-1, 1]] // prettier-ignore
  const rows = [[0.02, 0.026], [0.034, 0.021], [0.037, 0.0125], [high, 0.0085]] // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const a = ring[i],
      b = ring[(i + 1) % 4]
    for (let j = 1; j < rows.length; j++) {
      const [p, q] = [rows[j - 1], rows[j]]
      const c = [[a, p], [b, p], [b, q], [a, q]].map(([[x, z], [y, r]], k) => o.v(x * r, y, z * r * 0.8, k % 2, k >> 1)) // prettier-ignore
      o.f(...c.reverse())
    }
  }
  o.done()
  // The foot stands on its two ends, with an arch between.
  const f = part('wax', 'pole', { frame, fill: 0.15 })
  const n = 14,
    top = (u) => 0.016 + 0.021 * Math.min(1, Math.max(0, (0.62 - Math.abs(u)) / 0.26)) ** 0.8,
    under = (u) => (Math.abs(u) > 0.62 ? 0 : 0.013 * Math.sqrt(1 - (u / 0.62) ** 2))
  for (const z of both) {
    const line = Array.from({ length: n + 1 }, (_, i) => {
      const u = (2 * i) / n - 1
      return [f.v(u * 0.07, top(u), z * 0.026, i / n, 0), f.v(u * 0.074, under(u), z * 0.03, i / n, 1)]
    })
    for (let i = 0; i < n; i++) {
      const q = [line[i][0], line[i][1], line[i + 1][1], line[i + 1][0]]
      f.f(...(z > 0 ? q : q.reverse()))
    }
  }
  f.done()
  const t = part('wax', 'pole', { frame, fill: 0.15 })
  grid(t, n, 1, (u, v) => [(2 * u - 1) * 0.07, top(2 * u - 1), (v * 2 - 1) * 0.026])
  t.done()
  for (const s of both)
    box(on(frame, s * 0.068, 0, 0), 0.012, 0.012, 0.058, 'pole', 'pole', 0.002, 'wax')
  for (const [y, w, fork] of arms) {
    box(on(frame, 0, y - 0.008, -0.004), 2 * w, 0.016, 0.01, 'pole', 'pole', 0.002, 'wax')
    if (fork)
      for (const s of both)
        box(on(frame, s * (w - 0.006), fork > 0 ? y : y + fork, -0.004), 0.013, Math.abs(fork), 0.01, 'pole', 'pole', 0.002, 'wax') // prettier-ignore
  }
}
function stand(set, { move } = {}) {
  const s = sets[set],
    l = lightAt(s.px, s.high),
    foot = shelf[s.on]
  const top = hit(l, ...s.pole, s.deep + 0.022)
  const base = pose(top.x, foot, top.z, 0, turn(l), 0)
  const arms = (s.arms ?? []).map(([y, w, fork]) => {
    const p = hit(l, s.pole[0], y, s.deep + 0.022)
    const q = hit(l, s.pole[0], y - fork, s.deep + 0.022)
    return [p.y - foot, hit(l, s.pole[0] + w, y, s.deep + 0.022).distanceTo(p), q.y - p.y]
  })
  const frame = move ? move.clone().multiply(base) : base
  pole(frame, top.y - foot, arms)
  return frame
}
for (const [set, s] of Object.entries(sets)) if (s.pole && !s.bare) stand(set)

// ---- Cards --------------------------------------------------------------------------
// Round corners, and a head that bows up by `bow` of the height.
function card(region, px0, py0, px1, py1, deep, high = 0, bow = 0) {
  const l = lightAt((px0 + px1) / 2, high),
    r = bow ? 0.5 : Math.min(9, (py1 - py0) * 0.14)
  const edge = []
  for (const [x, y, from] of [
    [px0 + r, py0 + r, 2],
    [px0 + r, py1 - r, 1],
    [px1 - r, py1 - r, 0],
    [px1 - r, py0 + r, 3],
  ])
    // prettier-ignore
    for (let i = 0; i < 6; i++) {
      const a = ((from + 1 - i / 5) * Math.PI) / 2
      edge.push([x + r * Math.cos(a), y + r * Math.sin(a)])
    }
  if (bow)
    for (let i = 1; i < 16; i++)
      edge.push([mix(px1, px0, i / 16), py0 - bow * (py1 - py0) * Math.sin((i / 16) * Math.PI) ** 2])
  for (const back of [0, 1]) {
    const o = part('goods', back ? 'pole' : region, { fill: 0.3 })
    const at = ([x, y]) => {
      const q = hit(l, x, y, deep + 0.012 * (1 - (y - py0) / (py1 - py0)))
      return o.v(q.x - l.n.x * back * 0.0015, q.y, q.z - l.n.z * back * 0.0015, (x - px0) / (px1 - px0), Math.max(0, (y - py0) / (py1 - py0))) // prettier-ignore
    }
    const c = at([(px0 + px1) / 2, (py0 + py1) / 2]),
      q = edge.map(at)
    q.forEach((p, i) => (back ? o.f(c, q[(i + 1) % q.length], p) : o.f(c, p, q[(i + 1) % q.length])))
    o.done()
  }
}
card('card prix', 128, 1375, 316, 1434, 0.03, 1)
card('card detail', 60, 1837, 171, 1899, 0.055)
card('card retail', 300, 1829, 419, 1893, 0.055)
card('card paris', 300, 2174, 421, 2226, 0.03)
card('card modeles', 1727, 1332, 1907, 1434, 0.05, 1, 0.12)
card('card retail', 1646, 1827, 1765, 1893, 0.07)
card('card detail', 1880, 1838, 1998, 1903, 0.07)
card('card prix', 1726, 1832, 1903, 1908, 0.045)
card('card number', 1573, 1862, 1593, 1877, 0.13)

// ---- Bags: hooks, chains and thickness -------------------------------------------------
function chain(move = pose(0, 0, 0)) {
  // Links of cut steel from the frame of the beaded bag to the head of its rod.
  const l = lightAt(1465, 1)
  const put = (x, y, deep) => hit(l, x, y, deep).applyMatrix4(move)
  const head = put(1463, 1128, 0.13),
    foot = put(1463, 1424, 0.14)
  for (const x of [1424, 1518]) {
    const end = put(x, 1246, 0.12)
    for (let i = 0; i < 26; i++) {
      const p = V(0, 0, 0).lerpVectors(head, end, (i + 0.5) / 26)
      p.x += 0.002 * Math.sin(i * 2.4)
      lathe(pose(p.x, p.y, p.z, i, i * 1.7, 0.6), [[0, -0.004], [0.0032, -0.002], [0.0032, 0.002], [0, 0.004]], 'chain', 6, 'gloss') // prettier-ignore
    }
  }
  tube([foot, head], 0.0026, 'chain', { finish: 'gloss', sides: 8 })
  lathe(pose(foot.x, shelf.sill, foot.z), [[0, 0.012], [0.006, 0.011], [0.01, 0.006], [0.026, 0.004], [0.027, 0], [0, 0]], 'brass', 18, 'gloss') // prettier-ignore
  tube([1424, 1445, 1465, 1490, 1518].map((x, i) => put(x, [1248, 1243, 1241, 1243, 1247][i], 0.1)), 0.0035, 'chain', { finish: 'gloss', sides: 7 }) // prettier-ignore
}
chain()
{
  // The silk bag hangs from a hook in the ceiling with its paper tag.
  const m = lightAt(1820, 1)
  tube([hit(m, 1822, 700, 0.14), hit(m, 1821, 838, 0.14)], 0.0022, 'dark', { finish: 'gloss' })
  box(
    pose(...hit(m, 1826, 836, 0.13).toArray(), 0, turn(m)),
    0.034,
    0.011,
    0.01,
    'brass',
    'brass',
    0.002,
    'gloss',
  )
  const tag = part('goods', 'pole', { fill: 0.3 })
  const c = [[1810, 776], [1811, 812], [1820, 814], [1820, 778]].map(([x, y], i) => tag.v(...hit(m, x, y, 0.12).toArray(), i >> 1, i % 3 ? 1 : 0)) // prettier-ignore
  tag.f(...c)
  tag.done()
  // The ring that shuts the pale bag.
  const r = lightAt(1820, 1),
    ring = Array.from({ length: 25 }, (_, i) => hit(r, 1818 + 13 * Math.cos((i * Math.PI) / 12), 1304 + 13 * Math.sin((i * Math.PI) / 12), 0.088)) // prettier-ignore
  tube(ring, 0.0032, 'dark', { finish: 'gloss', sides: 8 })
}
{
  // The long purse hangs by its chain. The cord behind the post that joins its two
  // tassels is hidden on the plate, so it runs the shortest way (inferred).
  const l = lightAt(415),
    at = (x, y) => hit(l, x, y, 0.1)
  tube([at(403, 1470), at(401, 1540), at(398, 1616)], 0.0016, 'chain', { finish: 'gloss', sides: 5 })
  tube([at(400, 1640), at(406, 1657), at(420, 1650), at(433, 1656)], 0.0022, 'chain', { finish: 'gloss', sides: 6 }) // prettier-ignore
}
{
  // A fan of cut steel leans behind the white gauntlets.
  const l = lower[1]
  for (let i = 0; i < 26; i++) {
    const a = -0.7 + (i / 25) * 2.1
    const p = (r) => hit(l, 1602 + r * Math.cos(a), 1704 + r * Math.sin(a), 0.225)
    tube([p(8), p(34), p(58)], 0.0011, 'chain', { finish: 'gloss', sides: 4 })
    for (const q of [36, 43, 50, 57, 64]) lathe(pose(...p(q + (i % 2) * 3).toArray()), [[0, -0.0025], [0.0026, 0], [0, 0.0025]], 'chain', 5, 'gloss') // prettier-ignore
  }
}

// ---- What stands in the outer thirds ---------------------------------------------------
// The close plate stops short of them. Maciet 309-20-39 shows on the left a stand
// with two dark frilled cuffs in each of three rows, and on the right the
// beaded bag, the long white purse and one more stand. The window dresser's own
// pieces next to them stand in for what is too small to trace.
const l0 = lower[0],
  l1 = lower[1]
const shift = (l, along, y = 0, inward = 0) => pose(...l.u.clone().multiplyScalar(along).addScaledVector(l.n, -inward).toArray()).multiply(pose(0, y, 0)) // prettier-ignore
const copy = (letters, move, tint) => {
  for (const name of Object.keys(pieces))
    if (letters.includes(name[0]) && name[1] === ' ') piece(name, { move, tint })
  for (const c of letters) if (sets[c].pole && !sets[c].bare) stand(c, { move })
}
{
  const u = upper[0][2],
    v = upper[1][2]
  // Carried from one light to another: turn about the shared edge.
  const across = (from, to, along) => {
    const e = from.o.clone()
    return pose(...to.o.clone().addScaledVector(to.u, along).toArray(), 0, turn(to)).multiply(pose(0, 0, 0, 0, -turn(from))).multiply(pose(-e.x, 0, -e.z)) // prettier-ignore
  }
  const rise = pose(0, shelf.sill - shelf.low, 0)
  copy('h', across(l0, u, -0.1).multiply(rise))
  copy('t', across(l1, l0, -1.36))
  copy('k', shift(l0, -0.68, 0, 0.01))
  copy('s', shift(l1, 0.6))
  piece('p bag', { move: across(upper[1][0], v, 0.06) })
  chain(across(upper[1][0], v, 0.06))
  piece('q bag', { move: shift(l1, 0.61, -1.02, 0.05) })
}

// ---- The iron -------------------------------------------------------------------------
// Every bar is beaten across, blow by blow, into close ridges.
const metals = ['steel', 'iron', 'forge']
let bars = 0
function reed(points, w, d, pitch, { face = V(0, 0, 1), depth = 0.0022, tint = 0.8, taper } = {}) {
  const o = part(metals[bars++ % 3], 'iron', { tint, fill: 0.12 })
  const run = [0]
  for (let i = 1; i < points.length; i++) run.push(run[i - 1] + points[i].distanceTo(points[i - 1]))
  const length = run.at(-1),
    n = Math.max(1, Math.round(length / pitch))
  const along = (t) => {
    let i = 1
    while (i < run.length - 1 && run[i] < t) i++
    const a = points[i - 1],
      b = points[i]
    // Bends are shared, so the bar keeps its breadth round a curve.
    const dir = V(0, 0, 0).subVectors(
      points[Math.min(points.length - 1, i + 1)],
      points[Math.max(0, i - 2)],
    )
    if (points.length === 2) dir.subVectors(b, a)
    return [V(0, 0, 0).lerpVectors(a, b, (t - run[i - 1]) / (run[i] - run[i - 1])), dir.normalize()]
  }
  const rows = []
  const from = random() * 9
  for (let i = 0; i < n; i++) {
    const tilt = (random() - 0.5) * pitch * 0.32,
      high = 0.72 + 0.5 * random(),
      side = (random() - 0.5) * 0.0012
    for (const [a, z] of [
      [0.05, 0],
      [0.32, 1],
      [0.66, 0.94],
      [0.93, 0],
    ]) {
      // prettier-ignore
      const t = Math.min(length, Math.max(0, ((i + a) / n) * length))
      const [p, u] = along(t)
      const b = face.clone().cross(u).normalize()
      const half = (w / 2) * (taper ? taper(t / length) : 1)
      const lift = d + depth * high * z
      const point = (s, up) => {
        const q = p.clone().addScaledVector(b, s * half + side * z).addScaledVector(face, up).addScaledVector(u, tilt * s * z) // prettier-ignore
        return o.v(q.x, q.y, q.z, from + s * 0.12, t / 0.12, z ? 1.08 : 0.62)
      }
      rows.push([point(1, 0), point(1, lift - 0.002), point(0.8, lift), point(-0.8, lift), point(-1, lift - 0.002), point(-1, 0)]) // prettier-ignore
    }
  }
  for (let j = 1; j < rows.length; j++)
    for (let k = 0; k < 5; k++) o.f(rows[j - 1][k + 1], rows[j][k + 1], rows[j][k], rows[j - 1][k])
  o.done()
  // Smooth iron closes both ends and the back.
}
const up = (x, z, y0, y1) => [V(x, y0, z), V(x, y1, z)]
const z0 = door.z
const plan = (list, s, y, lift = 0) => list.map(([x, z]) => V(s * x, y, z + lift))
// Posts of the door, and of the cases against the plaster.
for (const s of both) {
  reed(up(s * 0.475, z0 - 0.03, 0.06, at.head), 0.05, 0.036, 0.0118)
  box(pose(s * 0.475, 0.06, z0 - 0.055), 0.054, at.head - 0.06, 0.05, 'dark', 'dark', 0.002, 'iron', 0.8)
  const l = lower[(s + 1) / 2]
  const end = V(s * 1.48, 0, alexandreCase[1][1])
  reed([V(end.x, 0.06, end.z - 0.01), V(end.x, at.head, end.z - 0.01)], 0.05, 0.022, 0.0118, {
    face: l.n,
  })
  const inner = V(s * 0.516, 0, z0 + 0.004)
  reed([V(inner.x, 0.33, inner.z - 0.012), V(inner.x, at.head, inner.z - 0.012)], 0.026, 0.016, 0.0118, {
    face: l.n,
  })
  // Rails along the case: head, sign, foot.
  for (const [y, w] of [
    [at.head - 0.016, 0.034],
    [at.sign, 0.03],
    [at.foot, 0.04],
  ])
    // prettier-ignore
    reed(plan(alexandreCase, s, y, -0.012), w, 0.022, 0.0102, { face: l.n })
  for (const y of [at.foot - 0.026, at.foot + 0.025])
    tube(plan(alexandreCase, s, y, 0.004), 0.0055, 'dark', { finish: 'iron', sides: 6 })
  // Rails of the bow, over and under its three lights, and the uprights between.
  for (let i = 0; i < 3; i++) {
    const b = upper[(s + 1) / 2][i]
    const ends = alexandreBow.slice(i, i + 2)
    reed(plan(ends, s, at.bow - 0.006, -0.004), 0.026, 0.012, 0.0085, { face: b.n })
    reed(plan(ends, s, at.sill - 0.011, -0.004), 0.024, 0.016, 0.0085, { face: b.n })
    if (i) {
      const [x, z] = alexandreBow[i]
      reed(up(s * x, z - 0.012, at.sill - 0.022, at.bow - 0.015), 0.044, 0.016, 0.0118, { face: V(s * (i === 1 ? 0.36 : 0.14), 0, 1).normalize() }) // prettier-ignore
    }
  }
}
// The door: head rail, lintel, foot rail, kicking plate.
const across = (y, half = door.half) => [V(-half, y, z0 - 0.03), V(half, y, z0 - 0.03)]
reed(across(at.head - 0.016), 0.034, 0.03, 0.0118)
reed(across(door.lintel), 0.041, 0.034, 0.0118)
reed(across(at.foot), 0.039, 0.03, 0.0118)
for (const y of [door.lintel - 0.034, at.foot + 0.034])
  box(pose(0, y - 0.008, z0 - 0.02), 0.9, 0.016, 0.03, 'dark', 'dark', 0.003, 'iron', 0.75)
for (const s of both) box(pose(s * 0.443, at.foot, z0 - 0.02), 0.016, door.lintel - at.foot, 0.03, 'dark', 'dark', 0.003, 'iron', 0.75) // prettier-ignore
{
  // Hollows no two alike, about 12 mm across, cover the plate.
  const w = 0.9,
    h = 0.262
  const heads = []
  for (let j = 0; j < 24; j++)
    for (let i = 0; i < 78; i++) heads.push([((i + (j % 2) / 2 + 0.6 * random()) * w) / 78, ((j + 0.6 * random()) * h) / 24]) // prettier-ignore
  const near = (x, y) => {
    let [a, b] = [1, 1]
    for (const [u, v] of heads) {
      const d = (x - u) ** 2 + (y - v) ** 2
      if (d < a) [a, b] = [d, a]
      else if (d < b) b = d
    }
    return [Math.sqrt(a), Math.sqrt(b)]
  }
  const o = part('forge', 'pebble', { tint: 0.78, fill: 0.1 })
  grid(
    o,
    200,
    60,
    (u, v) => {
      const [a, b] = near(u * w, v * h)
      const rim = Math.min(1, (b - a) / 0.005)
      return [(u - 0.5) * w, 0.341 - v * h, z0 - 0.003 - 0.003 * rim, 0, 0, 1.12 - 0.3 * rim]
    },
    (u, v) => [u, v],
  )
  o.done()
  box(pose(0, 0.062, z0 - 0.012), 0.9, 0.02, 0.022, 'dark', 'dark', 0.003, 'iron', 0.85)
}
// Flat strips over the glass of the door, forged into a great A between two Vs.
const strip = (list, w = 0.021, pitch = 0.0165) =>
  reed(
    list.map(([x, y]) => flat(x, y, z0 + 0.004)),
    w,
    0.008,
    pitch,
    { depth: 0.003, tint: 0.95 },
  )
strip([[684, 740], [838, 1415]]) // prettier-ignore
strip([[838, 1415], [838, 1610]]) // prettier-ignore
strip([[838, 1610], [690, 2192]]) // prettier-ignore
strip([[1351, 740], [1205, 1415]]) // prettier-ignore
strip([[1205, 1415], [1205, 1610]]) // prettier-ignore
strip([[1205, 1610], [1348, 2192]]) // prettier-ignore
strip([[1015, 736], [915, 1420]]) // prettier-ignore
strip([[915, 1420], [915, 1610]]) // prettier-ignore
strip([[915, 1610], [1018, 2204]]) // prettier-ignore
strip([[1019, 736], [1121, 1420]]) // prettier-ignore
strip([[1121, 1420], [1121, 1610]]) // prettier-ignore
strip([[1121, 1610], [1019, 2204]]) // prettier-ignore
for (const [y, a, b] of [[1290, 934, 1102], [1423, 838, 915], [1423, 1121, 1205], [1614, 838, 915], [1614, 1121, 1205], [1614, 948, 1086], [1750, 938, 1096]]) strip([[a, y], [b, y]], 0.018, 0.013) // prettier-ignore
strip([[1002, 1300], [936, 1700]], 0.0165, 0.0112) // prettier-ignore
strip([[1036, 1300], [1100, 1700]], 0.0165, 0.0112) // prettier-ignore
// S and G curl up from the same strip, laid flat.
const curl = (cx, cy, r0, r1, a0, a1, n = 26) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      a = mix(a0, a1, t),
      r = mix(r0, r1, t)
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  })
const p = Math.PI
const bent = (list) =>
  new CatmullRomCurve3(list.map(([x, y]) => V(x, y, 0)))
    .getPoints(list.length * 4)
    .map((q) => [q.x, q.y])
strip(bent([[866, 1460], [874, 1467], [884, 1464], [888, 1452], [875, 1438], [860, 1441], [849, 1457], [852, 1478], [866, 1495], [882, 1515], [894, 1535], [898, 1560], [893, 1582], [880, 1597], [866, 1601], [852, 1591], [847, 1570], [852, 1553], [865, 1546], [877, 1554], [879, 1569], [869, 1577], [862, 1567], [864, 1558]]), 0.0145, 0.0078) // prettier-ignore
strip(bent([[1168, 1451], [1161, 1459], [1168, 1467], [1179, 1463], [1185, 1451], [1178, 1440], [1165, 1437], [1148, 1444], [1138, 1462], [1135, 1490], [1135, 1530], [1135, 1570], [1140, 1587], [1155, 1599], [1170, 1598], [1184, 1587], [1188, 1570], [1187, 1545]]), 0.0145, 0.0078) // prettier-ignore
strip(
  [
    [1187, 1546],
    [1168, 1546],
  ],
  0.011,
  0.0078,
)
// The handle: two flat levers that stand out from the post.
{
  const a = flat(664, 1526, z0 + 0.02),
    q = flat(745, 1566, z0 + 0.075)
  for (const [w, dy] of [[0.018, 0], [0.012, 0.016]]) // prettier-ignore
    reed([a.clone().add(V(0, dy, 0)), V(mix(a.x, q.x, 0.5), mix(a.y, q.y, 0.42) + dy, z0 + 0.075), q.clone().add(V(dy ? 0.03 : 0, dy * 0.5, 0))], w, 0.006, 0.02, { depth: 0.001, tint: 1 }) // prettier-ignore
}

// ---- The lights over the door and the cases ---------------------------------------------
{
  const [x0, x1, y0, y1] = [797, 1240, 358, 508]
  const f = (x, y) => flat(x, y, z0 - 0.012)
  for (const [a, b] of [
    [
      [x0, y0],
      [x1, y0],
    ],
    [
      [x0, y1],
      [x1, y1],
    ],
    [
      [x0, y0],
      [x0, y1],
    ],
    [
      [x1, y0],
      [x1, y1],
    ],
  ])
    // prettier-ignore
    reed([f(...a), f(...b)], 0.026, 0.02, 0.0095)
  for (const [a, b] of [
    [
      [x0, y0],
      [686, 224],
    ],
    [
      [x1, y0],
      [1352, 224],
    ],
    [
      [x0, y1],
      [686, 672],
    ],
    [
      [x1, y1],
      [1352, 672],
    ],
  ])
    // prettier-ignore
    reed([f(...a), f(...b)], 0.023, 0.018, 0.0095)
  const o = part('glaze', 'lit name', { fill: 1, tint: 1.18 })
  grid(o, 1, 1, (u, v) => f(mix(x0 + 8, x1 - 8, u), mix(y0 + 8, y1 - 8, v)).toArray())
  o.done()
}
// The two great names: strokes of banded glass before the pane, tall and thin.
const letters = {
  A: [[[0, 0], [0.5, 1]], [[0.5, 1], [1, 0]], [[0.17, 0.3], [0.83, 0.3]]],
  L: [[[0, 1], [0, 0]], [[0, 0], [1, 0]]],
  E: [[[0, 0], [0, 1]], [[0, 1], [1, 1]], [[0, 0.5], [0.8, 0.5]], [[0, 0], [1, 0]]],
  X: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]],
  N: [[[0, 0], [0, 1]], [[0, 1], [1, 0]], [[1, 0], [1, 1]]],
  D: [[[0, 0], [0, 1]], [[0, 1], [0.35, 1], [0.7, 0.93], [0.93, 0.74], [1, 0.5], [0.93, 0.26], [0.7, 0.07], [0.35, 0], [0, 0]]],
  R: [[[0, 0], [0, 1]], [[0, 1], [0.5, 1], [0.85, 0.95], [1, 0.8], [0.95, 0.63], [0.7, 0.54], [0, 0.52]], [[0.36, 0.52], [1, 0]]],
} // prettier-ignore
for (const l of lower) {
  const wide = [0.97, 0.62, 0.62, 0.95, 0.97, 0.86, 0.89, 0.87, 0.66]
  const long = 0.915,
    gap = 0.2,
    unit = long / (wide.reduce((a, b) => a + b) + 8 * gap)
  // From left to right as the visitor reads, on either side of the door.
  const start = l.s > 0 ? 0.052 : -0.967
  let x = start
  const low = at.sign + 0.017,
    high = 0.254
  for (const [i, c] of [...'ALEXANDRE'].entries()) {
    for (const line of letters[c]) {
      const q = line.map(([a, b]) => l.o.clone().addScaledVector(l.u, x + a * wide[i] * unit).addScaledVector(l.n, 0.03).add(V(0, low + b * high, 0))) // prettier-ignore
      stroke(q, l.n)
    }
    x += (wide[i] + gap) * unit
  }
}
function stroke(q, n) {
  const w = 0.0145
  const o = part('glaze', 'mosaic', { fill: 0.35, tint: 1.1 })
  let run = random()
  const rows = q.map((a, i) => {
    if (i) run += a.distanceTo(q[i - 1]) / 0.55
    const u = V(0, 0, 0)
      .subVectors(q[Math.min(q.length - 1, i + 1)], q[Math.max(0, i - 1)])
      .normalize()
    const b = n.clone().cross(u).normalize()
    return [
      [1, -0.007],
      [1, 0.0045],
      [0.86, 0.006],
      [-0.86, 0.006],
      [-1, 0.0045],
      [-1, -0.007],
    ].map(([s, z], k) => {
      // prettier-ignore
      const e = i === 0 ? -0.004 : i === q.length - 1 ? 0.004 : 0
      const v = a
        .clone()
        .addScaledVector(b, (s * w) / 2)
        .addScaledVector(n, z)
        .addScaledVector(u, e)
      return o.v(v.x, v.y, v.z, run, k / 5)
    })
  })
  for (let i = 1; i < rows.length; i++)
    for (let k = 0; k < 5; k++) o.f(rows[i - 1][k + 1], rows[i][k + 1], rows[i][k], rows[i - 1][k])
  o.done()
}

// ---- Cloth shades over the bow -----------------------------------------------------------
for (const [j, s] of both.entries()) {
  const l = lower[j]
  const top = l.o
    .clone()
    .addScaledVector(l.u, s * 0.475)
    .addScaledVector(l.n, 0.012)
  top.y = 2.585
  const edge = alexandreBow.map(([x, z]) => V(s * x, at.bow + 0.044, z + 0.012))
  for (let i = 0; i < 3; i++) {
    const [a, b] = s > 0 ? [edge[i], edge[i + 1]] : [edge[i + 1], edge[i]]
    // Taut along the seams, a little slack between them.
    const at_ = (u, v) => {
      const q = V(0, 0, 0).lerpVectors(top, V(0, 0, 0).lerpVectors(a, b, u), v)
      const slack = Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * 0.012
      q.y -= slack
      return [q.x, q.y, q.z]
    }
    const o = part('cloth', 'cloth', { fill: 0.25, tint: 1.05 })
    grid(o, 12, 10, at_, (u, v) => [u * 1.4 + i, v])
    o.done()
    tube([top, V(0, 0, 0).lerpVectors(top, a, 0.5), a].map((q) => q.clone().add(V(0, 0.001, 0.002))), 0.0022, 'cloth', { finish: 'cloth', sides: 5, tint: 0.86 }) // prettier-ignore
    // The hem hangs straight before the rail.
    const h = part('cloth', 'cloth', { fill: 0.25, tint: 1.02 })
    grid(h, 6, 2, (u, v) => {
      const q = V(0, 0, 0).lerpVectors(a, b, u)
      return [q.x, q.y - v * 0.037, q.z + 0.003 * v]
    })
    h.done()
    tube([a, b].map((q) => q.clone().add(V(0, 0.001, 0.001))), 0.0024, 'cloth', { finish: 'cloth', sides: 5, tint: 0.7 }) // prettier-ignore
    // A hank of iron rings lies on each hem, tied off to two lozenges.
    const f = upper[j][i],
      mid = V(0, 0, 0).lerpVectors(a, b, 0.5).addScaledVector(f.n, 0.014)
    for (let k = 0; k < 4; k++) {
      const r = 0.08 - 0.004 * k,
        y = -0.034 + 0.0095 * k,
        lean = (random() - 0.5) * 0.14,
        dx = (random() - 0.5) * 0.012
      tube(
        Array.from({ length: 29 }, (_, q) => {
          const t = (q * p) / 14
          return mid.clone().addScaledVector(f.u, dx + r * Math.cos(t)).addScaledVector(f.n, 0.026 * Math.sin(t)).add(V(0, y + lean * r * Math.cos(t), 0)) // prettier-ignore
        }),
        0.0054,
        'iron',
        { finish: metals[k % 3], sides: 7, tint: 0.75, rough: 0.12 },
      )
    }
    for (const e of both) {
      const away = (x, y, z = 0.004) => mid.clone().addScaledVector(f.u, x).addScaledVector(f.n, z).add(V(0, y, 0)) // prettier-ignore
      tube([away(e * 0.074, -0.022, 0.012), away(e * 0.088, -0.026, 0.008), away(e * 0.102, -0.024, 0.005), away(e * 0.118, -0.014)], (t) => 0.0032 + 0.002 * t, 'iron', { finish: 'steel', sides: 6, tint: 0.8 }) // prettier-ignore
      const d = part('iron', 'iron', { tint: 0.95, fill: 0.1 })
      const c = away(e * 0.132, -0.012, 0.009),
        ring = [[0, 0.0215], [-0.0235, 0], [0, -0.0215], [0.0235, 0]].map(([x, y]) => d.v(...away(e * 0.132 + x, -0.012 + y, 0.003).toArray(), x * 20 + 0.5, y * 20 + 0.5)) // prettier-ignore
      const m = d.v(c.x, c.y, c.z, 0.5, 0.5)
      ring.forEach((r, q) => d.f(m, r, ring[(q + 1) % 4]))
      d.done()
    }
  }
  // The scroll under the name carries the shade by a cone.
  const on_ = (x, y, z = 0.02) => l.o.clone().addScaledVector(l.u, s * 0.475 + x).addScaledVector(l.n, z).add(V(0, y, 0)) // prettier-ignore
  const pts = [[-0.105, -0.047], [-0.114, -0.04], [-0.119, -0.026], [-0.11, -0.013], [-0.093, -0.012], [-0.06, -0.031], [-0.027, -0.043], [0, -0.046]] // prettier-ignore
  const curve = [
    ...pts,
    ...pts
      .slice(0, -1)
      .reverse()
      .map(([x, y]) => [-x, y]),
  ]
  reed(
    curve.map(([x, y]) => on_(x, at.sign + y)),
    0.009,
    0.014,
    0.009,
    { face: l.n, depth: 0.0012 },
  )
  for (const e of both) tube(curl(0, 0, 0.0135, 0.0035, e > 0 ? 0.4 : p - 0.4, e > 0 ? -1.8 * p : 2.8 * p, 18).map(([x, y]) => on_(e * 0.105 + x, at.sign - 0.043 + y, 0.026)), 0.0032, 'iron', { finish: 'steel', sides: 6, tint: 0.85 }) // prettier-ignore
  for (const x of [-0.044, -0.023, 0, 0.023, 0.044]) {
    const c = on_(x, at.sign - 0.022 - 0.008 * (1 - Math.abs(x) / 0.05), 0.026)
    lathe(pose(c.x, c.y, c.z), Array.from({ length: 9 }, (_, i) => [0.0095 * Math.sin((i * p) / 8), 0.0095 * Math.cos((i * p) / 8)]), 'iron', 14, 'steel', 0.95) // prettier-ignore
  }
  {
    const c = on_(0, 0, 0.022)
    lathe(pose(c.x, 2.583, c.z), [[0, 0.07], [0.006, 0.068], [0.0125, 0.055], [0.0145, 0.04], [0.0125, 0.022], [0.007, 0.006], [0, 0]], 'iron', 14, 'forge', 0.95) // prettier-ignore
  }
  // White band between toothed irons, then the shallow bell that carries the bow.
  for (let i = 0; i < 3; i++) {
    const f = upper[j][i],
      ends = alexandreBow.slice(i, i + 2)
    const [a, b] = (s > 0 ? ends : [...ends].reverse()).map(([x, z]) => V(s * x, 0, z + 0.004))
    const wide = a.distanceTo(b),
      teeth = Math.round(wide / 0.0262)
    const o = part('glaze', 'white', { fill: 0.2 })
    grid(o, 4, 1, (u, v) => {
      const q = V(0, 0, 0).lerpVectors(a, b, u)
      return [q.x, at.band + 0.028 - 0.056 * v, q.z]
    })
    o.done()
    for (const e of both) {
      const t = part('steel', 'iron', { tint: 0.85, fill: 0.1 })
      for (let k = 0; k < teeth; k++) {
        const x = (d) =>
          V(0, 0, 0)
            .lerpVectors(a, b, (k + d) / teeth)
            .addScaledVector(f.n, 0.0035)
        const y = at.band + e * 0.031
        const q = [
          [0, 0],
          [1, 0],
          [1, e * -0.006],
          [0.5, e * -0.019],
          [0, e * -0.006],
        ].map(([d, h]) => {
          // prettier-ignore
          const c = x(d)
          return t.v(c.x, y + h, c.z, d + k * 0.3, h * 30)
        })
        t.f(...(e > 0 ? q.reverse() : q))
        const r = x(0.5).addScaledVector(f.n, 0.0005)
        lathe(on(pose(r.x, y - e * 0.0065, r.z, 0, turn(f)), 0, 0, 0, p / 2), [[0, 0.0022], [0.002, 0.0014], [0.0026, 0]], 'iron', 7, 'steel', 1.2) // prettier-ignore
      }
      t.done()
      tube([a, b].map((q) => q.clone().add(V(0, at.band + e * 0.033, 0.003))), 0.0042, 'dark', { finish: 'iron', sides: 6 }) // prettier-ignore
    }
  }
  {
    // The bell runs through the glass of the lower case to its acorn.
    const c = l.o
      .clone()
      .addScaledVector(l.u, s * 0.475)
      .addScaledVector(l.n, -0.05)
    const rim = []
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 6; k++) {
        const [a, b] = [alexandreBow[i], alexandreBow[i + 1]]
        rim.push(V(s * mix(a[0], b[0], k / 6), 0, mix(a[1], b[1], k / 6)))
      }
    rim.push(V(s * 1.48, 0, alexandreBow[3][1]))
    const back = rim.slice(1, -1).reverse().map((q) => c.clone().multiplyScalar(2).sub(q)).map((q) => V(q.x, 0, Math.max(q.z, c.z - 0.2))) // prettier-ignore
    const loop = [...rim, ...back]
    const o = part('wax', 'cloth', { tint: 0.52, fill: 0.1 })
    const n = loop.length
    grid(o, n, 7, (u, v) => {
      const q = loop[Math.round(u * n) % n],
        t = 1 - v
      return [mix(c.x, q.x, t), at.band - 0.034 - 0.066 * (1 - t ** 2.2), mix(c.z, q.z, t)]
    }, (u, v) => [u * 6, v]) // prettier-ignore
    for (let i = 0, f = o.g.index; s > 0 && i < f.length; i += 3)
      [f[i + 1], f[i + 2]] = [f[i + 2], f[i + 1]]
    o.done()
    // Acorn of pale wood with eight ribs.
    const a = part('wax', 'pole', { frame: pose(c.x, 1.17, c.z), tint: 0.98, fill: 0.1 })
    grid(a, 64, 12, (u, v) => {
      const t = u * 2 * p,
        h = 0.093 * (1 - v)
      const r =
        0.039 *
        Math.max(0, 1 - Math.max(0, v - 0.18) ** 2.1 * 1.5) ** 0.62 *
        (v < 0.12 ? 0.86 + 1.2 * v : 1)
      const k = 1 - 0.1 * Math.abs(Math.cos(4 * t)) ** 12
      return [
        r * k * Math.sin(t),
        h,
        r * k * Math.cos(t),
        0,
        0,
        1 - 0.55 * Math.abs(Math.cos(4 * t)) ** 24,
      ]
    })
    a.done()
    for (const e of both) {
      const m = c.clone().addScaledVector(l.u, e * 0.065)
      m.y = 1.247
      tube(Array.from({ length: 23 }, (_, i) => m.clone().addScaledVector(l.u, 0.027 * Math.cos((i * p) / 11)).add(V(0, 0.027 * Math.sin((i * p) / 11), 0))), 0.0036, 'dark', { finish: 'iron', sides: 6 }) // prettier-ignore
    }
  }
  // Floors of the bow and its glass shelf, and the board of the lower case.
  for (const [y, region, finish, deep, tint] of [
    [at.sill, 'boards', 'goods', 0.34, 0.8],
    [shelf.high, 'white', 'glaze', 0.26, 0.5],
  ]) {
    // prettier-ignore
    const o = part(finish, region, { tint, fill: 0.1 })
    const front = alexandreBow.map(([x, z]) => [s * x * (finish === 'glaze' ? 1 : 1), z - 0.012])
    const far = [[s * 1.48, alexandreBow[3][1] - deep], [s * 0.5, door.z - 0.06]] // prettier-ignore
    const poly = [...front, ...far]
    if (finish === 'glaze') {
      // Only the bright edge of the plate glass shows.
      for (let i = 0; i < 3; i++) tube([front[i], front[i + 1]].map(([x, z]) => V(x, y - 0.004, z)), 0.003, 'white', { finish: 'glaze', sides: 5, tint: 0.36 }) // prettier-ignore
      tube(
        far.map(([x, z]) => V(x, y - 0.004, z)),
        0.003,
        'white',
        { finish: 'glaze', sides: 5, tint: 0.22 },
      )
      continue
    }
    const c = o.v(s * 0.95, y, -0.33, 0.5, 0.5)
    const ids = poly.map(([x, z]) => o.v(x, y, z, x * 2 + 4, z * 2 + 4))
    ids.forEach((q, i) =>
      s > 0 ? o.f(c, q, ids[(i + 1) % ids.length]) : o.f(c, ids[(i + 1) % ids.length], q),
    )
    o.done()
  }
  const f = pose(
    ...l.o
      .clone()
      .addScaledVector(l.u, s * 0.5)
      .addScaledVector(l.n, -0.19)
      .toArray(),
    0,
    turn(l),
  )
  box(
    on(f, 0, shelf.floor - 0.03, 0),
    1.0,
    0.03,
    0.36,
    'panel',
    'panel',
    0.003,
    'goods',
    0.72,
    [0.24, 0.24],
  )
  tube([-0.5, 0.42].map((x) => V(x, shelf.low - 0.004, 0.15).applyMatrix4(f)), 0.003, 'white', { finish: 'glaze', sides: 5, tint: 0.36 }) // prettier-ignore
  tube([-0.5, 0.42].map((x) => V(x, shelf.low - 0.004, -0.1).applyMatrix4(f)), 0.003, 'white', { finish: 'glaze', sides: 5, tint: 0.22 }) // prettier-ignore
  // Two turned uprights hold the shelf and the bow.
  for (const x of [-0.3, 0.3]) tube([V(x, shelf.floor, -0.1), V(x, at.band - 0.06, -0.1)].map((q) => q.applyMatrix4(f)), 0.007, 'pole', { finish: 'gloss', sides: 9, tint: 0.4 }) // prettier-ignore
  // A frilled lamp under the roof of the bow.
  const c = upper[j][1].o
    .clone()
    .addScaledVector(upper[j][1].u, s * 0.2)
    .addScaledVector(upper[j][1].n, -0.17)
  const w = part('silk', 'cloth', { frame: pose(c.x, at.bow - 0.05, c.z), fill: 0.7, tint: 0.85 })
  grid(w, 96, 3, (u, v) => {
    const t = u * 2 * p,
      r = (0.03 + 0.052 * v) * (1 + (u * 48) % 2 * 0.05)
    return [r * Math.sin(t), 0.03 - 0.03 * v ** 1.6, r * Math.cos(t)]
  }, (u, v) => [u * 12, v * 0.3]) // prettier-ignore
  w.done()
  // Marble below the case.
  const o = part('gloss', j ? 'marble right' : 'marble left', { fill: 0.3, tint: 1.02 })
  const [a, b] = plan(alexandreCase, s, 0, -0.006)
  grid(o, 8, 3, (u, v) => {
    const q = V(0, 0, 0).lerpVectors(s > 0 ? a : b, s > 0 ? b : a, u)
    return [q.x, mix(0.336, 0.06, v), q.z]
  })
  o.done()
}

// ---- The room --------------------------------------------------------------------------
const wall = -2.64,
  half = 1.8
const sheet = (region, x0, x1, y0, y1, z, uv = [1, 1], tint = 1, finish = 'goods', n = 6) => {
  const o = part(finish, region, { tint, fill: 0.12 })
  grid(o, n * Math.ceil(uv[0]), Math.ceil(uv[1]), (u, v) => [mix(x0, x1, u), mix(y1, y0, v), z], (u, v) => [u * uv[0], v * uv[1]]) // prettier-ignore
  o.done()
}
{
  const X = (px) => flat(px, 0, wall).x,
    Y = (py) => flat(966, py, wall).y
  sheet('frieze', X(440), X(1700), Y(958), Y(720), wall)
  sheet('boards', -half, X(440), Y(958), Y(720), wall, [1, 1], 1.35)
  sheet('boards', X(1700), half, Y(958), Y(720), wall, [1, 1], 1.35)
  sheet('dark', -half, half, Y(720), 3.04, wall)
  // Bands and cornice between the frieze and the paper.
  for (const [a, b, z, tone] of [
    [955, 986, 0.012, 0.85],
    [986, 1042, 0.004, 0.4],
    [1042, 1068, 0.03, 0.5],
    [1068, 1112, 0.05, 0.42],
  ])
    // prettier-ignore
    box(pose(0, Y(b), wall + z / 2), 2 * half, Y(a) - Y(b), z, 'panel', 'panel', 0.004, 'goods', tone, [0.6, 0.3])
  // Marbled paper in the middle, planks beside it.
  sheet('marbled', X(690), X(1340), Y(1955), Y(1112), wall, [5, 6], 1.3)
  sheet('boards', -half, X(690), Y(1955), Y(1112), wall, [3, 1], 1.0)
  sheet('boards', X(1340), half, Y(1955), Y(1112), wall, [3, 1], 1.0)
  for (let x = -half + 0.06; x < half; x += 0.09)
    if (x < X(690) || x > X(1340)) box(pose(x, Y(1955), wall + 0.003), 0.008, Y(1112) - Y(1955), 0.006, 'dark', 'dark', 0.002, 'goods', 0.8) // prettier-ignore
  for (const [a, b] of [[690, 812], [1212, 1340]]) box(pose((X(a) + X(b)) / 2, Y(1545), wall + 0.006), X(b) - X(a), 0.03, 0.012, 'panel', 'panel', 0.003) // prettier-ignore
  box(
    pose(0, 0.06, wall + 0.012),
    2 * half,
    Y(1955) - 0.06,
    0.024,
    'panel',
    'panel',
    0.006,
    'goods',
    0.9,
    [0.6, 0.4],
  )
  box(
    pose(0, Y(2004), wall + 0.02),
    2 * half,
    0.02,
    0.03,
    'panel',
    'panel',
    0.004,
    'goods',
    0.95,
    [0.6, 0.4],
  )
  // The eight-sided mirror hangs from one pale strap.
  const o = part('lustre', 'mirror', { fill: 1, tint: 2.1 })
  const eight = [[880, 1200], [1134, 1200], [1212, 1270], [1212, 1782], [1134, 1862], [880, 1862], [812, 1782], [812, 1270]].map(([x, y]) => [X(x), Y(y)]) // prettier-ignore
  const c = o.v((X(812) + X(1212)) / 2, Y(1531), wall + 0.022, 0.5, 0.5)
  const ids = eight.map(([x, y]) => o.v(x, y, wall + 0.022, (x - X(812)) / (X(1212) - X(812)), (Y(1200) - y) / (Y(1200) - Y(1862)))) // prettier-ignore
  ids.forEach((q, i) => o.f(c, ids[(i + 1) % 8], q))
  o.done()
  tube(
    [...eight, eight[0]].map(([x, y]) => V(x, y, wall + 0.02)),
    0.006,
    'dark',
    { finish: 'gloss', sides: 6 },
  )
  box(
    pose(X(1005), Y(1200), wall + 0.008),
    X(1014) - X(996),
    Y(1112) - Y(1200),
    0.014,
    'pole',
    'pole',
    0.002,
  )
  // The boxed notice for America, on two cords before the frieze.
  const n = flat(1002, 850, -2.3)
  sheet(
    'notice',
    flat(806, 0, -2.3).x,
    flat(1192, 0, -2.3).x,
    flat(966, 966, -2.3).y,
    flat(966, 738, -2.3).y,
    -2.3,
    [1, 1],
    1.5,
  )
  box(
    pose(n.x, flat(966, 966, -2.3).y - 0.004, -2.312),
    0.74,
    0.445,
    0.018,
    'panel',
    'panel',
    0.004,
    'goods',
    1.05,
  )
}
for (const s of both) {
  // Planks down both sides.
  const o = part('goods', 'boards', { tint: 0.85, fill: 0.1, frame: pose(s * half, 0, (wall - 0.12) / 2, 0, (-s * p) / 2) }) // prettier-ignore
  grid(
    o,
    8,
    1,
    (u, v) => [(u - 0.5) * (-0.12 - wall), mix(3.04, 0.06, v), 0],
    (u, v) => [u * 4, v],
  )
  o.done()
}
{
  const o = part('goods', 'floor', { tint: 0.92, fill: 0.1 })
  grid(
    o,
    12,
    6,
    (u, v) => [mix(-half, half, u), 0.215, mix(wall, z0, v)],
    (u, v) => [u * 6, v * 2],
  )
  o.done()
  const c = part('goods', 'dark', { tint: 0.8 })
  grid(c, 4, 4, (u, v) => [mix(-half, half, u), 3.04, mix(z0, wall, v)])
  c.done()
}
// A round-backed chair of woven laths with a chequered straw seat.
function chair(frame, k = 1) {
  const f = (x, y, z) => V(x, y, z).applyMatrix4(frame)
  for (const x of both)
    for (const z of both) {
      const leg = [[0.03, 0.44], [0.03, 0.39], [0.02, 0.38], [0.02, 0.37], [0.028, 0.355], [0.019, 0.34], [0.027, 0.28], [0.026, 0.2], [0.014, 0.0], [0, 0]] // prettier-ignore
      lathe(
        on(frame, x * 0.19, 0, z * 0.18),
        z > 0 ? leg : leg.map(([r, y]) => [r * 0.85, y]),
        'wood',
        12,
        'gloss',
      )
    }
  box(on(frame, 0, 0.42, 0), 0.43, 0.055, 0.42, 'wood', 'wood', 0.008, 'gloss', 0.95)
  const o = part('goods', 'chequer', { frame, fill: 0.15 })
  grid(o, 10, 10, (u, v) => [(u - 0.5) * 0.42, 0.48 + 0.018 * Math.sin(p * u) * Math.sin(p * v), (v - 0.5) * 0.41], (u, v) => [u, v]) // prettier-ignore
  o.done()
  const arch = Array.from({ length: 21 }, (_, i) => {
    const a = p - (i * p) / 20
    return [0.195 * Math.cos(a), 0.87 + 0.2 * Math.sin(a)]
  })
  const line = [[-0.195, 0.46], [-0.195, 0.66], ...arch, [0.195, 0.66], [0.195, 0.46]] // prettier-ignore
  tube(
    line.map(([x, y]) => f(x, y, -0.2 - (y - 0.46) * 0.12)),
    0.019,
    'wood',
    { finish: 'gloss', sides: 10, tint: 1.7 },
  )
  // The laths end in a rail, so none hangs loose.
  box(on(frame, 0, 0.51, -0.206), 0.39, 0.03, 0.02, 'wood', 'wood', 0.005, 'gloss', 1.7)
  const top = (x) => 0.87 + 0.2 * Math.sqrt(Math.max(0, 1 - (x / 0.195) ** 2))
  const lath = (a, b, w, over) => {
    const n = 16
    const q = part('gloss', 'floor', { tint: 1.1 * k, fill: 0.1 })
    const d = V(b[0] - a[0], b[1] - a[1], 0).normalize()
    grid(q, 1, n, (u, v) => {
      const x = mix(a[0], b[0], v) - d.y * w * (0.5 - u),
        y = mix(a[1], b[1], v) + d.x * w * (0.5 - u)
      return f(x, y, -0.2 - (y - 0.46) * 0.12 + over(x, y)).toArray()
    })
    // Seen from either face.
    for (let i = 0, g = q.g.index, m = g.length; i < m; i += 3) g.push(g[i], g[i + 2], g[i + 1])
    q.done()
  }
  ;[-0.12, -0.06, 0, 0.06, 0.12].forEach((x, i) =>
    lath([x, 0.52], [x, top(x)], 0.026, (_, y) => 0.005 * Math.cos(p * ((y - 0.58) / 0.09 + i))),
  )
  ;[0.58, 0.67, 0.76, 0.85, 0.94].forEach((y, i) => {
    const w = y < 0.87 ? 0.19 : 0.195 * Math.sqrt(1 - ((y - 0.87) / 0.2) ** 2)
    lath([-w, y], [w, y], 0.026, (x) => -0.005 * Math.cos(p * ((x + 0.12) / 0.06 + i)))
  })
}
chair(pose(-0.11, 0.15, -2.2, 0, -0.44), 1)
chair(pose(0.7, 0.15, -2.3, 0, 0.06), 1)
// The table with a scalloped apron, glove boxes and a stool before it.
function table(frame, w, d, h, region, finish = 'gloss') {
  for (const x of both)
    for (const z of both)
      lathe(on(frame, x * (w / 2 - 0.035), 0, z * (d / 2 - 0.035)), [[0.02, h - 0.03], [0.026, h - 0.1], [0.017, h - 0.12], [0.027, h - 0.17], [0.025, h * 0.4], [0.014, 0], [0, 0]], 'wood', 12, 'gloss') // prettier-ignore
  box(on(frame, 0, h - 0.03, 0), w, 0.03, d, 'wood', 'wood', 0.005, 'gloss')
  const o = part('gloss', 'wood', { frame, tint: 0.9 })
  grid(o, 40, 1, (u, v) => [(u - 0.5) * (w - 0.04), h - 0.03 - v * (0.052 + 0.014 * Math.abs(Math.sin(u * p * 5))), d / 2 - 0.02]) // prettier-ignore
  o.done()
  const t = part(finish, region, { frame, fill: 0.15 })
  grid(t, 6, 6, (u, v) => [(u - 0.5) * (w - 0.03), h + 0.001 + (finish === 'goods' ? 0.03 * Math.sin(p * u) * Math.sin(p * v) : 0), (v - 0.5) * (d - 0.03)], (u, v) => [u * 2, v]) // prettier-ignore
  t.done()
}
table(pose(0.86, 0.128, -1.72, 0, 0.05), 0.62, 0.42, 0.58, 'wood')
table(pose(1.02, 0.128, -0.98, 0, 0.12), 0.52, 0.36, 0.42, 'chequer', 'goods')
{
  // Open cartons of gloves in tissue on the table.
  const t = pose(0.86, 0.708, -1.72, 0, 0.05)
  for (const [x, z, w, r] of [
    [-0.2, 0.04, 0.2, 0.1],
    [0.05, -0.02, 0.24, -0.06],
  ]) {
    // prettier-ignore
    const f = on(t, x, 0, z, 0, r)
    box(f, w, 0.06, 0.2, 'panel', 'panel', 0.002)
    box(on(f, 0.01, 0.018, 0.101), 0.075, 0.03, 0.001, 'pole', 'pole', 0.0003)
    for (let i = 0; i < 9; i++) {
      const q = part('wax', 'pole', { frame: on(f, -w * 0.4 + i * w * 0.1, 0.06, 0), tint: 0.75 + 0.3 * random(), fill: 0.1 }) // prettier-ignore
      const h = 0.018 + 0.016 * random()
      grid(q, 6, 5, (u, v) => [(u - 0.5) * 0.026, h * Math.sin(p * u), (v - 0.5) * 0.18])
      q.done()
    }
  }
  // The low counter on the left: a pale panel in a moulding, gloves laid out on it.
  const c = pose(-1.02, 0.128, -1.5, 0, 0.0)
  box(c, 0.86, 0.79, 0.34, 'panel', 'panel', 0.004, 'goods', 0.88, [0.5, 0.4])
  for (const [x, y, w, h] of [[0, 0.06, 0.72, 0.008], [0, 0.7, 0.72, 0.008], [-0.36, 0.06, 0.008, 0.648], [0.36, 0.06, 0.008, 0.648]]) box(on(c, x, y, 0.171), w, h, 0.005, 'panel', 'panel', 0.002, 'goods', 0.7) // prettier-ignore
  box(on(c, 0, 0.79, 0), 0.9, 0.026, 0.37, 'panel', 'panel', 0.004, 'goods', 1.1, [0.5, 0.4])
}

// ---- Over the shop: the motto and the blind ------------------------------------------------
// Read from Maciet 309-20-39, whose camera stands left of the shop.
const whole = {
  x: -2.246,
  y: 1.592,
  z: 4.042,
  f: 899.8,
  cx: 955.9,
  cy: 1011.2,
  roll: 0.0157,
  yaw: -0.0216,
}
const far = (px, py, z) => {
  const [a, b] = [px - whole.cx, py - whole.cy]
  const [c, s] = [Math.cos(whole.roll), Math.sin(whole.roll)]
  const [u, v] = [(c * a + s * b) / whole.f, (s * a - c * b) / whole.f]
  const [d, e] = [Math.cos(whole.yaw), Math.sin(whole.yaw)]
  const t = (whole.z - z) / (d - e * u)
  return V(whole.x + (d * u + e) * t, whole.y + v * t, z)
}
// Each stroke is a strip of metal on edge, bent to the hand of the writer.
const motto = [
  [1100, 5, [
    [[55, 243], [110, 250], [180, 232], [250, 190], [310, 130], [345, 105]],
    [[345, 105], [290, 180], [215, 285], [165, 360], [140, 380], [150, 350], [210, 265], [300, 165], [370, 120], [415, 115], [440, 140], [420, 190], [375, 245], [330, 272], [308, 262], [330, 220], [390, 170], [450, 150], [510, 145]],
    [[560, 112], [500, 150], [460, 205], [455, 250], [490, 278], [540, 262], [600, 200], [630, 145], [615, 112], [585, 115], [580, 150], [620, 182], [670, 170]],
    [[755, 110], [680, 180], [635, 240], [650, 278], [690, 265], [760, 190], [850, 110]],
    [[850, 110], [760, 200], [715, 250], [735, 280], [780, 265], [850, 200], [905, 130], [935, 108], [952, 120], [1005, 108], [930, 170], [875, 230], [890, 270], [965, 272]],
    [[1090, 272], [1180, 235], [1290, 150], [1370, 85], [1355, 130], [1320, 200], [1260, 262], [1205, 282], [1190, 258], [1240, 215], [1340, 185]],
    [[1340, 185], [1450, 175], [1530, 150], [1525, 120], [1480, 120], [1400, 170], [1355, 230], [1375, 278], [1430, 285], [1520, 245], [1600, 190], [1665, 145]],
  ]],
  [1450, 4.6, [
    [[165, 38], [60, 110], [20, 190], [30, 250], [70, 270], [120, 245], [175, 180], [185, 135], [160, 110], [140, 130], [150, 175], [195, 188], [250, 165]],
    [[290, 110], [215, 200], [205, 250], [235, 270], [290, 235], [330, 205]],
    [[330, 205], [400, 170], [415, 130], [385, 120], [320, 170], [285, 235], [310, 272], [370, 255], [430, 200], [520, 120]],
    [[520, 120], [470, 190], [420, 272]],
    [[425, 268], [500, 180], [590, 120], [630, 125], [590, 180], [535, 230], [545, 268], [590, 272], [640, 245], [678, 215]],
    [[1010, 130], [960, 118], [890, 150], [845, 210], [850, 262], [890, 275], [950, 240], [1010, 150]],
    [[1010, 150], [960, 220], [880, 310], [800, 385], [725, 425], [672, 405], [690, 360], [770, 315], [880, 290], [960, 265], [1040, 215]],
    [[1190, 130], [1120, 120], [1050, 170], [1020, 230], [1040, 275], [1090, 270], [1160, 205], [1190, 140]],
    [[1190, 140], [1130, 220], [1125, 268], [1160, 285], [1215, 278]],
    [[1215, 280], [1270, 190], [1340, 130], [1355, 145], [1300, 215], [1285, 265], [1310, 290], [1360, 270], [1440, 180], [1480, 125]],
    [[1490, 110], [1400, 220], [1385, 270], [1410, 290], [1470, 260]],
    [[1470, 260], [1520, 225], [1590, 190], [1610, 150], [1580, 140], [1510, 190], [1475, 250], [1500, 290], [1560, 280], [1640, 200], [1690, 145], [1740, 165], [1800, 155], [1700, 200], [1670, 250], [1700, 290], [1770, 290], [1830, 265], [1860, 240]],
  ]],
] // prettier-ignore
{
  const front = -0.058
  for (const [x0, k, strokes] of motto)
    for (const line of strokes) {
      const curve = new CatmullRomCurve3(line.map(([x, y]) => far(x0 + x / k, 595 + y / k, front)), false, 'centripetal') // prettier-ignore
      const pts = curve.getSpacedPoints(line.length * 7)
      // Each side its own part, so the arrises stay sharp.
      for (const [a, b] of [
        [
          [-1, 0],
          [-1, 1],
        ],
        [
          [-1, 1],
          [1, 1],
        ],
        [
          [1, 1],
          [1, 0],
        ],
      ]) {
        // prettier-ignore
        const o = part('gloss', 'iron', { tint: 0.7, fill: 0.2 })
        const rows = pts.map((q, i) => {
          const u = V(0, 0, 0)
            .subVectors(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])
            .normalize()
          return [a, b].map(([s, d], e) => o.v(q.x - u.y * s * 0.0075, q.y + u.x * s * 0.0075, q.z - 0.03 + d * 0.03, i / 9, e)) // prettier-ignore
        })
        for (let i = 1; i < rows.length; i++) o.f(rows[i - 1][0], rows[i - 1][1], rows[i][1], rows[i][0])
        o.done()
      }
    }
  // The blind, rolled up under the lintel, with a bead on a cord at each step.
  const [w, low, high, z] = [1.68, 3.452, 3.588, 0.06]
  const o = part('goods', 'blind', { fill: 0.3 })
  grid(o, 40, 6, (u, v) => {
    const a = (v - 0.5) * 2
    return [(2 * u - 1) * w, mix(high, low, v), z - 0.02 * a * a]
  })
  o.done()
  box(pose(0, low + 0.004, z - 0.075), 2 * w, high - low - 0.008, 0.05, 'boards', 'boards', 0.006, 'goods', 0.9, [0.6, 0.2]) // prettier-ignore
  for (const s of both)
    box(pose(s * (w + 0.035), 3.49, z - 0.06), 0.09, 0.05, 0.05, 'dark', 'dark', 0.004, 'gloss', 1.2)
  for (let i = 0; i < 33; i++) {
    const x = -w + 0.03 + (i * (2 * w - 0.06)) / 32
    tube([V(x, low, z - 0.02), V(x, low - 0.055, z - 0.02)], 0.0016, 'white', {
      finish: 'goods',
      sides: 4,
      tint: 0.8,
    })
    lathe(pose(x, low - 0.078, z - 0.02), [[0, 0.03], [0.004, 0.024], [0.0085, 0.01], [0.0075, 0.003], [0, 0]], 'white', 9, 'wax', 1.05) // prettier-ignore
  }
}

bake(new URL('../../src/places/bridge/shops/alexandre.bin', import.meta.url), {
  finishes: ['steel', 'iron', 'forge', 'gloss', 'goods', 'wax', 'cloth', 'silk', 'glaze', 'lustre'],
  low: V(-1.9, 0, -2.75),
  dims: [174, 168, 132],
  below: (q) => q.y < 0.05,
})
