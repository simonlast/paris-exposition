// Becker fils, plot 24. Bakes src/places/bridge/shops/becker.bin. Metres in the shop's own frame,
// see src/places/bridge/shops/beckerPlan.ts: x to the right, y up from the deck, z = -depth. The
// first pane and its opening are read from A47154, all the rest from the
// Collas print. Two poles of one camera, about 45 degrees to the row, place it.
import { readFileSync } from 'node:fs'
import { Matrix4, ShapeUtils, Vector2 } from 'three'
import { V } from './cloth.mjs'
import { stuffs } from './drape.mjs'
import { hung } from './tailor.mjs'
import { blend, capsule, egg } from './figure.mjs'
import { cobbler, curve } from './shoes.mjs'
import { mannequins } from './mannequin.mjs'
import { pose, on, stock } from './parts.mjs'
import { becker } from '../../src/places/bridge/shops/beckerPlan.ts'

const kit = stock(new URL('./becker.json', import.meta.url))
const { parts, part, grid, box, tube, lathe, random, bake } = kit
// Satin, metal cloth and velvet have a sheen, crêpe and wool have none.
const sheen = new Set(['satin', 'silver', 'lame', 'sash', 'scroll', 'brocade', 'cut'])
const emit = (sim, region, uv, o) =>
  kit.emit(sim, region, uv, { finish: sheen.has(region) ? 'silk' : 'cloth', ...o })
const { opening, floor, head: top, near, post, turn, jamb, end, back } = becker
const low = becker.ground
const { solid, bust, legs, hand } = mannequins(kit, { floor: floor + 0.001 })
const tau = 2 * Math.PI
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const mix = (a, b, t) => a + (b - a) * t
const ease = (x) => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}

// A pixel of the Collas print, enlarged as 1134 x 1532 from its row 300, and a
// distance from the lens give a place in the shop. The post is the anchor.
const collas = (px, py, far) => {
  const X = ((px - 567) * far) / 1900 - 0.12,
    D = far - 2.9
  return V(
    post[0] + (X - D) * Math.SQRT1_2,
    floor + 1.36 - ((py - 300) * far) / 1900,
    -(post[1] + (X + D) * Math.SQRT1_2),
  )
}

// ---- Front -------------------------------------------------------------------
// A wall or beam from a to b in plan, its outer face on the line.
function run(
  a,
  b,
  y0,
  y1,
  thick,
  region,
  { finish = 'goods', tint = 1, out = 0, print = [0.5, 0.5], bevel = 0.003 } = {},
) {
  const [dx, dd] = [b[0] - a[0], b[1] - a[1]],
    long = Math.hypot(dx, dd),
    yaw = Math.atan2(dd, dx)
  box(on(pose((a[0] + b[0]) / 2, y0, -(a[1] + b[1]) / 2, 0, yaw), 0, 0, out - thick / 2), long, y1 - y0, thick, region, region, bevel, finish, tint, print) // prettier-ignore
}
const pale = { finish: 'gloss', tint: 1 }
// Uprights: 85 mm at the free corner, as wide as in the Collas print.
function upright([x, d], wide, deep, yaw, y0 = low) {
  box(pose(x, y0, -d, 0, yaw), wide, top - y0, deep, 'paint', 'paint', 0.004, 'gloss', 1, [0.25, 4])
}
const slant = Math.atan2(post[1] - near[1], post[0] - near[0]),
  slant2 = Math.atan2(jamb[1] - turn[1], jamb[0] - turn[0])
upright(post, 0.075, 0.07, slant)
upright(near, 0.05, 0.07, slant)
upright(turn, 0.05, 0.05, slant2)
upright(jamb, 0.07, 0.06, slant2)
upright(end, 0.07, 0.06, slant2)
for (const [a, b] of [
  [near, post],
  [turn, jamb],
]) {
  run(a, b, floor - 0.012, floor + 0.022, 0.05, 'paint', { ...pale, out: 0.02 })
  run(a, b, top - 0.045, top, 0.05, 'paint', { ...pale, out: 0.02 })
  // Below the panes a dark plinth, down to the ground of the entrance.
  run(a, b, low - 0.02, floor - 0.012, 0.04, 'plinth', { finish: 'gloss', out: 0.012 })
}
run(post, turn, low - 0.02, floor + 0.012, 0.03, 'plinth', { finish: 'gloss' })
run(post, turn, top - 0.045, top, 0.03, 'paint', pale)
// The jamb between the opening and the first pane.
run([opening.left, 0.12], near, floor - 0.02, top, 0.05, 'paint', pale)
{
  // Entrance door in the line of the second pane, glazed over a low panel. The
  // plate is cut off before it, so its form is inferred.
  const at = (t) => [mix(jamb[0], end[0], t), mix(jamb[1], end[1], t)]
  for (const t of [0.09, 0.91]) run(at(t - 0.045), at(t + 0.045), low, 2.36, 0.045, 'paint', pale)
  run(at(0.13), at(0.87), low, 0.42, 0.04, 'paint', pale)
  run(at(0.13), at(0.87), 2.26, 2.36, 0.045, 'paint', pale)
  run(at(0), at(1), 2.4, 2.47, 0.06, 'paint', pale)
  run(at(0), at(1), top - 0.045, top, 0.05, 'paint', pale)
  const [x, d] = at(0.13)
  tube([V(x + 0.03, 1.12, -d + 0.05), V(x + 0.03, 1.32, -d + 0.05)], 0.009, 'shoe', { finish: 'gloss', sides: 8 }) // prettier-ignore
}

// A plain box for the blind under the lintel, in two steps. A47154.
{
  const [a, b] = [opening.left + 0.02, opening.right - 0.02]
  const board = (y0, y1, z) => box(pose((a + b) / 2, y0, z - 0.06), b - a, y1 - y0, 0.12, 'paint', 'paint', 0.004, 'gloss', 1, [4, 0.25]) // prettier-ignore
  board(3.492, 3.6, -0.03)
  board(3.4, 3.488, -0.052)
}

// A written card stands inside the left corner of the window. A47154.
box(pose(opening.left + 0.24, floor, -0.5, -0.16, 0.35), 0.2, 0.32, 0.002, 'sheet', 'sheet', 0.0004, 'goods') // prettier-ignore

// Name on the first pane: B is lost behind the blind, then E C K E R in capitals
// of 21 cm with FILS below, set down to the right. Both photographs.
{
  const letters = JSON.parse(readFileSync(new URL('./becker_letters.json', import.meta.url)))
  const m = pose(near[0], 0, -near[1], 0, slant)
  const long = Math.hypot(post[0] - near[0], post[1] - near[1])
  function letter(name, right, y, size) {
    const u = size / 27
    for (const ring of letters[name]) {
      let q = ring.map(([a, b]) => new Vector2(right - (26 - a) * u, y - b * u))
      if (ShapeUtils.area(q) < 0) q = q.reverse()
      const o = part('gloss', 'white', { frame: m, fill: 0.85 })
      const ids = q.map((p) => o.v(p.x, p.y, 0.004, 0.2 + p.x * 0.3, p.y * 0.3))
      for (const f of ShapeUtils.triangulateShape(q, [])) o.f(...f.map((i) => ids[i]))
      o.done()
    }
  }
  const right = long - 0.098
  ;[...'ECKER'].forEach((c, i) => letter(c, right, 3.47 - 0.2575 * i, 0.214))
  ;[...'FILS'].forEach((c, i) => letter(c, right, 2.172 - 0.1005 * i, 0.081))
}

// ---- Room --------------------------------------------------------------------
{
  // Boards run along the shop on the display floor.
  const outline = [
    [opening.left, 0.12],
    near,
    post,
    turn,
    jamb,
    end,
    [end[0], back],
    [opening.left, back],
  ]
  const flat = (q, y, region, tint, size) => {
    let v = q.map(([x, d]) => new Vector2(x, -d))
    if (ShapeUtils.area(v) > 0) v = v.reverse()
    const o = part('goods', region, { tint })
    const ids = v.map((p) => o.v(p.x, y, p.y, p.x / size + 7, p.y / size + 7))
    for (const [a, b, c] of ShapeUtils.triangulateShape(v, [])) o.f(ids[a], ids[c], ids[b])
    o.done()
  }
  // The print repeats at half a metre, so the floor is laid in strips.
  for (let k = 0; k < 7; k++)
    for (let i = 0; i < 6; i++) {
      const [d0, x0] = [0.1 + k * 0.48, opening.left + i * 0.48]
      const cell = [[x0, d0], [x0 + 0.48, d0], [x0 + 0.48, d0 + 0.48], [x0, d0 + 0.48]] // prettier-ignore
      // Cut by the glass line.
      const q = clip(cell, outline)
      if (q.length > 2) {
        const v = q.map(([x, d]) => new Vector2(x, -d))
        const w = ShapeUtils.area(v) > 0 ? v.reverse() : v
        const o = part('gloss', 'boards', { tint: 0.96 + 0.06 * random() })
        const ids = w.map((p) => o.v(p.x, floor, p.y, (p.x - x0) / 0.48, (-p.y - d0) / 0.48))
        for (const [a, b, c] of ShapeUtils.triangulateShape(w, [])) o.f(ids[a], ids[c], ids[b])
        o.done()
      }
    }
  flat([[opening.left, 0.12], [opening.right, 0.12], [opening.right, back], [opening.left, back]], low, 'plinth', 1.5, 0.6) // prettier-ignore
  // The side wall takes the daylight and stands nearly white behind the queen in
  // A47154, which shows the back in deep shade.
  const wall = (a, b, tint = 1, fill = 0) => {
    const from = kit.parts.length
    run(a, b, low, 3.62, 0.03, 'wall', { out: 0, print: [1, 1], tint })
    for (const g of kit.parts.slice(from)) g.fill = fill
    run(a, b, floor, floor + 0.085, 0.012, 'skirt', { out: 0.012, finish: 'gloss' })
  }
  // Daylight falls off along the side wall. Behind the name it is already dark.
  const fall = [0.12, 0.42, 0.48, 0.54, 0.6, 0.66, 0.72, 0.78, 0.84, back]
  for (let i = 1; i < fall.length; i++) wall([opening.left, fall[i]], [opening.left, fall[i - 1]], 1.2 - 0.035 * (i - 1), 0.9 - 0.06 * (i - 1)) // prettier-ignore
  wall([opening.left, back], [opening.right, back], 0.42)
  wall([opening.right, 0.76], [opening.right, back], 0.62)
  // Ceiling, facing down.
  const o = part('goods', 'wall', { tint: 0.4 })
  grid(o, 6, 6, (u, v) => [mix(opening.left, opening.right, u), 3.61, -mix(0.2, back, v)], (u, v) => [u * 3, v * 3]) // prettier-ignore
  o.done()
}
// Sutherland and Hodgman, for a cell that is convex against the floor outline:
// the outline is kept and cut by the four sides of the cell.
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

// The framed sign on the wall of the entrance. The second pane mirrors it in
// the Collas print, with its painted flowers and its dark frame.
{
  const [d0, d1, y0, y1] = [1.12, 2.42, 0.86, 2.46],
    x = opening.right - 0.034
  const o = part('gloss', 'sign', {})
  // Seen towards +x the deep end is at the left. The print lies on its side.
  grid(
    o,
    1,
    1,
    (u, v) => [x - 0.012, mix(y1, y0, v), -mix(d1, d0, u)],
    (u, v) => [v, 1 - u],
  )
  o.done()
  const bar = (a, b, y, e) => box(pose(x - 0.012, y, -(a + b) / 2, 0, 0), 0.04, e, b - a, 'iron', 'iron', 0.003, 'gloss') // prettier-ignore
  bar(d0 - 0.05, d1 + 0.05, y0 - 0.05, 0.05)
  bar(d0 - 0.05, d1 + 0.05, y1, 0.05)
  for (const d of [d0 - 0.05, d1]) bar(d, d + 0.05, y0, y1 - y0)
}

// ---- Shared cuts ---------------------------------------------------------------
const round = (r, a, h, k = 0.68) => V(r * Math.sin(a), h, k * r * Math.cos(a))
const ring = (sim, j) => Array.from({ length: sim.nx + 1 }, (_, i) => sim.p[sim.id(sim.closed ? i % sim.nx : i, j)].clone()) // prettier-ignore
const side = (sim, i) => Array.from({ length: sim.ny + 1 }, (_, j) => sim.p[sim.id(i, j)].clone())
const trunk = [
  egg(V(0, 1.3, 0), V(0.182, 0.17, 0.115)),
  egg(V(0, 1.03, -0.002), V(0.152, 0.2, 0.112)),
  egg(V(0, 0.8, -0.005), V(0.168, 0.19, 0.125)),
  // Her thighs keep the skirt from closing under the hip.
  capsule(V(-0.085, 0.75, 0), V(-0.075, 0.45, 0), 0.08, 0.062),
  capsule(V(0.085, 0.75, 0), V(0.075, 0.45, 0), 0.08, 0.062),
]
// Everything beneath a garment, as one distance.
const within =
  (list, skin = 0) =>
  (x, y, z) => {
    const p = V(x, y, z)
    return Math.min(...list.map((f) => f(p))) - skin
  }
const clear = (sdf, skin) => (p) => sdf(p) - skin
// A straight dress: narrow at the neck, easy at the hem.
function sheath({
  neck,
  hem,
  nx = 120,
  ny = 60,
  girth,
  fold = 0.04,
  folds = 11,
  k = 0.68,
  solids = trunk,
  stuff = stuffs.crepe,
  cell = 0.024,
  from = 1.4,
  gather = 0,
}) {
  return hung({
    nx,
    ny,
    closed: true,
    at: (u, v) => {
      const a = tau * u - Math.PI,
        r = 0.105 + 0.066 * Math.min(1, v * 6) ** 0.6 + 0.022 * v
      return round(r * (1 + fold * (gather + (1 - gather) * v) * Math.sin(folds * a + Math.sin(3 * a))), a, mix(neck(a), hem, v), mix(0.62, k, v)) // prettier-ignore
    },
    rest: (a, b, w) => {
      const i = Math.min(Math.abs((a % w) - (b % w)), w - Math.abs((a % w) - (b % w))),
        v = (Math.floor(a / w) + Math.floor(b / w)) / 2 / ny
      return Math.hypot(
        (girth(v) * i) / w,
        ((Math.floor(a / w) - Math.floor(b / w)) * (from - hem)) / ny,
      )
    },
    pins: Array.from({ length: nx }, (_, i) => [i, 0]),
    body: within(solids),
    stuff,
    cell,
  })
}

// Silver kid shoes with one strap and a waisted heel, as both figures wear.
const { pump } = cobbler(kit)
const shod = (f) =>
  pump(
    f
      .clone()
      .multiply(new Matrix4().makeTranslation(0, 0, 0.061))
      .multiply(new Matrix4().makeScale(0.96, 0.96, 0.94)),
    {
      h: 0.056,
      top: curve([[-0.112, 0.118], [-0.085, 0.11], [-0.045, 0.086], [-0.01, 0.066], [0.02, 0.056], [0.042, 0.058], [0.052, 0.09]]), // prettier-ignore
      region: 'shoe',
      lining: 'white',
      tint: 1.12,
      finish: 'lustre',
      straps: [{ z: 0.004, rise: 0.021, half: 0.0045, button: 'white' }],
    },
  )

// Where a point of the print meets a height above the boards.
const foot = (px, py, h = 0) => {
  const q = collas(px, py, ((1.36 - h) * 1900) / (py - 300))
  return V(q.x, floor + h, q.z)
}
// Ankle and turn of a shoe from its toe and heel in the print, as [x, z, turn]
// in the frame of the figure.
const step = (f, toe, heel) => {
  const back = f.clone().invert(),
    [a, b] = [toe, heel].map((q) => q.clone().applyMatrix4(back)),
    d = V(a.x - b.x, 0, a.z - b.z).normalize()
  return [a.x - 0.185 * d.x, a.z - 0.185 * d.z, Math.atan2(d.x, d.z)]
}

// ---- First figure --------------------------------------------------------------
// She faces the avenue corner. Her hair is drawn back to a low knot, her head
// turned over her left shoulder, and her left hand lies on her breast.
{
  const p = collas(300, 1075, 3.25)
  const f = pose(p.x, floor, p.z, 0, Math.PI / 4)
  // One foot behind the other, both read off the boards.
  legs(f, [step(f, foot(221, 1051), foot(249, 974, 0.07)), step(f, foot(380, 1092), foot(312, 1064))], { top: 0.5, region: 'hose', cell: 0.0078, shod }) // prettier-ignore
  const look = on(f, 0.084, 1.64, 0.035, 0.24, 1.15, 0.02)
  const chest = [
    egg(V(0, 1.31, 0), V(0.165, 0.13, 0.1)),
    capsule(V(-0.1, 1.372, -0.012), V(0.1, 1.372, -0.012), 0.04),
  ]
  const [low, high] = [V(-0.21, 1.2, -0.15), V(0.21, 1.62, 0.15)]
  bust(look, f, chest, { base: V(0.004, 1.36, -0.01), low, high, hair: 'hair', knot: true })

  // Her left arm, bent across, with the fingers laid on the lamé.
  const shoulder = V(0.152, 1.362, -0.012),
    elbow = V(0.24, 1.125, -0.01),
    wrist = V(0.058, 1.225, 0.176),
    tip = V(-0.078, 1.335, 0.19)
  const arm = blend(0.03, capsule(shoulder, elbow, 0.042, 0.035), capsule(elbow, wrist, 0.035, 0.0205))
  solid(arm, V(0.0, 1.04, -0.08), V(0.28, 1.43, 0.25), 'wax', { frame: f, cell: 0.0075, tint: 1.05 })
  hand(f, wrist, tip, { cell: 0.0046, spread: 1.12, stub: 0.018 })
  // Her right arm stands off under the cape and carries it.
  const other = [V(-0.152, 1.362, -0.012), V(-0.292, 1.17, 0.03), V(-0.2, 1.05, 0.15)]

  // Crêpe dress, gathered at the neck, in two tiers with a scalloped edge.
  const neck = (a) => 1.405 - 0.035 * Math.max(0, Math.cos(a)) + 0.02 * Math.abs(Math.sin(a))
  const scallop = (sim, n, deep) =>
    sim.p.forEach((q, i) => {
      const v = Math.floor(i / sim.w) / sim.ny,
        a = Math.atan2(q.x, q.z)
      q.y += deep * (1 - Math.abs(Math.sin((n * a) / 2))) ** 1.5 * v ** 14
    })
  const long = (hem) => (u, v) => [u * 4, Math.max(0.02, 1 - ((1 - v) * (1.4 - hem)) / 0.2)]
  const under = sheath({ neck: () => 0.86, hem: 0.415, nx: 120, ny: 26, girth: (v) => 0.95 + 0.2 * v, fold: 0.035, from: 0.86, solids: [egg(V(0, 0.8, -0.005), V(0.16, 0.19, 0.117)), egg(V(0, 0.55, 0), V(0.155, 0.2, 0.115))] }) // prettier-ignore
  // Its top edge starts at the hip instead of the neck.
  under.p.forEach((q, i) => {
    const v = Math.floor(i / under.w) / under.ny
    const l = Math.hypot(q.x, q.z / 0.7)
    const r = mix(0.15, Math.min(l, 0.176), ease(v * 2))
    q.x *= r / l
    q.z *= r / l
  })
  scallop(under, 9, 0.02)
  under.p.forEach((q) => q.applyMatrix4(f))
  emit(under, 'tier', (u, v) => [u * 4, Math.max(0.7, 1 - ((1 - v) * 0.445) / 0.2)], {
    tint: 1.1,
    fill: 0.15,
  })
  const gown = sheath({ neck, hem: 0.575, girth: (v) => 0.68 + 0.44 * Math.min(1, v * 6) ** 0.7 + 0.24 * v, folds: 15, fold: 0.075, gather: 0.55 }) // prettier-ignore
  scallop(gown, 9, 0.022)
  // Fine gathers fall from the neck. They are laid on after the cloth settles.
  gown.p.forEach((q, i) => {
    const v = Math.floor(i / gown.w) / gown.ny,
      a = tau * ((i % gown.w) / gown.nx),
      l = Math.hypot(q.x, q.z)
    const d =
      0.0055 * Math.sin(20 * a + 1.3 * Math.sin(5 * a) + 1.5 * v) + 0.004 * Math.sin(11 * a - 2 * v)
    q.x *= 1 + (d * Math.min(1, v * 8 + 0.4)) / l
    q.z *= 1 + (d * Math.min(1, v * 8 + 0.4)) / l
  })
  gown.p.forEach((q) => q.applyMatrix4(f))
  emit(gown, 'tier', long(0.575), { tint: 1.14, fill: 0.18 })
  for (const sim of [gown, under])
    tube(ring(sim, sim.ny), 0.0022, 'black', { finish: 'cloth', sides: 5 })
  // Pearls of the neckline, and two dark threads that hang from it to the knot.
  tube(ring(gown, 0), 0.0045, 'crepe', { finish: 'cloth', sides: 6 })
  for (const s of [0, 1])
    tube(Array.from({ length: 30 }, (_, i) => {
      const t = i / 29
      return round(0.187 - 0.012 * Math.sin(Math.PI * t), mix(-0.12 + 0.03 * s, -0.22 + 0.1 * s, t), mix(1.36, 0.6 - 0.07 * s, t), 0.72).applyMatrix4(f) // prettier-ignore
    }), 0.0017, 'black', { finish: 'cloth', sides: 4 }) // prettier-ignore

  // Sash. Satin drawn from both hips into the knot, a dark band above it, and
  // two long ends of rust velvet lined with satin.
  const hip = (a, y) => 0.176 + 0.008 * Math.cos(2 * a) + 0.012 * ease((0.9 - y) * 4)
  const wrap = (region, y0, y1, half0, half1, lift, folds, tint, finish = 'silk') => {
    for (const s of [-1, 1]) {
      const o = part(finish, region, { frame: f, tint, fill: 0.12 })
      grid(o, 48, 14, (u, v) => {
        const w = s > 0 ? 1 - u : u // runs from the back to the front on each side
        const a = s * Math.PI * (1 - w)
        const pull = clamp((w - 0.66) / 0.33) ** 0.92
        const y = mix(y0, y1, pull) + (0.5 - v) * 2 * mix(half0, half1, pull ** 1.3)
        const crease = 0.006 * ease(pull * 1.3) * (1 - 0.35 * pull) * Math.sin((v * folds + 0.5 * Math.sin(w * 7)) * tau) + 0.006 * pull * Math.sin(Math.PI * v)
        return round(hip(a, y) + mix(-0.012, lift + crease, ease((0.86 - Math.abs(a)) / 0.12)), a, y, 0.74).toArray()
      }, (u, v) => [v * 1.5, u * 2]) // prettier-ignore
      o.done()
    }
  }
  wrap('satin', 0.875, 0.755, 0.078, 0.018, 0.014, 3.4, 1.12)
  wrap('sash', 1.0, 0.785, 0.04, 0.02, 0.02, 1.8, 0.62)
  const knot = blend(
    0.012,
    egg(V(-0.008, 0.742, 0.155), V(0.05, 0.036, 0.032)),
    capsule(V(-0.045, 0.765, 0.15), V(0.03, 0.762, 0.158), 0.02, 0.022),
    capsule(V(0.005, 0.775, 0.166), V(0.012, 0.71, 0.166), 0.021, 0.024),
  )
  solid((q) => knot(q) + 0.0035 * Math.sin(q.y * 190 + q.x * 60) + 0.0018 * Math.sin(q.x * 150 + q.y * 90), V(-0.09, 0.67, 0.09), V(0.08, 0.83, 0.22), 'sash', { frame: f, cell: 0.005, finish: 'cloth', tint: 0.66, uv: (q) => [q.x * 5, q.y * 3] }) // prettier-ignore
  const tail = (x, y1, w0, w1, z, region, tint, turnUp = 0) => {
    const sim = { nx: 16, ny: 46, w: 17, closed: false, id: (i, j) => j * 17 + i, p: [] }
    for (let j = 0; j <= 46; j++)
      for (let i = 0; i <= 16; i++) {
        const [u, v] = [i / 16 - 0.5, j / 46]
        const w = mix(w0, w1, ease(v * 1.4))
        const fold =
          (0.004 + 0.012 * ease(v * 3) * (1 - 0.3 * v)) *
          Math.sin(u * 13 + x * 40 + 0.9 * Math.sin(v * 5))
        sim.p.push(V(x + 0.03 * v * Math.sin(v * 3 + x * 20) + u * w, mix(0.74, y1 + 0.035 * u * (x < 0 ? 1 : -1), v), z + fold + 0.012 * Math.sin(v * 4) + turnUp * v * v * u).applyMatrix4(f)) // prettier-ignore
      }
    emit(sim, region, (u, v) => [u * 0.9, v * 1.6], { tint, fill: 0.1 })
    tube(side(sim, 0), 0.0018, region, { finish: 'cloth', sides: 4, tint })
    tube(side(sim, 16), 0.0018, region, { finish: 'cloth', sides: 4, tint })
  }
  tail(-0.022, 0.17, 0.05, 0.098, 0.178, 'sash', 0.68)
  tail(0.03, 0.185, 0.03, 0.062, 0.168, 'satin', 0.95, 0.12)

  // Long open robe of metal cloth. The opening widens from breast to hem.
  const rx = 116,
    ry = 58
  const gap = (v) => [0.5 + 0.5 * ease(v), 0.42 + 0.56 * ease(v)] // to her left, to her right
  const robe = hung({
    nx: rx,
    ny: ry,
    at: (u, v) => {
      const [a0, a1] = gap(v),
        a = a0 + (tau - a0 - a1) * u,
        r = 0.12 + 0.078 * Math.min(1, v * 6) ** 0.6 + 0.045 * v
      return round(r * (1 + 0.1 * v * Math.sin(11 * a + 0.6)), a, mix(1.425, 0.44, v), 0.64 + 0.12 * v)
    },
    rest: (a, b, w) => {
      const i = Math.abs((a % w) - (b % w)),
        v = (Math.floor(a / w) + Math.floor(b / w)) / 2 / ry
      return Math.hypot(((0.58 + 0.38 * Math.min(1, v * 6) ** 0.7 + 0.22 * v) * i) / rx, ((Math.floor(a / w) - Math.floor(b / w)) * 1.0) / ry) // prettier-ignore
    },
    pins: Array.from({ length: rx + 1 }, (_, i) => [i, 0]),
    body: within(
      [
        egg(V(0, 1.27, 0), V(0.196, 0.18, 0.124)),
        egg(V(0, 0.82, -0.005), V(0.192, 0.22, 0.143)),
        egg(V(0, 0.52, 0), V(0.188, 0.22, 0.139)),
        // It passes over her bent arm, which comes out at its front edge.
        clear(capsule(shoulder, elbow, 0.046, 0.042), 0.008),
        clear(capsule(elbow, elbow.clone().lerp(wrist, 0.4), 0.042, 0.038), 0.008),
      ],
      0.004,
    ),
    stuff: stuffs.silk,
    cell: 0.028,
  })
  // Settled cloth hangs straight, so each row is opened again to its width.
  for (let j = 0; j <= ry; j++) {
    const turn = (q) => (Math.atan2(q.x, q.z / 0.72) + tau) % tau
    const [a, b] = [turn(robe.p[robe.id(0, j)]), turn(robe.p[robe.id(rx, j)])],
      [c, d] = [gap(j / ry)[0], tau - gap(j / ry)[1]]
    for (let i = 0; i <= rx; i++) {
      const q = robe.p[robe.id(i, j)],
        l = Math.hypot(q.x, q.z / 0.72),
        t = mix(c, d, clamp((turn(q) - a) / (b - a)))
      q.set(l * Math.sin(t), q.y, 0.72 * l * Math.cos(t))
    }
  }
  robe.p.forEach((q) => q.applyMatrix4(f))
  emit(robe, 'lame', (u, v) => [u * 3, v], { tint: 1.05, fill: 0.12 })
  for (const i of [0, rx]) tube(side(robe, i), 0.0034, 'silver', { finish: 'cloth', sides: 5 })

  // The cape. Its front falls open from the breast to her right elbow.
  const cx = 168,
    cy = 58,
    hem = 0.52
  const open = (v) => [0.74 + 0.12 * v, mix(-0.1, 0.8, ease(v * 3.6))]
  const reach = capsule(other[1], other[2], 0.05, 0.04)
  const cape = hung({
    nx: cx,
    ny: cy,
    at: (u, v) => {
      const [a0, a1] = open(v),
        a = a0 + (tau - a0 - a1) * u
      const lift = Math.exp(-(((a - 4.75) / 0.7) ** 2))
      const r = 0.1 + 0.135 * Math.min(1, v * 4.6) ** 0.72 + 0.085 * v + 0.06 * lift * Math.min(1, v * 3)
      return round(
        r * (1 + 0.055 * v * Math.sin(9 * a + 0.4) + 0.03 * v * Math.sin(17 * a)),
        a,
        mix(1.455, hem, v ** 1.04),
        0.7 + 0.12 * v,
      )
    },
    rest: (a, b, w) => {
      const i = Math.abs((a % w) - (b % w)),
        v = (Math.floor(a / w) + Math.floor(b / w)) / 2 / cy
      return Math.hypot(((0.52 + 0.66 * Math.min(1, v * 4.6) ** 0.75 + 0.72 * v) * i) / cx, ((Math.floor(a / w) - Math.floor(b / w)) * 0.99) / cy) // prettier-ignore
    },
    pins: Array.from({ length: cx + 1 }, (_, i) => [i, 0]),
    body: within(
      [
        egg(V(0, 1.34, 0), V(0.212, 0.14, 0.135)),
        egg(V(0, 1.1, 0), V(0.216, 0.26, 0.155)),
        egg(V(0, 0.68, 0), V(0.222, 0.36, 0.172)),
        clear(capsule(other[0], other[1], 0.056, 0.05), 0.01),
        clear(reach, 0.01),
        clear(capsule(shoulder, elbow, 0.058, 0.05), 0.014),
        clear(capsule(elbow, elbow.clone().lerp(wrist, 0.35), 0.05, 0.046), 0.012),
      ],
      0.004,
    ),
    stuff: stuffs.velvet,
    cell: 0.032,
  })
  // Its front edges are cut in scallops, as the left one shows best.
  for (let j = 4; j <= cy; j++)
    for (const i of [0, cx]) {
      const step = cape.p[cape.id(i ? cx - 2 : 2, j)].clone().sub(cape.p[cape.id(i, j)])
      const wave = 0.5 - 0.5 * Math.cos((j / cy) * tau * 7.5)
      cape.p[cape.id(i, j)].addScaledVector(step.normalize(), 0.013 * wave)
    }
  // From the elbow down that edge is thrown back and shows the inside.
  const turned = 13,
    fold = cx - turned
  // The way out of the cloth at each point, evened over a hand's breadth.
  const outward = Array.from({ length: cy + 1 }, (_, j) =>
    Array.from({ length: cx + 1 }, (_, i) => {
      const at = (a, b) => cape.p[cape.id(clamp(i + a, 0, cx), clamp(j + b, 0, cy))]
      return at(3, 0)
        .clone()
        .sub(at(-3, 0))
        .cross(at(0, 2).clone().sub(at(0, -2)))
        .normalize()
    }),
  )
  {
    // The same side all over, also in the hollow of a fold.
    let out = 0
    outward.forEach((row, j) => row.forEach((n, i) => (out += n.x * cape.p[cape.id(i, j)].x + n.z * cape.p[cape.id(i, j)].z))) // prettier-ignore
    if (out < 0) outward.flat().forEach((n) => n.negate())
  }
  const thrown = (j) => ease((j / cy - 0.2) / 0.16)
  for (let j = 0; j <= cy; j++)
    for (let k = 1; k <= turned; k++) {
      const q = cape.p[cape.id(fold + k, j)],
        under = cape.p[cape.id(fold - k, j)]
      const over = under
        .clone()
        .addScaledVector(outward[j][fold - k], 0.014 + 0.012 * Math.sin((Math.PI * k) / turned / 1.3))
      q.lerp(over, thrown(j))
    }
  const inner = { ...cape, p: cape.p.map((q) => q.clone()) }
  inner.p.forEach((q, n) => {
    const [i, j] = [n % inner.w, Math.floor(n / inner.w)]
    const back = i > fold ? thrown(j) : 0
    q.addScaledVector(outward[j][back > 0.5 ? 2 * fold - i : i], 0.0055 * (2 * back - 1))
  })
  for (const sim of [cape, inner]) sim.p.forEach((q) => q.applyMatrix4(f))
  // Where the edge is thrown back its printed side is hidden, so it is not drawn there.
  const piece = (sim, i0, i1, j1) => ({ nx: i1 - i0, ny: j1, w: i1 - i0 + 1, closed: false, id: (i, j) => j * (i1 - i0 + 1) + i, p: Array.from({ length: j1 + 1 }, (_, j) => Array.from({ length: i1 - i0 + 1 }, (_, i) => sim.p[sim.id(i0 + i, j)])).flat() }) // prettier-ignore
  const over = Array.from({ length: cy }, (_, j) => j).find((j) => thrown(j) > 0.5)
  emit(piece(cape, 0, fold, cy), 'cut', (u, v) => [(u * 4 * fold) / cx, v], { tint: 1.16, fill: 0.2 })
  emit(piece(cape, fold, cx, over), 'cut', (u, v) => [4 * mix(fold / cx, 1, u), (v * over) / cy], { tint: 1.16, fill: 0.2 }) // prettier-ignore
  emit(inner, 'inside', (u, v) => [u * 5, v], { tint: 1, fill: 0.08 })
  // Turned facing of silver along the open edge, and a sheer band below it.
  const facing = { nx: 6, ny: cy - 8, w: 7, closed: false, id: (i, j) => j * 7 + i, p: [] }
  for (let j = 8; j <= cy; j++)
    for (let i = 0; i <= 6; i++) {
      const q = inner.p[inner.id(cx - 5 - 2 * i, j)].clone()
      const away = 2 * thrown(j) - 1,
        a = cx - 5 - 2 * i
      const out = outward[j][away > 0 && a > fold ? 2 * fold - a : a].clone().transformDirection(f)
      facing.p.push(q.addScaledVector(out, away * (0.006 + 0.005 * Math.abs(Math.sin(i * 1.7)))))
    }
  emit(facing, 'silver', (u, v) => [u * 0.5, v * 2], { tint: 0.95, fill: 0.1 })
  const from = Math.round(cx * 0.62)
  const veil = {
    nx: cx - from,
    ny: 4,
    w: cx - from + 1,
    closed: false,
    id: (i, j) => j * (cx - from + 1) + i,
    p: [],
  }
  for (let j = 0; j <= 4; j++)
    for (let i = from; i <= cx; i++)
      veil.p.push(inner.p[inner.id(i, cy)].clone().add(V(0, 0.03 - 0.04 * j, 0)))
  emit(veil, 'gauze', (u, v) => [u * 4, v], { tint: 1, fill: 0.1 })

  // Standing collar of pleated satin, open in a V.
  const kx = 320,
    ky = 12
  const collar = { nx: kx, ny: ky, w: kx + 1, closed: false, id: (i, j) => j * (kx + 1) + i, p: [] }
  for (let j = 0; j <= ky; j++)
    for (let i = 0; i <= kx; i++) {
      // Its ends lie on the breast and it climbs to the jaw behind them.
      const v = j / ky,
        a = mix(0.2 + 0.2 * v, tau - 0.2 - 0.2 * v, i / kx),
        rise = ease((Math.min(i, kx - i) / kx) * 5.5)
      const r = mix(0.178, mix(0.15, 0.108, rise), v ** 0.8) + 0.018 * v ** 3
      const crush =
        (0.3 + 0.7 * v) * (0.007 * Math.sin(a * 13 + 4 * v) + 0.0045 * Math.sin(a * 29 - 7 * v + 1)) + 0.0016 * Math.sin(a * 61 + 2 * v) // prettier-ignore
      collar.p.push(V((r + crush) * Math.sin(a) + 0.006, mix(1.392, mix(1.43, 1.592, rise) + 0.005 * Math.sin(a * 9), v), 0.84 * (r + crush) * Math.cos(a) - 0.012).applyMatrix4(f)) // prettier-ignore
    }
  emit(collar, 'satin', (u, v) => [u * 7, v * 0.5], { tint: 1.25, fill: 0.35, finish: 'silk' })
  tube(ring(collar, ky), 0.0026, 'white', { finish: 'cloth', sides: 5 })
}

// ---- Second figure --------------------------------------------------------------
// She stands farther back, turned away, in a dark cape with a silver edge over
// a printed dress. Bobbed dark hair.
{
  const p = collas(872, 892, 4.3)
  const f = pose(p.x, floor, p.z, 0, -2.0)
  legs(f, [[-0.075, 0.03, 0.5], [0.05, -0.02, 1.15]], { top: 0.5, region: 'hose', cell: 0.0078, shod }) // prettier-ignore
  const look = on(f, 0.03, 1.655, 0.074, 0.24, 0.85)
  const chest = [egg(V(0, 1.32, 0), V(0.165, 0.13, 0.1)), capsule(V(-0.1, 1.385, -0.012), V(0.1, 1.385, -0.012), 0.04)] // prettier-ignore
  bust(look, f, chest, { base: V(0, 1.36, 0.022), thick: 0.046, low: V(-0.21, 1.2, -0.15), high: V(0.21, 1.62, 0.15), hair: 'dark', other: true }) // prettier-ignore
  const dress = sheath({ neck: (a) => 1.425 + 0.02 * Math.abs(Math.sin(a)), hem: 0.43, girth: (v) => 0.6 + 0.44 * Math.min(1, v * 6) ** 0.7 + 0.1 * v, folds: 9, fold: 0.05 }) // prettier-ignore
  dress.p.forEach((q) => q.applyMatrix4(f))
  emit(dress, 'scroll', (u, v) => [u * 2 + 0.3, v * 1.15], { tint: 1.25, fill: 0.15 })
  tube(ring(dress, dress.ny), 0.003, 'silver', { finish: 'cloth', sides: 5 })
  const cx = 140,
    cy = 54
  const [g0, g1] = [3.78, -2.04]
  const cape = hung({
    nx: cx,
    ny: cy,
    at: (u, v) => {
      const slit = 0.3 * (1 - ease(v * 2)) * (1 - 2 * u),
        a = g0 + (tau - g0 - g1) * u - slit,
        r = 0.1 + 0.135 * Math.min(1, v * 4.4) ** 0.7 + 0.07 * v
      return round(r * (1 + 0.05 * v * Math.sin(8 * a)), a, mix(1.475, 0.49, v), 0.72 + 0.12 * v)
    },
    rest: (a, b, w) => {
      const i = Math.abs((a % w) - (b % w)),
        v = (Math.floor(a / w) + Math.floor(b / w)) / 2 / cy
      return Math.hypot((0.86 * (0.5 + 0.62 * Math.min(1, v * 4.4) ** 0.75 + 0.5 * v) * i) / cx, ((Math.floor(a / w) - Math.floor(b / w)) * 1.0) / cy) // prettier-ignore
    },
    pins: Array.from({ length: cx + 1 }, (_, i) => [i, 0]),
    body: within([egg(V(0, 1.36, 0), V(0.208, 0.13, 0.135)), egg(V(0, 1.1, 0), V(0.21, 0.26, 0.15)), egg(V(0, 0.7, 0), V(0.216, 0.34, 0.165))], 0.004), // prettier-ignore
    stuff: stuffs.velvet,
    cell: 0.032,
  })
  cape.p.forEach((q) => q.applyMatrix4(f))
  emit(cape, 'black', (u, v) => [u * 5, v * 2], { tint: 1, fill: 0.06 })
  // One broad band of satin runs down the edge at her left. Beside it the cape
  // folds in again, dark, before the figured silk shows.
  const strip = { nx: 7, ny: cy - 1, w: 8, closed: false, id: (i, j) => j * 8 + i, p: [] }
  for (let j = 1; j <= cy; j++)
    for (let i = 0; i <= 7; i++) {
      const q = cape.p[cape.id(cx - i, j)].clone()
      const c = V(0, q.y, 0).applyMatrix4(f)
      strip.p.push(q.add(q.clone().sub(c).setY(0).normalize().multiplyScalar(0.004 + 0.004 * Math.sin(i * 1.3 + j * 0.2)))) // prettier-ignore
    }
  emit(strip, 'satin', (u, v) => [u * 0.4, v * 2], { tint: 0.92, fill: 0.08 })
  const inside = { nx: 26, ny: cy, w: 27, closed: false, id: (i, j) => j * 27 + i, p: [] }
  for (let j = 0; j <= cy; j++)
    for (let i = 0; i <= 26; i++) {
      const [u, v] = [i / 26, j / cy]
      const rim = cape.p[cape.id(cx, j)].clone().applyMatrix4(f.clone().invert())
      const a = mix(Math.atan2(rim.x, rim.z / 0.8), 2.72 + 0.1 * Math.sin(v * 5), u),
        far = mix(
          Math.hypot(rim.x, rim.z / 0.8),
          0.128 + 0.07 * Math.min(1, v * 6) ** 0.6 + 0.05 * v,
          ease(u * 1.6),
        )
      inside.p.push(V(far * (1 + 0.03 * v * Math.sin(u * 15)) * Math.sin(a), rim.y - 0.03 * u * v, 0.8 * far * (1 + 0.03 * v * Math.sin(u * 15)) * Math.cos(a)).applyMatrix4(f)) // prettier-ignore
    }
  emit(inside, 'black', (u, v) => [u * 2, v * 2], { tint: 0.9, fill: 0.05 })
  // A soft standing collar closes the neck, faced with satin at her left.
  for (const [region, a0, a1, off] of [
    ['black', 0.5, tau - 0.5, 0],
    ['satin', 1.7, 2.7, 0.004],
  ]) {
    const o = part(region === 'black' ? 'cloth' : 'silk', region, { frame: f, tint: 0.95, fill: 0.06 })
    grid(o, 60, 8, (u, v) => {
      const a = mix(a1, a0, u),
        r = mix(0.135, 0.086, v ** 0.7) + off + 0.004 * Math.sin(7 * a + 5 * v)
      const top = 1.565 - 0.075 * (0.5 + 0.5 * Math.cos(a)) ** 1.5 + 0.004 * Math.sin(5 * a)
      return V(r * Math.sin(a), mix(1.45, top, v), 0.86 * r * Math.cos(a) + 0.012 * v).toArray()
    }, (u, v) => [u * 2, v * 0.4]) // prettier-ignore
    o.done()
  }
  tube(ring(cape, 0), 0.007, 'black', { finish: 'cloth', sides: 6 })
}

// ---- Silks -----------------------------------------------------------------------
// They hang from a thin rail behind the post, and lie about on the boards.
{
  const [a, b] = [collas(462, 366, 3.42), collas(590, 366, 3.2)]
  tube([a, b], 0.007, 'iron', { finish: 'gloss', sides: 8 })
  for (const q of [a, b]) tube([q, q.clone().setY(floor)], 0.006, 'iron', { finish: 'gloss', sides: 7 })
  const along = b.clone().sub(a),
    face = V(along.z, 0, -along.x).normalize()
  if (face.dot(V(1, 0, 1)) < 0) face.negate()
  const fringe = (edge, drop, region, n = 2) => {
    // Twisted threads, each a thin flat strand that hangs and strays a little.
    const o = part('cloth', region, { tint: 1.1, fill: 0.1 })
    for (let i = 0; i < edge.length - 1; i++)
      for (let k = 0; k < n; k++) {
        const q = edge[i].clone().lerp(edge[i + 1], (k + random() * 0.6) / n)
        const w = edge[i + 1].clone().sub(edge[i]).setY(0).normalize().multiplyScalar(0.0021)
        const stray = V(random() - 0.5, 0, random() - 0.5).multiplyScalar(0.05)
        const rows = []
        for (let j = 0; j <= 4; j++) {
          const t = j / 4,
            c = q.clone().addScaledVector(stray, t * t)
          c.y = Math.max(floor + 0.004 + 0.003 * random(), q.y - drop * t * (0.85 + 0.3 * random()))
          const s = 1 - 0.5 * t
          rows.push([
            o.v(c.x - w.x * s, c.y, c.z - w.z * s, 0.2, t),
            o.v(c.x + w.x * s, c.y, c.z + w.z * s, 0.3, t),
          ])
        }
        for (let j = 0; j < 4; j++) o.f(rows[j][0], rows[j + 1][0], rows[j + 1][1], rows[j][1])
      }
    o.done()
  }
  function hang(
    region,
    u0,
    u1,
    y1,
    {
      off = 0,
      folds = 5,
      deep = 0.02,
      spread = 1,
      slope = 0,
      lean = 0,
      foot = () => 0,
      tint = 1,
      heavy = false,
      nx = 40,
      ny = 44,
      uv = [1, 1],
    },
  ) {
    // Gathered on the rail, it falls to its foot by its own weight.
    const place = (u, v) => {
      const w = mix(u0, u1, 0.5 + (u - 0.5) * mix(1, spread, ease(v)) + lean * v)
      const q = a.clone().addScaledVector(along, w)
      const f =
        deep * (0.6 + 0.4 * ease(v * 2)) * Math.sin(u * folds * tau + 1.2 * Math.sin(v * 3 + u0 * 9))
      q.addScaledVector(face, off + f)
      q.y = mix(a.y + 0.009, y1 + slope * (u - 0.5) + foot(u), v)
      return q
    }
    const wide = (u1 - u0) * along.length() * mix(1, spread, 0.6) + 2.2 * folds * deep
    const sim = hung({
      nx,
      ny,
      at: place,
      // The threads give a little under their weight, so it is cut short by that.
      rest: (p, q, w) => {
        const [i, j] = [(p % w) - (q % w), Math.floor(p / w) - Math.floor(q / w)]
        const drop = a.y - y1 - slope * ((p % w) / nx - 0.5) - foot((p % w) / nx)
        return Math.hypot((i * wide) / nx, (j * drop * 0.98) / ny)
      },
      pins: Array.from({ length: nx + 1 }, (_, i) => [i, 0]),
      // The boards, and the wall behind.
      body: (_x, y) => y - floor - 0.004,
      stuff: heavy ? stuffs.wool : stuffs.silk,
      cell: 0.028,
      seed: Math.round(folds),
    })
    emit(sim, region, (u, v) => [u * uv[0], v * uv[1]], { tint, fill: 0.12 })
    return sim
  }
  // The dark shawl spreads to the boards behind the figure, with a deep fringe.
  // Its foot sweeps down and up again between them.
  const sweep = (u) => 0.95 * (u - 0.56) ** 2
  const dark = hang('shawl', -0.1, 0.86, floor + 0.21, { off: -0.03, folds: 4, deep: 0.045, spread: 1.75, lean: -0.2, foot: sweep, heavy: true, nx: 70, uv: [3, 3] }) // prettier-ignore
  for (const n of [5, 5, 5]) fringe(ring(dark, dark.ny), 0.2, 'shawl', n)
  tube(ring(dark, dark.ny), 0.011, 'shawl', { finish: 'cloth', sides: 6 })
  hang('satin', 0.18, 0.6, floor + 0.62, {
    off: 0.03,
    folds: 3,
    deep: 0.02,
    spread: 1.35,
    slope: 0.34,
    tint: 1.05,
  })
  hang('brocade', 0.58, 0.98, floor + 0.37, { off: 0.05, folds: 3.5, deep: 0.024, spread: 1.05, slope: -0.12, uv: [1, 1.6] }) // prettier-ignore
  const white = hang('silver', 0.93, 1.12, floor + 0.42, { off: 0.02, folds: 2, deep: 0.02, spread: 1.5, tint: 1.15, nx: 20 }) // prettier-ignore
  fringe(ring(white, white.ny), 0.12, 'satin', 3)

  // Behind the second figure a length of the dark print lies in a heap.
  const heap = collas(935, 770, 4.62)
  const lumps = [[0, 0, 0.13, 0.2], [0.17, 0.08, 0.1, 0.13], [-0.16, 0.06, 0.09, 0.12], [0.04, -0.17, 0.08, 0.1]].map(([x, z, r, h]) => egg(V(heap.x + x, floor + 0.02, heap.z + z), V(r, h, r), 0.004)) // prettier-ignore
  const thrown = (region, c, w, h, yaw, { solids = [], lift = 0.3, tint = 1, n = 50, uv = [1, 1] }) => {
    const m = Math.round((n * h) / w)
    const sim = hung({
      nx: n,
      ny: m,
      at: (u, v) => {
        const [x, z] = [(u - 0.5) * w * 0.82, (v - 0.5) * h * 0.82]
        return V(c.x + x * Math.cos(yaw) + z * Math.sin(yaw), floor + lift + 0.05 * Math.sin(u * 9 + v * 4) + 0.04 * Math.sin(v * 13 - u * 5), c.z - x * Math.sin(yaw) + z * Math.cos(yaw)) // prettier-ignore
      },
      rest: (a, b, q) => Math.hypot((((a % q) - (b % q)) * w) / n, ((Math.floor(a / q) - Math.floor(b / q)) * h) / m), // prettier-ignore
      pins: [],
      body: (x, y, z) => Math.min(y - floor - 0.006, within(solids, 0.004)(x, y, z)),
      stuff: stuffs.silk,
      cell: 0.02,
    })
    for (const q of sim.p) {
      q.x = Math.max(q.x, opening.left + 0.02)
      q.z = Math.max(q.z, 0.02 - back)
    }
    emit(sim, region, (u, v) => [u * uv[0], v * uv[1]], { tint, fill: 0.1 })
    return sim
  }
  thrown('scroll', heap, 0.95, 0.8, 0.5, { solids: lumps, uv: [1.6, 1.2] })
  // Flat silks beside her, one over the other, and the plates in a fan.
  const c1 = collas(1015, 845, 4.35),
    c2 = collas(1085, 810, 4.35)
  const s1 = thrown('brocade', c1, 0.5, 0.26, -0.5, { lift: 0.05, n: 34, tint: 1.05 })
  fringe(side(s1, s1.nx), 0.03, 'shawl', 3)
  thrown('lame', c2, 0.55, 0.3, 0.2, { lift: 0.07, n: 34 })
  thrown('satin', collas(975, 800, 4.5), 0.42, 0.24, 0.9, { lift: 0.1, n: 30, tint: 1.05 })
  const c3 = collas(1062, 975, 3.86)
  for (let i = 0; i < 5; i++) box(pose(c3.x + 0.035 * i, floor + 0.002 + 0.0022 * i, c3.z - 0.02 * i, 0, -0.5 - 0.16 * i), 0.15, 0.0016, 0.2, 'sheet', 'sheet', 0.0004, 'goods') // prettier-ignore
  for (let i = 0; i < 5; i++) {
    const m = pose(c3.x + 0.035 * i, floor + 0.0042 + 0.0022 * i, c3.z - 0.02 * i, 0, -0.5 - 0.16 * i)
    const o = part('goods', 'sheet', { frame: m })
    grid(o, 1, 1, (u, v) => [(u - 0.5) * 0.148, 0, (v - 0.5) * 0.198])
    o.done()
  }
}

for (const g of parts) for (const p of g.p) p.x /= becker.scale
bake(new URL('../../src/places/bridge/shops/becker.bin', import.meta.url), {
  finishes: ['gloss', 'goods', 'wax', 'cloth', 'silk', 'lustre'],
  cell: 0.022,
  low: V(-2.9, 0, -3.5),
  dims: [172, 170, 166],
  below: (q, p) => q.y < floor && p.y >= floor - 0.001 && p.z < -0.15 && p.y > 0.2,
})
