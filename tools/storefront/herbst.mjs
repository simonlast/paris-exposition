// René Herbst, plot ESStreet3. Bakes src/places/bridge/shops/herbst.bin. Metres in the shop's own
// frame, see src/places/bridge/shops/herbstPlan.ts. The porch and everything near the glass stand
// where the report plate XXX shows them. The rest of the room follows
// MAD Maciet 309-20-69 and 71, which show the same furniture from inside.
import { readFileSync } from 'node:fs'
import { Matrix4, Quaternion } from 'three'
import { V } from './cloth.mjs'
import { blend, capsule, egg } from './figure.mjs'
import { mannequins } from './mannequin.mjs'
import { on, pose, stock } from './parts.mjs'
import { decorator } from '../../src/places/bridge/shops/herbstPlan.ts'

const kit = stock(new URL('./herbst.json', import.meta.url))
const { part, grid, box, tube, lathe, emit, random, bake } = kit
const { half, outer, head, porch, sill, posts, floor, room, rail, ceiling, back, lamp } = decorator
const { solid } = mannequins(kit, { floor })
const tau = 2 * Math.PI
const both = [-1, 1]

// Grain runs along the longer side.
const prints = {
  walnut: [0.16, 0.6],
  oak: [0.14, 0.5],
  lacquer: [0.3, 0.5],
  door: [0.34, 1],
  terrazzo: [0.9, 0.9],
  plaster: [0.96, 1.75],
  carpet: [0.5, 0.5],
}
function slab(x0, x1, y0, y1, z0, z1, region, finish = 'goods', tint = 1, bevel = 0.003) {
  const [w, h, d] = [x1 - x0, y1 - y0, z1 - z0]
  const [x, y, z] = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]
  const look = [region, region, bevel, finish, tint, prints[region]]
  if (h >= w && h >= d) box(pose(x, y0, z), w, h, d, ...look)
  else if (w >= d) box(pose(x1, y, z, 0, 0, Math.PI / 2), h, w, d, ...look)
  else box(pose(x, y, z0, Math.PI / 2), w, d, h, ...look)
}
// A squared bar from a to b. "out" points along its depth.
function beam(
  a,
  b,
  w,
  d,
  region,
  { out = V(0, 0, 1), finish = 'goods', tint = 1, bevel = 0.003, frame } = {},
) {
  const y = b.clone().sub(a),
    l = y.length()
  y.normalize()
  const x = y.clone().cross(out).normalize(),
    z = x.clone().cross(y)
  const m = new Matrix4().makeBasis(x, y, z).setPosition(a)
  box(
    frame ? frame.clone().multiply(m) : m,
    w,
    l,
    d,
    region,
    region,
    bevel,
    finish,
    tint,
    prints[region],
  )
}
const local = (frame) => (a, b, w, d, region, o) => beam(V(...a), V(...b), w, d, region, { ...o, frame })
// A block in the frame of a piece of furniture, given by its corners.
const blocks =
  (frame) =>
  (x0, x1, y0, y1, z0, z1, region, { finish = 'goods', tint = 1, bevel = 0.003, face } = {}) =>
    box(
      on(frame, (x0 + x1) / 2, y0, (z0 + z1) / 2),
      x1 - x0,
      y1 - y0,
      z1 - z0,
      region,
      face ?? region,
      bevel,
      finish,
      tint,
      face ? undefined : prints[region],
    )

// ---- The front -------------------------------------------------------------
// Reveals of three white fillets and three dark V grooves, plate 37.
for (const s of both) {
  const pitch = (outer - half) / 3,
    fillet = 0.031
  for (let i = 0; i < 3; i++) {
    const a = half + i * pitch,
      b = a + fillet,
      c = a + pitch,
      m = (b + c) / 2
    slab(...[s * a, s * b].sort((p, q) => p - q), 0, head, -0.07, 0, 'white', 'wood', 0.6, 0.0015)
    for (const [p, q, tint] of [
      [b, m, 1.15],
      [m, c, 0.85],
    ]) {
      const o = part('wood', 'groove', { tint, fill: 0.25 })
      const [zp, zq] = p === b ? [-0.003, -0.055] : [-0.055, -0.003]
      const at = (u, v) => {
        const k = s > 0 ? u : 1 - u
        return [s * (p + (q - p) * k), head * (1 - v), zp + (zq - zp) * k]
      }
      grid(o, 1, 6, at, (u, v) => [u, v * 3])
      o.done()
    }
  }
}
// One plain board carries the name.
slab(-outer, outer, head, decorator.top, -0.09, 0, 'plaster', 'wood', 1, 0.004)
// Stone step with its small moulding, and the polished floor of the porch.
slab(-outer - 0.03, outer + 0.03, -0.062, -0.022, -0.05, 0.045, 'sand', 'wood', 1.0, 0.006)
slab(-outer - 0.01, outer + 0.01, -0.024, 0, -0.05, 0.026, 'edge', 'wood', 0.74, 0.005)
{
  const o = part('wood', 'terrazzo', { tint: 0.4, fill: 0.2 })
  grid(
    o,
    6,
    4,
    (u, v) => [half * (2 * u - 1), 0, -porch + (porch - 0.045) * v],
    (u, v) => [u * 3, v * 2],
  )
  o.done()
}
slab(-half, half, head, head + 0.05, -porch - 0.03, -0.09, 'soffit', 'goods', 1)

// Porch glazing: posts, sill and head.
const iron = (x0, x1, y0, y1, z0, z1) => slab(x0, x1, y0, y1, z0, z1, 'bronze', 'wood', 1, 0.005)
for (const x of posts) iron(x - 0.028, x + 0.028, 0, head, -porch - 0.045, -porch + 0.022)
iron(-half, -half + 0.05, 0, head, -porch - 0.045, -porch + 0.022)
iron(half - 0.05, half, 0, head, -porch - 0.045, -porch + 0.022)
iron(-half + 0.05, half - 0.05, 0.004, sill, -porch - 0.045, -porch + 0.006)
iron(-half + 0.05, half - 0.05, sill, sill + 0.014, -porch - 0.045, -porch + 0.016)
iron(-half + 0.05, half - 0.05, head - 0.045, head, -porch - 0.045, -porch + 0.016)
// The right cheek is glazed as well.
iron(half - 0.006, half + 0.05, 0.004, sill, -porch + 0.022, -0.075)
iron(half - 0.016, half + 0.05, sill, sill + 0.014, -porch + 0.022, -0.075)
iron(half - 0.016, half + 0.05, head - 0.045, head, -porch + 0.022, -0.075)
iron(half - 0.02, half + 0.05, 0, head, -0.13, -0.073)

// Door in the left cheek, seen in plate XXX: frame, leaf, picture, handle.
{
  const f = pose(-half, 0, 0, 0, Math.PI / 2)
  const b = blocks(f)
  // Along the cheek, u runs from the street into the porch.
  const post = (u0, u1, y0, y1, d0, d1, region, o) =>
    b(u0, u1, y0, y1, d0, d1, region, { finish: 'goods', ...o })
  post(0.072, 0.17, 0, head, -0.06, 0.02, 'bronze', { tint: 1.1 })
  post(0.17, 0.178, 0, head, -0.04, 0.012, 'sand', { bevel: 0.001 })
  post(0.178, 0.235, 0, head, -0.06, 0.004, 'walnut', { tint: 0.8 })
  post(1.125, 1.245, 0, head, -0.06, 0.004, 'walnut', { tint: 0.7 })
  post(1.245, porch - 0.022, 0, head, -0.06, 0.02, 'bronze')
  post(0.235, 1.125, 2.43, head, -0.06, -0.004, 'walnut', { tint: 0.7 })
  // Leaf with a fielded panel between two stiles.
  post(0.238, 1.122, 0.012, 2.426, -0.06, -0.022, 'door', { tint: 1.1 })
  post(0.238, 0.352, 0.012, 2.426, -0.03, -0.0205, 'door', { tint: 1.02, bevel: 0.001 })
  post(1.02, 1.122, 0.012, 2.426, -0.03, -0.0205, 'door', { tint: 1.02, bevel: 0.001 })
  post(0.352, 1.02, 2.31, 2.426, -0.03, -0.0205, 'door', { tint: 1.02, bevel: 0.001 })
  for (const u of [0.353, 1.019])
    post(u - 0.0015, u + 0.0015, 0.13, 2.31, -0.03, -0.0198, 'umber', { bevel: 0.0004 })
  // Kicking board: a bright bead over it, a second one half way.
  post(0.236, 1.124, 0.004, 0.124, -0.03, 0, 'bronze', { tint: 1.1 })
  post(0.236, 1.124, 0.124, 0.136, -0.03, 0.007, 'sand', { bevel: 0.002, tint: 1.15 })
  post(0.236, 1.124, 0.058, 0.064, -0.03, 0.004, 'umber', { bevel: 0.001 })
  // Dark picture with two pale motifs, in a flat black frame.
  post(0.485, 1.005, 1.55, 2.05, -0.03, -0.012, 'black', { tint: 1.1, bevel: 0.001 })
  const o = part('goods', 'picture', { frame: on(f, 0, 0, -0.0112), fill: 0.75, tint: 1.3 })
  grid(o, 1, 1, (u, v) => [0.488 + 0.514 * u, 2.047 - 0.494 * v, 0])
  o.done()
  // Lever handle on a small plate.
  tube([V(1.067, 1.1, -0.022), V(1.067, 1.1, 0.045), V(1.05, 1.1, 0.052), V(0.95, 1.106, 0.05)], (t) => 0.009 - 0.002 * t, 'silver', { frame: f, finish: 'wood', sides: 9, tint: 0.8 }) // prettier-ignore
}

// Pendant: two wired faces and, below, two long lit panels that meet in a V.
{
  const { half: w, foot, near, far } = lamp
  const top = head - 0.004
  for (const [z, s] of [
    [-near, 1],
    [-far, -1],
  ]) {
    const o = part('goods', 'opal', { tint: 0.84, fill: 0.62 })
    const n = 14
    // A triangle in strips, so that the wires keep their size.
    const ids = []
    for (let i = 0; i <= n; i++) {
      const x = w * ((2 * i) / n - 1),
        y = foot + (top - foot) * Math.abs((2 * i) / n - 1)
      ids.push([o.v(x, top, z, x * 5, 0), o.v(x, y, z, x * 5, (top - y) * 5)])
    }
    for (let i = 0; i < n; i++) {
      const q = [ids[i][0], ids[i][1], ids[i + 1][1], ids[i + 1][0]]
      o.f(...(s > 0 ? q : q.reverse()))
    }
    o.done()
    const bar = (a, b, k = 0.017) =>
      beam(V(a[0], a[1], z), V(b[0], b[1], z), k, 0.02, 'bronze', { finish: 'wood', bevel: 0.002 })
    bar([-w, top - 0.006], [w, top - 0.006], 0.014)
    for (const q of both) {
      bar([q * w, top], [0, foot], 0.02)
      bar([0, top], [q * 0.105, foot + (top - foot) * (0.105 / w)], 0.016)
    }
  }
  for (const s of both) {
    // Along the sloping underside, from the apex outward.
    const dir = V(s * w, top - foot, 0),
      l = dir.length()
    dir.normalize()
    const down = V(s * dir.y, -Math.abs(dir.x), 0)
    const at = (t, z, d) =>
      V(0, foot, z)
        .addScaledVector(dir, t * l)
        .addScaledVector(down, d)
    const o = part('goods', 'opal', { tint: 1.25, fill: 0.9 })
    const strip = (a, b) =>
      grid(o, 6, 2, (u, v) => {
        const p = at(
          a + (b - a) * (s > 0 ? 1 - u : u),
          -near - 0.03 - (far - near - 0.06) * (1 - v),
          0.001,
        )
        return [p.x, p.y, p.z]
      })
    strip(0.05, 0.19)
    strip(0.215, 0.985)
    o.done()
    const edge = (a, b, z0, z1, k = 0.016) =>
      beam(at(a, z0, 0.004), at(b, z1, 0.004), k, 0.016, 'bronze', {
        out: down,
        finish: 'wood',
        bevel: 0.002,
      })
    for (const z of [-near - 0.02, -far + 0.02]) edge(0, 1, z, z, 0.02)
    for (const t of [0.035, 0.2, 0.99]) edge(t, t, -near, -far)
  }
}

// ---- The room --------------------------------------------------------------
const deep = -back
{
  const o = part('goods', 'carpet', { tint: 0.98 })
  grid(
    o,
    14,
    20,
    (u, v) => [room * (2 * u - 1), floor, deep + (back - porch - 0.02) * v],
    (u, v) => [u * 7, v * 8],
  )
  // The strip beside the porch, behind the glazed cheek.
  grid(
    o,
    1,
    6,
    (u, v) => [half + 0.05 + (room - half - 0.05) * u, floor, -porch - 0.02 + (porch - 0.06) * v],
    (u, v) => [u * 0.5, v * 3],
  )
  o.done()
  const c = part('goods', 'ceiling', { tint: 0.75, fill: 0.15 })
  grid(
    c,
    6,
    8,
    (u, v) => [room * (1 - 2 * u), ceiling - 0.004, deep + (back - 0.06) * v],
    (u, v) => [u * 5, v * 7],
  )
  c.done()
}
// Wallpaper of leaves, tile by tile, in chequered order.
const tile = 0.25
for (const s of both) {
  const from = s < 0 ? -porch - 0.02 : -0.1
  const o = part('goods', 'paper', { tint: 0.46, fill: 0.07 })
  const n = Math.ceil((back + from) / tile)
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < n; i++) {
      const y1 = rail - j * tile,
        z0 = deep + i * tile
      const long = Math.min(tile, from - z0) / tile
      const k = ((i + j) % 2) / 2
      const m = 0.0008
      // Seen from the room, u runs to the right.
      grid(
        o,
        2,
        2,
        (u, v) => [
          s * (room - 0.002),
          y1 - tile * v,
          s > 0 ? z0 + long * tile * u : z0 + long * tile * (1 - u),
        ],
        (u, v) => [k + m + (0.5 - 2 * m) * (s > 0 ? u * long : 1 - (1 - u) * long), v],
      )
    }
  o.done()
  const wall = (y0, y1, d, region, tint) =>
    slab(
      ...[s * room, s * (room - d)].sort((a, b) => a - b),
      y0,
      y1,
      deep,
      from,
      region,
      'goods',
      tint,
      0.003,
    )
  wall(floor, 0.22, 0.016, 'lacquer', 1.3)
  wall(rail, rail + 0.045, 0.02, 'walnut', 0.9)
  const p = part('goods', 'felt', { tint: 0.8 })
  grid(
    p,
    8,
    1,
    (u, v) => [
      s * room,
      ceiling - (ceiling - rail) * v,
      s > 0 ? deep + (back + from) * u : from - (back + from) * u,
    ],
    (u, v) => [u * 8, v],
  )
  p.done()
  // Return beside the porch, towards the room.
  if (s < 0)
    slab(-room, -half - 0.06, floor, ceiling, -porch - 0.05, -porch - 0.01, 'walnut', 'goods', 0.8)
}
slab(-room, room, head + 0.05, ceiling, -porch - 0.05, -porch - 0.01, 'felt', 'goods', 0.7)
// Above and beside the river window.
slab(-room, room, 2.62, ceiling, deep, deep + 0.05, 'felt', 'goods', 0.75)
slab(-room, room, floor, 0.17, deep + 0.02, deep + 0.075, 'walnut', 'goods', 1)
for (const [a, b] of [
  [-room, -1.4],
  [1.2, room],
])
  slab(a, b, floor, 2.62, deep, deep + 0.04, 'felt', 'goods', 0.8)

const lay = (p, nx, ny) => ({ p, nx, ny, w: nx + 1, id: (i, j) => j * (nx + 1) + i })
// Heavy curtains drawn aside at both ends of the river window.
for (const [x0, x1, n] of [
  [-1.6, -1.29, 7],
  [1.3, 1.6, 7],
]) {
  const nx = n * 9,
    ny = 14,
    p = []
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / ny,
        a = u * n * tau
      p.push(
        V(
          x0 + (x1 - x0) * u + 0.006 * Math.sin(a * 0.5 + 3 * v),
          2.64 - 2.52 * v,
          deep +
            0.24 +
            (0.026 + 0.008 * Math.sin(u * 17)) * Math.sin(a + 0.6 * Math.sin(v * 2.4 + u * 9)),
        ),
      )
    }
  emit(lay(p, nx, ny), 'rep', (u, v) => [u * 2.6, v * 5], { tint: 0.72, fill: 0.12 })
}

// The bordered rug, a little askew.
{
  const f = pose(0.28, floor, -3.05, 0, 0.1)
  const o = part('cloth', 'rug', { frame: f, tint: 1.08, fill: 0.1 })
  grid(o, 36, 26, (u, v) => {
    const k = Math.min(u, 1 - u, v, 1 - v)
    return [
      (u - 0.5) * 2.35,
      0.004 + 0.012 * Math.min(1, k * 40) + 0.0012 * Math.sin(u * 50) * Math.sin(v * 41),
      (v - 0.5) * 1.75,
    ]
  })
  o.done()
}

// Loose cushion: a rounded block that sags and creases a little.
function cushion(frame, w, h, d, region, { crown = 0.02, tint = 1, top, finish = 'goods' } = {}) {
  const n = 18,
    r = Math.min(h * 0.42, 0.05)
  // The square grid is drawn in to rounded corners, so that top, side and
  // underside share one outline.
  const plan = (a, b) => {
    const m = Math.max(Math.abs(a), Math.abs(b))
    if (!m) return [0, 0]
    const k = (Math.abs(a / m) ** 9 + Math.abs(b / m) ** 9) ** (-1 / 9)
    const q = 1 + (k - 1) * m ** 3
    return [a * q, b * q]
  }
  const shell = (u, v, up) => {
    const a = 2 * u - 1,
      b = 2 * v - 1
    const e = Math.max(Math.abs(a), Math.abs(b)) ** 6
    const y = up * (h / 2 - r * (1 - Math.sqrt(1 - e)))
    const puff = crown * (1 - a * a) * (1 - b * b) * up
    const crease = 0.0025 * Math.sin(a * 13 + b * 4) * Math.sin(b * 9) * (1 - e)
    const [x, z] = plan(a, b)
    return [(x * w) / 2, h / 2 + y + puff + crease, (z * d) / 2]
  }
  for (const up of [1, -1]) {
    const o = part(finish, up > 0 && top ? top : region, {
      frame,
      tint: up > 0 ? tint * 1.08 : tint * 0.8,
    })
    // Rows crowd towards the rim, where the shell turns over.
    const ease = (t) => 0.5 + 0.5 * Math.sin((t - 0.5) * Math.PI)
    grid(
      o,
      n,
      n,
      (u, v) => shell(ease(up > 0 ? u : 1 - u), ease(v), up),
      (u, v) => [u * w * 4, v * d * 4],
    )
    o.done()
  }
  // The boxed side.
  const side = part(finish, region, { frame, tint })
  const count = 72
  const ring = (y) =>
    Array.from({ length: count + 1 }, (_, i) => {
      const t = (i / count) * tau
      const [c, s] = [Math.cos(t), Math.sin(t)]
      const m = Math.max(Math.abs(c), Math.abs(s))
      const [x, z] = plan(c / m, s / m)
      const bulge = 1 + 0.012 * Math.sin((Math.PI * (y - r)) / (h - 2 * r))
      return side.v((x * w * bulge) / 2, y, (z * d * bulge) / 2, (i / count) * 8, y * 4)
    })
  const rows = [0, 0.25, 0.5, 0.75, 1].map((t) => ring(r + (h - 2 * r) * t))
  for (let k = 1; k < rows.length; k++)
    for (let i = 0; i < count; i++)
      side.f(rows[k - 1][i], rows[k][i], rows[k][i + 1], rows[k - 1][i + 1])
  side.done()
}

// Armchair of light oak with a raked slatted back. Its near side follows the
// plate line by line: rake, arm rail, two pairs of upright slats.
{
  const f = new Matrix4()
    .makeBasis(V(-0.64, 0, -0.77), V(0, 1, 0), V(0.77, 0, -0.64))
    .setPosition(V(-1.2, floor, -1.62))
  // Frame: x across the seat, z forward, origin under the near back leg.
  const w = 0.62,
    l = 0.7
  const wood = local(f)
  const bar = (a, b, k = 0.034, d = 0.03, o = {}) =>
    wood(a, b, k, d, 'oak', { out: V(1, 0, 0), finish: 'goods', tint: 0.85, ...o })
  const seat = 0.17,
    arm = 0.46
  const lean = (y) => -0.02 - 0.145 * ((y - seat) / 0.57)
  for (const x of [0, w]) {
    bar([x, -0.0, 0], [x, seat, 0], 0.042, 0.036)
    bar([x, -0.0, l], [x, arm, l], 0.042, 0.036)
    bar([x, seat - 0.004, -0.02], [x, 0.75, lean(0.75)], 0.036, 0.034)
    bar([x, seat - 0.035, -0.02], [x, seat - 0.035, l + 0.02], 0.082, 0.03)
    bar([x, arm - 0.014, lean(arm) - 0.01], [x, arm - 0.014, l + 0.035], 0.036, 0.044)
    for (const z of [0.215, 0.29, 0.4, 0.475]) bar([x, seat, z], [x, arm - 0.02, z], 0.026, 0.016)
  }
  const cross = (y, z, k, d, tint = 1) =>
    wood([0, y, z], [w, y, z], k, d, 'oak', { out: V(0, 0, 1), tint })
  cross(seat - 0.035, 0, 0.082, 0.028)
  cross(seat - 0.035, l, 0.082, 0.028)
  cross(0.735, lean(0.735), 0.05, 0.03)
  cross(seat + 0.04, lean(seat + 0.04), 0.045, 0.026)
  // Slats of the back.
  for (let i = 1; i < 8; i++)
    wood(
      [(w * i) / 8, seat + 0.05, lean(seat + 0.05)],
      [(w * i) / 8, 0.72, lean(0.72)],
      0.03,
      0.013,
      'oak',
      { out: V(0, 0, 1), tint: 0.9 },
    )
  for (let i = 0; i < 7; i++) cross(seat - 0.02, 0.06 + i * 0.095, 0.014, 0.05, 0.8)
  cushion(on(f, w / 2, seat - 0.006, l / 2 + 0.035), w - 0.05, 0.11, l - 0.03, 'rep', {
    top: 'rep',
    crown: 0.035,
    tint: 1.1,
  })
  // The back cushion stands against the slats: its thickness points forward.
  cushion(
    on(f, w / 2, seat + 0.355, lean(seat + 0.355) + 0.02, Math.PI / 2 - 0.25),
    w - 0.06,
    0.105,
    0.54,
    'rep',
    {
      top: 'rep',
      crown: 0.025,
      tint: 1.1,
    },
  )
}

// Tub chair of Maciet 71c: three upholstered panels in a dark frame with
// chamfered corners, on pairs of legs.
function tub(at, { w = 0.72, d = 0.68, h = 0.78, tint = 1, cloth = 'rep' } = {}) {
  const b = blocks(at)
  const dark = { tint: 1.05, bevel: 0.006 }
  const base = 0.3,
    k = 0.055
  for (const x of [-w / 2 + 0.05, w / 2 - 0.05])
    for (const z of [-d / 2 + 0.05, d / 2 - 0.05])
      for (const q of both)
        b(
          x + q * 0.026 - 0.018,
          x + q * 0.026 + 0.018,
          0,
          base - 0.05,
          z - 0.02,
          z + 0.02,
          'lacquer',
          dark,
        )
  b(-w / 2, w / 2, base - 0.07, base, -d / 2, d / 2, 'lacquer', dark)
  const panel = (x0, x1, z0, z1) => {
    const long = z1 - z0 > x1 - x0
    b(x0, x1, base, h - 0.03, z0, z1, cloth, { tint, bevel: 0.014 })
    b(x0 - 0.004, x1 + 0.004, h - 0.032, h, z0 - 0.004, z1 + 0.004, 'lacquer', dark)
    if (long)
      for (const z of [z0, z1 - 0.045])
        b(x0 - 0.005, x1 + 0.005, base, h, z - 0.003, z + 0.048, 'lacquer', dark)
    if (long) b(x0 - 0.005, x1 + 0.005, base, base + 0.035, z0, z1, 'lacquer', dark)
  }
  panel(-w / 2, -w / 2 + k, -d / 2, d / 2)
  panel(w / 2 - k, w / 2, -d / 2, d / 2)
  panel(-w / 2 + k, w / 2 - k, -d / 2, -d / 2 + k)
  cushion(on(at, 0, base - 0.01, k / 2), w - 2 * k - 0.012, 0.15, d - k - 0.01, cloth, {
    crown: 0.05,
    tint: tint * 1.05,
  })
}
// The large square armchair behind, and the small one against the right wall.
tub(pose(-1.16, floor, -4.2, 0, 0.5), { w: 0.78, d: 0.8, h: 0.75 })
tub(pose(1.18, floor, -4.05, 0, -1.25), { w: 0.6, d: 0.58, h: 0.72, cloth: 'rep', tint: 0.92 })
// Eight-sided stool of the same set.
{
  const f = pose(0.72, floor, -3.62, 0, -0.3)
  const oct = (w, d, y0, y1, c, region, tint = 1, crown = 0) => {
    const q = [[-w, -d + c], [-w, d - c], [-w + c, d], [w - c, d], [w, d - c], [w, -d + c], [w - c, -d], [-w + c, -d]] // prettier-ignore
    const o = part('goods', region, { frame: f, tint })
    for (let i = 0; i < 8; i++) {
      const [a, b] = [q[i], q[(i + 1) % 8]]
      o.f(
        o.v(a[0], y0, a[1], 0, 0),
        o.v(b[0], y0, b[1], 1, 0),
        o.v(b[0], y1, b[1], 1, 0.4),
        o.v(a[0], y1, a[1], 0, 0.4),
      )
    }
    o.done()
    const t = part('goods', region, { frame: f, tint: tint * 1.1 })
    const rows = [1, 0.94, 0.8, 0.5, 0.2].map((k) =>
      q.map(([x, z]) => t.v(x * k, y1 + crown * (1 - k ** 4) ** 0.7, z * k, x * 4, z * 4)),
    )
    for (let r = 1; r < 5; r++)
      for (let i = 0; i < 8; i++)
        t.f(rows[r - 1][i], rows[r - 1][(i + 1) % 8], rows[r][(i + 1) % 8], rows[r][i])
    t.f(...rows[4])
    t.done()
  }
  oct(0.24, 0.2, 0.31, 0.36, 0.08, 'lacquer', 1.1)
  oct(0.235, 0.195, 0.36, 0.42, 0.078, 'rep', 1.05, 0.045)
  const b = blocks(f)
  for (const x of both)
    for (const z of both)
      for (const q of both)
        b(
          x * 0.15 + q * 0.022 - 0.015,
          x * 0.15 + q * 0.022 + 0.015,
          0,
          0.31,
          z * 0.165 - 0.015,
          z * 0.165 + 0.015,
          'lacquer',
          { tint: 1.05 },
        )
}

// Books stand or lean by their foot: thickness, height, depth, lean, colour.
const spines = [0.0625, 0.1875, 0.3125, 0.4375, 0.5625, 0.6875, 0.8125, 0.9375]
function book(f, t, h, d, i) {
  // Boards and spine, then the paper block just inside.
  const c = part('goods', 'books', { frame: f, tint: 1.05 })
  const u0 = spines[i % 8] - 0.058
  const spine = 9
  const ids = Array.from({ length: spine + 1 }, (_, k) => {
    const a = Math.PI * (k / spine)
    const x = (-t / 2) * Math.cos(a),
      z = d / 2 + 0.006 * Math.sin(a)
    return [c.v(x, h, z, u0 + (0.116 * k) / spine, 0), c.v(x, 0, z, u0 + (0.116 * k) / spine, 1)]
  })
  for (let k = 0; k < spine; k++) c.f(ids[k][0], ids[k][1], ids[k + 1][1], ids[k + 1][0])
  for (const s of both) {
    const x = (s * t) / 2,
      m = u0 + 0.02
    const q = [
      c.v(x, 0, d / 2, m, 0.35),
      c.v(x, 0, -d / 2, m, 0.45),
      c.v(x, h, -d / 2, m + 0.01, 0.45),
      c.v(x, h, d / 2, m + 0.01, 0.35),
    ]
    c.f(...(s > 0 ? q : q.reverse()))
  }
  c.done()
  box(on(f, 0, 0.004, -0.004), t - 0.006, h - 0.009, d - 0.004, 'edge', 'edge', 0.001, 'goods', 0.9)
}

// Bookcase of two open boxes set out of line, with a sloping rest for a folio.
// Maciet 69b gives its build, plate XXX its place.
{
  const f = pose(0.92, floor, -2.02, 0, -0.06)
  const b = blocks(f)
  const o = { tint: 1.0, bevel: 0.003, finish: 'gloss' }
  const t = 0.022,
    d = 0.25
  const open = (x0, x1, y0, y1) => {
    b(x0, x1, y0, y0 + t, -d / 2, d / 2, 'walnut', o)
    b(x0, x1, y1 - t, y1, -d / 2, d / 2, 'walnut', o)
    b(x0, x0 + t, y0 + t, y1 - t, -d / 2, d / 2, 'walnut', o)
    b(x1 - t, x1, y0 + t, y1 - t, -d / 2, d / 2, 'walnut', o)
  }
  b(-0.24, 0.2, 0, 0.075, -d / 2 - 0.02, d / 2 + 0.02, 'lacquer', { ...o, tint: 1.3 })
  open(-0.21, 0.17, 0.075, 0.36)
  open(-0.29, 0.4, 0.36, 0.665)
  // Tray on the left, carried by a short bracket.
  b(-0.66, -0.27, 0.742, 0.76, -0.17, 0.15, 'walnut', o)
  b(-0.36, -0.29, 0.6, 0.742, -d / 2 + 0.02, d / 2 - 0.02, 'lacquer', { ...o, tint: 1.4 })
  b(-0.3, -0.26, 0.64, 0.76, -d / 2, d / 2, 'walnut', o)
  for (let i = 0; i < 3; i++)
    b(
      -0.44 - 0.012 * i,
      -0.3,
      0.6 + i * 0.045,
      0.632 + i * 0.045,
      -0.09,
      0.09,
      ['ochre', 'navy', 'edge'][i],
      { tint: 0.95 },
    )
  // The folio lies open on two sloping rails.
  const rest = on(f, -0.475, 0.778, 0.135, -0.95)
  box(on(rest, 0, 0, -0.012), 0.4, 0.012, 0.03, 'walnut', 'walnut', 0.002, 'gloss', 1, prints.walnut)
  const p = part('goods', 'page', { frame: rest, tint: 1.12, fill: 0.35 })
  grid(p, 24, 2, (u, v) => [
    (u - 0.5) * 0.37,
    0.265 * (1 - v) + 0.012,
    0.004 + 0.013 * Math.abs(Math.sin(tau * u)) ** 0.7,
  ])
  p.done()
  box(on(rest, 0, 0.008, -0.01), 0.385, 0.275, 0.006, 'umber', 'umber', 0.001, 'goods', 1)
  for (const x of [-0.16, 0.16])
    local(on(f, -0.475, 0, 0))([x, 0.76, -0.1], [x, 0.94, -0.07], 0.016, 0.014, 'walnut', o)
  // Books, upright and leaning.
  let x = -0.255
  for (const [i, [w, h, lean]] of [
    [0.028, 0.235, 0],
    [0.034, 0.24, -0.06],
    [0.03, 0.25, -0.16],
    [0.036, 0.235, -0.2],
    [0.03, 0.24, -0.26],
  ].entries()) {
    // prettier-ignore
    book(on(f, x + w / 2, 0.383, 0.02, 0, 0, lean), w, h, 0.18, i * 3 + 2)
    x += w + 0.004 + Math.abs(lean) * 0.05
  }
  x = -0.17
  for (const [i, [w, h, lean]] of [
    [0.022, 0.225, 0],
    [0.026, 0.232, 0],
    [0.02, 0.228, -0.02],
    [0.03, 0.24, 0.42],
  ].entries()) {
    // prettier-ignore
    book(on(f, x + w / 2 + (lean > 0 ? 0.13 : 0), 0.098, 0.02, 0, 0, lean), w, h, 0.18, [0, 5, 2, 4][i])
    x += w + 0.002
  }
  // A small footed bowl on the top board.
  pot(on(f, -0.12, 0.665, 0.02), [[0.045, 0], [0.047, 0.012], [0.03, 0.024], [0.034, 0.034], [0.075, 0.062], [0.088, 0.1], [0.084, 0.1], [0.07, 0.066], [0, 0.045]], 'bowl', { turns: 2 }) // prettier-ignore
  box(on(f, 0.2, 0.665, 0, 0, 0.3), 0.2, 0.03, 0.15, 'ochre', 'ochre', 0.003, 'goods', 0.9)
}
// Turned pots with their print wrapped round once or more.
function pot(frame, profile, region, { finish = 'glaze', turns = 1, tint = 1, sides = 36 } = {}) {
  const o = part(finish, region, { frame, tint })
  const top = Math.max(...profile.map(([, y]) => y))
  const rows = profile.map(([r, y]) =>
    Array.from({ length: sides + 1 }, (_, i) => {
      const a = (tau * i) / sides
      return o.v(r * Math.sin(a), y, r * Math.cos(a), (2 * turns * i) / sides, 1 - y / top)
    }),
  )
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < sides; i++) o.f(rows[j - 1][i], rows[j - 1][i + 1], rows[j][i + 1], rows[j][i])
  o.done()
}
// The large bowl on its foot at the edge of the rug, close to the glass.
{
  const f = pose(0.36, floor, -1.67, 0, 0.35)
  pot(f, [[0.1, 0], [0.103, 0.004], [0.103, 0.02], [0.098, 0.026], [0.098, 0.034], [0.102, 0.038], [0.101, 0.07]], 'umber', { tint: 1.1 }) // prettier-ignore
  tube(Array.from({ length: 41 }, (_, i) => V(0.1015 * Math.sin((tau * i) / 40), 0.03, 0.1015 * Math.cos((tau * i) / 40))), 0.0045, 'edge', { frame: f, finish: 'glaze', sides: 6 }) // prettier-ignore
  pot(on(f, 0, 0.07, 0), [[0.101, 0], [0.128, 0.018], [0.15, 0.042], [0.159, 0.07], [0.162, 0.108], [0.157, 0.112], [0.152, 0.106], [0.146, 0.07], [0.12, 0.035], [0, 0.02]], 'bowl', { tint: 1.1, sides: 48 }) // prettier-ignore
}

// Three-cornered lamp standard of Maciet 69b, outside the glass there.
{
  const f = pose(0.28, floor, -3.42, 0, 0.45)
  const w = 0.043
  const h = 1.5
  // Three square stiles round an open core.
  const rays = [0, 1, 2].map((i) => V(Math.sin((tau * i) / 3), 0, Math.cos((tau * i) / 3)))
  const o = { finish: 'gloss', tint: 1.15, frame: f }
  for (const r of rays) {
    const at = (d, y) => r.clone().multiplyScalar(d).setY(y)
    beam(at(w * 0.62, 0.2), at(w * 0.62, h), 0.044, 0.044, 'lacquer', { ...o, out: r })
    // Foot and arm splay from the shaft and taper to a point.
    for (const [a, b, k] of [
      [at(w * 0.6, 0.22), at(0.25, 0.004), 1],
      [at(w * 0.6, h - 0.03), at(0.245, h + 0.155), 0.85],
    ]) {
      const n = part('gloss', 'lacquer', { frame: f, tint: 1.15 })
      const side = V(0, 1, 0).cross(r)
      const dir = b.clone().sub(a).normalize(),
        up = side.clone().cross(dir)
      const ring = (p, t) =>
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => p.clone().addScaledVector(side, i * 0.02 * k * t).addScaledVector(up, j * 0.034 * k * t)) // prettier-ignore
      const [A, B] = [ring(a, 1), ring(b, 0.28)]
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        n.f(n.v(...A[i], 0, 0), n.v(...B[i], 0, 1), n.v(...B[j], 0.2, 1), n.v(...A[j], 0.2, 0))
      }
      n.f(...B.map((p) => n.v(...p, 0, 0)))
      n.done()
    }
  }
  // Cord bindings.
  for (const y of [0.42, 1.24])
    for (let i = 0; i < 6; i++)
      tube(
        Array.from({ length: 25 }, (_, k) => {
          const a = (tau * k) / 24
          const r = 0.052 + 0.006 * Math.cos(3 * a)
          return V(r * Math.sin(a), y + i * 0.011, r * Math.cos(a))
        }),
        0.0052,
        'umber',
        { frame: f, sides: 5, tint: 1.2 },
      )
  // The white shade hangs between the arms.
  const s = part('goods', 'opal', { frame: f, tint: 1.15, fill: 0.7 })
  for (let i = 0; i < 3; i++) {
    const [a, b] = [rays[i], rays[(i + 1) % 3]].map((r) =>
      r
        .clone()
        .multiplyScalar(0.215)
        .setY(h + 0.142),
    )
    const c = V(0, h - 0.01, 0)
    s.f(s.v(...c, 0.5, 1), s.v(...b, 1, 0), s.v(...a, 0, 0))
    const lid = V(0, h + 0.142, 0)
    s.f(s.v(...lid, 0.5, 1), s.v(...a, 0, 0), s.v(...b, 1, 0))
  }
  s.done()
}

// Stand of pottery in the corner by the river, Maciet 69b.
{
  const f = pose(0.98, floor, -4.86, 0, -0.55)
  const b = blocks(f)
  b(-0.09, 0.09, 0.08, 1.18, -0.09, 0.09, 'lacquer', { finish: 'gloss', tint: 1.25 })
  lathe(f, [[0.2, 0], [0.198, 0.02], [0.17, 0.052], [0.13, 0.078], [0, 0.085]], 'walnut', 28, 'gloss', 1.1) // prettier-ignore
  for (const [y, w] of [
    [1.0, 0.31],
    [0.66, 0.31],
    [0.31, 0.31],
  ]) {
    for (const s of both) {
      b(...[s * 0.09, s * w].sort((p, q) => p - q), y, y + 0.007, -0.11, 0.11, 'celadon', {
        finish: 'glaze',
        tint: 1.3,
        bevel: 0.001,
      })
      for (const z of [-0.085, 0.085])
        b(
          ...[s * 0.09, s * (w - 0.02)].sort((p, q) => p - q),
          y - 0.011,
          y,
          z - 0.005,
          z + 0.005,
          'bronze',
          { finish: 'gloss' },
        )
    }
  }
  const flare = [[0.07, 0], [0.072, 0.02], [0.085, 0.12], [0.1, 0.22], [0.125, 0.3], [0.145, 0.33], [0.14, 0.33], [0.118, 0.295], [0.08, 0.1], [0, 0.03]] // prettier-ignore
  pot(on(f, 0, 1.18, 0), flare, 'umber', { tint: 0.9 })
  const gourd = (k) => [[0.04, 0], [0.066, 0.03], [0.072, 0.06], [0.055, 0.1], [0.032, 0.125], [0.04, 0.142], [0.04, 0.156], [0.028, 0.165], [0.02, 0.16], [0, 0.12]].map(([r, y]) => [r * k, y * k]) // prettier-ignore
  const bottle = [[0.045, 0], [0.056, 0.03], [0.054, 0.08], [0.034, 0.13], [0.015, 0.165], [0.013, 0.195], [0.009, 0.195], [0, 0.17]] // prettier-ignore
  const jug = [[0.035, 0], [0.056, 0.022], [0.06, 0.05], [0.046, 0.08], [0.038, 0.09], [0.034, 0.09], [0, 0.06]] // prettier-ignore
  const drum = (r, h) => [[r * 0.95, 0], [r, 0.006], [r, h], [r * 0.93, h], [r * 0.9, h - 0.02], [0, 0.02]] // prettier-ignore
  const put = (x, y, z, profile, region, o) => pot(on(f, x, y, z), profile, region, o)
  put(-0.2, 1.007, 0.01, gourd(1.15), 'umber', { tint: 1.25 })
  put(0.19, 1.007, -0.02, [[0.034, 0], [0.036, 0.01], [0.024, 0.1], [0.02, 0.1], [0, 0.02]], 'ochre') // prettier-ignore
  put(0.24, 1.007, 0.045, jug, 'navy')
  put(-0.2, 0.667, 0.01, drum(0.075, 0.075), 'waves')
  put(-0.2, 0.742, 0.0, drum(0.042, 0.05), 'umber')
  put(0.2, 0.667, 0.01, jug, 'ochre', { tint: 0.9 })
  tube(Array.from({ length: 11 }, (_, i) => V(0.147 - 0.028 * Math.sin((Math.PI * i) / 10), 0.69 + 0.045 * (i / 10), 0.01)), 0.006, 'ochre', { frame: f, finish: 'glaze', tint: 0.9 }) // prettier-ignore
  put(-0.25, 0.317, 0.0, gourd(0.8), 'celadon')
  put(-0.15, 0.317, 0.04, bottle, 'ochre')
  put(0.2, 0.317, 0.01, gourd(0.85), 'navy')
}

// Sideboard of dark lacquer with an arched marble plate, against the right wall.
{
  const f = pose(room - 0.24, floor, -2.86, 0, -Math.PI / 2)
  const b = blocks(f)
  const o = { finish: 'gloss', tint: 1.25, bevel: 0.016 }
  const w = 0.62,
    d = 0.205
  b(-w, w, 0.36, 0.86, -d, d, 'lacquer', o)
  b(-w + 0.03, w - 0.03, 0.4, 0.82, d - 0.01, d + 0.007, 'lacquer', { ...o, tint: 1.45, bevel: 0.005 })
  b(-w + 0.02, w - 0.02, 0.3, 0.36, -d + 0.01, d - 0.015, 'walnut', { finish: 'gloss' })
  for (const x of both) for (const z of both) for (const q of [0, 1]) b(x * (w - 0.05 - q * 0.075) - 0.024, x * (w - 0.05 - q * 0.075) + 0.024, 0, 0.33, z * (d - 0.045) - 0.024, z * (d - 0.045) + 0.024, 'lacquer', { finish: 'gloss', tint: 1.2, bevel: 0.004 }) // prettier-ignore
  const m = part('glaze', 'marble', { frame: on(f, 0, 0.42, d + 0.0085) })
  const arch = [[-0.085, 0], [0.085, 0], ...Array.from({ length: 13 }, (_, i) => [0.085 * Math.cos((Math.PI * i) / 12), 0.165 + 0.085 * Math.sin((Math.PI * i) / 12)])] // prettier-ignore
  m.f(...arch.map(([x, y]) => m.v(x, y, 0, x / 0.17 + 0.5, 1 - y / 0.25)))
  m.done()
  pot(on(f, 0, 0.775, d + 0.006, Math.PI / 2), [[0.009, 0], [0.01, 0.008], [0, 0.012]], 'silver', { sides: 12 }) // prettier-ignore
  const y = 0.86
  pot(on(f, -0.4, y, 0.0), [[0.088, 0], [0.094, 0.006], [0.098, 0.105], [0.092, 0.105], [0.088, 0.02], [0, 0.015]], 'waves', { turns: 2 }) // prettier-ignore
  pot(on(f, 0.4, y, 0.02), [[0.06, 0], [0.064, 0.012], [0.12, 0.04], [0.158, 0.058], [0.152, 0.06], [0.1, 0.035], [0, 0.02]], 'black', { sides: 44, tint: 1.6 }) // prettier-ignore
  // Glazed harlequin, bent forward with one arm hanging.
  const g = on(f, -0.02, y, 0.01, 0, 0.35)
  box(g, 0.21, 0.022, 0.1, 'edge', 'edge', 0.003, 'glaze', 0.95)
  const C = (a, b, r, s) => capsule(V(...a), V(...b), r, s)
  const piece = (d, region, uv) =>
    solid(d, V(-0.13, 0.02, -0.07), V(0.13, 0.36, 0.09), region, {
      frame: g,
      cell: 0.0048,
      finish: 'glaze',
      uv,
    })
  const cyl = (p) => [0.5 + Math.atan2(p.x - 0.03, p.z) / 3, p.y * 5]
  piece(blend(0.008, C([-0.01, 0.19, 0], [-0.045, 0.11, 0.015], 0.022, 0.019), C([-0.045, 0.11, 0.015], [-0.06, 0.04, 0], 0.019, 0.016)), 'checks', (p) => [p.x * 9 + 0.5, p.y * 7]) // prettier-ignore
  piece(blend(0.008, C([0.012, 0.2, 0], [0.045, 0.12, 0.012], 0.024, 0.021), C([0.045, 0.12, 0.012], [0.052, 0.036, 0], 0.021, 0.018)), 'stripes', cyl) // prettier-ignore
  piece(blend(0.006, C([-0.066, 0.031, 0.0], [-0.084, 0.028, 0.03], 0.012, 0.009), C([0.05, 0.031, 0], [0.066, 0.028, 0.034], 0.013, 0.009)), 'black') // prettier-ignore
  piece(blend(0.014, C([0, 0.21, 0], [-0.022, 0.275, 0.028], 0.031, 0.034), C([-0.03, 0.29, 0.02], [-0.075, 0.245, 0.02], 0.016, 0.014), C([-0.075, 0.245, 0.02], [-0.09, 0.185, 0.03], 0.014, 0.012), C([0.01, 0.285, 0.03], [0.045, 0.235, 0.045], 0.017, 0.013), C([0.045, 0.235, 0.045], [-0.03, 0.21, 0.07], 0.013, 0.011)), 'black', undefined) // prettier-ignore
  piece(blend(0.004, egg(V(0.012, 0.312, 0.052), V(0.018, 0.021, 0.02)), egg(V(-0.093, 0.172, 0.032), V(0.01, 0.014, 0.01)), egg(V(-0.042, 0.207, 0.074), V(0.012, 0.01, 0.01))), 'edge') // prettier-ignore
  piece(blend(0.004, C([0.018, 0.326, 0.05], [0.026, 0.343, 0.052], 0.019, 0.016), egg(V(0.018, 0.325, 0.05), V(0.028, 0.006, 0.027))), 'black') // prettier-ignore
}
// River landscape in a wide frame of faceted veneers.
{
  const f = pose(room - 0.02, 1.32 + floor, -2.86, 0, -Math.PI / 2)
  const [w, h, k] = [0.5, 0.36, 0.085]
  const o = part('goods', 'painting', { frame: on(f, 0, 0, 0.002), tint: 1.1, fill: 0.3 })
  grid(o, 2, 2, (u, v) => [(u - 0.5) * 2 * (w - k), h - k - 2 * (h - k) * v, 0])
  o.done()
  // Each side is cut into triangles that alternate light and dark wood.
  const rim = [[-w, h], [w, h], [w, -h], [-w, -h]] // prettier-ignore
  const pit = rim.map(([x, y]) => [x - Math.sign(x) * k, y - Math.sign(y) * k])
  for (let s = 0; s < 4; s++) {
    const [a, b] = [rim[s], rim[(s + 1) % 4]],
      [c, d] = [pit[s], pit[(s + 1) % 4]]
    const n = s % 2 ? 4 : 6
    const at = (t, inner) => {
      const [p, q] = inner ? [c, d] : [a, b]
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, inner ? 0.004 : 0.034]
    }
    for (let i = 0; i < n * 2; i++) {
      const up = i % 2
      const t = [at(i / (n * 2), up), at((i + 1) / (n * 2), !up), at(Math.min(1, (i + 2) / (n * 2)), up)]
      const g = part('gloss', ['walnut', 'oak', 'walnut'][(i * 2 + s) % 3], {
        frame: f,
        tint: [1.1, 0.75, 1.5, 0.9][(i + s) % 4],
      })
      const ids = t.map(([x, y, z]) => g.v(x, y, z, x * 5, y * 2))
      g.f(...(up ? ids : ids.reverse()))
      g.done()
      if (!i) {
        const e = part('gloss', 'walnut', { frame: f, tint: 1.3 })
        e.f(
          ...[at(0, 1), at(1 / (n * 2), 1), at(0, 0)]
            .map(([x, y, z]) => e.v(x, y, z, x * 5, y * 2))
            .reverse(),
        )
        e.done()
      }
    }
    beam(V(a[0], a[1], 0.0), V(b[0], b[1], 0.0), 0.012, 0.066, 'walnut', { frame: f, finish: 'gloss' })
  }
}

// ---- The figure ------------------------------------------------------------
// A stylised body of pale wood, flat faced, one arm flung out to the left. Its
// outline is the plate's, at 341 pixels to the metre, seen square on.
{
  const scale = 1 / 341
  const c0 = 905,
    ground = 1575
  const X = (px) => (px - c0) * scale,
    Y = (py) => (ground - py) * scale
  const f = pose(-0.35, floor, -2.76, 0, 0.36)
  const P = (px, py, z = 0) => V(X(px), Y(py), z)
  const cap = (a, b, r, s) => capsule(P(...a), P(...b), r * scale, s * scale)
  // Flattened: the round shapes are squeezed towards the plane of the print.
  const flat = (d, k) => (p) => d(V(p.x, p.y, p.z * k)) * 0.8
  const wood = (d, low, high, region, cell = 0.007) =>
    solid(d, low, high, region, {
      frame: f,
      cell,
      tint: 1.02,
      fill: 0.12,
      uv: (p) => [0.5 + p.x * 1.3, p.y * 0.7],
    })
  // Sawn from the flat: an outline of the plate, so thick, with soft arrises.
  const sawn = (points, thick, arris) => {
    const q = points.map(([x, y]) => [X(x), Y(y)])
    return (p) => {
      let best = Infinity,
        inside = false
      for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
        const [ax, ay] = q[j],
          [bx, by] = q[i]
        const [ex, ey, wx, wy] = [bx - ax, by - ay, p.x - ax, p.y - ay]
        const t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)))
        best = Math.min(best, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
        if (ay > p.y !== by > p.y && p.x < ((bx - ax) * (p.y - ay)) / (by - ay) + ax) inside = !inside
      }
      const flat = (inside ? -1 : 1) * Math.sqrt(best) + arris
      const deep = Math.abs(p.z) - thick / 2 + arris
      return Math.hypot(Math.max(flat, 0), Math.max(deep, 0)) + Math.min(Math.max(flat, deep), 0) - arris
    }
  }
  // The face tapers to a chin above a narrower neck. Its planes are inferred.
  const mask = sawn([[892, 1003], [932, 1003], [932, 1022], [929, 1034], [923, 1043], [915, 1048], [909, 1048], [901, 1043], [895, 1034], [892, 1022]], 0.1, 0.016) // prettier-ignore
  const ridge = capsule(P(911.5, 1015, 0.047), P(911.5, 1031, 0.054), 0.0035, 0.0062)
  const face = blend(0.01, mask, ridge)
  const neck = blend(0.02, cap([910.5, 1036], [910.5, 1070], 11.5, 11.5), cap([910.5, 1070], [908, 1092], 12.5, 24)) // prettier-ignore
  wood(
    blend(0.004, face, flat(neck, 0.95)),
    P(860, 1110, -0.12),
    P(960, 985, 0.12),
    'skin',
    0.0045, // prettier-ignore
  )
  // Bob: a smooth cap with a straight fringe, cut square at the jaw.
  const cap1 = blend(0.012, cap([911, 1006], [911, 1012], 27, 27), cap([896, 1010], [894, 1034], 12.5, 10.5), cap([926, 1010], [928, 1034], 12.5, 10.5), egg(P(911, 1022, -0.03), V(0.075, 0.075, 0.045))) // prettier-ignore
  const hair = (p) =>
    Math.max(
      flat(cap1, 1.02)(p),
      Y(1043) - p.y,
      Math.min(p.z - 0.01, Y(1009) - p.y, 0.047 - Math.abs(p.x - X(911))),
    )
  solid(hair, P(872, 1050, -0.13), P(950, 975, 0.13), 'hair', {
    frame: f,
    cell: 0.005,
    finish: 'wax',
    tint: 1.1,
  })
  // Bare shoulder and the arm that hangs, tapering to a point.
  wood(
    sawn([[903, 1078], [922, 1072], [935, 1080], [950, 1090], [962, 1101], [972, 1118], [978, 1136], [984, 1155], [987, 1175], [991, 1200], [998, 1225], [1003, 1255], [1003, 1285], [999, 1318], [994, 1318], [991, 1290], [988, 1262], [980, 1238], [972, 1205], [960, 1165], [940, 1135], [905, 1125]], 0.062, 0.02), // prettier-ignore
    P(885, 1330, -0.05),
    P(1015, 1060, 0.05),
    'skin',
    0.006, // prettier-ignore
  )
  // The arm thrown out is one clean arc that breaks at the wrist.
  wood(
    sawn([[862, 1168], [834, 1174], [815, 1171], [797, 1169], [780, 1172], [764, 1180], [748, 1194], [737, 1206], [729, 1214], [739, 1209], [754, 1197], [770, 1187], [786, 1188], [802, 1193], [820, 1198], [840, 1200], [866, 1204]], 0.052, 0.014), // prettier-ignore
    P(718, 1228, -0.05),
    P(880, 1155, 0.05),
    'skin',
    0.005, // prettier-ignore
  )
  // Body and legs in stride.
  wood(
    flat(
      blend(
        0.03,
        // The torso stays inside the cloth. A strip of the left leg shows.
        cap([905, 1130], [902, 1260], 38, 36),
        cap([902, 1260], [892, 1300], 36, 34),
        cap([872, 1270], [884, 1460], 21, 20),
        cap([884, 1460], [899, 1544], 20, 11),
        cap([915, 1310], [925, 1460], 30, 24),
        cap([925, 1470], [962, 1546], 22, 10),
        cap([897, 1542], [868, 1569], 9, 2.5),
        cap([960, 1544], [969, 1569], 9, 3),
      ),
      1.7,
    ),
    P(840, 1580, -0.13),
    P(985, 1085, 0.13),
    'skin',
    0.0085, // prettier-ignore
  )
  // The wrap: a tube of cloth whose front carries the print of the plate.
  const edges = JSON.parse(readFileSync(new URL('./herbst-wrap.json', import.meta.url)))
  const at = (y, k) => {
    let i = 1
    while (i < edges.length - 1 && edges[i][0] < y) i++
    const [a, b] = [edges[i - 1], edges[i]]
    const t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])))
    return a[k] + (b[k] - a[k]) * t
  }
  const [y0, y1] = [edges[0][0] + 0.5, edges.at(-1)[0] - 0.5]
  const nx = 52,
    ny = 132
  for (const side of [1, -1]) {
    const o = part('cloth', 'wrap', { frame: f, tint: 1.14, fill: 0.22 })
    grid(
      o,
      nx,
      ny,
      (u, v) => {
        const y = y0 + (y1 - y0) * v
        const l = at(y, 1),
          r = Math.max(l + 1.5, at(y, 2))
        const q = side > 0 ? u : 1 - u
        const x = l + (r - l) * q
        const a = 2 * q - 1
        const w = (r - l) / 168
        // Fuller at the bust, close at the knee, then flying a little.
        const t = (y - 1068) / 470
        const full =
          0.078 +
          0.05 * Math.exp(-(((t - 0.2) / 0.17) ** 2)) +
          0.03 * Math.exp(-(((t - 0.5) / 0.2) ** 2))
        const bow = full * Math.sqrt(Math.max(0, 1 - a ** 4)) * Math.min(1, w * 2.2)
        // Folds rise from the hip on the right to the shoulder on the left.
        const s = (x - 905) * 0.018 + (y - 1300) * 0.03
        const fold =
          0.011 * Math.sin(s * 1.9 + 0.8 * Math.sin((x - 905) * 0.05)) +
          0.012 *
            Math.sin((x - 900) * 0.13 + (y - 1200) * 0.012) *
            Math.min(1, Math.max(0, t - 0.25) * 3)
        const flare = 0.03 * Math.max(0, t - 0.8) * 5 * (q - 0.3)
        const lap = side > 0 ? 0.011 / (1 + Math.exp(-(x - (884 + (y - 1090) * 0.045)) * 0.55)) : 0
        return [
          X(x),
          Y(y),
          side * (bow + 0.004) + (fold + lap) * Math.min(1, 6 * (1 - Math.abs(a))) + flare,
        ]
      },
      (u, v) => {
        const y = y0 + (y1 - y0) * v
        const l = at(y, 1),
          r = Math.max(l + 1.5, at(y, 2))
        const q = side > 0 ? u : 1 - u
        return [(l + (r - l) * q - 832) / 168, (y - 1068) / 472]
      },
    )
    o.done()
  }
}

bake(new URL('../../src/places/bridge/shops/herbst.bin', import.meta.url), {
  finishes: ['gloss', 'glaze', 'wood', 'goods', 'wax', 'cloth'],
  low: V(-1.75, -0.1, -5.45),
  cell: 0.025,
  dims: [140, 140, 224],
  below: (q) => q.y < 0,
})
