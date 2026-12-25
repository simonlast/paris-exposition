// Impressions Paul Dumas, plot 29, printed cloths, by René Herbst. Bakes
// src/places/bridge/shops/dumas.bin: two skirts and a gown in each window, the folding cards, the
// letters of the head and the things seen through the door. Maciet 309-20-34
// shows all of it. Outlines and folds are read from its pixels and set at the
// depth where each piece meets the boards. x to the right, y up, z to the road.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { V } from './cloth.mjs'
import { fall, ground, openness, skin, solid, stuffs } from './drape.mjs'
import { pose, on, stock } from './parts.mjs'
import { dumasStrokes } from '../../src/places/bridge/shops/dumasName.ts'
import { dumasLens as lens, dumasFloors } from '../../src/places/bridge/shops/dumasPlan.ts'

const kit = stock(new URL('./dumas.json', import.meta.url))
const { part, grid, box, tube, lathe, random, bake } = kit
const tau = 2 * Math.PI
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const mix = (a, b, t) => a + (b - a) * t
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const bump = (x, w) => Math.exp(-((x / w) ** 2))
const { display, shop } = dumasFloors

// ---- The plate ---------------------------------------------------------------------
const [cs, sn] = [Math.cos(lens.yaw), Math.sin(lens.yaw)]
const place = (px, py, z) => {
  const p = (px - lens.cx) / lens.f,
    q = (lens.cy - py) / lens.f,
    t = lens.z - z
  const u = (p * cs - sn) / (cs + p * sn)
  return V(lens.x + u * t, lens.y + q * (cs - sn * u) * t, z)
}
const seen = (p) => {
  const u = p.x - lens.x,
    t = lens.z - p.z,
    k = lens.f / (cs * t - sn * u)
  return [lens.cx + k * (cs * u + sn * t), lens.cy + k * (lens.y - p.y)]
}
// Through [y, x, ...] rows, straight between them.
const rows =
  (list, k = 1) =>
  (y) => {
    if (y <= list[0][0]) return list[0][k]
    for (let i = 1; i < list.length; i++)
    if (y <= list[i][0]) return mix(list[i - 1][k], list[i][k], (y - list[i - 1][0]) / (list[i][0] - list[i - 1][0])) // prettier-ignore
    return list.at(-1)[k]
  }

// A cloth whose print repeats. Each triangle is cut where the pattern starts
// again, so that the atlas needs a single repeat. Points are [x, y, z, s, t, shade],
// with s and t in repeats.
function mosaic(region, points, faces, { finish = 'cloth', tint = 1, fill = 0 } = {}) {
  const o = part(finish, region, { tint, fill })
  const known = new Map()
  const cut = (poly, axis, value, side) => {
    const out = []
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length],
        da = (a[axis] - value) * side,
        db = (b[axis] - value) * side
      if (da >= 0) out.push(a)
      if (da * db < 0) out.push(a.map((x, k) => mix(x, b[k], da / (da - db))))
    })
    return out
  }
  const add = (q, a, b) => {
    const k = [a, b, ...q.map((x) => Math.round(x * 2e4))].join()
    if (!known.has(k)) known.set(k, o.v(q[0], q[1], q[2], clamp(q[3] - a), clamp(q[4] - b), q[5]))
    return known.get(k)
  }
  for (const f of faces) {
    const q = f.map((i) => points[i])
    const [s0, s1, t0, t1] = [3, 4].flatMap((k) => [Math.floor(Math.min(...q.map((a) => a[k])) + 1e-7), Math.ceil(Math.max(...q.map((a) => a[k])) - 1e-7)]) // prettier-ignore
    for (let a = s0; a < Math.max(s1, s0 + 1); a++)
      for (let b = t0; b < Math.max(t1, t0 + 1); b++) {
        let r = q
        if (s1 - s0 > 1) r = cut(cut(r, 3, a, 1), 3, a + 1, -1)
        if (t1 - t0 > 1) r = cut(cut(r, 4, b, 1), 4, b + 1, -1)
        if (r.length > 2) o.f(...r.map((x) => add(x, a, b)))
      }
  }
  return o.done()
}
function sheet(region, nx, ny, at, uv, { skip, ...rest } = {}) {
  const p = [],
    faces = []
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const [u, v] = [i / nx, j / ny]
      const [x, y, z, shade = 1] = at(u, v)
      p.push([x, y, z, ...uv(u, v), shade])
    }
  const id = (i, j) => j * (nx + 1) + i
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      if (skip?.((i + 0.5) / nx, (j + 0.5) / ny)) continue
      const [a, b, c, d] = [id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)]
      faces.push([a, b, c], [a, c, d])
    }
  return mosaic(region, p, faces, rest)
}

// ---- Skirts --------------------------------------------------------------------------
// Each is two lengths of cloth, sewn at the sides and gathered on two wooden hoops,
// over a stand that spreads to the floor. It is cut flat and falls (drape.mjs).
// edge: height, left and right edge in the plate. folds: the hollows as [height,
// place] pairs. The cloth is led into them while it falls, then left alone.
// far: the rail of the hoop behind, where the plate shows it.
const solver = readFileSync(new URL('./drape.mjs', import.meta.url), 'utf8')
const kept = new URL('../../.test/cloth/', import.meta.url)
function skirt({
  z,
  deep,
  edge,
  folds,
  region,
  repeat,
  phase,
  tint = 1,
  turned,
  hoop = true,
  seed = 1,
  fill = 0.2,
  foot = display,
  far,
  full = 1.62,
  girth = 1,
  aside = 0,
  stout = 0.68,
  stuff = stuffs.cotton,
  stages = 2,
}) {
  const [y0, y1] = [edge[0][0], edge.at(-1)[0]]
  const [left, right] = [rows(edge, 1), rows(edge, 2)]
  const wide = edge.reduce((a, b) => (b[2] - b[1] > a[2] - a[1] ? b : a))
  const [a, b, c, d] = [place(left(y0), y0, z), place(right(y0), y0, z), place(wide[1], wide[0], z), place(wide[2], wide[0], z)] // prettier-ignore
  const base = { x: (c.x + d.x) / 2 + aside, rx: (girth * (d.x - c.x)) / 2, rz: deep }
  const near = 0.012
  const rails = [
    [V(a.x, a.y - near, z + 0.012), V(b.x, b.y - near, z + 0.012)],
    far ? far.map((p) => place(...p)) : [V(a.x + 0.006, a.y - near, z - 0.055), V(b.x - 0.006, b.y - near, z - 0.055)], // prettier-ignore
  ]
  const tall = (a.y + b.y) / 2 - foot
  // Half the way round the foot, and as much again in the folds.
  const round = (Math.PI / 2) * Math.sqrt(2 * (base.rx ** 2 + base.rz ** 2))
  const size = [full * round, 0.9 * full * round],
    down = 1.09 * tall + 0.34
  const noise = (k) => (x) => 0.5 * Math.sin(2.1 * x + 3.1 * k + seed) + 0.3 * Math.sin(4.7 * x + 7.3 * k + 2.3 * seed) + 0.2 * Math.sin(9.1 * x + k + 5.1 * seed) // prettier-ignore
  const [n1, n2] = [noise(1), noise(2)]
  // Which thread falls into each hollow: between its place on the rail and at the foot.
  const lines = folds.map((f) => rows(f.line))
  const part_ = (f, y) => clamp((f(y) - left(y)) / (right(y) - left(y)), 0.02, 0.98)
  const hollows = lines.map((f) => {
    const [top, low] = [part_(f, y0), part_(f, wide[0])]
    return [(top + 1 - Math.acos(2 * low - 1) / Math.PI) / 2, top]
  })
  const knots = [[0, 0], ...hollows, [1, 1]]
  const gather = (k, u) => {
    if (k) return u + 0.03 * n2(u * 11) * Math.sin(Math.PI * u)
    let i = 1
    while (i < knots.length - 1 && u > knots[i][0]) i++
    const [p, q] = [knots[i - 1], knots[i]]
    return mix(p[1], q[1], (u - p[0]) / (q[0] - p[0])) + 0.022 * n1(u * 11) * Math.sin(Math.PI * u)
  }
  const rail = (k, u) => {
    const t = gather(k, u),
      [p, q] = rails[k],
      n = [n2, n1][k]
    const wave = ((size[k] * u) / 0.042) * tau + 2.2 * n(u * 14)
    return [
      mix(p.x, q.x, t) + 0.002 * Math.cos(wave),
      mix(p.y, q.y, t),
      mix(p.z, q.z, t) + (k ? -1 : 1) * (0.004 + 0.0075 * Math.sin(wave) * (1 + 0.9 * n(u * 20))),
    ]
  }
  const top = foot + tall - 0.03,
    mid = rails[0][0].clone().add(rails[0][1]).add(rails[1][0]).add(rails[1][1]).divideScalar(4),
    half = (rails[0][1].x - rails[0][0].x) / 2
  const stand = solid((x, y, z0) => {
    const t = clamp((top - y) / (top - foot))
    // Its foot is padded out, and the cloth is turned under it.
    const pad = 0.05 * bump(y - foot - 0.13, 0.085)
    const p = mix(half * 0.62, base.rx * stout, t ** 0.95) + pad,
      q = mix(0.012, base.rz * 0.66, t ** 0.95) + pad
    const r = Math.hypot((x - mix(mid.x, base.x, t)) / p, (z0 - mix(mid.z, z, t)) / q)
    return Math.max((r - 1) * Math.min(p, q) * 0.9, y - top, foot + 0.05 - y)
  })
  // The hem is turned in and tied under the foot, so the cloth blouses out over it.
  const tuck = 0.5,
    tied = 0.055
  const start = (k) => (u, v) => {
    const p = rail(k, u),
      far_ = v * down
    const t = Math.min(1, far_ / (tall * 1.05)),
      under = Math.max(0, far_ - tall * 1.05) / (down - tall * 1.05)
    const g = Math.PI * (1 - u),
      s = k ? -1 : 1,
      r = mix(1, tuck, under)
    const wob = 0.03 * Math.sin((u * size[k] * tau) / 0.115 + 2 * [n1, n2][k](u * 8)) * Math.sin(Math.min(1, t * 3) * 1.57) // prettier-ignore
    const e = t ** 0.8
    const o = [
      mix(p[0], base.x + base.rx * 1.08 * Math.cos(g) * r * (1 + 2 * wob), e),
      mix(p[1], foot + 0.012, t) + tied * ease(under),
      mix(p[2], z + s * (base.rz * 1.1 * Math.sin(g) + wob) * r, e),
    ]
    const n = [0, 0, 0]
    for (let i = 0; i < 3; i++) {
      const gap = stand(...o, n) - 0.012
      if (gap < 0) for (const q of [0, 2]) o[q] -= gap * n[q]
    }
    return o
  }
  const count = (l) => 2 * Math.round(l / 0.04)
  const piece = {
    stuff,
    panels: [0, 1].map((k) => ({
      nx: count(size[k]),
      ny: count(down),
      cut: (u, v) => [u * size[k], v * down],
      start: start(k),
    })),
    seams: ['left', 'right'].map((s) => [
      [0, s, 0.2, 1],
      [1, s, 0.2, 1],
    ]),
  }
  // What has been solved before is kept, because it takes a minute.
  const name = new URL(createHash('sha1').update(JSON.stringify([z, deep, edge, folds, seed, foot, far, full, girth, aside, stout, stuff, stages]) + solver + skirt).digest('hex') + '.json', kept) // prettier-ignore
  let cloth
  if (existsSync(name)) cloth = JSON.parse(readFileSync(name))
  else {
    const state = fall(piece, {
      solids: [stand, ground(foot), solid((x) => 1.82 - Math.abs(x))],
      hold: (k, u, v) => (v === 0 ? rail(k, u) : v === 1 ? start(k)(u, v) : null),
      crowd: (_k, _u, v) => mix(0.2, 1, clamp((v * down) / 0.16)),
      push: (k, u, v) => {
        if (k) return null
        let s = 0
        for (const [h] of hollows) s += 1.5 * bump(u - h, 0.022) - 0.6 * bump(Math.abs(u - h) - 0.06, 0.03) // prettier-ignore
        s *= 11 * clamp(v * 8) * clamp((1 - v) * 8)
        return [-0.7 * s * Math.cos(Math.PI * (1 - u)), 0, -s * Math.sin(Math.PI * u)]
      },
      stages: [
        { seconds: 2.4, sub: 14, coax: 0.6 },
        { seconds: 1, sub: 18, coax: 0 },
        { seconds: 0.5, sub: 24, coax: 0 },
      ].slice(0, stages),
      seed: 1925 + seed,
      log: true,
    })
    const s = skin(state, [1])
    cloth = { P: [...s.P].map((x) => +x.toFixed(5)), faces: s.faces, flat: s.flat }
    cloth.light = [...openness(s)].map((x) => +x.toFixed(3))
    mkdirSync(kept, { recursive: true })
    writeFileSync(name, JSON.stringify(cloth))
  }
  const sign = turned ? -1 : 1
  const print = (k, [s, t]) => [
    phase[0] + (sign * (k ? -s : s)) / repeat[0],
    phase[1] + (sign * t) / repeat[1],
  ]
  const points = cloth.flat.map(({ id, panel, at }) => [
    ...cloth.P.slice(3 * id, 3 * id + 3),
    ...print(panel, at),
    mix(0.5, 1.14, cloth.light[id] ** 0.8),
  ])
  mosaic(region, points, cloth.faces, { tint, fill })
  // The casing runs over the rail and down behind it.
  for (const k of [0, 1]) {
    const n = 2 * count(size[k]),
      s = k ? -1 : 1
    const [p, q] = rails[k]
    sheet(region, n, 6, (u, v) => {
      const w = k ? 1 - u : u,
        r = rail(k, w),
        g = Math.PI * 1.15 * (1 - v)
      const m = mix(p.z, q.z, gather(k, w)),
        out = 0.0125 + (0.0022 + 0.0018 * n2(w * 40)) * Math.sin((size[k] * w * tau) / 0.03 + 5 * n1(w * 26)) * Math.sin(g)
      return [r[0], r[1] + near * 0.8 * (1 - v) + out * Math.sin(g) , mix(m + s * out * Math.cos(g), r[2], v ** 3), mix(0.95, 0.7, v)] // prettier-ignore
    }, (u, v) => print(k, [(k ? 1 - u : u) * size[k], (v - 1) * 0.04]), { tint, fill }) // prettier-ignore
  }
  if (!hoop) return
  // The hoops: flat oval bands that lean back, their near side inside the casing.
  for (const k of far ? [1, 0] : [0]) {
    const [p, q] = rails[k]
    const rx = p.distanceTo(q) / 2 + 0.012,
      c = p.clone().add(q).multiplyScalar(0.5),
      turn = (q.z - p.z) / (q.x - p.x),
      high = hoop === true ? 0.082 : hoop
    const ring = []
    // Its ends turn in under the arch and run into the casing, where it is out of sight.
    for (let i = 0; i <= 56; i++) {
      const g = mix(-0.27, 1.27, i / 56) * Math.PI
      const up = Math.sin(g)
      ring.push(V(c.x + rx * Math.sign(Math.cos(g)) * Math.abs(Math.cos(g)) ** 0.86, c.y + 0.016 + (up > 0 ? high : 0.02) * up, c.z + rx * Math.cos(g) * turn - 0.05 * Math.max(0, up))) // prettier-ignore
    }
    tube(ring, 0.0066, 'lath', { sides: 10, tint: 1.18 })
  }
}

const checked = [0.336, 0.336],
  flowered = [0.32, 0.4]
// Left window. Crops: (250, 500) at 1.5, and (610, 1020) at 4.
{
  const q = (list) => list.map(([y, ...x]) => [500 + y / 1.5, ...x.map((v) => 250 + v / 1.5)])
  skirt({
    z: -0.5,
    deep: 0.15,
    girth: 0.82,
    region: 'check',
    repeat: checked,
    phase: [0.12, 0.4],
    turned: true,
    seed: 1,
    edge: q([[826, 97, 258], [860, 90, 268], [1000, 76, 288], [1200, 69, 300], [1380, 66, 322], [1450, 64, 336], [1488, 72, 318]]), // prettier-ignore
    folds: [
      {
        line: q([
          [826, 124],
          [1000, 112],
          [1200, 108],
          [1488, 110],
        ]),
        deep: 0.026,
        wide: 0.02,
      },
      { line: q([[826, 176], [900, 178], [1050, 172], [1200, 178], [1400, 196], [1488, 204]]), deep: 0.03, wide: 0.022 }, // prettier-ignore
      { line: q([[826, 212], [900, 216], [1050, 210], [1200, 216], [1400, 246], [1488, 256]]), deep: 0.044, wide: 0.02 }, // prettier-ignore
      { line: q([[826, 236], [1000, 252], [1200, 258], [1400, 284], [1488, 290]]), deep: 0.03, wide: 0.016 }, // prettier-ignore
    ],
  })
}
{
  const q = (list) => list.map(([y, ...x]) => [1020 + y / 4, ...x.map((v) => 610 + v / 4)])
  skirt({
    z: -0.82,
    deep: 0.17,
    region: 'check',
    repeat: checked,
    phase: [0.35, 0.22],
    turned: true,
    seed: 4,
    edge: q([[140, 192, 648], [250, 176, 668], [500, 134, 684], [800, 108, 700], [1050, 85, 712], [1300, 48, 742], [1550, 22, 772], [1700, 40, 790], [1830, 78, 780]]), // prettier-ignore
    folds: [
      {
        line: q([
          [140, 262],
          [500, 244],
          [900, 200],
          [1300, 142],
          [1830, 120],
        ]),
        deep: 0.04,
        wide: 0.02,
      },
      { line: q([[140, 366], [300, 392], [450, 420], [600, 440], [1000, 458], [1500, 472], [1830, 484]]), deep: 0.055, wide: 0.02 }, // prettier-ignore
      { line: q([[140, 500], [500, 520], [1000, 556], [1400, 580], [1700, 556], [1830, 540]]), deep: 0.034, wide: 0.022 }, // prettier-ignore
      {
        line: q([
          [140, 596],
          [400, 610],
          [900, 648],
          [1400, 662],
          [1830, 690],
        ]),
        deep: 0.02,
        wide: 0.018,
      },
    ],
  })
}
// Right window. Crops: (1310, 1010) at 3.92, and (1500, 890) at 4.
{
  const q = (list) => list.map(([y, ...x]) => [1010 + y / 3.92, ...x.map((v) => 1310 + v / 3.92)])
  skirt({
    z: -0.92,
    girth: 1.06,
    aside: 0.018,
    stout: 0.8,
    deep: 0.18,
    far: [
      [1300 + 322 / 3.788, 1000 + 152 / 3.788, -1.04],
      [1300 + 606 / 3.788, 1000 + 152 / 3.788, -1.06],
    ],
    region: 'sage',
    repeat: flowered,
    phase: [0.1, 0.3],
    seed: 7,
    edge: q([[190, 306, 694], [260, 284, 712], [400, 244, 758], [800, 166, 846], [1200, 122, 914], [1500, 72, 950], [1680, 34, 964], [1800, 26, 900], [1900, 70, 800]]), // prettier-ignore
    folds: [
      { line: q([[190, 338], [500, 290], [900, 250], [1200, 232], [1500, 210], [1900, 180]]), deep: 0.032, wide: 0.02 }, // prettier-ignore
      { line: q([[190, 446], [500, 440], [900, 425], [1300, 334], [1700, 322], [1900, 340]]), deep: 0.03, wide: 0.018 }, // prettier-ignore
      {
        line: q([
          [190, 496],
          [500, 508],
          [900, 500],
          [1300, 500],
          [1900, 470],
        ]),
        deep: 0.05,
        wide: 0.026,
      },
      { line: q([[190, 590], [500, 594], [800, 612], [1200, 660], [1600, 696], [1900, 640]]), deep: 0.04, wide: 0.018 }, // prettier-ignore
      {
        line: q([
          [190, 640],
          [600, 720],
          [1000, 786],
          [1400, 838],
          [1900, 760],
        ]),
        deep: 0.03,
        wide: 0.022,
      },
    ],
  })
}
{
  const q = (list) => list.map(([y, ...x]) => [890 + y / 4, ...x.map((v) => 1500 + v / 4)])
  skirt({
    z: -0.56,
    deep: 0.15,
    region: 'cream',
    repeat: flowered,
    phase: [0.55, 0.62],
    seed: 11,
    edge: q([[715, 622, 1036], [800, 604, 1050], [1100, 562, 1078], [1500, 528, 1100], [1800, 506, 1112], [2000, 500, 1112], [2110, 520, 1096], [2150, 545, 1080]]), // prettier-ignore
    folds: [
      { line: q([[715, 684], [900, 676], [1100, 606], [1500, 610], [1900, 622], [2150, 640]]), deep: 0.036, wide: 0.018 }, // prettier-ignore
      {
        line: q([
          [715, 742],
          [900, 750],
          [1300, 780],
          [1700, 778],
          [2150, 770],
        ]),
        deep: 0.05,
        wide: 0.02,
      },
      {
        line: q([
          [715, 874],
          [1100, 850],
          [1500, 836],
          [2150, 850],
        ]),
        deep: 0.03,
        wide: 0.024,
      },
      {
        line: q([
          [715, 950],
          [1500, 972],
          [2150, 990],
        ]),
        deep: 0.036,
        wide: 0.02,
      },
    ],
  })
}

// ---- Gowns -----------------------------------------------------------------------------
// Straight chemises on a stand of flat laths: a front and a back cut to the outline in
// the plate with a little ease, sewn at the shoulders and sides. Only the shoulders are
// held. top: neck and shoulders from sleeve to sleeve. cuff: the lower end of each
// sleeve, or none. side: the two seams from the arm to the hem. rest: the stand.
function gown({
  z,
  region,
  map,
  top,
  cuff,
  side,
  hem,
  rest,
  tint = 1,
  seed = 0,
  stages = 2,
  ease = 1.15,
  short = 0.965,
  hollows = [],
  trim,
}) {
  const [xl, xr] = [top[0][0], top.at(-1)[0]]
  const [ya, al, ar] = side[0]
  const above = rows(top),
    [sl, sr] = [rows(side, 1), rows(side, 2)]
  const [p, q] = [place(al, ya, z), place(ar, ya, z)],
    mid = (p.x + q.x) / 2,
    arm0 = p.y
  const across = 2 * Math.round((q.x - p.x) / 0.04),
    sleeve = cuff ? 2 * Math.max(1, Math.round((p.x - place(xl, ya, z).x) / 0.04)) : 0,
    wide = across + 2 * sleeve
  const long = p.y - place(al, hem, z).y,
    arm = place(al, above((xl + al) / 2), z).y - p.y
  // Where in the plate each point of the two parts lies, for the front and the back.
  const upper = (k) => (u, v) => {
    const c = u * wide
    let [t, foot] = [mix(xl, xr, u), [mix(al, ar, u), ya]]
    if (sleeve) {
      const s = c < sleeve ? c / sleeve : c > wide - sleeve ? (wide - c) / sleeve : 1
      const [end, bottom, arm] = u < 0.5 ? [xl, cuff[0], al] : [xr, cuff[1], ar]
      t = s < 1 ? mix(end, arm, s) : mix(al, ar, (c - sleeve) / across)
      foot = s < 1 ? [mix(bottom[0], arm, s), mix(bottom[1], ya, s)] : [t, ya]
    }
    const y = above(t) - (k ? trim.rise(t) : 0)
    return [mix(t, foot[0], v), mix(y, foot[1], v)]
  }
  const lower = () => (u, v) => {
    const y = mix(ya, hem, v)
    return [mix(sl(y), sr(y), u), y]
  }
  const parts = [upper(0), lower(), upper(1), lower()]
  const free = [(v) => mix(1, 0.5 + ease / 2, v), (v) => mix(0.5 + ease / 2, ease, v)]
  const [n0, n1] = trim.neck.map((x) => (x - al) / (ar - al)).map((t) => (sleeve + t * across) / wide)
  const neck = cuff ? [n0, n1] : trim.neck.map((x) => (x - xl) / (xr - xl))
  const [a, b] = [sleeve / wide, 1 - sleeve / wide]
  const piece = {
    stuff: stuffs.cotton,
    panels: parts.map((f, k) => ({
      nx: k % 2 ? across : wide,
      ny: 2 * Math.max(2, Math.round((k % 2 ? long : arm) / 0.04)),
      cut: (u, v) => {
        const p = place(...f(u, v), z)
        // Cut shorter by what it gives under its own weight.
        return [mid + (p.x - mid) * free[k % 2](v), (arm0 - p.y) * (k % 2 ? short : 1)]
      },
      start: (u, v) => {
        const p = place(...f(u, v), z)
        const out = k % 2 ? 1 : sleeve ? clamp(v * 2) : clamp(v * 2)
        const wave = 0.006 * Math.sin(u * 17 + seed + (k > 1 ? 2 : 0))
        return [
          p.x,
          p.y,
          z + (k > 1 ? -1 : 1) * out * ((0.035 + wave) * Math.sin(Math.PI * u) ** 0.5 + 0.004),
        ]
      },
    })),
    seams: [
      [[0, 'bottom', a, b], [1, 'top', 0, 1]],
      [[2, 'bottom', a, b], [3, 'top', 0, 1]],
      [[1, 'left', 0, 1], [3, 'left', 0, 1]],
      [[1, 'right', 0, 1], [3, 'right', 0, 1]],
      [[0, 'top', 0, neck[0]], [2, 'top', 0, neck[0]]],
      [[0, 'top', neck[1], 1], [2, 'top', neck[1], 1]],
      ...(sleeve ? [[[0, 'bottom', 0, a], [2, 'bottom', 0, a]], [[0, 'bottom', b, 1], [2, 'bottom', b, 1]]] : []),
    ], // prettier-ignore
  }
  const laths = solid((x, y, w) => {
    const bar = [Math.abs(x - rest.x) - rest.half, Math.abs(y - rest.y) - 0.02, Math.abs(w - z) - 0.004]
    const post = [Math.abs(x - rest.x) - 0.019, y - rest.y, Math.abs(w - z + 0.002) - 0.005]
    return Math.min(...[bar, post].map((d) => Math.hypot(...d.map((e) => Math.max(e, 0))) + Math.min(0, Math.max(...d)))) - 0.002 // prettier-ignore
  })
  const name = new URL(createHash('sha1').update(JSON.stringify([z, top, cuff, side, hem, rest, seed, stages, ease, short, hollows, trim]) + trim.rise + solver + gown).digest('hex') + '.json', kept) // prettier-ignore
  let cloth
  if (existsSync(name)) cloth = JSON.parse(readFileSync(name))
  else {
    const state = fall(piece, {
      solids: [laths, ground(display)],
      hold: (k, u, v) => {
        if (k % 2 || v || (u > neck[0] + 1e-6 && u < neck[1] - 1e-6)) return null
        const p = place(...parts[0](u, 0), z)
        return [p.x, p.y, z]
      },
      push: (k, u, v) => {
        if (k !== 1) return null
        let t = 0
        for (const h of hollows) t += bump(u - h, 0.035) - 0.5 * bump(Math.abs(u - h) - 0.09, 0.04)
        return [0, 0, -9 * t * clamp(v * 3)]
      },
      stages: [
        { seconds: 1.6, sub: 14 },
        { seconds: 0.9, sub: 18 },
        { seconds: 0.5, sub: 24 },
      ].slice(0, stages),
      seed: 1925 + seed,
      log: true,
    })
    const s = skin(state, [2, 3])
    cloth = { P: [...s.P].map((x) => +x.toFixed(5)), N: [...s.N].map((x) => +x.toFixed(3)), faces: s.faces, id: s.flat.map((f) => f.id), light: [...openness(s)].map((x) => +x.toFixed(3)) } // prettier-ignore
    mkdirSync(kept, { recursive: true })
    writeFileSync(name, JSON.stringify(cloth))
  }
  const at = (i) => cloth.P.slice(3 * i, 3 * i + 3),
    normal = (i) => cloth.N.slice(3 * i, 3 * i + 3),
    shade = (i) => mix(0.42, 1.14, cloth.light[i] ** 0.85)
  const points = [],
    first = []
  const grids = piece.panels.map((g) => [g.nx, g.ny].map((n) => n * 2 ** (stages - 1)))
  grids.forEach(([nx, ny], k) => {
    first.push(points.length)
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const c = cloth.id[points.length]
        points.push([...at(c), ...map(...parts[k](i / nx, j / ny)), shade(c)])
      }
  })
  mosaic(region, points, cloth.faces, { tint, fill: 0.1 })
  // Every open edge is turned in and stitched, so that it has the thickness of a hem.
  const turned = (k, line, broad = 0.011) => {
    const [nx] = grids[k]
    const list = line.map(([i, j, di, dj]) => [
      first[k] + j * (nx + 1) + i,
      first[k] + (j + dj) * (nx + 1) + i + di,
    ])
    const p = []
    for (const [e, inner] of list) {
      const [c, d] = [cloth.id[e], cloth.id[inner]]
      const [x, y, n] = [at(c), at(d), normal(c)]
      const l = Math.hypot(...x.map((v, i) => y[i] - v)) || 1
      const inward = x.map((v, i) => (y[i] - v) / l)
      for (const [o, w] of [
        [0.0003, broad],
        [0.0014, broad - 0.0015],
        [0.0014, 0.0006],
        [0, -0.0006],
        [-0.0014, 0.0006],
        [-0.0014, broad - 0.0015],
        [-0.0003, broad],
      ])
        // prettier-ignore
        p.push([...x.map((v, i) => v + n[i] * o + inward[i] * w), ...[3, 4].map((q) => points[e][q] + ((points[inner][q] - points[e][q]) * w) / l), points[e][5]])
    }
    const faces = []
    for (let i = 0; i + 1 < list.length; i++)
      for (let j = 0; j < 6; j++) {
        const [a, b, c, d] = [7 * i + j, 7 * i + j + 1, 7 * i + j + 8, 7 * i + j + 7]
        faces.push([a, b, c], [a, c, d])
      }
    mosaic(region, p, faces, { tint, fill: 0.1 })
  }
  const count = (n) => Array.from({ length: n + 1 }, (_, i) => i)
  for (const k of [1, 3]) turned(k, count(grids[k][0]).map((i) => [k > 1 ? i : grids[k][0] - i, grids[k][1], 0, -1])) // prettier-ignore
  for (const k of [0, 2]) {
    const [nx, ny] = grids[k]
    turned(k, count(ny).map((j) => [0, k ? ny - j : j, 1, 0])) // prettier-ignore
    turned(k, count(ny).map((j) => [nx, k ? j : ny - j, -1, 0])) // prettier-ignore
  }
  // A bias edge round the neck, front and back.
  for (const k of [0, 2]) {
    const [nx] = grids[k]
    const [i0, i1] = neck.map((t) => Math.round(t * nx))
    const ring = count(i1 - i0).map((i) => V(...points[first[k] + i0 + i].slice(0, 3)))
    tube(ring, 0.0028, trim.region, { finish: 'cloth', sides: 6, tint: trim.tint * (k ? 0.8 : 1) })
  }
  // How far the front stands out at a place in the plate.
  const front = cloth.faces.filter((f) => f[0] < first[2]).map((f) => f.map((i) => [...seen(V(...points[i])), points[i][2]])) // prettier-ignore
  return (x, y) => {
    let best = -Infinity
    for (const [a, b, c] of front) {
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
      if (Math.abs(area) < 1e-9) continue
      const e = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area,
        f = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area
      if (e < -1e-6 || f < -1e-6 || e + f > 1 + 1e-6) continue
      best = Math.max(best, a[2] + e * (b[2] - a[2]) + f * (c[2] - a[2]))
    }
    return best > -Infinity ? best - z : 0.01
  }
}
// Lath stand: an arched yoke, one upright and a bent foot.
function stand(x, z, yoke, { half = 0.17, foot = 0.2, tint = 0.86 } = {}) {
  const o = part('goods', 'lath', { frame: pose(x, 0, z), tint })
  const bow = (u, v, f) => [(u - 0.5) * 2 * half, yoke - 0.012 * (2 * u - 1) ** 2 + (0.5 - v) * 0.045, f]
  grid(
    o,
    10,
    1,
    (u, v) => bow(u, v, 0.006),
    (u, v) => [u, v * 0.4],
  )
  grid(
    o,
    10,
    1,
    (u, v) => bow(1 - u, v, -0.006),
    (u, v) => [u, v * 0.4],
  )
  grid(o, 10, 1, (u, v) => { const p = bow(u, 0, mix(-0.006, 0.006, v)); return p }) // prettier-ignore
  o.done()
  box(pose(x, display, z - 0.007), 0.042, yoke - display, 0.01, 'lath', 'lath', 0.002, 'goods', tint)
  // Foot: a wide flat band bent into an arch, seen from in front.
  const r = part('goods', 'lath', { frame: pose(x, display, z + 0.02), tint })
  const arch = (u, w, f) => {
    const q = Math.PI * (1 - u)
    return [Math.cos(q) * (foot - w), Math.max(0.001, Math.sin(q) * (foot * 1.02 - w)), f]
  }
  grid(
    r,
    24,
    1,
    (u, v) => arch(u, v * 0.036, 0.008),
    (u, v) => [u * 2, v * 0.4],
  )
  grid(
    r,
    24,
    1,
    (u, v) => arch(1 - u, v * 0.036, -0.008),
    (u, v) => [u * 2, v * 0.4],
  )
  grid(
    r,
    24,
    1,
    (u, v) => arch(u, 0, mix(-0.008, 0.008, v)),
    (u, v) => [u * 2, v * 0.2],
  )
  grid(
    r,
    24,
    1,
    (u, v) => arch(1 - u, 0.036, mix(-0.008, 0.008, v)),
    (u, v) => [u * 2, v * 0.2],
  )
  r.done()
}
// Checked gown, crop (420, 900) at 4.
{
  const q = (list) => list.map(([x, y]) => [420 + x / 4, 900 + y / 4])
  const z = -1.48
  // Bands of the print in the plate: a broad one every 68 pixels.
  const map = (x, y) => {
    const [a, b] = [(x - 420) * 4, (y - 900) * 4]
    const lean = 455 - (b - 250) * 0.029
    // The print turns with each sleeve.
    const out = Math.max(0, 180 - a, a - 725)
    return [(a - lean) / (4 * 137), (b - 130 - (a - 455) * 0.02 - out * 0.34) / (4 * 135)]
  }
  const puff = gown({
    z,
    region: 'check',
    map,
    seed: 2,
    top: q([[12, 196], [90, 130], [170, 78], [292, 56], [312, 108], [360, 150], [450, 174], [545, 158], [610, 116], [652, 52], [740, 86], [820, 140], [892, 206]]), // prettier-ignore
    cuff: q([
      [48, 384],
      [850, 424],
    ]),
    rest: { x: place(530, 1000, z).x, y: place(530, 912, z).y - 0.028, half: 0.15 },
    hollows: [0.17, 0.46, 0.77],
    ease: 1.26,
    side: [[410, 118, 736], [660, 128, 726], [900, 152, 712], [1100, 164, 704], [1400, 144, 710], [1725, 122, 716]].map(([y, a, b]) => [900 + y / 4, 420 + a / 4, 420 + b / 4]), // prettier-ignore
    hem: 900 + 1726 / 4,
    trim: { region: 'black', tint: 0.8, neck: [420 + 293 / 4, 420 + 651 / 4], rise: (x) => (x > 420 + 296 / 4 && x < 420 + 648 / 4 ? (900 + 128 / 4 < 0 ? 0 : 7 * Math.sin((Math.PI * (x - 494)) / 88)) : 0) }, // prettier-ignore
  })
  const at = (a, b, f = 0.004) => {
    const [x, y] = [420 + a / 4, 900 + b / 4]
    return place(x, y, z + puff(x, y) + f)
  }
  // A plain placket down to a pearl button, and a cord slack about the hips.
  const strip = part('cloth', 'lath', { tint: 0.5, fill: 0.1 })
  grid(
    strip,
    2,
    24,
    (u, v) => at(mix(434, 476, u) - v * 14, mix(176, 868, v)).toArray(),
    (u, v) => [v * 2, u * 0.3],
  )
  strip.done()
  const b = at(436, 885, 0.004)
  lathe(pose(b.x, b.y, b.z, Math.PI / 2), [[0, 0.004], [0.006, 0.0036], [0.0088, 0.0012], [0.009, -0.002]].reverse(), 'card back', 14, 'gloss', 1.2) // prettier-ignore
  // The cord lies from the left hip, sags and runs level to the right seam.
  const cord = []
  const lie = rows([[152, 1000], [190, 1022], [220, 1032], [250, 1072], [312, 1092], [400, 1120], [520, 1124], [672, 1116], [706, 1100]]) // prettier-ignore
  for (let i = 0; i <= 40; i++) {
    const a = mix(156, 704, i / 40)
    cord.push(at(a, lie(a), 0.005))
  }
  tube(cord, 0.0032, 'black', { finish: 'cloth', sides: 6 })
  // Under the last row of the print the cloth is plain.
  const plain = part('cloth', 'black', { tint: 1.7, fill: 0.1 })
  grid(plain, 40, 3, (u, v) => at(mix(122, 716, u), mix(1690, 1727, v), 0.0025).toArray(), (u, v) => [u, v]) // prettier-ignore
  plain.done()
  const foot = place(530, 1000, z)
  stand(foot.x, z, place(530, 912, z).y - 0.006, { half: 0.15, foot: 0.115 })
}
// Dark flowered gown, crop (1500, 890) at 4, and a second behind it.
{
  const q = (list) => list.map(([x, y]) => [1500 + x / 4, 890 + y / 4])
  const map = (x, y) => [
    (x - 1558 + ((y - 1030) * 3.3) / 161) / 130,
    (y - 1030 - (x - 1558) * 0.004) / 161,
  ]
  const side = (list) => list.map(([y, a, b]) => [890 + y / 4, 1500 + a / 4, 1500 + b / 4])
  const z = -1.46
  gown({
    z,
    region: 'night',
    map,
    seed: 5,
    tint: 1.15,
    top: q([[204, 120], [345, 62], [372, 140], [440, 206], [540, 238], [640, 216], [704, 150], [748, 58], [892, 120]]), // prettier-ignore
    rest: { x: place(1626, 1000, z).x, y: place(1626, 908, z).y - 0.022, half: 0.128 },
    hollows: [0.13, 0.4, 0.63, 0.86],
    ease: 1.22,
    short: 0.955,
    side: side([
      [330, 218, 874],
      [540, 238, 858],
      [1000, 236, 862],
      [1400, 212, 880],
      [1864, 186, 906],
    ]),
    hem: 890 + 1864 / 4,
    trim: { region: 'lath', tint: 1.05, neck: [1500 + 346 / 4, 1500 + 747 / 4], rise: (x) => (x > 1588 && x < 1686 ? 13 * Math.sin((Math.PI * (x - 1588)) / 98) : 0) }, // prettier-ignore
  })
  const foot = place(1626, 1000, z)
  stand(foot.x, z, place(1626, 908, z).y, { half: 0.128, foot: 0.17 })
  const far = -1.66
  gown({
    z: far,
    region: 'table',
    map: (x, y) => [(x - 1500) / 160, (y - 900) / 150],
    seed: 8,
    tint: 0.95,
    top: q([[4, 330], [70, 262], [130, 234], [210, 224], [260, 270], [330, 300], [400, 300], [470, 270], [520, 224], [600, 236], [660, 262], [726, 330]]), // prettier-ignore
    rest: { x: place(1591, 1000, far).x, y: place(1591, 960, far).y, half: 0.12 },
    short: 0.985,
    stages: 1,
    side: side([
      [498, 70, 660],
      [900, 78, 652],
      [1200, 96, 640],
      [1560, 160, 620],
      [1800, 176, 610],
    ]),
    hem: 890 + 1800 / 4,
    trim: { region: 'lath', tint: 0.7, neck: [1500 + 214 / 4, 1500 + 518 / 4], rise: () => 0 },
  })
}
// A second hoop behind the first skirt on the right, with dark fringed cloth.
{
  const q = (list) => list.map(([y, ...x]) => [1010 + y / 3.92, ...x.map((v) => 1310 + v / 3.92)])
  skirt({
    z: -1.28,
    stages: 1,
    deep: 0.12,
    region: 'table',
    repeat: [0.5, 0.42],
    phase: [0, 0],
    seed: 13,
    tint: 0.8,
    fill: 0,
    edge: q([
      [118, 300, 588],
      [300, 290, 640],
      [900, 240, 700],
      [1500, 190, 760],
      [1750, 180, 760],
    ]),
    folds: [
      {
        line: q([
          [118, 400],
          [900, 380],
          [1750, 340],
        ]),
        deep: 0.03,
        wide: 0.02,
      },
      {
        line: q([
          [118, 500],
          [900, 540],
          [1750, 600],
        ]),
        deep: 0.03,
        wide: 0.02,
      },
    ],
  })
  const o = part('cloth', 'table', { tint: 0.7 })
  for (let i = 0; i < 46; i++) {
    const a = place(1310 + mix(300, 588, i / 46) / 3.92, 1010 + 122 / 3.92, -1.225)
    const h = 0.008 + 0.012 * random()
    o.f(o.v(a.x, a.y, a.z, 0.1, 0.1), o.v(a.x + 0.006, a.y, a.z, 0.12, 0.1), o.v(a.x + 0.003 + 0.004 * (random() - 0.5), a.y + h, a.z, 0.11, 0.14)) // prettier-ignore
  }
  o.done()
}

// ---- Cards on the boards ------------------------------------------------------------------
// Four leaves of one long picture, standing in zigzag. Corners in the plate.
for (const [list, h0] of [
  [[[491, 1482.5, -0.545], [499.5, 1474.5, -0.6], [547, 1476.5, -0.585], [581, 1470.5, -0.655], [620, 1473.5, -0.625]], 0.142], // prettier-ignore
  [[[1550.5, 1510, -0.585], [1572.5, 1503, -0.67], [1606, 1508, -0.62], [1640, 1502, -0.68], [1676, 1507, -0.63]], 0.147], // prettier-ignore
]) {
  const foot = list.map(([x, , z]) => V(place(x, 1480, z).x, display + 0.001, z))
  const wide = [0]
  for (let i = 1; i < foot.length; i++) wide.push(wide[i - 1] + foot[i].distanceTo(foot[i - 1]))
  for (const s of [1, -1])
    for (let i = 1; i < foot.length; i++) {
      const o = part('goods', s > 0 ? 'card' : 'card back', { tint: s > 0 ? 1.12 : 0.9, fill: 0.2 })
      const [a, b] = [foot[i - 1], foot[i]]
      grid(o, 3, 2, (u, v) => {
        const w = s > 0 ? u : 1 - u
        const p = a.clone().lerp(b, w)
        return [p.x, p.y + (1 - v) * h0, p.z - (s > 0 ? 0 : 0.0012) - 0.006 * (1 - v)]
      }, (u, v) => [mix(wide[i - 1], wide[i], u) / wide.at(-1), v]) // prettier-ignore
      o.done()
    }
}
// Price slips, lying flat by the glass.
for (const [x, y, w, r] of [
  [433, 1493, 0.115, 0.42],
  [686, 1483, 0.12, 0.36],
  [1328, 1495, 0.15, -0.4],
  [1648, 1536, 0.13, -0.5],
]) {
  // Down the ray to the boards.
  const [a, b] = [place(x, y, 0), place(x, y, -1)]
  const p = a.lerp(b, (a.y - display) / (a.y - b.y))
  box(pose(p.x, display, p.z, 0, r), w, 0.0016, 0.036, 'card back', 'card back', 0.0005, 'goods', 1.2)
}

// ---- Through the door -------------------------------------------------------------------
// Speckled cloth on a stand behind the left case.
skirt({
  z: -3.1,
  stages: 1,
  deep: 0.13,
  region: 'dapple',
  repeat: [0.3, 0.3],
  phase: [0, 0],
  tint: 1.1,
  seed: 17,
  hoop: false,
  foot: 0.79,
  edge: [
    [941, 792, 834],
    [950, 776, 850],
    [962, 768, 858],
    [1000, 766, 862],
    [1180, 771, 866],
    [1238, 772, 868],
  ],
  folds: [
    { line: [[941, 800], [1100, 797], [1238, 795]], deep: 0.024, wide: 0.016 },
    { line: [[941, 822], [1100, 826], [1238, 830]], deep: 0.02, wide: 0.016 },
  ], // prettier-ignore
})
{
  const c = place(815, 1200, -3.1)
  box(pose(c.x, shop, -3.1), 0.03, 0.62, 0.012, 'lath', 'lath', 0.002, 'goods', 0.7)
  box(pose(c.x, shop, -3.1), 0.3, 0.014, 0.2, 'lath', 'lath', 0.002, 'goods', 0.7)
  // A striped cushion in a low seat beyond, in the light of the river window.
  const m = pose(place(822, 1300, -4.55).x, 0.46, -4.55, 0, 0.5)
  box(on(m, 0, -0.226, 0), 0.5, 0.16, 0.44, 'black', 'black', 0.02, 'goods', 1)
  const o = part('cloth', 'rug', { frame: m, tint: 1.3 })
  grid(o, 26, 14, (u, v) => {
    const [a, b] = [tau * u, Math.PI * v]
    const r = Math.sin(b) ** 0.3
    return [0.24 * Math.cos(b), 0.13 + 0.14 * r * Math.sin(-a), 0.17 * r * Math.cos(a)]
  }, (u, v) => [u, v * 3]) // prettier-ignore
  o.done()
}
// Dark skirt on its hoop, near the river door.
skirt({
  z: -4.9,
  stages: 1,
  deep: 0.17,
  region: 'table',
  repeat: [0.5, 0.42],
  phase: [0.2, 0.1],
  seed: 21,
  foot: shop,
  tint: 0.95,
  edge: [
    [1036, 905, 965],
    [1060, 893, 978],
    [1130, 886, 984],
    [1240, 884, 994],
    [1300, 884, 1002],
    [1322, 890, 996],
  ],
  folds: [
    { line: [[1036, 922], [1200, 916], [1322, 914]], deep: 0.03, wide: 0.022 },
    { line: [[1036, 948], [1200, 956], [1322, 964]], deep: 0.03, wide: 0.022 },
  ], // prettier-ignore
})
// Table under a dark cloth with brushed marks, its top pale in the sun.
{
  const [a, b] = [place(1070, 1220, -2.62), place(1270, 1220, -2.62)]
  const top = a.y - 0.008,
    [cx, w, d] = [(a.x + b.x) / 2, (b.x - a.x) / 2, 0.29]
  const zc = -2.62 - d
  const around = (u) => {
    // A rounded square.
    const q = tau * u,
      r = 1 / (Math.abs(Math.cos(q)) ** 7 + Math.abs(Math.sin(q)) ** 7) ** (1 / 7)
    return [Math.cos(q) * r, Math.sin(q) * r]
  }
  sheet('table', 96, 20, (u, v) => {
    const [x, z] = around(-u)
    const drop = v * (0.62 + 0.03 * Math.sin(u * tau * 4 + 1))
    const swing = 0.01 + 0.012 * v + 0.016 * v * Math.sin(u * tau * 13 + 2 * Math.sin(u * 17)) + 0.01 * v * Math.sin(u * tau * 29) // prettier-ignore
    return [cx + x * (w + swing), top - drop, zc + z * (d + swing)]
  }, (u, v) => [u * 4, v], { tint: 0.8, fill: 0.03 }) // prettier-ignore
  const o = part('cloth', 'card back', { tint: 1.15, fill: 0.5 })
  const c = o.v(cx, top + 0.002, zc, 0.5, 0.5)
  const edge = Array.from({ length: 49 }, (_, i) => {
    const [x, z] = around(-i / 48)
    return o.v(cx + x * (w + 0.008), top + 0.002, zc + z * (d + 0.008), 0.5 + x * 0.4, 0.5 + z * 0.4)
  })
  for (let i = 0; i < 48; i++) o.f(c, edge[i], edge[i + 1])
  o.done()
}

// ---- Letters ------------------------------------------------------------------------------
// Strips of beaten metal, bent to the outline and stood off the ground.
// Where a line doubles back, as at the feet of V and M, two strips meet end on.
const strips = dumasStrokes().flatMap(({ width, points, closed }) => {
  const out = [[points[0]]]
  const line = closed ? [...points, points[0]] : points
  for (let i = 1; i < line.length; i++) {
    out.at(-1).push(line[i])
    if (i === line.length - 1) break
    const [a, b, c] = [line[i - 1], line[i], line[i + 1]]
    const [u, v] = [[b[0] - a[0], b[1] - a[1]], [c[0] - b[0], c[1] - b[1]]] // prettier-ignore
    if ((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)) < -0.2) out.push([line[i]])
  }
  return out.map((points) => ({ width, points }))
})
for (const [order, { width, points }] of strips.entries()) {
  const from = random() * 0.6
  const at = [0]
  points.forEach(
    (p, i) => i && at.push(at[i - 1] + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1])),
  )
  // Mitred corners of the strip.
  const side = points.map((p, i) => {
    const n = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] } // prettier-ignore
    const a = n(points[Math.max(0, i - 1)], points[Math.max(1, i)]),
      b = i < points.length - 1 ? n(p, points[i + 1]) : a
    const k = 1 / Math.max(0.3, 1 + a[0] * b[0] + a[1] * b[1])
    return [(a[0] + b[0]) * k, (a[1] + b[1]) * k]
  })
  const o = part('goods', 'strip', {
    frame: pose(0, 2.906, -0.0385 + 0.00005 * (order % 7)),
    tint: 1.19,
    fill: 0.6,
  })
  const total = at.at(-1),
    n = Math.max(1, Math.round(total / 0.012))
  const cross = [
    [1, -0.002],
    [1, 0.0121],
    [0.96, 0.0125],
    [-0.96, 0.0125],
    [-1, 0.0121],
    [-1, -0.002],
  ]
  const ring = (t) => {
    let i = 1
    while (i < at.length - 1 && t > at[i]) i++
    const k = (t - at[i - 1]) / (at[i] - at[i - 1])
    const p = [0, 1].map((e) => mix(points[i - 1][e], points[i][e], k)),
      m = [0, 1].map((e) => mix(side[i - 1][e], side[i][e], k))
    const beat = 0.0011 * Math.sin(t * 310 + from * 40) * Math.sin(t * 97)
    return cross.map(([e, z]) => [
      p[0] + 0.5 * m[0] * e * width,
      p[1] + 0.5 * m[1] * e * width,
      z + (z > 0.01 ? beat : 0),
    ])
  }
  // Rows fall on the bends so that corners stay sharp.
  const stops = [...new Set([...at, ...Array.from({ length: n + 1 }, (_, i) => (i / n) * total)].map((x) => +x.toFixed(5)))].sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > 1e-4) // prettier-ignore
  const rings = stops.map(ring)
  for (let j = 1; j < cross.length; j++)
    for (let i = 1; i < rings.length; i++) {
      const u = [stops[i - 1], stops[i]].map((t) => from + t / 0.85)
      const v = [(j - 1) / 5, j / 5]
      o.f(o.v(...rings[i - 1][j - 1], u[0], v[0]), o.v(...rings[i - 1][j], u[0], v[1]), o.v(...rings[i][j], u[1], v[1]), o.v(...rings[i][j - 1], u[1], v[0])) // prettier-ignore
    }
  for (const r of [rings[0], rings.at(-1).slice().reverse()]) o.f(...r.map((q) => o.v(...q, from, 0.5)))
  o.done()
}

// ---- Awning ----------------------------------------------------------------------------------
// Rolled up above the head. The canvas is wound loosely and its valance, with a
// cotton fringe, hangs unevenly: near the right end it has caught on the roll.
{
  const ends = [-1.585, 1.585]
  const wrinkle = (x, a) => 0.004 * Math.sin(x * 9 + 3 * a) + 0.0032 * Math.sin(x * 23 + a * 2 + 1) + 0.002 * Math.sin(x * 61 - a * 5) // prettier-ignore
  const o = part('goods', 'canvas', { tint: 1.05, fill: 0.25 })
  grid(o, 110, 16, (u, v) => {
    const x = mix(...ends, u),
      a = -tau * v + Math.PI / 2
    const r = 0.027 + 0.6 * wrinkle(x, a) + 0.004 * clamp(-Math.sin(a)) * (1 + Math.sin(x * 5 + 1))
    return [x, 3.532 + r * Math.sin(a), 0.026 + r * Math.cos(a)]
  }, (u, v) => [u * 6, v]) // prettier-ignore
  o.done()
  // From 0.92 to 1.12 the edge is folded away behind the roll. Beyond it the
  // fringe comes out again, bunched and tangled.
  const away = (x) => ease((x - 0.86) / 0.07) * (1 - ease((x - 1.1) / 0.06))
  const loose = (x) => ease((x - 1.1) / 0.06)
  const caught = (x) => 0.075 * away(x) + (0.038 + 0.014 * Math.sin(x * 27) + 0.012 * Math.sin(x * 61)) * loose(x) // prettier-ignore
  const hang = (x) => 0.096 + 0.006 * Math.sin(x * 3.1) + 0.004 * Math.sin(x * 11 + 2) - caught(x)
  const sway = (x, v) =>
    0.026 + 0.006 * v * Math.sin(x * 17) + 0.004 * v * Math.sin(x * 41 + 1) + caught(x) * 0.3 * v
  const w = part('cloth', 'canvas', { tint: 0.075, fill: 0 })
  grid(w, 110, 4, (u, v) => { const x = mix(...ends, u); return [x, 3.497 - v * hang(x), sway(x, v)] }, (u, v) => [u * 6, v * 0.5]) // prettier-ignore
  w.done()
  // Braid and its threads, each a narrow leaf that swings a little.
  const braid = []
  for (let i = 0; i <= 110; i++) {
    const x = mix(...ends, i / 110)
    braid.push(V(x, 3.497 - hang(x), sway(x, 1)))
  }
  tube(braid, 0.0055, 'canvas', { finish: 'cloth', sides: 5, tint: 0.6 })
  for (let i = 0; i < 196; i++) {
    const x = mix(...ends, (i + 0.5 + 0.3 * (random() - 0.5)) / 196)
    if (away(x) > 0.5) continue
    const wild = 1 + 3.5 * loose(x)
    const y = 3.497 - hang(x),
      z = sway(x, 1)
    // Each tassel is a short length of twisted cotton that hangs a little askew.
    const long = 0.046 + 0.01 * random(),
      lean = 0.012 * wild * (random() - 0.5) + 0.006 * Math.sin(x * 13),
      curl = 0.004 * wild * (random() - 0.5)
    const line = [0, 0.25, 0.5, 0.75, 1].map((t) => V(x + lean * t * t + curl * Math.sin(Math.PI * t), y - long * t, z + 0.003 * Math.sin(5 * t + i))) // prettier-ignore
    tube(line, 0.0033 + 0.0008 * random(), 'canvas', {
      finish: 'cloth',
      sides: 5,
      tint: 0.6 + 0.35 * random(),
    })
  }
}

// Architect's name on the kick plate under the right pane.
{
  const [a, b] = [place(1564, 1552, -0.12), place(1721, 1572, -0.12)]
  const turn = -Math.atan2(0.595, 1.2)
  const mid = (a.x + b.x) / 2
  const z = -0.3295 + ((mid - 0.998) * 0.595) / 1.2 + 0.0305
  const p = place(1642, 1562, z)
  const o = part('gloss', 'signature', { frame: pose(p.x, p.y, z, 0, turn), tint: 1.1, fill: 0.4 })
  grid(o, 1, 1, (u, v) => [(u - 0.5) * 0.415, (0.5 - v) * 0.033, 0])
  o.done()
}

for (const [k, n] of Object.entries(Object.groupBy(kit.parts, (g) => g.finish))) if (n.some((g) => g.p.some((q) => !isFinite(q.x + q.y + q.z)))) throw Error('Bad vertex in ' + k) // prettier-ignore
bake(new URL('../../src/places/bridge/shops/dumas.bin', import.meta.url), {
  finishes: ['cloth', 'goods', 'gloss'],
  low: V(-1.85, 0.2, -5.6),
  dims: [170, 160, 262],
  below: (q) => q.y < (q.z > -1.79 ? display : shop) - 0.004,
})
