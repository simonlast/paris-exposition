// Siegel, plot 26, wax and plaster mannequins, by René Herbst. Bakes
// src/siegel.bin: the folded cheeks, the two wall cases and the display. Metres
// from the middle of the opening: x to the right, y up from the deck, z towards
// the road. Maciet 309-20-39 shows it with one figure, seen from behind on a
// couch. Its camera was solved on fourteen points of the front that plate 32 of
// the Herbst album had already fixed. See research/shop-cameras.md.
import { Matrix4 } from 'three'
import { recess } from '../../src/siegelPlan.ts'
import { V } from './cloth.mjs'
import { blend, capsule, egg } from './figure.mjs'
import { cobbler, curve } from './shoes.mjs'
import { mannequins } from './mannequin.mjs'
import { pose, on, stock } from './parts.mjs'

const kit = stock(new URL('./siegel.json', import.meta.url))
const { parts, part, grid, box, tube, lathe, random, emit, bake } = kit
const { floor, back, pane, scale } = recess
const { solid, head, lay } = mannequins(kit, { floor: floor + 0.001 })
const { pump } = cobbler(kit)
const tau = 2 * Math.PI
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const mix = (a, b, t) => a + (b - a) * t
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))

// ---- The plate ---------------------------------------------------------------------
// Places are given in pixels of a crop of the plate, enlarged three times, whose
// corner lies at (440, 1590).
const c = recess.lens
const [sy, cy, sp, cp, sr, cr] = [c.yaw, c.pitch, c.roll].flatMap((a) => [Math.sin(a), Math.cos(a)])
const ahead = V(sy * cp, sp, -cy * cp),
  right = V(cy, 0, sy),
  above = V(-sy * sp, cp, cy * sp)
const place = (px, py, z) => {
  const u0 = (440 + px / 3 - 755.5) / c.f,
    v0 = (c.cy - 1590 - py / 3) / c.f
  const [u, v] = [u0 * cr - v0 * sr, u0 * sr + v0 * cr]
  const d = ahead.clone().addScaledVector(right, u).addScaledVector(above, v)
  return V(c.x, c.y, c.z).addScaledVector(d, (z - c.z) / d.z)
}
const seen = (p) => {
  const d = V(p.x - c.x, p.y - c.y, p.z - c.z),
    k = c.f / d.dot(ahead)
  const [u, v] = [k * d.dot(right), k * d.dot(above)]
  return [3 * (755.5 + u * cr + v * sr - 440), 3 * (c.cy + u * sr - v * cr - 1590)]
}
// How many pixels of the crop go to a metre at the couch.
const unit = 867
// Straight pieces through [t, x, y] rows.
const line = (rows) => {
  const [x, y] = [1, 2].map((k) => curve(rows.map((r) => [r[0], r[k]])))
  return (t) => [x(t), y(t)]
}

// ---- Cheeks -------------------------------------------------------------------------
// Eleven boards a side, painted by turns pale and dark, and set in folds.
{
  const [low, high] = recess.boards
  for (const s of [-1, 1])
    for (let j = 1; j < recess.folds.length; j++) {
      const [[x0, d0], [x1, d1]] = [recess.folds[j - 1], recess.folds[j]]
      const [a, b] = [V(s * x0 * scale, 0, -d0), V(s * x1 * scale, 0, -d1)]
      const wide = a.distanceTo(b)
      const m = pose((a.x + b.x) / 2, low, (a.z + b.z) / 2, 0, Math.atan2(-(b.z - a.z), b.x - a.x) + (s > 0 ? Math.PI : 0)) // prettier-ignore
      const region = j % 2 ? (j % 4 === 1 ? 'pale' : 'grey') : 'stripe'
      const o = part('goods', region, { frame: m, fill: 0.12, tint: j % 2 ? 1.04 : 0.86 })
      const from = random() * 0.4
      // The boards are canvas over laths and belly a little.
      const bow = (u, v) => 0.0135 + 0.0022 * Math.sin(Math.PI * u) * Math.sin(5 * v + j) + 0.0012 * Math.sin(11 * v + 3 * j) // prettier-ignore
      grid(o, 6, 30, (u, v) => [(u - 0.5) * (wide + 0.011), (1 - v) * (high - low), bow(u, v)], (u, v) => [from + u * 0.55, v]) // prettier-ignore
      o.done()
      // Worn edges catch the light.
      for (const e of [-1, 1]) tube([V((e * (wide + 0.01)) / 2, 0.002, 0.0142), V((e * (wide + 0.01)) / 2, high - low, 0.0142)], 0.0048, region, { frame: m, sides: 6, tint: 1.12 }) // prettier-ignore
      const rear = part('goods', region, { frame: m, tint: 0.5 })
      grid(rear, 1, 1, (u, v) => [(0.5 - u) * wide, (1 - v) * (high - low), -0.0135])
      rear.done()
    }
}

// ---- Wall cases ------------------------------------------------------------------------
// A black frame closes the angle between two boards, so the ends run straight
// back from the road. Pale inside, with two glass shelves. u runs to the right
// along the frame, v out of the case. What stands there is turned to the road.
for (const s of [-1, 1]) {
  const q = recess.cases,
    a = -s * q.turn
  const m = new Matrix4()
    .makeBasis(V(Math.cos(a) * scale, 0, -Math.sin(a)), V(0, 1, 0), V(0, 0, 1))
    .setPosition(q.x * s * scale, q.y - q.h / 2, q.z)
  const flush = (u, y, v) => m.clone().multiply(pose(u, y, v))
  const at = (u, y, v, ...r) =>
    new Matrix4()
      .setPosition(V(u, y, v).applyMatrix4(m))
      .multiply(pose(0, 0, 0, 0, a * 0.3))
      .multiply(pose(0, 0, 0, ...r))
  const [w, h, deep, rim] = [q.w, q.h, 0.2, 0.046]
  // The end towards the pane is shallow: there the boards come forward. A47154
  // passes it at a sharp angle and shows no side.
  const depth = (u) => mix(0.045, deep, 0.5 + (s * u) / (w - rim))
  for (const e of [-1, 1]) {
    box(flush((e * (w - rim)) / 2, 0, 0), rim, h, 0.028, 'black', 'black', 0.002, 'gloss', 1.3)
    box(flush(0, e < 0 ? 0 : h - rim, 0), w, rim, 0.028, 'black', 'black', 0.002, 'gloss', 1.3)
  }
  // Two sides, a back that runs aslant, a floor and a top, seen from inside.
  const [r, y0, y1] = [(w - rim) / 2, rim * 0.95, h - rim * 0.95]
  const lining = (at, nx, ny) => {
    const o = part('cloth', 'wall', { frame: m, tint: 1.15 })
    grid(o, nx, ny, at)
    o.done()
  }
  lining((u, v) => [mix(-r, r, u), mix(y1, y0, v), -depth(mix(-r, r, u))], 8, 12)
  for (const e of [-1, 1]) lining((u, v) => [e * r, mix(y1, y0, v), -u * depth(e * r)], 3, 12)
  for (const y of [y0, y1]) lining((u, v) => [mix(-r, r, u), y, -v * depth(mix(-r, r, u))], 8, 3)
  const [first, second] = [0.63, 0.302]
  for (const y of [first, second]) {
    const o = part('glaze', 'crystal', { frame: m, tint: 0.5 })
    const reach = (u, v) => [mix(-r, r, u), y, mix(-depth(mix(-r, r, u)) + 0.004, -0.014, v)]
    grid(o, 8, 2, reach)
    grid(o, 8, 2, (u, v) => reach(u, 1 - v).map((q, k) => (k === 1 ? q - 0.007 : q)))
    grid(o, 8, 1, (u, v) => [mix(-r, r, u), y - 0.007 * v, -0.014])
    o.done()
  }
  const dark = (m, w, h, d, r = 0.002, region = 'morocco') =>
    box(m, w, h, d, region, region, r, 'gloss', 1.3)
  const card = (u, y, v, region, k = 1, ...r) =>
    box(at(u, y, v, ...r), 0.075 * k, 0.062 * k, 0.0016, region, region, 0.0004, 'goods', 1.15)
  if (s < 0) {
    // A pressed box in milky glass on its edge: eight sides, a fan of ribs.
    const f = at(-0.092, first, -0.06, -0.14, 0.1)
    const [rx, ry] = [0.071, 0.067]
    const o = part('glaze', 'opal', { frame: f, tint: 0.72, fill: 0 })
    const edge = (t, k) => {
      const [x, y] = [Math.cos(t), Math.sin(t)]
      const r = 1 / Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) / 1.42)
      return [rx * r * x * k, ry + ry * r * y * k]
    }
    const surface = (u, v) => {
      const k = Math.min(1, v * 1.35)
      const [x, y] = edge(tau * u, k)
      if (v > 0.75) return [x, y, 0.024 - 0.19 * (v - 0.75)]
      // Ribs lie like the lines of a shell, rising from the lower left.
      const q = Math.hypot((x + 0.06) / 0.085, (y - 0.015) / 0.1)
      const rib = k < 0.86 ? 0.0036 * Math.abs(Math.sin(q * 11)) ** 0.6 : 0.002
      return [x, y, 0.024 + rib * ease((0.95 - k) * 12)]
    }
    grid(o, 96, 26, surface, (u, v) => [u * 4, v * 2])
    o.done()
    // A small beaten relief in a deep dark frame.
    const g = at(-0.086, second, -0.056, -0.1, 0.1)
    dark(g, 0.156, 0.226, 0.045)
    const r = part('goods', 'relief', { frame: on(g, 0, 0.026, 0.0242), tint: 1.2, fill: 0.15 })
    grid(r, 6, 6, (u, v) => [(u - 0.5) * 0.132, (1 - v) * 0.184, 0])
    r.done()
    box(on(g, 0, 0.019, 0.026), 0.136, 0.006, 0.006, 'silver', 'silver', 0.001, 'gloss', 1.2)
    // Below: a dark case upright, a flat one leaning on it, and a card.
    dark(at(-0.135, 0.047, -0.1, 0, 0.1), 0.05, 0.165, 0.06)
    dark(at(0.02, 0.05, -0.075, 0, 0.18, 0.42), 0.032, 0.185, 0.085, 0.003)
    card(-0.135, 0.047, -0.02, 'card', 1, -0.42, 0.05)
  } else {
    // A square clear bottle with three beads up its front.
    const bottle = at(0.045, first, -0.07, 0, -0.06)
    box(bottle, 0.086, 0.105, 0.05, 'crystal', 'crystal', 0.006, 'glaze', 0.5)
    const bead = [[0, 0], [0.007, 0.004], [0.009, 0.01], [0.007, 0.016], [0, 0.02]] // prettier-ignore
    for (const i of [0, 1, 2])
      lathe(on(bottle, 0, 0.012 + 0.03 * i, 0.025), bead, 'opal', 16, 'glaze', 1.1)
    // A round flacon under a ball stopper stands on a black block.
    const block = at(-0.03, second, -0.07)
    dark(block, 0.147, 0.068, 0.08, 0.002, 'black')
    const flask = [[0.028, 0], [0.034, 0.006], [0.037, 0.03], [0.033, 0.056], [0.021, 0.076], [0.012, 0.086], [0.011, 0.098]] // prettier-ignore
    const ball = [[0.01, 0], [0.021, 0.006], [0.026, 0.021], [0.021, 0.036], [0, 0.044]] // prettier-ignore
    lathe(on(block, -0.004, 0.068, 0), flask, 'crystal', 32, 'glaze', 0.6)
    lathe(on(block, -0.004, 0.165, 0), ball, 'crystal', 28, 'glaze', 0.95)
    dark(at(0.125, second, -0.07), 0.08, 0.16, 0.07, 0.002, 'black')
    card(0.142, second + 0.004, -0.02, 'label', 0.5, -0.05)
    dark(at(-0.05, 0.047, -0.07, 0.09, 0.2), 0.16, 0.024, 0.075)
    card(0.11, 0.047, -0.03, 'card', 0.95, -0.35, -0.08)
  }
}

// ---- Room -----------------------------------------------------------------------------
const half = 1.02 * scale
{
  // Dark cloth in widths, each with its pale selvedge, as the plate shows them.
  const joins = [240, 330, 465, 530, 603, 668, 728].map((x) => place(3 * (x + 250 - 440), 3 * (1650 - 1590), back + 0.02).x) // prettier-ignore
  const cuts = [-half - 0.05, ...joins, half + 0.05]
  for (let i = 1; i < cuts.length; i++) {
    const [a, b] = [cuts[i - 1], cuts[i]]
    const o = part('cloth', 'dark', { tint: 0.9 })
    grid(o, 14, 12, (u, v) => {
      const x = mix(a, b, u)
      const loose = Math.sin(Math.PI * u) * (0.004 + 0.008 * v)
      return [x, mix(3.74, floor, v), back + loose * Math.sin(9 * u + 2.3 * i + v) + 0.006 * Math.sin(Math.PI * u)]
    }, (u, v) => [u * 0.9 + 0.03, v * 4]) // prettier-ignore
    o.done()
    if (i > 1) {
      const r = part('goods', 'selvedge', { tint: 0.55 })
      grid(r, 1, 40, (u, v) => [a + (u - 0.5) * 0.007 + 0.0012 * Math.sin(17 * v + i), mix(3.74, floor, v), back + 0.004], (u, v) => [u * 0.2, v * 8]) // prettier-ignore
      r.done()
    }
  }
  for (const s of [-1, 1]) {
    const o = part('cloth', 'dark', { tint: 0.9 })
    const wall = (u, v) => [s * (half + 0.006 * Math.sin(9 * u + v)), mix(3.74, floor, v), mix(back, pane.z - 0.01, u)] // prettier-ignore
    grid(o, 8, 12, wall, (u, v) => [u, v * 4])
    o.done()
  }
  const o = part('goods', 'floor', { tint: 0.95 })
  grid(o, 8, 4, (u, v) => [mix(-half - 0.05, half + 0.05, u), v > 0.9 ? recess.floor - 0.04 : floor, mix(back, pane.z - 0.012, Math.min(1, v / 0.75))], (u, v) => [u * 2, v]) // prettier-ignore
  o.done()
}

// ---- Couch ------------------------------------------------------------------------------
// The scroll of its back curls out to the left. Dark velvet, with a paler cord.
const [front, rear] = [-1.625, -2.13]
{
  // The outline of the upright, from the scroll to the seat. Inner side first.
  const inner = [[0, 40, 540], [0.12, 100, 510], [0.3, 180, 555], [0.5, 262, 652], [0.7, 312, 750], [0.88, 340, 850], [1, 340, 905]] // prettier-ignore
  const outer = [[0, 45, 575], [0.12, 92, 552], [0.3, 158, 592], [0.5, 226, 682], [0.7, 272, 775], [0.88, 296, 865], [1, 298, 915]] // prettier-ignore
  const [p, q] = [line(inner), line(outer)]
  const n = 44
  const loop = (f, z) => Array.from({ length: n + 1 }, (_, i) => place(...f(i / n), front).setZ(z))
  const wrap = (a, b, uv) => {
    const o = part('silk', 'velvet', { tint: 1.7, fill: 0.06 })
    const ids = a.map((v, i) => [v, b[i]].map((w, k) => o.v(w.x, w.y, w.z, ...uv(i / n, k))))
    for (let i = 0; i < n; i++) o.f(ids[i][0], ids[i + 1][0], ids[i + 1][1], ids[i][1])
    o.done()
  }
  wrap(loop(p, rear), loop(p, front), (u, k) => [k, u * 2])
  wrap(loop(q, front), loop(q, rear), (u, k) => [k, u * 2])
  wrap(loop(p, front), loop(q, front), (u, k) => [k * 0.1, u * 2])
  for (const f of [p, q]) tube(loop(f, front + 0.002), 0.0042, 'piping', { sides: 7, tint: 1.05 })
}
{
  // Seat: a long block with a soft top that falls away at the far end.
  const [xa, xb] = [place(296, 900, front).x, place(1620, 930, front).x]
  const top = curve([[0, place(320, 880, front).y], [0.6, place(1100, 872, front).y], [0.82, place(1390, 868, front).y], [0.95, place(1560, 900, front).y], [1, place(1620, 932, front).y]]) // prettier-ignore
  const low = place(700, 1098, front).y
  const o = part('silk', 'velvet', { tint: 1.7, fill: 0.06 })
  const n = 60
  const ring = (u) => {
    const x = mix(xa, xb, u),
      y = top(u)
    return [[x, low, front], [x, y - 0.035, front], [x, y - 0.01, front - 0.008], [x, y, front - 0.035], [x, y + 0.012, (front + rear) / 2], [x, y - 0.01, rear]] // prettier-ignore
  }
  const ids = Array.from({ length: n + 1 }, (_, i) => ring(i / n).map((v, k) => o.v(...v, i / 12, k * 0.35))) // prettier-ignore
  for (let i = 0; i < n; i++)
    for (let k = 1; k < 6; k++) o.f(ids[i][k - 1], ids[i + 1][k - 1], ids[i + 1][k], ids[i][k])
  const e = ring(1).map((v) => o.v(...v, v[2] * 3, v[1] * 3))
  const foot = o.v(xb, low, rear, 0, 0)
  o.f(e[0], foot, e[5], e[4], e[3], e[2], e[1])
  o.done()
  tube(Array.from({ length: 31 }, (_, i) => V(mix(xa, xb, i / 30), top(i / 30) - 0.02, front + 0.001)), 0.004, 'piping', { sides: 7 }) // prettier-ignore
  tube([V(xa, low, front + 0.001), V(xb, low, front + 0.001)], 0.004, 'piping', { sides: 7 })
  // It stands back on a dark base.
  box(pose((xa + xb) / 2, floor, (front + rear) / 2 - 0.14), xb - xa - 0.12, low - floor, 0.22, 'black', 'black', 0.003, 'goods', 1.1) // prettier-ignore
}

// ---- The figure -----------------------------------------------------------------------------
// She leans on the scroll with her back to the street and looks to the right.
const P = place
const limb = (rows) => rows.slice(1).map((b, i) => capsule(P(...rows[i].slice(0, 3)), P(...b.slice(0, 3)), rows[i][3], b[3])) // prettier-ignore
const lean = 0.42
const trunk = (() => {
  const E = (px, py, z, a, b, d, tilt = lean) => {
    const o = P(px, py, z),
      m = new Matrix4().makeRotationZ(-tilt)
    const e = egg(V(0, 0, 0), V(a, b, d))
    return (p) => e(p.clone().sub(o).applyMatrix4(m))
  }
  return blend(
    0.05,
    E(325, 480, -1.795, 0.137, 0.155, 0.098),
    E(390, 625, -1.79, 0.122, 0.14, 0.094),
    E(505, 775, -1.795, 0.158, 0.15, 0.125, 0.7),
    // Shoulder blades and the line across the shoulders.
    capsule(P(190, 415, -1.86), P(415, 398, -1.745), 0.052, 0.05),
    capsule(P(318, 300, -1.805), P(322, 385, -1.8), 0.047, 0.075),
    capsule(P(352, 262, -1.788), P(326, 335, -1.8), 0.043, 0.05),
    E(250, 462, -1.722, 0.05, 0.075, 0.026),
    E(372, 455, -1.692, 0.05, 0.075, 0.026),
  )
})()
const arms = {
  right: blend(0.02, ...limb([[424, 400, -1.742, 0.05], [492, 500, -1.71, 0.046], [578, 625, -1.7, 0.04]]), ...limb([[582, 624, -1.7, 0.041], [590, 668, -1.86, 0.034], [600, 700, -1.95, 0.024]])), // prettier-ignore
  left: blend(0.02, ...limb([[190, 405, -1.865, 0.05], [130, 428, -1.89, 0.044], [66, 462, -1.9, 0.037]]), ...limb([[66, 464, -1.9, 0.036], [92, 500, -2.05, 0.028]])), // prettier-ignore
}
const body = blend(0.02, trunk, arms.right, arms.left)
// The spine is a shallow furrow.
const spine = blend(
  0.02,
  ...limb([
    [324, 400, -1.7, 0.003],
    [330, 480, -1.69, 0.006],
    [392, 640, -1.685, 0.005],
  ]),
)
const flesh = (p) => Math.max(body(p), -blend(0.02, spine)(p) + 0.002)
// Upper edge of the dress across her back, in pixels of the plate.
const edge = curve([[60, 390], [128, 385], [150, 372], [186, 362], [194, 474], [270, 466], [342, 440], [362, 388], [392, 358], [418, 356], [436, 372], [444, 420], [452, 470], [600, 480]]) // prettier-ignore
const cloth = (p) => {
  const [x, y] = seen(p)
  // Dress and arm part at the armhole.
  const wear = blend(0.012, trunk)(p) - 0.0055 - 0.0012 * Math.sin(p.x * 70 + p.y * 45) * Math.sin(p.y * 31 - p.x * 12) // prettier-ignore
  const side = (135 - x) / unit
  return Math.max(wear, (edge(x) - y) / unit, side)
}
{
  const [low, high] = [V(-1.0, 0.9, -2.12), V(-0.1, 1.72, -1.6)]
  solid(flesh, low, high, 'wax', {
    cell: 0.0082,
    tint: 1.08,
    hidden: (p) => cloth(p) < -0.004 || p.y < 1.0,
  })
  solid(cloth, low, high, 'crepe', { cell: 0.0072, finish: 'silk', tint: 0.9, fill: 0.06, uv: (p) => [(p.x + 1) * 1.1, (p.y - 0.9) * 1.15] }) // prettier-ignore
  // Piped edge, a dark satin band across the back and narrow straps.
  const onBack = (px, py, off) => {
    let [a, b] = [-1.5, -1.85]
    for (let i = 0; i < 26; i++) {
      const z = (a + b) / 2
      if (trunk(P(px, py, z)) - off > 0) a = z
      else b = z
    }
    return P(px, py, a)
  }
  const o = part('silk', 'band', { tint: 1.15, fill: 0.08 })
  grid(o, 40, 8, (u, v) => {
    const x = mix(191, 358, u)
    return onBack(x, mix(mix(417, 392, u), mix(476, 438, u), v), 0.0085).toArray()
  }, (u, v) => [v * 0.9, u]) // prettier-ignore
  o.done()
  for (const row of [
    [
      [189, 420],
      [186, 397],
      [185, 378],
    ],
    [
      [358, 394],
      [374, 374],
      [390, 358],
    ],
  ])
    // prettier-ignore
    tube(row.map(([x, y]) => onBack(x, y, 0.007)), 0.0042, 'band', { finish: 'silk', sides: 7, tint: 0.9 })
  // Four small hooks close it at the right.
  for (let i = 0; i < 4; i++) box(on(new Matrix4().setPosition(onBack(350 + i, 398 + 13 * i, 0.011)), 0, 0, 0, 0, 0, 0.5), 0.016, 0.005, 0.004, 'silver', 'silver', 0.001, 'gloss', 1.3) // prettier-ignore
}
{
  const at = P(420, 204, -1.79)
  head(pose(at.x, at.y, at.z, 0.07, Math.PI / 2 - 0.34, 0.03).multiply(new Matrix4().makeScale(1.05, 1.05, 1.05)), { hair: 'hair', crop: -0.15, bob: false, flat: true, cell: 0.0044 }) // prettier-ignore
}

// ---- Skirt ------------------------------------------------------------------------------------
// Gathered on a low waist, it falls over her knees and the edge of the couch to
// the floor. T is its upper line in the plate and B the lower one.
const T = line([[0, 640, 694], [0.18, 740, 684], [0.4, 890, 698], [0.6, 1000, 735], [0.78, 1105, 772], [0.9, 1185, 808], [1, 1252, 846]]) // prettier-ignore
const B = line([[0, 410, 872], [0.14, 466, 962], [0.32, 548, 1100], [0.48, 640, 1220], [0.66, 780, 1248], [0.84, 920, 1255], [1, 1044, 1250]]) // prettier-ignore
// Folds as the plate draws them, in its pixels: they fan out from the hip,
// where the skirt is gathered. Then width and depth of the hollow, and the
// height of the roll beside it.
const creases = [
  [[[634, 690], [618, 790], [634, 910], [694, 1040], [790, 1155], [884, 1238]], 15, 0.03, 0.02],
  [[[598, 716], [578, 830], [588, 960], [640, 1085], [722, 1190], [790, 1238]], 13, 0.022, 0.016],
  [[[540, 772], [516, 880], [542, 1010], [604, 1130]], 17, 0.024, 0.018],
  [[[470, 832], [476, 920], [530, 1040]], 15, 0.018, 0.014],
  [[[660, 690], [700, 800], [766, 930], [850, 1060], [930, 1160]], 40, 0.008, 0.012],
  [[[760, 690], [840, 820], [960, 980], [1030, 1130]], 60, 0.006, 0.01],
  [[[646, 1010], [660, 1080], [700, 1140]], 9, 0.012, 0.01],
  [[[610, 706], [604, 760], [612, 820]], 7, 0.01, 0.006],
  [[[566, 744], [552, 800], [556, 860]], 7, 0.009, 0.006],
  [[[506, 800], [494, 850], [500, 900]], 7, 0.009, 0.006],
] // prettier-ignore
function pleat(x, y) {
  let sum = 0
  for (const [way, wide, deep, high] of creases) {
    let [least, side, along] = [Infinity, 0, 0]
    for (let i = 1; i < way.length; i++) {
      const [[ax, ay], [bx, by]] = [way[i - 1], way[i]]
      const [dx, dy] = [bx - ax, by - ay]
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))
      const [ex, ey] = [x - ax - t * dx, y - ay - t * dy]
      const d = Math.hypot(ex, ey)
      if (d < least) [least, side, along] = [d, Math.sign(dx * ey - dy * ex), (i - 1 + t) / (way.length - 1)] // prettier-ignore
    }
    // Sharp at the hip, wide and shallow towards the hem.
    const w = wide * (0.5 + 0.8 * along),
      d = (least * side) / w
    const fade = 1 - 0.75 * along ** 2
    sum += fade * (high * Math.exp(-(((d + 1.7) / 1.3) ** 2)) - deep * Math.exp(-(d ** 2)))
  }
  return sum
}
function skirt(s, v) {
  const [a, b] = [T(s), B(s)]
  const px = mix(a[0], b[0], v) + 26 * Math.sin(Math.PI * v) * s * s,
    py = mix(a[1], b[1], v) - 10 * Math.sin(Math.PI * v) * (1 - s)
  const swell = Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, v / 0.55)) ** 2))
  const waist = -1.8 + 0.135 * Math.sqrt(Math.max(0, 1 - (2 * clamp(v) - 1) ** 2)),
    lap = mix(-1.9, -1.56, swell) + 0.02 * ease((v - 0.5) * 2)
  let z = mix(waist, lap, ease(s * 3.2 + 0.0))
  const gather = Math.exp(-s * 5) * 0.004 * Math.sin(v * 62 + 2 * Math.sin(v * 9))
  let fold = gather + 1.9 * pleat(px, py) * ease(s * 5.5)
  // Small breaks where the crêpe lies on itself.
  const slack = Math.sin(5.1 * s + 7 * v) * Math.sin(17 * v - 9 * s + 2 * Math.sin(6 * s))
  fold += 0.006 * slack * Math.sin(Math.PI * clamp(v)) + 0.0025 * Math.sin(31 * v - 7 * s) * (1 - s)
  z = Math.min(z + fold, pane.z - 0.02)
  // Below the seat it has to come out over the front of the couch.
  const over = ease((place(320, 880, front).y + 0.035 - P(px, py, z).y) / 0.045)
  return P(px, py, Math.max(z, mix(z, front + 0.014, over)))
}
{
  const [nx, ny] = [110, 120]
  const o = part('silk', 'crepe', { tint: 0.9, fill: 0.06 })
  grid(o, nx, ny, (u, v) => {
    // Both edges turn back: over the lap to the seat, and in under the hem.
    const w = v * 1.16 - 0.06
    const p = skirt(u, clamp(w))
    if (w < 0) p.add(V(0, 1.6 * w, 2.6 * w))
    if (w > 1) p.add(V(-0.1 * (w - 1), 0.05 * (w - 1), -1.6 * (w - 1)))
    return p.toArray()
  }, (u, v) => [u * 2, v * 2]) // prettier-ignore
  o.done()
  tube(Array.from({ length: 61 }, (_, i) => skirt(1, i / 60)), 0.0035, 'crepe', { finish: 'silk', sides: 6, tint: 1.15 }) // prettier-ignore

  // A panel of satin runs from her lap to the hem. Find its place on the skirt.
  const table = []
  for (let i = 0; i <= 160; i++) for (let j = 0; j <= 160; j++) table.push([i / 160, j / 160, ...seen(skirt(i / 160, j / 160))]) // prettier-ignore
  const find = (px, py) => {
    let best = table[0],
      least = Infinity
    for (const t of table) {
      const d = (t[2] - px) ** 2 + (t[3] - py) ** 2
      if (d < least) [best, least] = [t, d]
    }
    // Two steps of Newton from the nearest sample.
    let [s, v] = best
    for (let k = 0; k < 3; k++) {
      const e = 1e-3,
        q = seen(skirt(s, v)),
        a = seen(skirt(Math.min(1, s + e), v)),
        b = seen(skirt(s, v + e))
      const [ax, ay, bx, by] = [(a[0] - q[0]) / e, (a[1] - q[1]) / e, (b[0] - q[0]) / e, (b[1] - q[1]) / e] // prettier-ignore
      const det = ax * by - bx * ay
      if (Math.abs(det) < 1) break
      const [dx, dy] = [px - q[0], py - q[1]]
      s = clamp(s + (dx * by - bx * dy) / det)
      v = clamp(v + (ax * dy - dx * ay) / det)
    }
    return [s, v]
  }
  const upper = line([
    [0, 884, 762],
    [0.12, 950, 792],
    [0.4, 1060, 786],
    [0.7, 1165, 806],
    [1, 1252, 850],
  ])
  const lower = line([
    [0, 884, 766],
    [0.2, 945, 832],
    [0.45, 1030, 915],
    [0.7, 1110, 980],
    [1, 1196, 1026],
  ])
  const satin = part('silk', 'satin', { tint: 1.7, fill: 0.5 })
  grid(satin, 54, 34, (u, v) => {
    const [a, b] = [upper(u), lower(u)]
    const [s, w] = find(mix(a[0], b[0], v) + 14 * Math.sin(Math.PI * v) * u, mix(a[1], b[1], v))
    const p = skirt(s, w)
    // Loose, it breaks into short folds that run towards the hem.
    const f = Math.sin(Math.PI * v) * ease(u * 2.4)
    p.z += 0.011 + f * (0.024 * Math.sin(17 * v + 6 * u + 2 * Math.sin(5 * u)) + 0.014 * Math.sin(29 * v - 9 * u) + 0.006) // prettier-ignore
    // It covers the farther knee.
    p.z = Math.max(p.z, mix(p.z, -1.602 + f * 0.012 * Math.sin(23 * v + 4 * u), ease((u - 0.25) * 3)))
    p.z = Math.min(p.z, pane.z - 0.022)
    return p.toArray()
  }, (u, v) => [v, u]) // prettier-ignore
  satin.done()
  // Its hem is a row of pointed petals.
  for (let i = 0; i < 11; i++) {
    const t = i / 10
    const foot = P(mix(1240, 1186, t ** 1.3), mix(884, 1022, t), -1.545 - 0.05 * (1 - t))
    const [len, wide] = [0.078 + 0.014 * Math.sin(i * 2.3), 0.016]
    const m = new Matrix4().setPosition(foot).multiply(pose(0, 0, 0, 0.25 * Math.sin(i * 1.9), 0.3 * Math.sin(i * 2.7), 0.42 - 0.75 * t + 0.16 * Math.sin(i * 3.1))) // prettier-ignore
    const o = part('cloth', 'satin', { frame: m, tint: 1.35, fill: 0.5 })
    grid(o, 6, 10, (u, v) => {
      const r = wide * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * v) ** 0.8)
      return [len * v - 0.008, -r * (2 * u - 1), 0.005 * (1 - (2 * u - 1) ** 2) + 0.012 * v * v * Math.sin(i * 2.1)] // prettier-ignore
    }, (u, v) => [u * 0.4, v]) // prettier-ignore
    o.done()
  }
}

// ---- Legs and shoes ------------------------------------------------------------------------------
{
  const legs = {
    far: limb([[1120, 838, -1.72, 0.05], [1200, 850, -1.68, 0.049], [1262, 868, -1.645, 0.041], [1335, 897, -1.6, 0.027], [1352, 908, -1.585, 0.027], [1420, 914, -1.566, 0.026], [1490, 924, -1.566, 0.018]]), // prettier-ignore
    near: limb([[1080, 990, -1.67, 0.052], [1165, 1072, -1.64, 0.046], [1205, 1108, -1.625, 0.036], [1262, 1168, -1.6, 0.026], [1276, 1184, -1.595, 0.027], [1330, 1205, -1.58, 0.025], [1390, 1225, -1.578, 0.017]]), // prettier-ignore
  }
  for (const l of Object.values(legs)) solid(blend(0.022, ...l), V(0.2, floor, -1.85), V(0.95, 1.12, -1.5), 'hose', { cell: 0.005, tint: 1.08, uv: (p) => [0.3 + p.x * 0.4, (p.y - 0.5) * 0.9] }) // prettier-ignore
  const shoeTop = curve([[-0.112, 0.112], [-0.085, 0.104], [-0.045, 0.08], [-0.01, 0.06], [0.02, 0.05], [0.042, 0.055], [0.052, 0.09]]) // prettier-ignore
  const shoe = (px, py, z, lift) => {
    const p = P(px, py, z)
    if (!lift) p.y = floor + 0.001
    pump(pose(p.x, p.y, p.z, lift, Math.PI / 2 - 0.06), { h: 0.056, top: shoeTop, region: 'shoe', lining: 'kid', tint: 1.2, finish: 'gloss', straps: [{ z: 0.004, rise: 0.021, half: 0.004, button: 'silver' }] }) // prettier-ignore
  }
  shoe(1322, 1240, -1.58, 0)
  shoe(1424, 958, -1.566, -0.06)
}

for (const g of parts) for (const p of g.p) p.x = p.x / scale + recess.offset
bake(new URL('../../src/siegel.bin', import.meta.url), {
  finishes: ['gloss', 'goods', 'wax', 'cloth', 'silk', 'glaze'],
  cell: 0.022,
  low: V(-2.1, 0.2, -2.35),
  dims: [230, 166, 112],
  below: (q, p) => (q.y < floor && p.y >= floor - 0.001 && p.z < pane.z) || q.y < 0.25,
})
