// Impressions Paul Dumas, plot 29, printed cloths, by René Herbst. Bakes
// src/dumas.bin: two skirts and a gown in each window, the folding cards, the
// letters of the head and the things seen through the door. Maciet 309-20-34
// shows all of it. Outlines and folds are read from its pixels and set at the
// depth where each piece meets the boards. x to the right, y up, z to the road.
import { V } from './cloth.mjs'
import { pose, on, stock } from './parts.mjs'
import { dumasStrokes } from '../../src/dumasName.ts'
import { dumasLens as lens, dumasFloors } from '../../src/dumasPlan.ts'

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
// again, so that the atlas needs a single repeat.
function sheet(region, nx, ny, at, uv, { finish = 'cloth', tint = 1, fill = 0, skip } = {}) {
  const o = part(finish, region, { tint, fill })
  const p = [],
    known = new Map()
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const [u, v] = [i / nx, j / ny]
      const [x, y, z, shade = 1] = at(u, v)
      p.push([x, y, z, ...uv(u, v), shade])
    }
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
  const tri = (...q) => {
    const [s0, s1, t0, t1] = [3, 4].flatMap((k) => [Math.floor(Math.min(...q.map((a) => a[k])) + 1e-7), Math.ceil(Math.max(...q.map((a) => a[k])) - 1e-7)]) // prettier-ignore
    for (let a = s0; a < Math.max(s1, s0 + 1); a++)
      for (let b = t0; b < Math.max(t1, t0 + 1); b++) {
        let r = q
        if (s1 - s0 > 1) r = cut(cut(r, 3, a, 1), 3, a + 1, -1)
        if (t1 - t0 > 1) r = cut(cut(r, 4, b, 1), 4, b + 1, -1)
        if (r.length > 2) o.f(...r.map((x) => add(x, a, b)))
      }
  }
  const id = (i, j) => p[j * (nx + 1) + i]
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      if (skip?.((i + 0.5) / nx, (j + 0.5) / ny)) continue
      const [a, b, c, d] = [id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)]
      tri(a, b, c)
      tri(a, c, d)
    }
  return o.done()
}

// ---- Skirts --------------------------------------------------------------------------
// Each is a length of cloth gathered on to a flat oval hoop, with its foot
// turned under. rows: height, left and right edge in the plate. folds: the
// hollows, as [height, place] pairs, with their depth and width. The columns
// of the weave run along the folds.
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
  seed = 0,
  fill = 0.12,
  gathers = 34,
  foot = display,
  coarse,
}) {
  const [y0, y1] = [edge[0][0], edge.at(-1)[0]]
  const [left, right] = [rows(edge, 1), rows(edge, 2)]
  const [nx, ny] = coarse ? [48, 22] : [104, 52]
  const knots = folds.map((f) => f.line.reduce((s, [y, x]) => s + (x - left(y)) / (right(y) - left(y)), 0) / f.line.length) // prettier-ignore
  const lines = folds.map((f) => rows(f.line))
  // Where column c of the front stands at height y, from 0 to 1.
  const across = (c, y) => {
    const [l, w] = [left(y), right(y) - left(y)]
    const a = [0, ...knots, 1],
      b = [0, ...lines.map((f) => clamp((f(y) - l) / w, 0.03, 0.97)), 1]
    let i = 1
    while (i < a.length - 1 && c > a[i]) i++
    return mix(b[i - 1], b[i], (c - a[i - 1]) / (a[i] - a[i - 1]))
  }
  const noise = (a, k) =>
    Math.sin(a * k + seed * 1.7 + k) * 0.6 + Math.sin(a * k * 1.63 + seed * 3.1) * 0.4
  const top = place(0, y0, z).y
  const point = (u, v) => {
    // The front takes six tenths of the turn. The last rows go under the foot.
    const under = clamp((v - 0.93) / 0.07)
    const t = Math.min(1, v / 0.93),
      y = mix(y0, y1, t)
    const [a, b] = [place(left(y), y, z), place(right(y), y, z)]
    const half = (b.x - a.x) / 2,
      mid = (a.x + b.x) / 2
    const front = u < 0.6
    const c = front ? u / 0.6 : 1 - (u - 0.6) / 0.4
    const w = front ? across(c, y) : c
    const turn = Math.PI * (1 - w)
    const k = front ? 1 : -1
    const thick = deep * (0.42 + 0.58 * ease(t * 1.25)) * (front ? 1 : 0.7)
    // Hollows and the rounds between them.
    let sink = 0
    if (front)
      folds.forEach((f, i) => {
        const near = (w - clamp((lines[i](y) - left(y)) / (right(y) - left(y)), 0, 1)) * half * 2
        const strength =
          2.5 * f.deep * (0.45 + 0.55 * ease(t * 3)) * (f.fade ? 1 - ease((t - f.fade) * 4) : 1)
        sink +=
          strength * (bump(near, f.wide) - 0.34 * bump(Math.abs(near) - f.wide * 2.1, f.wide * 1.1))
      })
    const a1 = front ? c * 9 : c * 7 + 20
    sink += 0.007 * noise(a1, 1.3) * ease(t * 2) + 0.0055 * noise(a1 + 0.35 * t, 4.1) * ease(t * 2)
    // Small pleats run down from the gathering and die out.
    const pleat = Math.exp(-t * 7.5)
    sink += (0.0068 * Math.sin(u * tau * gathers + 1.4 * Math.sin(u * 37 + seed)) + 0.003 * Math.sin(u * tau * gathers * 0.57 + seed)) * pleat // prettier-ignore
    // Weight of the turned hem: it swells, creases and rolls inwards.
    const bag = ease((t - 0.8) / 0.2)
    sink -=
      bag *
      (0.034 +
        0.03 * noise(a1, 2.3) +
        0.03 * noise(a1 + 2 * t, 5.1) * Math.sin(t * 58 + 2.4 * a1) +
        0.018 * noise(a1 + 5 * t, 9.3))
    const tuck = clamp((t - 0.9) / 0.1)
    const pull =
      (1 - 0.2 * tuck ** 2 * (1 + 0.5 * noise(a1, 2.6))) * (1 - under * (0.42 + 0.1 * noise(a1, 3)))
    const nx_ = Math.cos(turn),
      nz = Math.sin(turn)
    const x = mid + (nx_ * half - nx_ * sink) * pull
    const dz = k * (nz ** 0.86 * thick - nz * sink) * pull
    let h = mix(a.y, b.y, w)
    if (t < 0.02) h += 0.006 * Math.sin(u * tau * gathers * 0.8 + seed)
    const hem = clamp((t - 0.86) / 0.14)
    // The foot rests on the boards all round, whatever its depth.
    h = mix(h, foot + 0.004 + 0.012 * (1 + noise(a1, 3.3)) * (1 - under), hem ** 1.6)
    return [
      x,
      Math.max(foot + 0.002, h + (under > 0 ? 0 : 0)),
      z + dz,
      clamp(
        1 - 9 * sink - 0.35 * bag * (1 + noise(a1 + 4 * t, 7.1)) * tuck - 0.3 * tuck ** 3,
        0.2,
        1.12,
      ),
    ]
  }
  const spot = (u, v) => V(...point(u, v).slice(0, 3))
  // The length of the cloth across is that of its widest row.
  const s = [0]
  for (let i = 1; i <= nx; i++) {
    let d = 0
    for (const v of [0.45, 0.6, 0.75, 0.88]) {
      const e = spot(i / nx, v).sub(spot((i - 1) / nx, v))
      d += Math.hypot(e.x, 0.6 * e.z) / 4
    }
    s.push(s.at(-1) + d)
  }
  const long = [0]
  for (let j = 1; j <= ny; j++)
    long.push(long.at(-1) + spot(0.3, j / ny).distanceTo(spot(0.3, (j - 1) / ny)))
  const sign = turned ? -1 : 1
  sheet(region, nx, ny, point, (u, v) => [
    phase[0] + (sign * s[Math.round(u * nx)]) / repeat[0],
    phase[1] + (sign * long[Math.round(v * ny)]) / repeat[1],
  ], { tint, fill }) // prettier-ignore
  if (!hoop) return
  // The hoop: a flat oval band that leans back, its near side inside the casing.
  const [a, b] = [place(left(y0), y0, z), place(right(y0), y0, z)]
  const rx = (b.x - a.x) / 2 + 0.012,
    [mx, tall] = [(a.x + b.x) / 2, hoop === true ? 0.082 : hoop]
  const ring = []
  for (let i = 0; i <= 48; i++) {
    const q = (i / 48) * tau
    // Straighter along the gathers than over the top.
    const up = Math.sin(q)
    ring.push(V(mx + rx * Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** 0.86, top + (up > 0 ? tall * up : 0.022 * up) + 0.004, z + (up > 0 ? 0.012 - 0.055 * up : 0.012 + 0.04 * up))) // prettier-ignore
  }
  tube(ring, 0.0088, 'lath', { sides: 9, tint: 1.18 })
}

const checked = [0.336, 0.336],
  flowered = [0.32, 0.4]
// Left window. Crops: (250, 500) at 1.5, and (610, 1020) at 4.
{
  const q = (list) => list.map(([y, ...x]) => [500 + y / 1.5, ...x.map((v) => 250 + v / 1.5)])
  skirt({
    z: -0.5,
    deep: 0.15,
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
    deep: 0.18,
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
// Straight chemises, cut flat, on a stand of flat laths. top: neck and
// shoulders from sleeve to sleeve. side: the two seams from the arm to the hem.
function gown({ z, region, map, top, under, side, hem, back = 0.06, tint = 1, seed = 0, trim }) {
  const [xl, xr] = [top[0][0], top.at(-1)[0]]
  const [al, ar] = [side[0][1], side[0][2]] // seams at the arm
  const ya = side[0][0]
  const line = (list) => (x) => rows(list)(x)
  const above = line(top),
    below = line(under)
  const [sl, sr] = [rows(side, 1), rows(side, 2)]
  const puff = (x, y) => {
    const u = clamp((x - mix(al, xl, clamp((ya + 10 - y) / 30))) / (mix(ar, xr, clamp((ya + 10 - y) / 30)) - mix(al, xl, clamp((ya + 10 - y) / 30)))) // prettier-ignore
    const d = (y - ya) / (hem - ya)
    const drop = clamp((y - ya + 40) / 120)
    // Long shallow creases from the shoulders and across the waist.
    const crease =
      0.013 * Math.sin(u * 11 + seed + 2.2 * d) * drop +
      0.007 * Math.sin(u * 27 + seed * 2 + 3 * d) * drop +
      0.006 * Math.sin(y * 0.09 + 7 * u + seed + 2 * Math.sin(5 * u)) * (1 - d * 0.5)
    return Math.sin(Math.PI * clamp(u)) ** 0.55 * back + crease
  }
  for (const s of [1, -1]) {
    const lift = (x, y) => {
      const p = place(x, y, z)
      const out = puff(x, y)
      const slope = (puff(x + 3, y) - out) * 60 + (puff(x, y + 3) - out) * 60
      return [p.x, p.y, z + s * out * (s > 0 ? 1 : 0.7), clamp(1 - 0.9 * slope, 0.62, 1.1)]
    }
    const uv = (p) => map(...p)
    const o = { tint: s > 0 ? tint : tint * 0.8, fill: 0.1 }
    // From the shoulders to the level of the arm, then the body.
    const upper = (u, v) => {
      const x = mix(xl, xr, u)
      const t = above(x) - (s < 0 ? trim.rise(x) : 0)
      return [x, mix(t, below(x), v)]
    }
    const lower = (u, v) => {
      const y = mix(ya, hem, v)
      return [mix(sl(y), sr(y), u), y + (v === 1 ? 0.8 * Math.sin(u * 9 + seed) : 0)]
    }
    for (const [f, ny] of [[upper, 14], [lower, 34]]) sheet(region, s > 0 ? 44 : 22, s > 0 ? ny : ny / 2, (u, v) => lift(...f(s > 0 ? u : 1 - u, v)), (u, v) => uv(f(s > 0 ? u : 1 - u, v)), o) // prettier-ignore
    if (s > 0) {
      // A bias edge round the neck.
      const neck = []
      for (let i = 0; i <= 24; i++) {
        const x = mix(trim.neck[0], trim.neck[1], i / 24)
        neck.push(V(...lift(x, above(x) - 0.3)))
      }
      tube(neck, 0.0028, trim.region, { finish: 'cloth', sides: 6, tint: trim.tint })
    }
  }
  return puff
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
    under: q([
      [12, 214],
      [48, 384],
      [118, 410],
      [450, 412],
      [736, 414],
      [850, 424],
      [880, 250],
      [892, 224],
    ]),
    side: [[410, 118, 736], [660, 128, 726], [900, 152, 712], [1100, 164, 704], [1400, 144, 710], [1725, 122, 716]].map(([y, a, b]) => [900 + y / 4, 420 + a / 4, 420 + b / 4]), // prettier-ignore
    hem: 900 + 1726 / 4,
    trim: { region: 'black', tint: 0.8, neck: [420 + 293 / 4, 420 + 651 / 4], rise: (x) => (x > 420 + 296 / 4 && x < 420 + 648 / 4 ? (900 + 128 / 4 < 0 ? 0 : 7 * Math.sin((Math.PI * (x - 494)) / 88)) : 0) }, // prettier-ignore
  })
  const at = (a, b, f = 0.004) => {
    const [x, y] = [420 + a / 4, 900 + b / 4]
    const p = place(x, y, z)
    return V(p.x, p.y, z + puff(x, y) + f)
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
    under: q([
      [204, 140],
      [218, 330],
      [540, 334],
      [874, 334],
      [892, 140],
    ]),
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
    back: 0.04,
    top: q([[4, 330], [70, 262], [130, 234], [210, 224], [260, 270], [330, 300], [400, 300], [470, 270], [520, 224], [600, 236], [660, 262], [726, 330]]), // prettier-ignore
    under: q([
      [4, 350],
      [46, 492],
      [70, 498],
      [365, 500],
      [660, 498],
      [686, 492],
      [726, 350],
    ]),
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
    coarse: true,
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
  coarse: true,
  deep: 0.13,
  region: 'dapple',
  repeat: [0.3, 0.3],
  phase: [0, 0],
  tint: 1.1,
  seed: 17,
  hoop: false,
  gathers: 9,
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
  coarse: true,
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
    tint: 0.36,
    fill: 0.1,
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
bake(new URL('../../src/dumas.bin', import.meta.url), {
  finishes: ['cloth', 'goods', 'gloss'],
  low: V(-1.85, 0.2, -5.6),
  dims: [170, 160, 262],
  below: (q) => q.y < (q.z > -1.79 ? display : shop) - 0.004,
})
