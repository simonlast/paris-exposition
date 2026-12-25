// À la Reine d'Angleterre and Florina, plots 7 and 9. Bakes src/places/bridge/shops/reine.bin from
// Maciet 309-19-15, a link only. Metres from the middle of the pair, as in
// src/places/bridge/shops/reinePlan.ts. Letters, ironwork and star flowers follow outlines traced
// from the plate through the fitted camera (reine_trace.json).
import { readFileSync } from 'node:fs'
import { Matrix4, ShapeUtils, Vector2 } from 'three'
import { V } from './cloth.mjs'
import { coatBody, coatSleeve, standing, wool } from './coat.mjs'
import { stuffs } from './drape.mjs'
import { blend, capsule, egg, mesh } from './figure.mjs'
import { mannequins } from './mannequin.mjs'
import { on, pose, stock } from './parts.mjs'
import { cobbler, curve } from './shoes.mjs'
import { pair } from '../../src/places/bridge/shops/reinePlan.ts'

const kit = stock(new URL('./reine.json', import.meta.url))
const { parts, part, grid, box, tube, lathe, emit, bake } = kit
const trace = JSON.parse(readFileSync(new URL('./reine_trace.json', import.meta.url)))
const { floor, entry, back } = pair
const tau = 2 * Math.PI
const { solid, head, legs, hand, lay, shells, outward } = mannequins(kit, { floor: entry + 0.002 })
const { pump } = cobbler(kit)
const mix = (a, b, t) => a + (b - a) * t
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const ease = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))

// Everything drawn while `shop` is set stands in the frame of that shop.
let origin = 0
const at = (x, y, z, ...r) => pose(origin + x, y, z, ...r)
const P = (x, y, z) => V(origin + x, y, z)
const bar = (x0, x1, y0, y1, z0, z1, region = 'plain', finish = 'wood', tint = 1, bevel = 0.003) =>
  box(
    at((x0 + x1) / 2, y0, (z0 + z1) / 2),
    x1 - x0,
    y1 - y0,
    z1 - z0,
    region,
    region,
    bevel,
    finish,
    tint,
  )
// A flat sheet, with a row of points wherever its print turns back.
function sheet(m, w, h, region, size, { finish = 'goods', tint = 1, fill = 0 } = {}) {
  const o = part(finish, region, { frame: m, tint, fill })
  const cuts = (l) => [...Array.from({ length: Math.ceil(l / size) }, (_, i) => i * size), l]
  const [xs, ys] = [cuts(w), cuts(h)]
  const ids = ys.map((y) => xs.map((x) => o.v(x, h - y, 0, x / size, y / size)))
  for (let j = 1; j < ys.length; j++)
    for (let i = 1; i < xs.length; i++) o.f(ids[j - 1][i - 1], ids[j][i - 1], ids[j][i], ids[j - 1][i])
  o.done()
}
// A strip cut from sheet metal or wood, with crisp mitred corners. Points are
// [x, y], the strip stands between z0 and z1. `peak` raises a ridge along it.
function ribbon(
  points,
  w,
  z0,
  z1,
  region,
  { finish = 'gloss', tint = 1, bevel = 0.002, frame = at(0, 0, 0), peak = 0 } = {},
) {
  // prettier-ignore
  const n = points.length,
    closed = Math.hypot(points[0][0] - points[n - 1][0], points[0][1] - points[n - 1][1]) < 1e-4
  const width = typeof w === 'function' ? w : () => w
  const dir = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  }
  const side = points.map((p, i) => {
    const before = i ? dir(points[i - 1], p) : closed ? dir(points[n - 2], p) : dir(p, points[1])
    const after = i < n - 1 ? dir(p, points[i + 1]) : closed ? dir(p, points[1]) : before
    const m = [-(before[1] + after[1]), before[0] + after[0]]
    const l = Math.hypot(...m) || 1
    const reach = 1 / Math.max(0.35, (-m[0] * after[1] + m[1] * after[0]) / l)
    return [(m[0] / l) * reach, (m[1] / l) * reach]
  })
  const h = (i) => width(i / (n - 1)) / 2
  const row = (k, z, inner = 0) =>
    points.map((p, i) => {
      const s = k * Math.max(0, h(i) - inner)
      return [p[0] + side[i][0] * s, p[1] + side[i][1] * s, z]
    })
  const strips = peak
    ? [[row(1, z0), row(1, z1)], [row(1, z1), row(0, z1 + peak)], [row(0, z1 + peak), row(-1, z1)], [row(-1, z1), row(-1, z0)]] // prettier-ignore
    : [[row(1, z0), row(1, z1 - bevel)], [row(1, z1 - bevel), row(1, z1, bevel)], [row(1, z1, bevel), row(-1, z1, bevel)], [row(-1, z1, bevel), row(-1, z1 - bevel)], [row(-1, z1 - bevel), row(-1, z0)]] // prettier-ignore
  for (const [a, b] of strips) {
    const o = part(finish, region, { frame, tint })
    // Each length keeps its own corners, so that a mitre stays sharp.
    for (let i = 1; i < n; i++) {
      const turn = i > 1 && dir(points[i - 2], points[i - 1])
      const now = dir(points[i - 1], points[i])
      const e = turn && turn[0] * now[0] + turn[1] * now[1] < 0.8 ? 1e-4 : 0
      const q = [a[i - 1], b[i - 1], b[i], a[i]].map((p, k) =>
        o.v(p[0] + (k < 2 ? e * now[0] : 0), p[1] + (k < 2 ? e * now[1] : 0), p[2], p[0] * 5, p[1] * 5),
      )
      o.f(...q)
    }
    o.done()
  }
  if (closed) return
  for (const [i, flip] of [
    [0, 1],
    [n - 1, 0],
  ]) {
    // prettier-ignore
    const o = part(finish, region, { frame, tint })
    const ids = strips.map(([a]) => a[i]).concat([strips.at(-1)[1][i]]).map((p) => o.v(...p, p[0] * 5, p[2] * 5)) // prettier-ignore
    o.f(...(flip ? ids.reverse() : ids))
    o.done()
  }
}
const spline = (points, n) => {
  const out = []
  for (let i = 0; i < points.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const p = (k) => points[clamp(k, 0, points.length - 1)],
        t = j / n
      out.push(points[0].map((_, d) => {
        const [a, b, c, e] = [p(i - 1)[d], p(i)[d], p(i + 1)[d], p(i + 2)[d]]
        return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3) // prettier-ignore
      })) // prettier-ignore
    }
  out.push(points.at(-1))
  return out
}
// A sign cut from one board, from the joined outlines of its strokes. The front
// is flat and the sides keep their sharp corners. `at2` places each point.
const cuts = JSON.parse(readFileSync(new URL('./reine_letters.json', import.meta.url)))
function cutout(shapes, z0, z1, region, { finish = 'goods', tint = 1, at2 = (p) => p } = {}) {
  for (const shape of shapes) {
    const [outer, ...holes] = shape.map((ring, k) => {
      const q = ring.map((p) => new Vector2(...at2(p)))
      return ShapeUtils.isClockWise(q) === k > 0 ? q : q.reverse()
    })
    const all = [outer, ...holes].flat(),
      frame = at(0, 0, 0)
    const face = part(finish, region, { frame, tint })
    const ids = all.map((p) => face.v(p.x, p.y, z1, p.x * 5, p.y * 5))
    for (const t of ShapeUtils.triangulateShape(outer, holes)) face.f(...t.map((i) => ids[i]))
    face.done()
    const edge = part(finish, region, { frame, tint })
    for (const ring of [outer, ...holes])
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length]
        edge.f(...[[a, z0], [b, z0], [b, z1], [a, z1]].map(([p, z]) => edge.v(p.x, p.y, z, p.x * 5 + z * 5, p.y * 5))) // prettier-ignore
      })
    edge.done()
  }
}
// Wrought rod along [x, y] points, in the plane z.
const rod = (points, z, r, region = 'silver', sides = 7) => tube(points.map(([x, y]) => P(x, y, z)), r, region, { finish: 'gloss', sides, tint: region === 'silver' ? 0.72 : 1.75 }) // prettier-ignore
// A scroll that starts at angle a and winds in.
const scroll = (x, y, r, a, turns, sign = 1, eye = 0.16) =>
  Array.from({ length: Math.round(18 * turns) + 1 }, (_, i, l = Math.round(18 * turns)) => {
    const t = i / l,
      q = a + sign * tau * turns * t,
      s = r * mix(1, eye, t ** 0.85)
    return [x + s * Math.cos(q), y + s * Math.sin(q)]
  })

// ---- Shared front: awning gear -------------------------------------------------
const joint = (x, y, z, r = 0.017) =>
  lathe(at(x, y - r, z), [[0, 0], [r * 0.8, 0.1 * r], [r, r * 0.6], [r, r * 1.4], [r * 0.8, r * 1.9], [0, r * 2]], 'brass', 12, 'gloss') // prettier-ignore

// ==== À la Reine d'Angleterre =====================================================
origin = pair.shops[0]
{
  const { glass, left, door, sill, step } = pair.reine
  // Leopard skin lines the wall round the window.
  const w = 1.55,
    top = 3.496
  const skin = (x0, x1, y0, y1) => sheet(at(x0, y0, -0.055), x1 - x0, y1 - y0, 'leopard', 0.984, { finish: 'cloth', tint: 0.9 }) // prettier-ignore
  skin(-1.835, 1.835, top, 3.85)
  skin(-1.835, -w, 0.57, top)
  skin(w, 1.835, 0.57, top)
  // Three half round flutes at each side step down towards the window. Each
  // carries a white tube, like a candle.
  for (const s of [-1, 1]) {
    bar(s * 1.802 - 0.033, s * 1.802 + 0.033, 0.577, 3.84, -0.06, -0.02, 'plain')
    bar(s * 1.692 - 0.143, s * 1.692 + 0.143, 0.25, 0.577, -0.1, 0.026, 'plain', 'wood', 1, 0.006)
    bar(s * 1.692 - 0.148, s * 1.692 + 0.148, 0.562, 0.582, -0.1, 0.033, 'plain', 'wood', 1.15, 0.005)
    for (const [x, d, y] of [
      [1.736, -0.019, 2.446],
      [1.671, -0.047, 1.913],
      [1.606, -0.052, 1.4],
    ]) {
      // prettier-ignore
      const o = part('wood', 'plain', { frame: at(s * x, 0, d - 0.024), tint: 1.1 })
      grid(o, 12, 1, (u, v) => [-0.0305 * Math.cos(Math.PI * u), mix(y, 0.577, v), 0.034 * Math.sin(Math.PI * u) ** 0.8], (u, v) => [u, v * 4]) // prettier-ignore
      o.done()
      const f = at(s * x, y - 0.012, d - 0.012)
      lathe(f, [[0.0305, 0], [0.0315, 0.004], [0.0315, 0.012], [0.026, 0.016]], 'brass', 20, 'gloss') // prettier-ignore
      const c = part('gloss', 'white', { frame: f, tint: 1.15, fill: 0.5 })
      grid(c, 20, 3, (u, v) => {
        const [r, h] = [[0, 0.197], [0.021, 0.197], [0.025, 0.193], [0.025, 0.014]][Math.round(v * 3)]
        return [r * Math.sin(tau * u), h, r * Math.cos(tau * u)]
      }) // prettier-ignore
      c.done()
    }
  }
  // Window joinery: dark stained, with a bead on every edge that meets glass.
  const zf = -0.03,
    zb = -0.12
  bar(-w, left[0], 0.36, top, zb, zf)
  bar(door[1], w, 0.36, top, zb, zf)
  bar(-w, w, 3.44, top, zb, zf)
  bar(left[1], door[0], 0.36, 3.44, zb, zf + 0.004)
  for (const [a, b, s] of [
    [left[0], left[1], sill],
    [door[0], door[1], step],
  ]) {
    // prettier-ignore
    bar(a, b, pair.transom[0], pair.transom[1], zb, zf)
    bar(a, b, 0.36, 0.405, zb, zf)
    bar(a, b, s - 0.034, s, zb, zf)
    bar(a, b, 0.4, s - 0.03, zb, -0.066, 'plain', 'wood', 0.85)
    for (const [y0, y1] of [[s, pair.transom[0]], [pair.transom[1], 3.44], [0.405, s - 0.034]]) // prettier-ignore
      ribbon([[a, y0], [b, y0], [b, y1], [a, y1], [a, y0]], 0.012, -0.075, -0.026, 'plain', { finish: 'wood', tint: 1.3, bevel: 0.004 }) // prettier-ignore
  }
  bar(-w - 0.018, -w, 0.577, top + 0.018, -0.1, -0.05, 'plain', 'wood', 1.25)
  bar(w, w + 0.018, 0.577, top + 0.018, -0.1, -0.05, 'plain', 'wood', 1.25)
  bar(-w, w, top, top + 0.018, -0.1, -0.022, 'plain', 'wood', 1.25)

  // The grille of the fanlight. Its light letters hang on dark rods.
  const rounded = (x0, x1, y0, y1, r) => {
    const q = []
    for (const [x, y, a] of [
      [x1 - r, y1 - r, 0],
      [x0 + r, y1 - r, 1],
      [x0 + r, y0 + r, 2],
      [x1 - r, y0 + r, 3],
    ])
      // prettier-ignore
      for (let i = 0; i <= 5; i++) {
        const b = (Math.PI / 2) * (a + i / 5)
        q.push([x + r * Math.cos(b), y + r * Math.sin(b)])
      }
    return [...q, q[0]]
  }
  const grille = (z, tone = 1) => {
    rod(rounded(-1.4165, 0.5535, 2.701, 3.3955, 0.045), z, 0.0095)
    for (const [a, b] of trace.lines) {
      const upright = Math.abs(a[0] - b[0]) < Math.abs(a[1] - b[1])
      const m = (a[0] + b[0]) / 2,
        n = (a[1] + b[1]) / 2
      rod(upright ? [[m, a[1]], [m, b[1]]] : [[a[0], n], [b[0], n]], z - 0.003, 0.0072, 'silver', 6) // prettier-ignore
    }
    for (const [x, y, r, s] of [[-1.3914, 3.366, 0.018, 1], [-1.386, 2.733, 0.018, -1], [0.507, 3.352, 0.04, 2], [0.507, 2.746, 0.038, -2]]) // prettier-ignore
      rod(scroll(x, y, r, Math.abs(s) > 1 ? 0 : Math.PI, 1.9, (s < 0 ? 1 : -1) * (Math.abs(s) > 1 ? -1 : 1)), z, 0.0075) // prettier-ignore
    for (const [i, y] of [3.182, 3.053, 2.925].entries()) rod(scroll(0.62, y, 0.058, i % 2 ? Math.PI / 2 : -Math.PI / 2, 2.3, i % 2 ? 1 : -1), z, 0.0085) // prettier-ignore
    rod([[0.62, 3.245], [0.62, 3.44]], z, 0.0052) // prettier-ignore
    rod([[0.62, 2.865], [0.62, 2.656]], z, 0.0052) // prettier-ignore
    cutout(cuts.letters, z - 0.004, z + 0.007, 'silver', { tint: 1.12 * tone })
  }
  grille(-0.045)
  // The painted panel over the door, in a rounded iron frame.
  {
    const [x0, x1, y0, y1] = [0.765, 1.481, 2.7, 3.403]
    const loop = rounded(x0, x1, y0, y1, 0.055).slice(0, -1).map(([x, y]) => new Vector2(x, y)) // prettier-ignore
    for (const [z, region] of [
      [-0.044, 'panel'],
      [-0.056, 'plain'],
    ]) {
      // prettier-ignore
      const o = part('goods', region, { frame: at(0, 0, z), fill: 0.1, tint: region === 'panel' ? 0.8 : 1.08 })
      const ids = loop.map((p) => o.v(p.x, p.y, 0, 0.012 + (0.976 * (p.x - x0)) / (x1 - x0), 0.012 + (0.976 * (y1 - p.y)) / (y1 - y0))) // prettier-ignore
      for (const t of ShapeUtils.triangulateShape(loop, []))
        o.f(...(region === 'panel' ? t : [...t].reverse()).map((i) => ids[i]))
      o.done()
    }
    rod(rounded(x0, x1, y0, y1, 0.055), -0.046, 0.0095)
    for (const [a, b] of [
      [
        [0.9, 3.403],
        [0.9, 3.44],
      ],
      [
        [1.32, 3.403],
        [1.32, 3.44],
      ],
      [
        [0.9, 2.656],
        [0.9, 2.7],
      ],
      [
        [1.32, 2.656],
        [1.32, 2.7],
      ],
      [
        [0.735, 3.25],
        [0.765, 3.25],
      ],
      [
        [0.735, 2.85],
        [0.765, 2.85],
      ],
      [
        [1.48, 3.25],
        [1.505, 3.25],
      ],
      [
        [1.48, 2.85],
        [1.505, 2.85],
      ],
    ])
      // prettier-ignore
      rod([a, b], -0.05, 0.0065)
  }
  // Three scrolls in a row hang between two short rods at the head of the door, over the bar
  // that joins the guard rods.
  for (const x of [0.973, 1.108, 1.243]) rod(scroll(x, 2.556, 0.053, -Math.PI / 2, 2.2, 1), -0.045, 0.0072) // prettier-ignore
  for (const x of [0.9, 1.313]) rod([[x, 2.611], [x, 2.47]], -0.045, 0.0062) // prettier-ignore
  for (const [a, b] of [[0.9, 0.92], [1.026, 1.055], [1.161, 1.19], [1.296, 1.313]]) rod([[a, 2.556], [b, 2.556]], -0.045, 0.0062) // prettier-ignore
  rod([[0.8, 2.489], [1.452, 2.489]], -0.045, 0.0068) // prettier-ignore
  // Guard rods on the door, rolled up at head and foot, and its lever.
  for (const s of [-1, 1]) {
    const x = s < 0 ? 0.766 : 1.486,
      r = 0.034
    const foot = (y, up) => scroll(x - s * r, y, r, s < 0 ? Math.PI : 0, 1.6, s * up * -1)
    rod([...foot(2.455, 1).reverse(), ...foot(0.7, -1)], -0.045, 0.0072)
    for (const y of [2.2, 1.6, 0.95])
      rod(
        [
          [x, y],
          [x + s * 0.02, y],
        ],
        -0.05,
        0.006,
      )
  }
  lathe(at(0.802, 1.6, -0.034, Math.PI / 2), [[0.02, 0], [0.02, 0.006], [0.012, 0.011], [0, 0.011]], 'silver', 18, 'gloss') // prettier-ignore
  tube([P(0.802, 1.6, -0.03), P(0.802, 1.6, 0.026)], 0.009, 'silver', { finish: 'gloss', sides: 10 })
  tube([P(0.815, 1.601, 0.026), P(0.76, 1.602, 0.031), P(0.7, 1.597, 0.027), P(0.668, 1.592, 0.018)], (t) => 0.0098 - 0.002 * t, 'silver', { finish: 'gloss', sides: 10 }) // prettier-ignore

  // Blind roller on its jointed arms.
  tube([P(-2.0, 3.752, 0.1), P(1.85, 3.752, 0.1)], 0.024, 'iron', {
    finish: 'gloss',
    sides: 14,
    tint: 1.6,
  })
  for (const x of [-1.93, -1.72, 1.48, 1.8]) lathe(at(x, 3.752, 0.1, 0, 0, Math.PI / 2), [[0.024, -0.018], [0.031, -0.016], [0.031, 0.016], [0.024, 0.018]], 'brass', 14, 'gloss', 0.8) // prettier-ignore
  for (const [x, x1, s] of [
    [-1.709, -1.425, -1],
    [1.48, 1.565, 1],
  ]) {
    // prettier-ignore
    tube([P(x, 3.73, 0.105), P(mix(x, x1, 0.5), 2.85, 0.102), P(x1, 1.95, 0.07)], 0.0115, 'iron', { finish: 'gloss', sides: 9, tint: 2.4 }) // prettier-ignore
    tube([P(x1 + 0.02, 2.62, 0.05), P(x1 + 0.035, 2.2, 0.055), P(x1 + 0.03, 1.86, 0.05)], 0.009, 'iron', { finish: 'gloss', sides: 8, tint: 2.4 }) // prettier-ignore
    tube([P(x1 + 0.02 - 0.1 * s * -1, 2.95, 0.03), P(x1 + 0.025, 2.62, 0.05)], 0.008, 'iron', { finish: 'gloss', sides: 7, tint: 1.6 }) // prettier-ignore
    for (const [a, b] of [[x1, 1.95], [x1 + 0.03, 1.87], [x1 + 0.022, 2.62], [mix(x, x1, 0.62), 2.61]]) joint(a, b, 0.062) // prettier-ignore
    bar(x1 - 0.03, x1 + 0.055, 1.905, 1.925, -0.06, 0.075, 'brass', 'gloss', 0.8)
  }
}
// ---- Inside: raised floor, entrance, walls and the river front ---------------------
{
  const { river } = pair
  const [l, r] = [-1.7, 1.7]
  // The step runs aslant from the post, as the plate shows through the door.
  const edge = [[0.34, -0.13], [0.42, -0.4], [0.64, -0.95], [0.98, -1.4], [1.7, -1.75]] // prettier-ignore
  const line = spline(edge, 5)
  const outline = [[l, -0.13], ...line, [r, river.z], [l, river.z]].map(([x, z]) => new Vector2(x, -z))
  const top = part('goods', 'carpet', { frame: at(0, 0, 0) })
  // Cut the outline along the repeats of the pile.
  const cell = 0.5
  for (let i = -4; i < 4; i++)
    for (let j = 0; j < 11; j++) {
      const q = clip([[i * cell, j * cell], [(i + 1) * cell, j * cell], [(i + 1) * cell, (j + 1) * cell], [i * cell, (j + 1) * cell]], outline.map((p) => [p.x, p.y])) // prettier-ignore
      if (q.length < 3) continue
      const loop = q.map((p) => new Vector2(...p))
      const ids = q.map((p) => top.v(p[0], floor, -p[1], p[0] / cell + 4, p[1] / cell))
      for (const t of ShapeUtils.triangulateShape(loop, [])) top.f(...(ShapeUtils.area(t.map((k) => loop[k])) > 0 ? t : [...t].reverse()).map((k) => ids[k])) // prettier-ignore
    }
  top.done()
  const riser = part('wood', 'wood', { frame: at(0, 0, 0) })
  grid(riser, line.length - 1, 1, (u, v) => {
    const [x, z] = line[Math.round(u * (line.length - 1))]
    return [x, mix(floor - 0.012, entry - 0.01, v), z]
  }, (u, v) => [u * 3, v * 0.2]) // prettier-ignore
  riser.done()
  tube(
    line.map(([x, z]) => P(x, floor - 0.008, z)),
    0.012,
    'brass',
    { finish: 'gloss', sides: 8, tint: 0.8 },
  )
  sheet(at(0.2, entry, -0.13, -Math.PI / 2), 1.5, 1.8, 'carpet', 0.5, { tint: 0.95 })
  // Panelled sides in dark wood, with a pilaster at each bay.
  for (const s of [-1, 1]) {
    const wall = pose(origin + s * 1.7, entry, s < 0 ? -0.1 : river.z, 0, -s * (Math.PI / 2))
    sheet(wall, -river.z - 0.1, 3.2, 'wood', 0.62, { finish: 'wood', tint: 0.8 })
    for (const z of s < 0 ? [-0.795, -1.75, -3.4] : [-0.95, -1.75, -3.4]) {
      const f = pose(origin + s * 1.672, floor, z, 0, -s * (Math.PI / 2))
      box(f, 0.17, 2.32, 0.05, 'plain', 'plain', 0.006, 'wood', 1.2)
      box(on(f, 0, 2.32, 0.012), 0.23, 0.07, 0.085, 'plain', 'plain', 0.01, 'wood', 1.35)
      for (const x of [-0.045, 0, 0.045]) box(on(f, x, 0.12, 0.026), 0.022, 2.06, 0.012, 'plain', 'plain', 0.004, 'wood', 1.15) // prettier-ignore
    }
    for (const y of [0.1, 2.44]) box(pose(origin + s * 1.68, floor + y, river.z / 2, 0, -s * (Math.PI / 2)), -river.z - 0.2, 0.05, 0.03, 'plain', 'plain', 0.006, 'wood', 1.3) // prettier-ignore
  }
  // Figured cloth fills the bay behind the first figure, between two pilasters. The print
  // is 1.3 m high, from 0.49 to 1.79 m, and goes on above without a figure.
  for (const [y, h, low] of [
    [floor + 0.06, 1.18, 0.12],
    [1.79, 1.12, null],
  ]) {
    const o = part('cloth', 'panelcloth', { frame: pose(origin - 1.688, y, -0.9, 0, Math.PI / 2), tint: 1.1 }) // prettier-ignore
    grid(o, 2, 6, (u, v) => [0.76 * u, h * (1 - v), 0], (u, v) => [0.01 + 0.98 * u, low === null ? 0.86 + 0.12 * (1 - v) : (low + h * (1 - v)) / 1.3]) // prettier-ignore
    o.done()
  }
  // A plain dark screen shuts off the left half behind the figures.
  {
    const z = -2.2
    const o = part('cloth', 'night', { frame: at(0, 0, z), tint: 1.1 })
    grid(o, 90, 5, (u, v) => {
      const x = mix(-1.68, -0.56, u)
      return [x, mix(2.98, floor + 0.02, v), (0.02 + 0.014 * v) * Math.sin(x * 34 + 1.4 * Math.sin(x * 9)) + 0.006 * Math.sin(x * 71 + 3 * v)] // prettier-ignore
    }, (u, v) => [u * 2, v * 5]) // prettier-ignore
    o.done()
    bar(-1.7, -0.5, 2.96, 3.03, z - 0.05, z + 0.05, 'plain')
    bar(-0.56, -0.5, floor, 3.0, z - 0.05, z + 0.05, 'plain')
    bar(-1.7, -0.5, floor, 2.98, z - 0.055, z - 0.04, 'plain', 'wood', 0.7)
  }
  sheet(at(-2.03, 3.56, -back, Math.PI / 2), 3.75, back - 0.06, 'ceiling', 0.7, { tint: 0.75 })
  // River front from within: the window and the sign of the avenue front once more, turned
  // round to the river. The sign's own letters give the distance.
  const z = river.z,
    rail = pair.transom.map((y) => y + river.lift)
  const [a, b] = river.left,
    [c, d] = river.door
  for (const [x0, x1] of [[-1.7, a], [b, c], [d, 1.7]]) bar(x0, x1, entry - 0.05, 3.56, z - 0.06, z + 0.03) // prettier-ignore
  bar(-1.7, 1.7, ...rail, z - 0.06, z + 0.03)
  bar(-1.7, 1.7, 3.5, 3.56, z - 0.06, z + 0.03)
  bar(-1.7, 1.7, entry - 0.05, river.sill, z - 0.06, z + 0.03)
  const turned = (list) => list.map((p) => [a + pair.reine.left[1] - p[0], p[1] + river.lift])
  for (const l of trace.lines) if (l[1][0] < 0.56) rod(turned(l), z + 0.012, 0.0052, 'iron', 6)
  rod(turned([[-1.4165, 2.701], [0.5535, 2.701], [0.5535, 3.3955], [-1.4165, 3.3955], [-1.4165, 2.701]]), z + 0.012, 0.0085) // prettier-ignore
  for (const { w, p } of trace.letters) ribbon(turned(p).reverse(), w, z + 0.006, z + 0.02, 'iron', { tint: 1.2 }) // prettier-ignore
  // The porch before it, plain. Inferred.
  bar(-2.03, 1.7, 0.25, entry - 0.02, -back, z - 0.06, 'cream', 'goods', 0.7)
  bar(-2.03, -1.7, entry - 0.02, 3.56, z - 0.06, z + 0.03, 'cream', 'goods', 0.8)
  sheet(at(-2.03, entry - 0.02, z - 0.06, 0, Math.PI / 2), back + z - 0.06, 3.2, 'cream', 0.62, { tint: 0.8 }) // prettier-ignore
  sheet(at(1.7, entry - 0.02, -back, 0, -Math.PI / 2), back + z - 0.06, 3.2, 'cream', 0.62, { tint: 0.8 }) // prettier-ignore
}
// Sutherland and Hodgman, for a square cell against the outline of the floor.
function clip(cell, outline) {
  let q = outline.map((p) => [...p])
  for (let i = 0; i < 4; i++) {
    const [a, b] = [cell[i], cell[(i + 1) % 4]]
    const side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
    const next = []
    for (let j = 0; j < q.length; j++) {
      const [p, r] = [q[j], q[(j + 1) % q.length]],
        [s, t] = [side(p), side(r)]
      if (s >= 0) next.push(p)
      if (s >= 0 !== t >= 0) next.push([mix(p[0], r[0], s / (s - t)), mix(p[1], r[1], s / (s - t))])
    }
    q = next
  }
  return q.filter((p, i) => Math.hypot(p[0] - q[(i + 1) % q.length][0], p[1] - q[(i + 1) % q.length][1]) > 1e-5) // prettier-ignore
}

// ---- Furs ------------------------------------------------------------------------
const round = (r, a, h, k = 0.68) => V(r * Math.sin(a), h, k * r * Math.cos(a))
const shoeTop = curve([[-0.112, 0.112], [-0.085, 0.104], [-0.045, 0.08], [-0.01, 0.06], [0.02, 0.05], [0.042, 0.055], [0.052, 0.09]]) // prettier-ignore
const shod = (region) => (f) =>
  pump(f.clone().multiply(new Matrix4().makeTranslation(0, 0, 0.061)).multiply(new Matrix4().makeScale(0.96, 0.96, 0.94)), { h: 0.056, top: shoeTop, region, lining: 'kid', tint: 1.1, finish: 'gloss', straps: [{ z: 0.004, rise: 0.021, half: 0.004, button: 'silver' }] }) // prettier-ignore
// A tall figure from the wax makers, a little over life size.
const stand = (x, y, z, yaw, s = 1.05) => at(x, y, z, 0, yaw).multiply(new Matrix4().makeScale(s, s, s))
// Coats and sleeves are cut flat and fall over the figure (coat.mjs).
const worn = (sim, f) => {
  sim.p.forEach((p) => p.applyMatrix4(f))
  return sim
}
const girth = (chest, hem) => (v) => mix(0.4, chest, Math.min(1, v * 4.5) ** 0.8) + (hem - chest) * v
const coat = (f, o) => worn(coatBody(o), f)
const sleeve = (f, arm, o) => worn(coatSleeve({ arm: arm.map((q) => V(...q)), ...o }), f)
// A standing collar of fur. Its first row meets its last.
const upright = (f, o) => worn({ ...lay([], 60, 18), ...standing(o) }, f)
const ring = (sim, j) => Array.from({ length: sim.nx + 1 }, (_, i) => sim.p[sim.id(i % sim.nx, j)].clone()) // prettier-ignore
// Rings along a path of [x, y, z, radius] in the frame of a figure.
function hose(f, path, { sides = 24, n = 4, sag = 0, seed = 0, flat = 1 } = {}) {
  const line = spline(path, n),
    pts = line.map(([x, y, z]) => V(x, y, z)),
    out = []
  let u = V(0, 0, 1)
  pts.forEach((p, j) => {
    const t = pts[Math.min(pts.length - 1, j + 1)].clone().sub(pts[Math.max(0, j - 1)]).normalize() // prettier-ignore
    if (Math.abs(t.dot(u)) > 0.95) u = V(1, 0, 0)
    const b = t.clone().cross(u).normalize()
    u = b.clone().cross(t).normalize()
    for (let i = 0; i < sides; i++) {
      const a = (tau * i) / sides
      const r = line[j][3] * (1 + 0.035 * Math.sin(3 * a + 0.6 * j + seed) + 0.025 * Math.sin(7 * a - 0.5 * j + seed)) // prettier-ignore
      const q = p.clone().addScaledVector(u, r * Math.cos(a)).addScaledVector(b, r * flat * Math.sin(a)) // prettier-ignore
      if (sag) q.y -= sag * clamp((p.y - q.y) / line[j][3] + 0.2) * line[j][3]
      out.push(q.applyMatrix4(f))
    }
  })
  return lay(out, sides, pts.length - 1, true)
}
const pelt = (sim, kind, o) => shells(sim, kind, { n: 5, pile: 0.013, su: 6, sv: 4, droop: 0.5, root: 0.7, fill: 0.3, out: outward(sim.p, sim.nx, sim.ny), ...o }) // prettier-ignore

// Second figure: her back to the avenue, in a mink coat of let out skins, one
// hand raised out of a wide sleeve. Satin shows under the hem.
{
  const f = stand(0.2, floor, -0.44, Math.PI + 0.1)
  legs(f, [[-0.045, 0.02, 0.12], [0.037, -0.03, -0.1]], { top: 0.42, cell: 0.0085, slim: 0.86, region: 'kid', shod: shod('satin') }) // prettier-ignore
  const look = on(f, 0.01, 1.632, 0.075, 0.1, 0.5)
  head(look, { hair: 'dark', small: true, other: true })
  const body = coat(f, { hem: 0.385, girth: girth(1.08, 1.08), feet: [[-0.06, 0.02], [0.045, -0.03]] }) // prettier-ignore
  pelt(body, 'mink', { su: 9, sv: 4, pile: 0.007, droop: 0.15, tint: 1.15 })
  tube(ring(body, body.ny), 0.009, 'mink0', { finish: 'cloth', sides: 6 })
  // Under it a narrow satin skirt to the middle of the calf. One end of the
  // satin, folded double, hangs loose at her left.
  const skirt = [[-0.004, 0.43, 0.018, 0.085], [-0.004, 0.36, 0.014, 0.104], [-0.004, 0.29, 0.003, 0.114], [-0.004, 0.19, -0.004, 0.108]] // prettier-ignore
  const loose = [[0.128, 0.48, -0.03, 0.02], [0.134, 0.37, -0.036, 0.026], [0.139, 0.28, -0.036, 0.029], [0.136, 0.215, -0.034, 0.024], [0.13, 0.19, -0.032, 0.008]] // prettier-ignore
  // The minus turns the faces outward.
  for (const [path, seed, flat, sides] of [
    [skirt, 2, -0.78, 48],
    [loose, 5, -0.55, 20],
  ])
    emit(hose(f, path, { sides, seed, flat, n: 2 }), 'satin', (u, v) => [u * 2, v], { finish: 'silk', tint: 1.3 }) // prettier-ignore
  // Her left arm lifts the wide sleeve; the right one hangs in its folds.
  // Both are cut wide above the wrist and drawn in at the opening.
  const full = (t) => 0.42 + 0.34 * Math.sin(Math.PI * Math.min(1, t * 0.86)) ** 1.2
  const raised = sleeve(f, [[0.115, 1.365, -0.005], [0.2, 1.31, -0.01], [0.31, 1.13, -0.03], [0.4, 1.02, -0.09], [0.45, 1.1, -0.16], [0.452, 1.2, -0.18]], { width: (t) => full(t) + 0.12 * Math.sin(Math.PI * t), close: 0.052, seed: 2 }) // prettier-ignore
  const lower = sleeve(f, [[-0.115, 1.365, -0.005], [-0.19, 1.3, -0.015], [-0.255, 1.12, -0.01], [-0.275, 0.92, 0.03]], { width: full, seed: 3 }) // prettier-ignore
  for (const s of [raised, lower])
    pelt(s, 'mink', { su: 5, sv: 2, pile: 0.007, droop: 0.15, tint: 1.15 })
  // Satin lining, seen up the wide opening.
  for (const s of [lower]) {
    const deep = s.p.slice(-5 * s.nx),
      inner = { ...s, ny: 4, p: deep.map((p) => p.clone()) }
    for (let j = 0; j <= 4; j++) {
      const row = inner.p.slice(j * s.nx, (j + 1) * s.nx),
        c = row.reduce((q, p) => q.add(p), V(0, 0, 0)).multiplyScalar(1 / s.nx)
      row.forEach((p, i) => p.lerp(c, mix(0.6, 0.03, j / 4) + 0.02 * Math.sin(i * 1.3)))
    }
    emit(inner, 'night', (u, v) => [u * 4, v], { finish: 'cloth', tint: 1.3, fill: 0.05 })
  }
  hand(f, V(0.4515, 1.205, -0.181), V(0.442, 1.36, -0.205), { cell: 0.0045, spread: 1.25, stub: 0.04 })
  // The collar stands up to her hair behind.
  pelt(upright(f, { back: 1.6 }), 'mink', { out: 1, su: 5, sv: 1, pile: 0.013, tint: 1.1 })
}
// First figure: head bowed, in profile to the left. A dark coat with a faint
// pattern of leaves and a plain collar, fur down the front edge and round the hem.
{
  const f = stand(-0.72, floor, -0.44, -Math.PI / 2 + 0.45)
  legs(f, [[-0.045, 0.085, 0.05], [0.05, -0.045, 0.12]], { top: 0.42, cell: 0.0085, slim: 0.86, region: 'kid', shod: shod('shoe') }) // prettier-ignore
  const look = on(f, 0, 1.6, 0.1, 0.34, 0.1, 0.05)
  head(look, { hair: 'dark', hat: true })
  const body = coat(f, { hem: 0.385, girth: girth(1.08, 1.16), feet: [[-0.045, 0.085], [0.05, -0.045]], stuff: wool, seed: 4 }) // prettier-ignore
  emit(body, 'embroidery', (u, v) => [u * 4, v * 1.3], { tint: 1.05, fill: 0.15 })
  // Fur to the height of a hand round the hem.
  const band = { ...body, ny: 5, p: [] }
  for (let j = 0; j <= 5; j++) for (let i = 0; i < body.nx; i++) band.p.push(body.p[body.id(i, body.ny - 5 + j)].clone()) // prettier-ignore
  pelt(band, 'sable', { su: 10, sv: 1, pile: 0.01, droop: 0.15, tint: 1.75 })
  // The same fur, a hand wide, runs down the front edge from the collar to the hem.
  const edge = lay([], 6, body.ny - 5)
  for (let j = 0; j <= edge.ny; j++) for (let i = -3; i <= 3; i++) edge.p.push(body.p[body.id(body.nx / 2 + i, j)].clone()) // prettier-ignore
  const middle = edge.p[edge.id(3, 20)].clone().applyMatrix4(f.clone().invert())
  if (middle.z < 0.05) throw Error('The fur edge is not in front')
  pelt(edge, 'sable', {
    out: outward(body.p, body.nx, body.ny),
    su: 0.8,
    sv: 6,
    pile: 0.012,
    droop: 0.15,
    tint: 1.75,
  })
  const arms = [[[0.115, 1.365, -0.005], [0.19, 1.3, 0.005], [0.205, 1.15, 0.06], [0.17, 1.0, 0.13], [0.15, 0.93, 0.155]], [[-0.115, 1.365, -0.005], [-0.2, 1.3, -0.01], [-0.235, 1.12, 0], [-0.225, 0.97, 0.05], [-0.19, 0.9, 0.09]]] // prettier-ignore
  for (const [i, a] of arms.entries()) {
    const s = sleeve(f, a, { width: (t) => 0.42 + 0.12 * ease(t * 1.4), stuff: wool, seed: 5 + i })
    emit(s, 'embroidery', (u, v) => [u * 1.4, 0.02 + 0.55 * v], { tint: 1.05, fill: 0.15 })
    const cuff = { ...s, ny: 4, p: [] }
    for (let j = 0; j <= 4; j++) for (let k = 0; k < s.nx; k++) cuff.p.push(s.p[s.id(k, s.ny - 4 + j)].clone()) // prettier-ignore
    pelt(cuff, 'sable', { su: 5, sv: 1, pile: 0.012, droop: 0.2, tint: 1.75 })
    const w = a.at(-1),
      v = a.at(-2)
    const d = V(w[0] - v[0], w[1] - v[1], w[2] - v[2]).normalize()
    hand(f, V(w[0], w[1], w[2]).addScaledVector(d, i ? 0 : -0.09), V(w[0], w[1], w[2]).addScaledVector(d, i ? 0.12 : 0.03), { cell: 0.0055, stub: 0.05 }) // prettier-ignore
  }
  // A plain dark collar stands to her chin.
  emit(upright(f, { back: 1.545, front: 1.5, foot: 1.41 }), 'night', (u, v) => [u * 4, v], { finish: 'cloth', tint: 0.8 }) // prettier-ignore
  // A close cap, drawn over the head like combed hair, to the brow and the ear.
  const cap = []
  for (let j = 0; j <= 20; j++)
    for (let i = 0; i < 64; i++) {
      const a = (tau * i) / 64,
        v = j / 20,
        t = (Math.PI / 2) * (1 - v)
      const r = Math.cos(t) ** 0.55 * (1 + 0.006 * Math.sin(17 * v * Math.PI + 2 * Math.sin(a)) * Math.min(1, v * 3)) // prettier-ignore
      const down =
        0.016 * Math.max(0, Math.cos(a)) -
        0.078 * Math.max(0, -Math.cos(a)) ** 0.8 -
        0.062 * Math.abs(Math.sin(a))
      cap.push(V(0.078 * r * (1 - 0.07 * v ** 5) * Math.sin(a), 0.035 + 0.1 * Math.sin(t) + (down + 0.012) * v ** 1.5, -0.074 + 0.099 * r * (1 - 0.05 * v ** 5) * Math.cos(a)).applyMatrix4(look)) // prettier-ignore
    }
  emit(lay(cap, 64, 20, true), 'dark', (u, v) => [u * 2, v * 0.8], { finish: 'cloth', tint: 2.4 })
  tube(Array.from({ length: 65 }, (_, i) => cap[20 * 64 + (i % 64)].clone()), 0.0025, 'dark', { finish: 'cloth', sides: 6, tint: 1.3 }) // prettier-ignore
}
// Third figure, by the river front: a pale draped evening cloak, walking.
{
  const f = stand(-0.86, floor, -3.42, Math.PI / 2 - 0.25)
  legs(
    f,
    [
      [-0.04, -0.09, 0.1],
      [0.05, 0.13, 0.05],
    ],
    { top: 0.44, cell: 0.014, shoe: 'kid' },
  )
  head(on(f, 0, 1.64, 0.08, 0.05, 0.4), { hair: 'dark', knot: true, small: true })
  const body = coat(f, { hem: 0.3, girth: girth(1.1, 1.5), feet: [[-0.04, -0.09], [0.05, 0.13]], folds: 9, fold: 0.09, stuff: stuffs.crepe, seed: 7 }) // prettier-ignore
  const inv = f.clone().invert()
  // The stuff is caught at the hip and falls in slanting folds to the front foot.
  body.p.forEach((p) => {
    p.applyMatrix4(inv)
    const a = Math.atan2(p.x, p.z),
      v = clamp((1.1 - p.y) / 0.8)
    const g = 0.012 * v * Math.sin(9 * a + 7 * p.y) + 0.006 * Math.sin(17 * a - 5 * p.y)
    p.x *= 1 + g / 0.2
    p.z = p.z * (1 + g / 0.2) + 0.1 * v * v * Math.max(0, Math.cos(a))
    p.applyMatrix4(f)
  })
  emit(body, 'robe', (u, v) => [u * 5, v * 2], { tint: 1.15, fill: 0.2 })
  for (const s of [-1, 1]) emit(sleeve(f, [[s * 0.115, 1.365, -0.005], [s * 0.2, 1.28, 0], [s * 0.23, 1.1, 0.06], [s * 0.15, 1.0, 0.15]], { width: (t) => 0.42 + 0.28 * ease(t * 1.3), stuff: stuffs.crepe, seed: 8 + s }), 'robe', (u, v) => [u * 2, v], { tint: 1.15, fill: 0.2 }) // prettier-ignore
  const roll = hose(f, [[-0.05, 1.27, 0.165, 0.004], [-0.085, 1.36, 0.14, 0.032], [-0.13, 1.45, 0.05, 0.055], [-0.05, 1.525, -0.085, 0.065], [0.05, 1.525, -0.085, 0.065], [0.13, 1.45, 0.05, 0.055], [0.085, 1.36, 0.14, 0.032], [0.05, 1.27, 0.165, 0.004]], { sides: 18, n: 4 }) // prettier-ignore
  pelt(roll, 'fox', { su: 3, sv: 4, pile: 0.026 })
}
// Fourth figure: a long dark fur, one gloved hand held out in front.
{
  const f = stand(0.24, floor, -3.42, -Math.PI / 2 + 0.35)
  legs(
    f,
    [
      [-0.04, 0.05, 0.05],
      [0.05, -0.04, 0.15],
    ],
    { top: 0.4, cell: 0.014 },
  )
  head(on(f, 0, 1.64, 0.08, 0.05, 0.2), { hair: 'dark', small: true, other: true })
  const body = coat(f, { hem: 0.27, girth: girth(1.08, 1.1), feet: [[-0.04, 0.05], [0.05, -0.04]], nx: 60, ny: 26, seed: 10 }) // prettier-ignore
  pelt(body, 'sable', { su: 12, sv: 6, pile: 0.012, tint: 1.3 })
  for (const [i, a] of [
    [
      [0.115, 1.365, -0.005],
      [0.2, 1.28, 0],
      [0.23, 1.1, 0.03],
      [0.17, 1.05, 0.14],
    ],
    [
      [-0.115, 1.365, -0.005],
      [-0.2, 1.28, 0],
      [-0.22, 1.12, 0.08],
      [-0.12, 1.1, 0.22],
    ],
  ].entries()) {
    // prettier-ignore
    pelt(sleeve(f, a, { width: (t) => 0.42 + 0.22 * ease(t * 1.4), nx: 28, ny: 20, seed: 11 + i }), 'sable', { su: 5, sv: 2, tint: 1.3 })
    if (i) hand(f, V(-0.09, 1.11, 0.25), V(-0.07, 1.26, 0.32), { cell: 0.007, region: 'shoe', stub: 0.06 }) // prettier-ignore
  }
  pelt(upright(f, { back: 1.59 }), 'sable', { out: 1, su: 5, sv: 1, pile: 0.015, tint: 1.5 })
}
// A long haired white skin is thrown over the step, a dark one lies beyond.
{
  const drop = (x, z) => {
    // Height of the ground under a hide that bridges the step in a soft slope.
    const e = 0.64 + (-0.95 - z) * 0.75
    return mix(floor, entry, ease((x - e + 0.06) / 0.2))
  }
  // The hair runs from the neck to the tail, with a leg spread at each corner.
  const hide = (cx, cz, yaw, long, wide, kind, o, lumps, seed) => {
    const [nx, ny] = [34, 36],
      p = [],
      along = V(Math.cos(yaw), 0, -Math.sin(yaw))
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const t = (2 * i) / nx - 1,
          v = (2 * j) / ny - 1
        const leg = Math.exp(-(((v - 0.62) / 0.17) ** 2)) + 0.9 * Math.exp(-(((v + 0.6) / 0.19) ** 2))
        const half = wide * ((1 - v ** 4) ** 0.5 * 0.62 + 0.36 * leg + 0.04 * Math.sin(13 * v + seed))
        const u = long * (v + 0.05 * Math.sin(4 * t + seed) - 0.1 * t * t),
          w = half * t + 0.018 * Math.sin(17 * v + 5 * t + seed)
        const x = cx + u * along.x - w * along.z,
          z = cz + u * along.z + w * along.x
        const e = Math.max(Math.abs(t), Math.abs(v))
        const lift = 0.035 * (1 - e ** 6) + lumps * (1 - e * e) * (0.5 + 0.5 * Math.sin(7 * x + 3 * z) * Math.sin(5 * z - 2 * x)) + 0.011 * Math.sin(9 * t + 3 * Math.sin(6 * v + seed)) * (1 - e ** 4) // prettier-ignore
        p.push(P(clamp(x, -1.6, 1.62), drop(x, z) + 0.004 + lift, z))
      }
    const s = lay(p, nx, ny)
    const comb = along.clone().setY(-0.45).normalize()
    shells(s, kind, { n: 5, pile: 0.075, droop: 1, root: 0.92, fill: 0.6, comb, su: 34 / 6, sv: 4, out: kitNormal(s) > 0 ? 1 : -1, ...o }) // prettier-ignore
  }
  hide(0.92, -1.35, -0.75, 0.86, 0.62, 'fox', {}, 0.045, 0.8)
  hide(0.1, -1.55, 0.4, 0.6, 0.46, 'fox', {}, 0.08, 2)
  hide(1.3, -2.5, 0.8, 0.52, 0.36, 'grey', { pile: 0.035 }, 0.05, 1.4)
}
function kitNormal(s) {
  const [a, b, c] = [s.p[s.id(9, 9)], s.p[s.id(9, 10)], s.p[s.id(10, 10)]]
  return b.clone().sub(a).cross(c.clone().sub(a)).y
}
// The warrant in its oval frame leans against the mink, and the card of the
// makers of the figures stands beside the shoes.
{
  const f = at(-0.22, 0.852, -0.215, -0.16, 0.12).multiply(new Matrix4().makeRotationZ(-0.62))
  const [a, b] = [0.196, 0.274]
  const oval = (t, r, z) => [(a + r) * Math.cos(t), (b + r) * Math.sin(t), z]
  const o = part('goods', 'warrant', { frame: f, tint: 1.1, fill: 0.3 })
  const m = o.v(0, 0, 0, 0.5, 0.5)
  const ids = Array.from({ length: 65 }, (_, i) => o.v(...oval((tau * i) / 64, 0, 0), 0.5 + 0.5 * Math.cos((tau * i) / 64), 0.5 - 0.5 * Math.sin((tau * i) / 64))) // prettier-ignore
  for (let i = 0; i < 64; i++) o.f(m, ids[i], ids[i + 1])
  o.done()
  // Its frame: a beaded inner edge, a hollow and a gilt round.
  const section = [[-0.003, 0.002], [0.001, 0.009], [0.006, 0.0065], [0.012, 0.0085], [0.019, 0.017], [0.026, 0.0165], [0.031, 0.008], [0.031, -0.012]] // prettier-ignore
  const g = part('gloss', 'white', { frame: f, tint: 1.05 })
  grid(g, 96, section.length - 1, (u, v) => {
    const [r, z] = section[Math.round((1 - v) * (section.length - 1))]
    return oval(-tau * u, r, z)
  }, (u, v) => [u * 9, v]) // prettier-ignore
  g.done()
  tube(Array.from({ length: 97 }, (_, i) => V(...oval((tau * i) / 96, 0.0245, 0.0165))), 0.0045, 'gilt', { finish: 'gloss', sides: 6, frame: f }) // prettier-ignore
  tube(Array.from({ length: 193 }, (_, i) => V(...oval((tau * i) / 192, 0.0005, 0.007))), (t) => 0.0022 + 0.0014 * Math.abs(Math.sin(t * 192 * Math.PI * 0.5)), 'gilt', { finish: 'gloss', sides: 5, frame: f }) // prettier-ignore
  box(at(-0.99, floor, -0.4, -0.22, 0.1), 0.185, 0.095, 0.006, 'cream', 'siegel', 0.001)
}

// ==== Florina ======================================================================
origin = pair.shops[1]
const { side, door, sill, top: head1, glass: paneAt } = pair.florina
// One tall strip of the front: a dark zigzag, a horn above every turn and a star
// flower in each bay. Drawn as the left strip shows it; `flip` mirrors it.
function frieze(frame, w, y0, y1, flip) {
  const s = flip ? -1 : 1
  const X = (x) => (s * x * w) / 0.408
  // The two sides were set out by hand and differ by a finger's breadth.
  const first = flip ? 2.718 : 2.699
  const board = frame.clone().multiply(new Matrix4().makeTranslation(-w / 2, y0, -0.012))
  sheet(board, w, y1 - y0, 'cream', 0.8, { tint: 1.08 })
  // From 3.009 down, turning every 0.335 m, 0.086 m to either side.
  const turns = [[-0.076, y1 + 0.02]] // prettier-ignore
  for (let i = 0; i < 7; i++) turns.push([i % 2 ? -0.086 : 0.082, first - 0.3325 * i])
  turns.push([-0.046, y0 - 0.02])
  ribbon(turns.map(([x, y]) => [X(x), y]), 0.041, -0.02, 0.012, 'moss', { frame, peak: 0.012, tint: 1.2, finish: 'goods' }) // prettier-ignore
  for (let i = 0; i < 7; i++) {
    const y = first - 0.3325 * i,
      k = i % 2 ? -1 : 1
    const horn = spline([[0.034, 0.098], [0.05, 0.142], [0.085, 0.182], [0.13, 0.206], [0.16, 0.21]], 5) // prettier-ignore
    ribbon(horn.map(([x, h]) => [X(k * x), y + h]), (t) => 0.036 * (1 - t) ** 0.8 + 0.002, -0.012, 0.008, 'moss', { frame, peak: 0.008, tint: 1.2, finish: 'goods' }) // prettier-ignore
    // Seven rays with a raised rim, and a dark domed boss.
    const c = [X(k * -0.078), y + (flip ? [0.027, -0.006] : [-0.018, 0.011])[i % 2]]
    const star = Array.from({ length: 15 }, (_, j) => {
      const a = Math.PI / 2 + 0.09 * Math.sin(4.1 * i + 2 * s) + (tau * j) / 14,
        r = (j % 2 ? 0.064 : 0.095) * (1 + 0.035 * Math.sin(7.3 * j + 3 * i + s))
      return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]
    })
    ribbon(star, 0.022, -0.012, 0.013, 'cream', { frame, finish: 'goods', tint: 1.12, bevel: 0.007 })
    // The hollow of the star is cast in the same pale plaster.
    const floor = part('goods', 'cream', { frame, tint: 1.02 })
    const heart = floor.v(c[0], c[1], 0.002, 0.3, 0.3)
    const rim = star.slice(0, 14).map(([x, y]) => floor.v(x, y, 0.002, 0.3 + 3 * (x - c[0]), 0.3 + 3 * (y - c[1]))) // prettier-ignore
    rim.forEach((q, j) => floor.f(heart, q, rim[(j + 1) % 14]))
    floor.done()
    lathe(frame.clone().multiply(pose(c[0], c[1], -0.012, Math.PI / 2)), [[0.0475, 0], [0.0485, 0.017], [0.046, 0.023], [0.038, 0.029], [0.02, 0.0335], [0, 0.0345]], 'brass', 28, 'goods', 0.34 + 0.05 * Math.sin(5 * i + s)) // prettier-ignore
  }
}
{
  // Front strips and deep cheeks, each in a dark frame.
  const [y0, y1] = [0.396, 3.039]
  for (const s of [-1, 1]) {
    const w = 0.408,
      x = s * (1.813 - w / 2)
    frieze(at(x, 0, 0), w - 0.036, y0 + 0.02, y1 - 0.02, s > 0)
    for (const e of [-1, 1]) bar(x + (e * w) / 2 - 0.013, x + (e * w) / 2 + 0.013, y0, y1, -0.05, 0.02, 'moss', 'goods', 1.15, 0.005) // prettier-ignore
    bar(x - w / 2, x + w / 2, y0, y0 + 0.022, -0.05, 0.016, 'moss', 'goods', 1.15, 0.005)
    bar(x - w / 2, x + w / 2, y1 - 0.022, y1, -0.05, 0.016, 'moss', 'goods', 1.15, 0.005)
    const cheek = at(s * 1.392, 0, -0.158, 0, s * -(Math.PI / 2 - 0.09))
    frieze(cheek, 0.262, y0 + 0.02, y1 - 0.02, s < 0)
    box(on(cheek, -0.142, y0, -0.01), 0.022, y1 - y0, 0.05, 'moss', 'moss', 0.004, 'goods', 1.15)
    box(on(cheek, 0.142, y0, -0.01), 0.022, y1 - y0, 0.05, 'moss', 'moss', 0.004, 'goods', 1.15)
    box(on(cheek, 0, y0, -0.01), 0.3, 0.022, 0.046, 'moss', 'moss', 0.004, 'goods', 1.15)
    // Behind the cheek the wall is closed.
    bar(s < 0 ? -1.83 : 1.42, s < 0 ? -1.42 : 1.83, 0.25, 3.84, -0.8, -0.055, 'moss', 'goods', 0.8)
  }
  // Fascia, with the round moulding under it and the canvas rolled over it.
  sheet(at(-1.8, 3.06, 0), 3.6, 0.8, 'cream', 0.8, { tint: 1.08 })
  {
    const o = part('goods', 'moss', { frame: at(0, 0, 0), tint: 1.2 })
    grid(o, 12, 16, (u, v) => {
      const a = Math.PI * (0.62 - 1.24 * v)
      return [mix(-1.835, 1.835, u), 3.045 + 0.037 * Math.sin(a), 0.006 + 0.037 * Math.cos(a)]
    }, (u, v) => [u * 6, v]) // prettier-ignore
    o.done()
  }
  for (const s of [-1, 1]) bar(s * 1.818 - 0.018, s * 1.818 + 0.018, 3.03, 3.84, -0.05, 0.026, 'moss', 'goods', 1.15, 0.006) // prettier-ignore
  const o = part('cloth', 'robe', { tint: 0.8 })
  grid(o, 220, 18, (u, v) => {
    const a = tau * v,
      x = mix(1.76, -1.76, u)
    // Drawn tight on its pole, the canvas puckers along the whole length.
    const r = 0.036 + 0.0009 * Math.sin(x * 37 + a) + 0.0012 * Math.sin(x * 9 - 2 * a) + 0.003 * Math.exp(-(((a - 4.4) / 0.12) ** 2)) // prettier-ignore
    return [origin + x, 3.835 - 0.004 * Math.cos(x * 0.89) + r * Math.sin(a), 0.052 + r * Math.cos(a)]
  }, (u, v) => [u * 30, v]) // prettier-ignore
  o.done()
  for (const s of [-1, 1]) {
    bar(s * 1.795 - 0.016, s * 1.795 + 0.016, 3.5, 3.87, 0.024, 0.036, 'iron', 'gloss', 1.6)
    bar(s * 1.76 - 0.05, s * 1.76 + 0.05, 3.71, 3.735, 0.034, 0.052, 'iron', 'gloss', 1.6)
    for (const y of [3.53, 3.6, 3.66]) lathe(at(s * 1.795, y, 0.036, Math.PI / 2), [[0.006, 0], [0.005, 0.003], [0, 0.004]], 'brass', 8, 'gloss') // prettier-ignore
    joint(s * 1.8, 3.86, 0.06, 0.026)
  }
  // Cranks that wind it, with their catches on the frames.
  tube([P(-1.39, 3.8, 0.075), P(-1.392, 3.1, 0.06), P(-1.39, 2.35, 0.045)], 0.0055, 'silver', { finish: 'gloss', sides: 7 }) // prettier-ignore
  tube([P(1.475, 3.87, 0.075), P(1.475, 3.78, 0.075), P(1.5, 3.74, 0.075), P(1.5, 3.6, 0.075), P(1.45, 2.35, 0.05)], 0.0085, 'silver', { finish: 'gloss', sides: 8, tint: 0.85 }) // prettier-ignore
  for (const x of [-1.39, 1.437]) {
    bar(x - 0.017, x + 0.017, 2.17, 2.41, 0.02, 0.032, 'iron', 'gloss', 1.6)
    joint(x, 2.31, 0.043, 0.016)
    for (const y of [2.19, 2.38]) lathe(at(x, y, 0.032, Math.PI / 2), [[0.006, 0], [0.005, 0.003], [0, 0.004]], 'brass', 8, 'gloss') // prettier-ignore
  }
  // Letters stand off the boards as cut wood.
  cutout(cuts.florina, 0, 0.034, 'moss', { tint: 1.2 })

  // Recess: soffit, then joinery with a door between two show windows.
  const s0 = part('wood', 'moss', { frame: at(0, 0, 0), tint: 0.95 })
  grid(s0, 1, 1, (u, v) => [mix(-1.42, 1.42, u), mix(3.05, 3.016, v), mix(0, -0.3, v)], (u, v) => [u * 4, v]) // prettier-ignore
  s0.done()
  const [zf, zb] = [-0.283, -0.345]
  const stile = (a, b, z = zf) => bar(a, b, 0.41, head1, zb, z, 'moss', 'goods', 1.1)
  stile(-1.42, -side[1])
  stile(side[1], 1.42)
  for (const s of [-1, 1]) {
    stile(Math.min(s * side[0], s * 0.476), Math.max(s * side[0], s * 0.476))
    stile(Math.min(s * door, s * 0.468), Math.max(s * door, s * 0.468), zf - 0.006)
  }
  bar(-1.42, 1.42, head1, 3.06, zb, zf + 0.004, 'moss', 'goods', 1.1)
  const field = (a, b, z) => {
    bar(a, b, 0.95, sill, zb, z, 'moss', 'goods', 1.1)
    bar(a, b, 0.41, 0.487, zb, z, 'moss', 'goods', 1.1)
    bar(a, b, 0.48, 0.96, zb, z - 0.018, 'moss', 'goods', 0.95)
    for (const [y0, y1] of [[0.487, 0.95], [sill, head1]]) // prettier-ignore
      ribbon([[a, y0], [b, y0], [b, y1], [a, y1], [a, y0]], 0.011, z - 0.03, z + 0.004, 'moss', { finish: 'goods', tint: 1.4, bevel: 0.004 }) // prettier-ignore
  }
  field(-side[1], -side[0], zf)
  field(side[0], side[1], zf)
  field(-door, door, zf - 0.006)
  // Wrought flower of the door: almonds, points and bows, alike on both sides.
  const D = trace.door
  for (const s of [-1, 1]) {
    const run = (p, n = 7) => rod((n > 1 ? spline(p, n) : p).map(([x, y]) => [s * x, y]), zf - 0.012, 0.0082, 'iron', 7) // prettier-ignore
    run(D.vee, 1)
    for (const k of ['leaf1', 'leaf1b', 'top', 'sideU', 'sideL', 'leaf2', 'leaf2b', 'bot']) run(D[k])
  }
  // Long plate and lever.
  bar(0.402, 0.442, 1.271, 1.771, zf - 0.008, zf + 0.004, 'silver', 'gloss', 1, 0.004)
  lathe(at(0.422, 1.586, zf + 0.004, Math.PI / 2), [[0.014, 0], [0.014, 0.01], [0.009, 0.014], [0.009, 0.045], [0, 0.046]], 'silver', 14, 'gloss') // prettier-ignore
  tube([P(0.432, 1.586, zf + 0.045), P(0.38, 1.588, zf + 0.05), P(0.34, 1.584, zf + 0.047), P(0.303, 1.586, zf + 0.043)], (t) => 0.0088 - 0.0025 * t, 'silver', { finish: 'gloss', sides: 10 }) // prettier-ignore
  bar(0.418, 0.426, 1.37, 1.395, zf, zf + 0.0052, 'iron', 'gloss', 0.5, 0.0005)
}
// ---- Its room and window backs ------------------------------------------------------
const table = 1.125
{
  const l = 1.42,
    z1 = -3.1
  sheet(at(-l, 0.42, -0.33, -Math.PI / 2), 2 * l, -z1 - 0.33, 'wood', 0.62, {
    finish: 'wood',
    tint: 0.8,
  })
  sheet(at(-l, 3.05, z1, Math.PI / 2), 2 * l, -z1 - 0.33, 'ceiling', 0.7, { tint: 0.8 })
  sheet(at(-l, 0.42, z1), 2 * l, 2.64, 'curtain', 0.5, { finish: 'cloth', tint: 1.25, fill: 0.15 })
  for (const s of [-1, 1]) sheet(at(s * l, 0.42, s < 0 ? -0.33 : z1, 0, -s * (Math.PI / 2)), -z1 - 0.33, 2.64, 'curtain', 0.5, { finish: 'cloth', tint: 1.1, fill: 0.1 }) // prettier-ignore
  // Figured silk hangs behind the left window and the door, plain velvet behind the right.
  for (const [s, region, uv, tint] of [
    [-1, 'curtain', [4.2, 5], 1.35],
    [1, 'plain', [2, 1], 1.0],
  ]) {
    // prettier-ignore
    const o = part('cloth', region, { frame: at(0, 0, -0.86), tint, fill: 0.15 })
    const [a, b] = s < 0 ? [-1.4, 0.5] : [0.5, 1.4]
    grid(o, s < 0 ? 230 : 110, 5, (u, v) => {
      const x = mix(a, b, u)
      return [x, mix(3.04, 0.44, v), (0.016 + 0.008 * v) * Math.sin(x * 47 + 1.6 * Math.sin(x * 11)) + 0.005 * Math.sin(x * 103)] // prettier-ignore
    }, (u, v) => [u * uv[0], v * uv[1]]) // prettier-ignore
    o.done()
  }
  // Tables under dark cloth, with a card in front of each corner.
  for (const s of [-1, 1]) {
    const x = s * 0.957
    box(at(x, 0.98, -0.585), 0.83, table - 0.98, 0.47, 'plain', 'plain', 0.012, 'cloth', 1.2)
    for (const [cx, w, r] of s < 0
      ? [
          [-1.161, 0.162, 0.05],
          [-0.746, 0.152, -0.04],
        ]
      : [
          [0.755, 0.162, 0.05],
          [1.278, 0.164, -0.05],
        ]) {
      // prettier-ignore
      const f = at(cx, sill + 0.004, -0.335, -0.35, r)
      box(f, w, 0.062, 0.0016, 'white', 'ticket', 0.0004, 'goods', 1.15)
      tube([V(-0.01, 0.058, -0.002), V(-0.008, 0.086, -0.004)], 0.0014, 'silver', { finish: 'gloss', sides: 5, frame: f }) // prettier-ignore
    }
  }
}
// ---- Perfumes, half dolls and boxes --------------------------------------------------
// Glass shelves on cords.
const shelf = (x0, x1, y, z = -0.47, d = 0.2) => {
  box(at((x0 + x1) / 2, y - 0.009, z), x1 - x0, 0.008, d, 'crystal', 'crystal', 0.0015, 'glaze', 0.55)
}
const turn = (x, y, z, rows, region, finish = 'glaze', sides = 18, tint = 1.1) => lathe(at(x, y, z, 0, x * 31), rows, region, sides, finish, tint) // prettier-ignore
const jewels = ['topaz', 'crystal', 'sapphire', 'emerald', 'ruby', 'crystal', 'smoke']
// Tall glass sprayer: a slim stem on a foot, its silk bulb hanging from a bow.
function sprayer(x, y, z, h, bulb, region, slim = 1) {
  const r = 0.0135 * slim
  turn(x, y, z, [[0.022 * slim, 0], [0.023 * slim, 0.004], [0.009, 0.012], [0.006, 0.022], [r * 0.9, h * 0.2], [r, h * 0.42], [r * 0.62, h * 0.66], [0.005, h * 0.8], [0.005, h * 0.84]], region) // prettier-ignore
  turn(x, y + h * 0.84, z, [[0.0075, 0], [0.0085, 0.004], [0.0085, 0.012], [0.005, 0.016], [0.0045, h * 0.16 - 0.006], [0, h * 0.16]], 'gilt', 'gloss', 12) // prettier-ignore
  if (!bulb) return
  const t = y + h * 0.92,
    bx = x + bulb
  tube(spline([[x, t, z], [x + bulb * 0.15, t + 0.028, z + 0.004], [x + bulb * 0.55, t + 0.042, z + 0.012], [bx, t + 0.006, z + 0.018], [bx, y + 0.105, z + 0.02], [bx, y + 0.075, z + 0.02]], 6).map((p) => P(...p)), 0.0019, 'satin', { finish: 'silk', sides: 6 }) // prettier-ignore
  turn(bx, y + 0.002, z + 0.02, [[0, 0], [0.013, 0.007], [0.019, 0.022], [0.0165, 0.04], [0.008, 0.062], [0.003, 0.08]], 'satin', 'silk', 14, 1.15) // prettier-ignore
}
// Slim flacon with a pointed stopper.
function flacon(x, y, z, h, region, wide = 1, stopper = 'crystal') {
  const r = 0.016 * wide
  turn(x, y, z, [[r * 0.85, 0], [r * 1.05, 0.004], [r * 0.45, h * 0.12], [r, h * 0.34], [r * 0.95, h * 0.5], [r * 0.4, h * 0.66], [r * 0.34, h * 0.7]], region) // prettier-ignore
  turn(x, y + h * 0.7, z, [[r * 0.42, 0], [r * 0.5, h * 0.03], [r * 0.24, h * 0.08], [r * 0.4, h * 0.16], [r * 0.12, h * 0.26], [0, h * 0.3]], stopper, 'glaze', 12, 1.25) // prettier-ignore
}
// A small porcelain lady to the waist, with waved hair and her hands at the breast.
const doll = (() => {
  const E = (x, y, z, a, b, c) => egg(V(x, y, z), V(a, b, c))
  const C = (a, b, r, s) => capsule(V(...a), V(...b), r, s)
  const lady = (arms) => [
    { d: blend(0.006, C([0, 0, 0], [0, 0.018, 0], 0.0125, 0.0105), E(0, 0.03, 0, 0.0165, 0.013, 0.0105), C([0, 0.04, 0], [0, 0.052, 0.001], 0.0052, 0.0046), E(0, 0.063, 0.0015, 0.0088, 0.0112, 0.0098), ...arms.flatMap(([a, b, c]) => [C(a, b, 0.0044, 0.0036), C(b, c, 0.0036, 0.0026)])), region: 'porcelain' }, // prettier-ignore
    { d: blend(0.003, E(0, 0.0675, -0.001, 0.0104, 0.0105, 0.0105), E(0, 0.061, -0.0085, 0.0075, 0.0075, 0.006)), region: 'hair' }, // prettier-ignore
  ]
  const sets = {
    breast: lady([[[0.0145, 0.036, 0], [0.022, 0.017, 0.004], [0.004, 0.026, 0.0135]], [[-0.0145, 0.036, 0], [-0.022, 0.017, 0.004], [-0.004, 0.03, 0.0135]]]), // prettier-ignore
    dance: lady([[[0.0145, 0.037, 0], [0.026, 0.056, 0], [0.012, 0.082, 0.002]], [[-0.0145, 0.036, 0], [-0.028, 0.026, 0], [-0.034, 0.044, 0.006]]]), // prettier-ignore
  }
  const made = Object.fromEntries(Object.entries(sets).map(([k, list]) => [k, list.map(({ d, region }) => ({ region, g: mesh((p) => (region === 'hair' ? Math.max(d(p), p.z - 0.0045 - 0.35 * Math.max(0, p.y - 0.069)) : d(p)), V(-0.045, -0.014, -0.022), V(0.045, 0.1, 0.022), 0.0021) }))])) // prettier-ignore
  return (frame, kind = 'breast', size = 1) => {
    for (const { region, g } of made[kind]) {
      const o = part('glaze', region, { frame, tint: 1.15, fill: 0.3 })
      const ids = g.p.map((p) => o.v(p.x * size, p.y * size, p.z * size, p.x * 20, p.y * 20))
      for (let i = 0; i < g.index.length; i += 3) o.f(...[0, 1, 2].map((k) => ids[g.index[i + k]]))
      o.done()
    }
  }
})()
// Skirts over a powder box, in tiers with frilled edges.
function skirt(
  x,
  y,
  z,
  r,
  h,
  region,
  { tiers = 1, sag = 0.55, folds = 13, open = 0, yaw = 0, finish = 'silk', tint = 1.25 } = {},
) {
  // prettier-ignore
  for (let k = 0; k < tiers; k++) {
    const y1 = y + h * (1 - k / tiers) * (k ? 0.96 : 1),
      y0 = y + (h * (tiers - 1 - k)) / tiers,
      n = 96
    const o = part(finish, region, { frame: at(x, 0, z, 0, yaw), tint, fill: 0.2 })
    grid(o, n, 9, (u, v) => {
      const a = open / 2 + (tau - open) * (1 - u),
        t = mix(k / tiers, (k + 1) / tiers, v)
      const s = mix(0.09, 1, Math.sin((Math.PI / 2) * t) ** sag)
      const f = 1 + (0.05 + 0.07 * v) * Math.sin(folds * a + 1.1 * Math.sin(3 * a) + k)
      return [r * s * f * Math.sin(a), mix(y1, y0, v) + (v > 0.9 ? 0.002 * Math.sin(folds * 2 * a) : 0), r * s * f * Math.cos(a)] // prettier-ignore
    }, (u, v) => [u * 6, v]) // prettier-ignore
    o.done()
  }
}
{
  const z = -0.47
  // Left window. Two shelves of sprayers and flacons, seven above and nine below.
  shelf(-1.3, -0.54, 2.118)
  shelf(-1.3, -0.56, 1.778)
  for (const x of [-1.27, -0.58])
    for (const d of [-0.56, -0.39]) tube([P(x + (x < -1 ? 0.03 : -0.06), 3.0, -0.47), P(x, 2.118, d), P(x, 1.778, d)], 0.0022, 'gold', { finish: 'silk', sides: 5 }) // prettier-ignore
  const upper = [[-1.165, 0.17, -0.04], [-1.07, 0.175, -0.034], [-0.985, 0.185, -0.042], [-0.9, 0.245, 0], [-0.805, 0.185, 0.032], [-0.715, 0.165, 0.034], [-0.612, 0.16, 0]] // prettier-ignore
  upper.forEach(([x, h, b], i) => sprayer(x, 2.111, z + 0.03 * Math.sin(i * 2.3), h, b, jewels[i % 3 ? 1 : i], i === 3 ? 1.25 : 1)) // prettier-ignore
  turn(-0.588, 2.111, z + 0.03, [[0, 0], [0.013, 0.007], [0.019, 0.022], [0.0165, 0.04], [0.008, 0.062], [0.003, 0.08]], 'satin', 'silk', 14, 1.15) // prettier-ignore
  const below = [[-1.262, 0.13, 0.9, 1], [-1.177, 0.195, 0.9, 5], [-1.117, 0.18, 1.5, 0], [-1.079, 0.14, 1.1, 2], [-0.965, 0.235, 1.7, 1], [-0.822, 0.17, 0.9, 3], [-0.79, 0.175, 0.9, 6], [-0.703, 0.19, 1.2, 0], [-0.63, 0.19, 0.95, 4]] // prettier-ignore
  below.forEach(([x, h, w, j], i) =>
    flacon(
      x,
      1.77,
      z + 0.035 * Math.sin(i * 1.9),
      h,
      i % 3 === 2 ? 'porcelain' : j % 2 ? 'crystal' : jewels[j],
      w,
    ),
  )
  box(at(-1.25, 2.112, -0.4, -0.2, 0.15), 0.15, 0.1, 0.0016, 'white', 'ticket', 0.0004, 'goods', 1.1)
  // A tassel and a small lantern hang under the lower shelf.
  turn(-0.6, 1.58, -0.42, [[0.004, 0], [0.016, 0.004], [0.017, 0.09], [0.012, 0.115], [0.006, 0.122], [0.0095, 0.13], [0.004, 0.142], [0.002, 0.19]], 'gold', 'silk', 14, 0.9) // prettier-ignore
  // On the table two half dolls in wide silk, parted in front over dark boxes.
  // The left mantle opens over dark silk, the right one, wider, over pale; its left end is
  // drawn up. `lift` gives the height of that end, `open` how far each edge swings aside.
  for (const { x, w, under, lift, open, seed } of [
    { x: -1.216, w: 0.103, under: ['night', 1.5], lift: 0.012, open: [0.75, 0.62], seed: 1 },
    { x: -0.69, w: 0.128, under: ['robe', 0.75], lift: 0.05, open: [1.0, 0.42], seed: 4 },
  ]) {
    skirt(x, table, z, w * 0.78, 0.25, under[0], { folds: 9, sag: 0.5, tint: under[1] })
    const o = part('silk', 'satin', { frame: at(x, 0, z), tint: 1.7, fill: 0.3 })
    // Folds start narrow at the waist and open as they fall. No two are alike.
    const fold = (u, v) => Math.sin(7.3 * Math.PI * u + 2.2 * Math.sin(6 * u + seed) + 0.9 * v) + 0.55 * Math.sin(17 * Math.PI * u + 3 * Math.sin(4 * u + 2 * seed) + 2.2 * v) // prettier-ignore
    grid(o, 180, 40, (u, v) => {
      const [left, right] = open.map((q) => 0.12 + q * v ** 0.65 + 0.06 * Math.sin(6 * v + seed)),
        a = right + (tau - left - right) * (1 - u)
      const s = mix(0.09, 1, Math.sin((Math.PI / 2) * Math.min(1, v * 1.75)) ** 0.8)
      const edge = Math.max(Math.exp(-u * 16), Math.exp((u - 1) * 16))
      const r = w * s * (1 + (0.05 + 0.05 * v) * fold(u, v) + 0.05 * Math.sin(3 * a + seed) - 0.1 * ease(v * 2 - 1)) + 0.012 * edge * Math.sin(Math.PI * v) // prettier-ignore
      const hem = 0.004 + lift * Math.exp(-(1 - u) * 7) + 0.006 * (1 + Math.sin(9 * u + seed))
      return [r * Math.sin(a), table + mix(0.285, hem, v ** 1.5) - 0.004 * fold(u, 0) * Math.sin(Math.PI * v), r * Math.cos(a)] // prettier-ignore
    }, (u, v) => [u * 4, v]) // prettier-ignore
    o.done()
    doll(at(x, table + 0.284, z, 0, seed === 1 ? 0.05 : -0.12), 'breast', 0.92)
    ribbon([[-0.02, table + 0.285], [0, table + 0.292], [0.02, table + 0.285]], 0.012, 0, 0.012, 'gold', { frame: at(x, 0, z + 0.006), finish: 'silk' }) // prettier-ignore
  }
  // Porcelain boxes, puffs and small heads between them, in no order.
  const bowl = (x, z, r, h, region = 'porcelain') => {
    turn(x, table, z, [[r * 0.5, 0], [r * 0.62, 0.003], [r, h * 0.45], [r * 1.02, h * 0.55], [r * 0.98, h * 0.6], [r * 0.7, h * 0.84], [r * 0.2, h * 0.95], [r * 0.24, h * 1.05], [0, h * 1.16]], region, 'gloss', 24) // prettier-ignore
    turn(
      x,
      table + h * 0.52,
      z,
      [
        [r * 1.04, 0],
        [r * 1.05, 0.002],
        [r * 1.04, 0.004],
      ],
      'gilt',
      'gloss',
      24,
    )
  }
  bowl(-1.122, -0.41, 0.042, 0.05)
  bowl(-1.036, -0.4, 0.034, 0.042)
  bowl(-0.965, -0.41, 0.036, 0.05)
  bowl(-0.86, -0.395, 0.038, 0.04)
  bowl(-0.61, -0.4, 0.04, 0.045)
  // Two round white heads, read only as shapes, stand among them.
  for (const [x, h, r] of [[-0.866, 0.066, 0.019], [-0.815, 0.044, 0.02]]) // prettier-ignore
    turn(x, table, -0.46, [[0.012, 0], [0.013, 0.004], [0.006, 0.01], [0.006, h - r], [r * 0.75, h - r * 0.66], [r, h], [r * 0.9, h + r * 0.5], [r * 0.5, h + r * 0.88], [0, h + r]], 'porcelain', 'goods', 20, 1.15) // prettier-ignore
  for (const [x, d, h, yaw] of [[-0.965, -0.47, 0.055, 0.2]]) {
    // prettier-ignore
    skirt(x, table, d, 0.034, h, ['rose', 'blue', 'gold'][Math.round(h * 40) % 3], { folds: 8 })
    doll(at(x, table + h - 0.006, d, 0, yaw), 'breast', 0.62)
  }
  // Small pots, lids and stoppers fill the gaps, one leaning on another.
  for (let i = 0; i < 17; i++) {
    const x = -1.14 + 0.034 * i + 0.014 * Math.sin(i * 5.1),
      d = -0.45 + 0.05 * Math.sin(i * 2.7),
      r = 0.013 + 0.008 * (0.5 + 0.5 * Math.sin(i * 3.7))
    const kind = i % 4
    const m = at(
      x,
      table + (i % 5 === 2 ? 0.006 : 0),
      d,
      i % 5 === 2 ? 0.5 : 0,
      i,
      i % 5 === 4 ? 0.35 : 0,
    )
    if (kind === 0) lathe(m, [[r * 0.6, 0], [r, r * 0.5], [r, r * 1.2], [r * 0.45, r * 1.5], [r * 0.45, r * 1.9], [0, r * 2.1]], 'porcelain', 16, 'gloss', 1.1) // prettier-ignore
    else if (kind === 1) lathe(m, [[r * 0.7, 0], [r * 0.8, r * 2.2], [r * 0.3, r * 2.6], [r * 0.3, r * 3.1], [r * 0.5, r * 3.4], [0, r * 4]], jewels[i % jewels.length], 14, 'glaze', 1.2) // prettier-ignore
    else if (kind === 2) lathe(m, [[r * 1.2, 0], [r * 1.4, r * 0.3], [r * 1.3, r * 0.9], [0, r * 1.3]], i % 8 === 2 ? 'gilt' : 'white', 18, 'gloss', 1.1) // prettier-ignore
    else lathe(m, [[r, 0], [r * 1.3, r * 0.8], [r * 0.9, r * 1.6], [0, r * 1.8]], 'rose', 14, 'silk', 1.2) // prettier-ignore
  }
  turn(-0.742, table, -0.4, [[0.03, 0], [0.056, 0.012], [0.058, 0.016], [0.05, 0.014], [0, 0.008]], 'porcelain', 'gloss', 28) // prettier-ignore
  for (let i = 0; i < 9; i++) turn(-0.742 + 0.03 * Math.sin(i * 2.4) * (i % 3 ? 1 : 0.4), table + 0.011, -0.4 + 0.03 * Math.cos(i * 2.4), [[0.004, 0], [0.011, 0.007], [0.008, 0.015], [0, 0.017]], i % 2 ? 'white' : 'rose', 'goods', 9) // prettier-ignore

  // Right window: cut glass above, dancers and dressed boxes below.
  shelf(0.6, 1.4, 2.128)
  shelf(0.62, 1.37, 1.772)
  for (const x of [0.64, 1.36])
    for (const d of [-0.56, -0.39]) tube([P(x + (x < 1 ? 0.05 : -0.1), 3.0, -0.47), P(x, 2.128, d), P(x, 1.772, d)], 0.0022, 'gold', { finish: 'silk', sides: 5 }) // prettier-ignore
  const Y = 2.121
  const cut = (x, h, w, region, d = z) => {
    box(at(x, Y, d, 0, 0.2 * Math.sin(x * 50)), w, h * 0.72, w * 0.72, region, region, w * 0.12, 'glaze', 1.1) // prettier-ignore
    turn(x, Y + h * 0.72, d, [[w * 0.16, 0], [w * 0.16, h * 0.06], [w * 0.34, h * 0.08], [w * 0.36, h * 0.22], [w * 0.12, h * 0.28], [0, h * 0.28]], 'crystal', 'glaze', 8, 1.25) // prettier-ignore
  }
  cut(0.652, 0.11, 0.04, 'crystal')
  cut(0.702, 0.105, 0.036, 'topaz', -0.43)
  // A tall pierced case with a figure in it.
  box(at(0.762, Y, z), 0.058, 0.2, 0.03, 'silver', 'white', 0.003, 'gloss', 1.1)
  turn(0.762, Y + 0.02, z + 0.02, [[0.012, 0], [0.01, 0.05], [0.014, 0.08], [0.006, 0.1], [0.009, 0.115], [0, 0.128]], 'porcelain', 'gloss', 12) // prettier-ignore
  flacon(0.877, Y, z, 0.205, 'smoke', 2.6)
  // Its spray of glass grapes on fine wire.
  for (let i = 0; i < 46; i++) {
    const t = i / 46,
      a = i * 2.4
    const [x, y, d] = [0.93 + 0.14 * t + 0.03 * Math.cos(a) * Math.sin(Math.PI * t), Y + 0.14 + 0.27 * t + 0.02 * Math.sin(a), z - 0.02 + 0.03 * Math.sin(a * 1.3)] // prettier-ignore
    turn(x, y, d, [[0, 0], [0.0052, 0.004], [0.0052, 0.007], [0, 0.011]], i % 3 ? 'crystal' : 'smoke', 'glaze', 6) // prettier-ignore
  }
  tube(spline([[0.88, Y + 0.14, z], [0.95, Y + 0.17, z - 0.02], [1.02, Y + 0.3, z - 0.02], [1.07, Y + 0.41, z - 0.02]], 6).map((p) => P(...p)), 0.0016, 'gilt', { finish: 'gloss', sides: 5 }) // prettier-ignore
  turn(0.995, Y, z, [[0.032, 0], [0.034, 0.004], [0.034, 0.03], [0.012, 0.038], [0.008, 0.05], [0.02, 0.056], [0.02, 0.066], [0, 0.07]], 'crystal', 'glaze', 10) // prettier-ignore
  cut(1.088, 0.15, 0.042, 'emerald')
  // A small gilt case like a clock.
  for (const s of [-1, 1])
    box(at(1.178 + s * 0.028, Y, z), 0.006, 0.142, 0.05, 'gilt', 'gilt', 0.001, 'gloss')
  for (const h of [0, 0.142])
    box(at(1.178, Y + h, z), 0.076, 0.009, 0.058, 'gilt', 'gilt', 0.002, 'gloss')
  flacon(1.178, Y + 0.009, z, 0.1, 'sapphire', 0.9)
  box(at(1.325, Y, z - 0.02), 0.09, 0.185, 0.05, 'night', 'plain', 0.003, 'silk', 1.6)
  flacon(1.327, Y, z + 0.02, 0.13, 'crystal', 1.3)
  // Second shelf.
  const S = 1.765
  const boxed = (x, r, h, region, kind = 'breast', size = 1, tiers = 2) => {
    skirt(x, S, z, r, h, region, { tiers, folds: 12, sag: 0.7 })
    doll(at(x, S + h - 0.008 * size, z, 0, 0.6 * Math.sin(x * 17)), kind, size)
  }
  boxed(0.701, 0.052, 0.105, 'night', 'breast', 0.9)
  // Paper fans on glass feet, with a head in each.
  for (const [x, region] of [
    [0.857, 'rose'],
    [1.092, 'blue'],
  ]) {
    // prettier-ignore
    turn(x, S, z, [[0.018, 0], [0.018, 0.004], [0.006, 0.01], [0.0075, 0.03], [0.026, 0.13], [0.03, 0.14], [0.02, 0.14]], 'white', 'glaze', 16) // prettier-ignore
    const o = part('silk', region, { frame: at(x, S + 0.115, z + 0.004), tint: 1.3, fill: 0.2 })
    grid(o, 40, 2, (u, v) => {
      const a = mix(-1.25, 1.25, 1 - u),
        r = mix(0.066, 0.012, v)
      return [r * Math.sin(a), 0.012 + r * Math.cos(a) * 0.55, 0.004 * Math.sin(u * 40 * Math.PI) * (1 - v)] // prettier-ignore
    }, (u, v) => [u * 2, v]) // prettier-ignore
    o.done()
    doll(at(x, S + 0.128, z + 0.01, 0, 0.3), 'breast', 0.55)
  }
  // The large domed box, striped, with a dancer on its lid.
  turn(
    0.937,
    S,
    z,
    [
      [0.03, 0],
      [0.05, 0.006],
      [0.036, 0.03],
      [0.058, 0.09],
      [0.06, 0.1],
    ],
    'white',
    'gloss',
    28,
  )
  for (let i = 0; i < 6; i++) turn(0.937, S + 0.1 + 0.009 * i, z, [[0.0625 * Math.cos(i * 0.22), 0], [0.0635 * Math.cos(i * 0.22), 0.0045], [0.0625 * Math.cos((i + 1) * 0.22), 0.009]], i % 2 ? 'white' : 'night', 'silk', 28, 1.3) // prettier-ignore
  skirt(0.937, S + 0.142, z, 0.034, 0.028, 'gold', { folds: 9 })
  doll(at(0.937, S + 0.164, z, 0, 0.4), 'dance', 1.15)
  turn(0.994, S, z + 0.06, [[0.014, 0], [0.026, 0.012], [0.03, 0.03], [0.018, 0.05], [0.02, 0.056], [0.024, 0.062], [0, 0.082]], 'porcelain', 'gloss', 18) // prettier-ignore
  boxed(1.27, 0.076, 0.112, 'gold', 'breast', 1, 3)
  for (const x of [0.92, 1.1, 1.285]) box(at(x, S, -0.385, -0.3), 0.045, 0.026, 0.001, 'white', 'ticket', 0.0003, 'goods', 1.1) // prettier-ignore
  // On the table: two pairs of small white figures, a posy, more dressed boxes.
  for (const [x, d, r] of [
    [0.638, -0.42, 0.4],
    [0.668, -0.46, -0.3],
    [0.71, -0.41, 0.9],
    [0.745, -0.45, -0.8],
  ]) {
    // prettier-ignore
    turn(x, table, d, [[0.017, 0], [0.017, 0.006], [0.009, 0.01], [0.011, 0.045], [0.006, 0.05]], 'porcelain', 'gloss', 12) // prettier-ignore
    doll(at(x, table + 0.046, d, 0, r), 'breast', 0.72)
  }
  box(at(0.75, table, -0.6), 0.16, 0.1, 0.09, 'rose', 'gold', 0.004, 'silk', 0.9)
  turn(
    0.875,
    table,
    -0.43,
    [
      [0.018, 0],
      [0.028, 0.008],
      [0.03, 0.03],
      [0.022, 0.04],
    ],
    'porcelain',
    'gloss',
    18,
  )
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4,
      r = 0.027 * Math.sqrt(i / 22)
    turn(0.875 + r * Math.cos(a), table + 0.04 + 0.022 * (1 - (r / 0.028) ** 2), -0.43 + r * Math.sin(a), [[0.003, 0], [0.0085, 0.005], [0.006, 0.011], [0, 0.012]], ['white', 'rose', 'porcelain'][i % 3], 'goods', 8) // prettier-ignore
  }
  tube([P(0.862, table + 0.03, -0.45), P(0.86, table + 0.13, -0.45)], 0.0018, 'gilt', { finish: 'gloss', sides: 5 }) // prettier-ignore
  turn(0.86, table + 0.115, -0.45, [[0, 0], [0.012, 0.007], [0.014, 0.017], [0.008, 0.028], [0, 0.031]], 'rose', 'goods', 12) // prettier-ignore
  skirt(0.978, table, z, 0.066, 0.1, 'night', { tiers: 2, folds: 11, sag: 0.7 })
  doll(at(0.978, table + 0.094, z, 0, 0.3), 'breast', 0.95)
  // The tall dark flacon with a white head for its stopper.
  flacon(1.137, table, -0.43, 0.09, 'crystal', 1.1)
  turn(1.168, table, z, [[0.024, 0], [0.025, 0.004], [0.019, 0.02], [0.021, 0.12], [0.012, 0.19], [0.0075, 0.205]], 'smoke', 'glaze', 16) // prettier-ignore
  doll(at(1.168, table + 0.198, z, 0, -0.3), 'breast', 0.95)
  flacon(1.215, table, -0.43, 0.085, 'crystal', 1.1)
  box(at(1.146, table, -0.375, -0.3), 0.05, 0.028, 0.001, 'white', 'ticket', 0.0003, 'goods', 1.1)
  turn(1.3, table, z, [[0.012, 0], [0.045, 0.01], [0.05, 0.03], [0.052, 0.034], [0.053, 0.05], [0.05, 0.054], [0.012, 0.062], [0.01, 0.074], [0, 0.076]], 'silver', 'gloss', 28) // prettier-ignore
}

for (const g of parts) for (const p of g.p) p.x /= pair.scale
bake(new URL('../../src/places/bridge/shops/reine.bin', import.meta.url), {
  finishes: ['wood', 'gloss', 'goods', 'wax', 'cloth', 'silk', 'fur', 'glaze'],
  cell: 0.026,
  low: V(-4.8, 0.2, -5.7),
  dims: [370, 148, 230],
  below: (q, p) => q.y < entry && p.y >= entry && p.z < -0.13,
})
