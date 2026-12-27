// Pleyel, plot 28, avenue side. Bakes src/places/bridge/shops/pleyel.bin from Maciet 309-20-39.
// Everything is in metres as in src/places/bridge/shops/pleyelPlan.ts. Two readings place the
// piano: its three brass feet stand on the floor, and the two handles of the
// key cover come out square to its long side.
import { readFileSync } from 'node:fs'
import { ShapeUtils, Vector2, Matrix4 } from 'three'
import { V } from './cloth.mjs'
import { on, pose, stock } from './parts.mjs'
import { piano } from '../../src/places/bridge/shops/pleyelPlan.ts'

const kit = stock(new URL('./pleyel.json', import.meta.url))
const { parts, part, grid, box, tube, lathe, bake } = kit
const { plates, letters } = JSON.parse(readFileSync(new URL('./pleyel_plates.json', import.meta.url)))
const { recess, half, sign, sill, base, floor, post, door, room, corner, turn, wide } = piano
const light = piano.window
const tau = 2 * Math.PI

// z is given from the face of the sign, outwards.
const slab = (x0, x1, y0, y1, z0, z1, region, finish = 'gloss', tint = 1, bevel = 0.0012, print = [4, 4]) =>
  box(pose((x0 + x1) / 2, y0, (z0 + z1) / 2 - recess), x1 - x0, y1 - y0, z1 - z0, region, region, bevel, finish, tint, print) // prettier-ignore

// ---- Sign --------------------------------------------------------------------
// A flat outline with holes, its face at z and its cut edges back to z - deep.
function cutout(rings, z, deep, region, { face = 1, edge = 1, size = 1.4 } = {}) {
  const wind = (q, ccw) => {
    const v = q.map(([x, y]) => new Vector2(-1.6 + x / 1000, 3.36 - y / 1000))
    return ShapeUtils.area(v) > 0 === ccw ? v : v.reverse()
  }
  const [outer, ...holes] = rings.map((r, i) => wind(r, !i))
  const all = [outer, ...holes].flat()
  const o = part('gloss', region, { tint: face })
  const ids = all.map((p) => o.v(p.x, p.y, z - recess, 0.04 + (p.x + 1.7) / (size * 2.6), 0.04 + p.y / (size * 2.6))) // prettier-ignore
  for (const f of ShapeUtils.triangulateShape(outer, holes)) o.f(...f.map((i) => ids[i]))
  o.done()
  for (const r of [outer, ...holes]) {
    // Split the edge at each sharp corner, so curves stay round.
    const n = r.length
    const e = part('gloss', region, { tint: edge })
    let last
    for (let i = 0; i <= n; i++) {
      const [a, b, c] = [r[(i + n - 1) % n], r[i % n], r[(i + 1) % n]]
      const sharp = Math.abs(b.clone().sub(a).angleTo(c.clone().sub(b))) > 0.5
      const pair = (s) => [
        e.v(b.x + s, b.y, z - recess, 0.2, 0.2),
        e.v(b.x + s, b.y, z - deep - recess, 0.2, 0.26),
      ]
      const p = pair(0)
      if (last) e.f(last[0], last[1], p[1], p[0])
      last = sharp ? pair(1e-4) : p
    }
    e.done()
  }
}
for (const p of plates) cutout(p, 0, 0.011, 'plaster', { edge: 1.12 })
slab(-half, half, sign.bottom, 3.55, -0.05, -0.0095, 'plaster', 'gloss', 0.34)
for (const l of Object.values(letters)) cutout(l, 0.019, 0.0195, 'white', { face: 1.06, edge: 0.86 })
{
  const o = part('gloss', 'signature', { tint: 0.93 })
  grid(o, 1, 1, (u, v) => [1.425 + 0.152 * u, 3.262 - 0.054 * v, 0.0006 - recess])
  o.done()
}

// ---- Window and door frame ---------------------------------------------------
const pale = (...a) => slab(...a, 'metal', 'gloss', 1.02, 0.0015)
slab(-half - 0.045, -half, base - 0.05, 3.55, -0.06, 0.012, 'iron')
slab(half, half + 0.045, base - 0.05, 3.55, -0.06, 0.012, 'iron')
pale(-half, -half + 0.013, base, sign.bottom, -0.05, 0.004)
slab(-half + 0.013, -half + 0.034, sill, sign.bottom, -0.05, -0.012, 'iron')
pale(-half + 0.034, light.left, sill, light.top + 0.004, -0.05, 0.001)
slab(-half + 0.013, post.left, light.top, sign.bottom - 0.013, -0.05, -0.012, 'iron')
pale(-half, half, sign.bottom - 0.013, sign.bottom, -0.05, 0.006)
slab(light.right, post.left, sill, light.top, -0.05, -0.012, 'iron')
pale(post.left, post.right, base - 0.03, sign.bottom - 0.013, -0.05, 0.008)
pale(half - 0.017, half, base - 0.03, sign.bottom - 0.013, -0.05, 0.004)
pale(-half, post.left, sill - 0.01, sill, -0.09, 0.009)
slab(-half, post.left, base + 0.108, sill - 0.01, -0.06, 0.0, 'iron')
slab(-half, post.left, base, base + 0.104, -0.06, 0.004, 'lacquer')
slab(-half, post.left, 0.2, base, -0.06, -0.006, 'iron', 'gloss', 1.3)
slab(post.left, half, 0.2, base - 0.004, -0.06, 0.012, 'metal', 'gloss', 0.5)
{
  // Door leaf: a thin pale bead, then dark wood. A leathery panel at the head.
  const x0 = post.right + 0.007,
    x1 = half - 0.019
  slab(x0, x0 + 0.005, base, 2.416, -0.045, -0.004, 'metal', 'gloss', 0.8)
  slab(x0 + 0.005, door.left, base, 2.416, -0.045, -0.008, 'iron')
  slab(door.right, x1, base, 2.416, -0.045, -0.008, 'iron')
  slab(door.left, door.right, door.top, 2.416, -0.045, -0.01, 'walnut', 'lustre', 0.3)
  slab(door.left, door.right, base, door.bottom - 0.006, -0.045, -0.008, 'lacquer')
  slab(door.left, door.right, door.bottom - 0.006, door.bottom, -0.045, -0.004, 'metal', 'gloss', 0.6)
  lathe(pose(1.494, 0.33, -0.008 - recess, Math.PI / 2), [[0.011, 0], [0.011, 0.004], [0.006, 0.007], [0, 0.007]], 'metal', 14, 'gloss') // prettier-ignore
  // Grille in front of the glass. Every pair of bars turns in at its own level.
  const mid = 1.2325,
    p = 0.0968
  const [z0, z1] = [-0.02, -0.006]
  const bar = (i, y0, y1) => slab(mid + i * p - 0.0055, mid + i * p + 0.0055, y0, y1, z0, z1, 'iron', 'gloss', 0.95) // prettier-ignore
  const step = (i, j, y) =>
    slab(mid + Math.min(i, j) * p - 0.0055, mid + Math.max(i, j) * p + 0.0055, y - 0.0055, y + 0.0055, z0, z1 + 0.0006, 'iron', 'gloss', 1.5) // prettier-ignore
  const [top, foot] = [door.top, door.bottom]
  slab(door.left, door.right, top - 0.012, top, -0.03, -0.002, 'iron', 'gloss', 1.4)
  step(-0.5, 0.5, 1.972)
  step(-0.5, 0.5, 1.189)
  for (const s of [-1, 1]) {
    bar(0.5 * s, 1.972, top)
    bar(1.5 * s, 1.808, top)
    step(1.5 * s, 0.5 * s, 1.808)
    bar(0.5 * s, 1.189, 1.808)
    bar(2.5 * s, 1.653, top)
    step(2.5 * s, 1.5 * s, 1.653)
    bar(1.5 * s, 1.026, 1.653)
    step(1.5 * s, 0.5 * s, 1.026)
    bar(0.5 * s, foot, 1.026)
    step(3.5 * s, 2.5 * s, 1.498)
    bar(2.5 * s, 0.871, 1.498)
    step(2.5 * s, 1.5 * s, 0.871)
    bar(1.5 * s, foot, 0.871)
  }
  // The big ring that serves as a pull, on four short studs.
  const c = V(mid - 0.001, 1.103, 0.043 - recess),
    r = 0.2835
  const loop = Array.from({ length: 73 }, (_, i) => V(c.x + r * Math.sin((tau * i) / 72), c.y + r * Math.cos((tau * i) / 72), c.z)) // prettier-ignore
  tube(loop, 0.0062, 'metal', { finish: 'steel', sides: 10, tint: 1.1 })
  for (const x of [-1.5, 1.5])
    for (const s of [-1, 1]) {
      const y = c.y + s * Math.sqrt(r * r - (x * p) ** 2)
      tube([V(mid + x * p, y, z1 - recess), V(mid + x * p, y, c.z)], 0.0045, 'metal', { finish: 'steel', sides: 8 }) // prettier-ignore
    }
  // Lever: a leaf-shaped grip on a small plate.
  slab(x0 + 0.004, x0 + 0.017, 1.275, 1.352, -0.01, 0.0, 'metal', 'steel', 0.8)
  const leaf = part('steel', 'metal', { tint: 0.95 })
  grid(
    leaf,
    20,
    12,
    (u, v) => {
      const a = tau * v,
        w = Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.8
      return [0.87 + 0.104 * u, 1.296 - 0.006 * u + 0.0135 * w * Math.cos(a) - 0.004 * u, 0.026 - recess - 0.005 * w * Math.sin(a)] // prettier-ignore
    },
    (u, v) => [u, v],
  )
  leaf.done()
  tube([V(0.876, 1.296, -0.004 - recess), V(0.876, 1.296, 0.026 - recess)], 0.006, 'metal', { finish: 'steel', sides: 10 }) // prettier-ignore
}

// ---- Room --------------------------------------------------------------------
{
  // The paper runs on without a break over both corners of the room.
  const [pw, ph] = [0.61, 0.62]
  const paper = (length, start, frame, tint = 1) => {
    // Tiles are cut at the repeat, so the print never turns back on itself.
    const cuts = (from, to, size, zero) => {
      const out = [from]
      for (let k = Math.ceil((from - zero) / size + 1e-6); zero + k * size < to - 1e-6; k++) out.push(zero + k * size) // prettier-ignore
      return [...out, to]
    }
    const xs = cuts(0, length, pw, -start),
      ys = cuts(floor + 0.09, room.top, ph, 1.6265)
    for (let i = 0; i < xs.length - 1; i++)
      for (let j = 0; j < ys.length - 1; j++) {
        const o = part('goods', 'paper', { frame, tint })
        const u0 = ((((xs[i] + 1e-5 + start) / pw) % 1) + 1) % 1,
          v0 = ((((ys[j + 1] - 1e-5 - 1.6265) / ph) % 1) + 1) % 1
        const n = 4
        grid(o, n, n, (u, v) => [xs[i] + (xs[i + 1] - xs[i]) * u, ys[j + 1] - (ys[j + 1] - ys[j]) * v, 0],
          (u, v) => [u0 + ((xs[i + 1] - xs[i]) / pw) * u * 0.9999, (1 - v0) % 1 + ((ys[j + 1] - ys[j]) / ph) * v * 0.9999]) // prettier-ignore
        o.done()
      }
  }
  const wall = (x, d, ry) => new Matrix4().makeTranslation(x, 0, -d - recess).multiply(new Matrix4().makeRotationY(ry)) // prettier-ignore
  // On the left wall a leaf pair meets 1.215 m behind the sign, 1.40 m up.
  const front = 0.3
  paper(room.back - front, front - 1.215, wall(room.left, front, Math.PI / 2))
  // The right-hand wall is out of sight in both photographs. It is given the
  // same paper. The back is dark in the plate, with long folds behind the door.
  paper(room.back - 0.06, 0.15, wall(room.right, room.back, -Math.PI / 2))
  {
    const o = part('cloth', 'grey', { tint: 1.1 })
    const n = 300
    const wave = (u) => {
      const s = u * 58 + 1.3 * Math.sin(u * 9.1) + 0.8 * Math.sin(u * 23.7)
      return 0.024 * Math.sin(s) + 0.009 * Math.sin(2.13 * s + 1)
    }
    grid(o, n, 3, (u, v) => [room.left + (room.right - room.left) * u, floor + 0.012 + (room.top - floor - 0.02) * (1 - v), -room.back - recess + 0.05 + wave(u) * (0.8 + 0.35 * v)], (u, v) => [u * 14, v * 2]) // prettier-ignore
    o.done()
  }
  slab(room.left, room.right, room.top, room.top + 0.02, -room.back, -0.05, 'plaster', 'goods', 0.8)
  // A wall behind the curtain, so that no daylight shows at its foot.
  slab(
    room.left,
    room.right,
    floor - 0.02,
    room.top + 0.02,
    -room.back - 0.03,
    -room.back - 0.01,
    'iron',
    'goods',
    0.5,
  )
  slab(room.left, room.left + 0.014, floor, floor + 0.09, -room.back, -0.35, 'walnut', 'lustre', 0.7)
  slab(room.right - 0.014, room.right, floor, floor + 0.09, -room.back, -0.06, 'walnut', 'lustre', 0.7)
  // Boards along the front.
  const w = 0.085
  let i = 0
  for (let d = 0.02; d < room.back; d += w, i++) {
    const o = part('lustre', 'oak', { tint: 0.9 + 0.2 * ((i * 0.618) % 1) })
    const x0 = d < 0.56 ? -1.72 : room.left
    grid(o, 3, 1, (u, v) => [x0 + (room.right - x0) * u, floor, -recess - d - (w - 0.0015) * (1 - v)], (u, v) => [((i * 0.37) % 1) * 0.6 + v * 0.38, u * 3 + (i * 0.29) % 1]) // prettier-ignore
    o.done()
  }
  slab(room.left, room.right, floor - 0.02, floor - 0.003, -room.back, -0.05, 'iron', 'goods', 0.4)
}

// ---- Piano -------------------------------------------------------------------
// a runs from the keyboard to the tail, b away from the street.
const frame = pose(corner[0], 0, -corner[1] - recess, 0, Math.PI + turn)
const at = (a, h, b) => [a, h, b]
const [under, brim, lid] = [0.925, 1.262, 1.281]
const sheets = ['veneer0', 'veneer1', 'veneer2']
{
  // The straight side, a clipped corner, the round tail and the waist.
  const soft = (pts, n) => {
    const out = []
    for (let i = 0; i < pts.length - 1; i++)
      for (let j = 0; j < n; j++) {
        const p = (k) => pts[Math.max(0, Math.min(pts.length - 1, k))]
        const t = j / n
        out.push(pts[0].map((_, d) => {
          const [a, b, c, e] = [p(i - 1)[d], p(i)[d], p(i + 1)[d], p(i + 2)[d]]
          return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3)
        })) // prettier-ignore
      }
    out.push(pts.at(-1))
    return out
  }
  const bend = soft([[1.108, 0], [1.2, 0.17], [1.35, 0.33], [1.435, 0.5], [1.4, 0.7], [1.24, 0.84], [1.04, 0.92], [0.86, 1.02], [0.72, 1.18], [0.62, wide]], 9) // prettier-ignore
  const plan = [[0, 0], [0.55, 0], ...bend, [0.3, wide], [0, wide]]
  const sheet = (h, up, tint, grow = 0) => {
    const v = plan.map(
      ([a, b]) => new Vector2(0.6 + (a - 0.6) * (1 + grow), 0.7 + (b - 0.7) * (1 + grow)),
    )
    const ccw = ShapeUtils.area(v) > 0
    const o = part('lustre', 'crossed', { frame, tint })
    const ids = v.map((p) => o.v(...at(p.x, h, p.y), p.x / 1.5, 0.03 + (p.y / wide) * 1.9))
    for (const f of ShapeUtils.triangulateShape(v, [])) {
      const g = f.map((i) => ids[i])
      o.f(...(up === ccw ? g.reverse() : g))
    }
    o.done()
  }
  // Broad shallow flutes run up the case, each in its own leaf of veneer.
  const skirt = (path, y0, y1, flute, tint, grow = 0) => {
    const q = path.map(([a, b]) => [0.6 + (a - 0.6) * (1 + grow), 0.7 + (b - 0.7) * (1 + grow)])
    const run = [0]
    for (let i = 1; i < q.length; i++) run.push(run[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])) // prettier-ignore
    const along = (s) => {
      let i = 1
      while (i < run.length - 1 && run[i] < s) i++
      const t = (s - run[i - 1]) / (run[i] - run[i - 1]),
        [a, b] = [q[i - 1], q[i]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[1] - a[1]) / l, -(b[0] - a[0]) / l]
    }
    const total = run.at(-1),
      count = flute ? Math.round(total / 0.1108) : 24
    for (let k = 0; k < count; k++) {
      const o = part('lustre', flute ? sheets[(k * 2) % 3] : 'crossed', { frame, tint: tint * (0.94 + 0.12 * ((k * 0.618) % 1)) }) // prettier-ignore
      grid(o, flute ? 8 : 2, 2, (u, v) => {
        const [a, b, na, nb] = along(((k + u) / count) * total)
        const dip = flute * 4 * u * (1 - u)
        return at(a - na * dip, y1 + (y0 - y1) * v, b - nb * dip)
      }, (u, v) => flute ? [0.02 + 0.96 * u, 0.1 + 0.62 * v] : [0.02 + 0.96 * u, 0.3 + 0.1 * v]) // prettier-ignore
      o.done()
    }
  }
  const side = [...plan.slice(0, -1)].reverse()
  // Outward normals need the path to run with the case on its right.
  const path = [plan.at(-1), ...side.slice(0)]
  skirt(path, under, brim, 0.007, 1)
  sheet(under, false, 0.5)
  sheet(brim, true, 0.9)
  skirt(path, brim + 0.003, lid, 0, 1.15, 0.006)
  sheet(brim + 0.003, false, 0.6, 0.006)
  sheet(lid, true, 1.1, 0.006)
}
const rail = (a0, a1, h0, h1, b0, b1, region, finish = 'lustre', tint = 1, bevel = 0.0015) =>
  box(on(frame, (a0 + a1) / 2, h0, (b0 + b1) / 2), a1 - a0, h1 - h0, b1 - b0, region, region, bevel, finish, tint, [1.5, 0.4]) // prettier-ignore
// The front flap of the lid, folded back on it.
rail(-0.018, 0.3, lid + 0.001, lid + 0.019, -0.006, wide + 0.006, 'crossed', 'lustre', 1.12)
// Three long hinges on the street side.
for (const a of [0.407, 0.672, 0.939]) {
  rail(a - 0.026, a + 0.026, 1.258, 1.27, -0.013, 0.004, 'brass', 'steel', 1.1, 0.002)
  tube([V(a - 0.026, 1.271, -0.011).applyMatrix4(frame), V(a + 0.026, 1.271, -0.011).applyMatrix4(frame)], 0.0045, 'brass', { finish: 'steel', sides: 8 }) // prettier-ignore
}
{
  // Key cover, sloping down to the front between two cheeks.
  const section = [
    [0.012, under + 0.002],
    [0.012, 1.262],
    [-0.012, 1.262],
    [-0.13, 1.023],
    [-0.132, 0.927],
  ]
  const run = (b0, b1, inset, region, tint) => {
    const q = section.map(([a, h], i) => [i > 1 ? a + inset : a, h])
    for (const [b, flip] of [[b0, 0], [b1, 1]]) {
      const o = part('lustre', 'veneer1', { frame, tint })
      const ids = q.map(([a, h]) => o.v(...at(a, h, b), 0.1 + (a + 0.14) * 3, (1.3 - h) * 0.7))
      o.f(...(flip ? ids : ids.reverse()))
      o.done()
    }
    for (let i = 0; i < q.length; i++) {
      const [c, d] = [q[i], q[(i + 1) % q.length]]
      const o = part('lustre', region, { frame, tint })
      grid(o, 6, 1, (u, v) => at(c[0] + (d[0] - c[0]) * v, c[1] + (d[1] - c[1]) * v, b0 + (b1 - b0) * u), (u, v) => [0.03 + ((b1 - b0) * u) / 1.5, 0.1 * i + 0.05 + v * 0.4]) // prettier-ignore
      o.done()
    }
  } // prettier-ignore
  run(0.012, 0.075, 0, 'crossed', 1.05)
  run(wide - 0.075, wide - 0.012, 0, 'crossed', 1.05)
  run(0.0765, wide - 0.0765, 0.006, 'crossed', 1)
  // Five lozenges of paler veneer fill the cover from cheek to cheek, as in the
  // Herbst plate, where the keyboard faces the street.
  const [b0, b1] = [0.0765, wide - 0.0765],
    n = 5,
    w = (b1 - b0) / n
  const over = (t, b) => at(-0.0105 - 0.1175 * t, 1.2628 - 0.2385 * t, b)
  for (let i = 0; i < n; i++) {
    const c = b0 + (i + 0.5) * w
    const o = part('lustre', 'lozenge', { frame, tint: i % 2 ? 1 : 0.92 })
    o.f(...[[0.03, c], [0.5, c + w / 2], [0.97, c], [0.5, c - w / 2]].map(([t, b], k) => o.v(...over(t, b), [0.5, 0.98, 0.5, 0.02][k], [0.02, 0.5, 0.98, 0.5][k])).reverse()) // prettier-ignore
    o.done()
  }
  // Two flat brass bars to lift it by.
  for (const b of [0.34, wide - 0.34]) {
    const c = V(-0.1185, 1.052, b).applyMatrix4(frame)
    const m = frame.clone().setPosition(c.x, c.y, c.z).multiply(new Matrix4().makeRotationZ(0.456))
    box(on(m, -0.0135, -0.008, 0), 0.006, 0.016, 0.145, 'brass', 'brass', 0.0015, 'steel', 1.25)
    for (const z of [-0.055, 0.055]) box(on(m, -0.006, -0.005, z), 0.014, 0.01, 0.012, 'brass', 'brass', 0.001, 'steel', 1) // prettier-ignore
  }
}
{
  // Spindle legs: flat-sided, a little fuller above the middle, in brass shoes.
  const rows = [[0.034, 0.0165], [0.09, 0.0225], [0.2, 0.034], [0.34, 0.046], [0.47, 0.0535], [0.55, 0.0555], [under - floor + 0.004, 0.0555]] // prettier-ignore
  const leg = (a, b) => {
    const m = on(frame, a, floor, b)
    for (let s = 0; s < 4; s++) {
      const o = part('lustre', sheets[(s + 1) % 3], { frame: on(m, 0, 0, 0, 0, (s * Math.PI) / 2), tint: 1.08 }) // prettier-ignore
      grid(o, 4, 30, (u, v) => {
        const h = rows[0][0] + (rows.at(-1)[0] - rows[0][0]) * (1 - v)
        let i = 1
        while (i < rows.length - 1 && rows[i][0] < h) i++
        const [p, q] = [rows[i - 1], rows[i]], t = (h - p[0]) / (q[0] - p[0])
        const e = rows[Math.max(0, i - 2)], g = rows[Math.min(rows.length - 1, i + 1)]
        const m0 = ((q[1] - e[1]) / (q[0] - e[0])) * (q[0] - p[0]), m1 = ((g[1] - p[1]) / Math.max(1e-6, g[0] - p[0])) * (q[0] - p[0])
        const w = (2 * t ** 3 - 3 * t * t + 1) * p[1] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * q[1] + (t ** 3 - t * t) * m1
        const x = (u * 2 - 1) * w
        return [x, h, w + 0.004 * (1 - (x / w) ** 2)]
      }, (u, v) => [0.2 + 0.4 * u, 0.05 + v * 0.7]) // prettier-ignore
      o.done()
      const f = part('steel', 'brass', { frame: on(m, 0, 0, 0, 0, (s * Math.PI) / 2), tint: 1.25 })
      grid(f, 2, 3, (u, v) => {
        const w = 0.0088 + 0.0085 * (1 - v)
        return [(u * 2 - 1) * w, 0.037 * (1 - v), w]
      }) // prettier-ignore
      f.done()
    }
  }
  leg(0.045, 0.05)
  leg(0.045, wide - 0.05)
  leg(1.31, 0.52)
}
{
  // The pedal support: an ivory fin, widest under the case, with two flutes in
  // its front. Its slanting back edge shows left of the near leg.
  const b = wide / 2 + 0.01
  const [a0, a1, a2] = [0.245, 0.5, 0.268],
    [h0, h1] = [0.428, under]
  const thick = (v) => 0.052 + 0.034 * v
  for (const s of [-1, 1]) {
    const o = part('gloss', 'ivory', { frame })
    grid(o, 6, 12, (u, v) => {
      const k = s > 0 ? u : 1 - u, h = h1 + (h0 - h1) * v
      return at(a0 + (a1 + (a2 - a1) * v - a0) * k, h, b + s * thick(1 - v))
    }, (u, v) => [0.1 + 0.4 * u, 0.1 + 0.8 * v]) // prettier-ignore
    s < 0 ? o.g.index.reverse() : 0
    o.g.index.reverse()
    o.done()
  }
  const back = part('gloss', 'ivory', { frame, tint: 0.9 })
  grid(back, 2, 12, (u, v) => at(a1 + (a2 - a1) * v, h1 + (h0 - h1) * v, b + (1 - 2 * u) * thick(1 - v)))
  back.done()
  const front = part('gloss', 'ivory', { frame })
  grid(front, 24, 12, (u, v) => {
    const f = Math.abs(((u * 3) % 1) - 0.5) * 2
    return at(a0 + 0.008 * (1 - f * f), h1 + (h0 - h1) * v, b - (1 - 2 * u) * thick(1 - v))
  }) // prettier-ignore
  front.done()
  rail(a0 - 0.012, a2 + 0.004, 0.388, h0 + 0.001, b - 0.062, b + 0.062, 'brass', 'steel', 1, 0.003)
  // Two pedals reach forward and bend down to their toes.
  for (const s of [-1, 1])
    for (const [w, k] of [[0.026, 0]]) {
      const o = part('steel', 'brass', { frame, tint: 1.15 })
      const mid = [[0.25, 0.412], [0.212, 0.414], [0.188, 0.409], [0.17, 0.39], [0.158, 0.366], [0.136, 0.359], [0.112, 0.358]]
      const lines = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
      const ring = mid.map(([a, h], i) => lines.map(([x, y]) => {
        const p = mid[Math.max(0, i - 1)], q = mid[Math.min(mid.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1])
        const n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l], t = i > 4 ? 0.0045 : 0.006, g = i > 3 ? 1.5 : 0.75
        return [a + n[0] * y * t, h + n[1] * y * t, b + s * 0.052 + x * w * g + k]
      }))
      for (let i = 1; i < ring.length; i++)
        for (let j = 0; j < 4; j++) {
          const q = [ring[i - 1][j], ring[i][j], ring[i][(j + 1) % 4], ring[i - 1][(j + 1) % 4]]
          o.f(...q.map((c, z) => o.v(...c, z % 2, i / 7)).reverse())
        }
      o.f(...ring.at(-1).map((c) => o.v(...c, 0.3, 0.3)))
      o.done()
    } // prettier-ignore
}

// ---- In front of the piano ---------------------------------------------------
{
  // The folded card. Its foot runs from -0.361, 0.481 to 0.015, 0.586.
  const [x0, d0, x1, d1] = [-0.361, 0.481, 0.015, 0.586]
  const w = Math.hypot(x1 - x0, d1 - d0),
    tall = 0.192
  const m = pose((x0 + x1) / 2, floor + 0.001, -(d0 + d1) / 2 - recess, 0, Math.atan2(d1 - d0, x1 - x0))
  for (const [lean, region, z] of [
    [-0.16, 'card', 0],
    [0.16, 'grey', -2 * tall * Math.sin(0.16)],
  ])
    box(on(m, 0, 0, z, lean), w, tall, 0.0028, 'sheet', region, 0.0004, 'goods')
  const page = (list, h, region = 'sheet') => {
    const o = part('goods', region, { tint: 1.08 })
    grid(o, 4, 4, (u, v) => {
      const c = (i) => (1 - v) * ((1 - u) * list[1][i] + u * list[2][i]) + v * ((1 - u) * list[0][i] + u * list[3][i])
      return [c(0), floor + h + 0.002 * Math.sin(u * 5 + v * 3), -c(1) - recess]
    }) // prettier-ignore
    o.done()
  }
  page([[-0.627, 0.374], [-0.709, 0.604], [-0.607, 0.655], [-0.51, 0.424]], 0.004) // prettier-ignore
  page([[-0.262, 0.31], [-0.25, 0.44], [-0.071, 0.44], [-0.076, 0.33]], 0.004) // prettier-ignore
}

// ---- Behind ------------------------------------------------------------------
{
  // The long table seen through the door, edged with two pale lines, a stack
  // of music on it.
  const [x0, x1, d0, d1, h] = [0.19, 0.83, 1.385, 2.58, 1.0]
  const t = (a, b, y0, y1, d, e, region = 'walnut', finish = 'lustre', tint = 1) => slab(a, b, y0, y1, -e, -d, region, finish, tint, 0.0015, [0.7, 1.3]) // prettier-ignore
  t(x0, x1, h - 0.03, h - 0.004, d0, d1, 'walnut', 'lustre', 1.1)
  for (const y of [h - 0.036, h - 0.006]) t(x0 - 0.004, x1 + 0.004, y, y + 0.006, d0 - 0.004, d1 + 0.004, 'metal', 'gloss') // prettier-ignore
  t(x0 + 0.01, x1 - 0.004, floor, h - 0.036, d0 + 0.012, d0 + 0.034, 'walnut', 'lustre', 0.95)
  for (const [a, b] of [
    [d0 + 0.012, d0 + 0.22],
    [d1 - 0.28, d1 - 0.012],
  ])
    // prettier-ignore
    for (const x of [x0 + 0.01, x1 - 0.034]) {
      t(x, x + 0.03, floor + 0.05, h - 0.036, a, b, 'walnut', 'lustre', 1.15)
      for (const d of [a, b]) t(x + 0.026, x + 0.032, floor + 0.05, h - 0.036, d - 0.003, d + 0.003, 'metal', 'gloss') // prettier-ignore
    }
  t(x0 + 0.005, x1, floor, floor + 0.05, d0 + 0.008, d1 - 0.008, 'walnut', 'lustre', 0.8)
  // Its long side is closed by two doors that meet on a pale line.
  t(x0 + 0.012, x0 + 0.03, floor + 0.05, h - 0.036, d0 + 0.03, d1 - 0.03, 'walnut', 'lustre', 1.05)
  t(x0 + 0.009, x0 + 0.013, floor + 0.05, h - 0.036, (d0 + d1) / 2 - 0.003, (d0 + d1) / 2 + 0.003, 'metal', 'gloss') // prettier-ignore
  let i = 0
  for (const [x, d, a, region] of [[0.55, 1.79, 0.05, 'cover'], [0.57, 1.78, -0.04, 'sheet'], [0.53, 1.81, 0.1, 'score'], [0.56, 1.76, 0.02, 'sheet'], [0.58, 1.8, -0.07, 'score']]) // prettier-ignore
    box(pose(x, h + 0.007 * i++, -d - recess, 0, a), 0.34, 0.006, 0.27, 'sheet', 'sheet', 0.0006, 'goods', region === 'cover' ? 0.8 : 1) // prettier-ignore
  const o = part('goods', 'score', {})
  grid(o, 1, 1, (u, v) => {
    const [a, b] = [0.33 * (u - 0.5), 0.26 * (v - 0.5)]
    return [0.58 + a * Math.cos(0.07) - b * Math.sin(0.07), h + 0.0355, -1.8 - recess + b * Math.cos(0.07) + a * Math.sin(0.07)]
  }, (u, v) => [v, 1 - u]) // prettier-ignore
  o.done()
  // The case for music rolls, with its gilt label, against the back wall.
  const c = [-1.55, -0.72, 2.42, 2.9, 1.2]
  t(c[0], c[1], floor, floor + c[4] - 0.4, c[2], c[3], 'walnut', 'lustre', 0.8)
  t(c[0] - 0.012, c[1] + 0.012, floor + c[4] - 0.4, floor + c[4] - 0.375, c[2] - 0.012, c[3], 'walnut', 'lustre', 1.05) // prettier-ignore
  const l = part('gloss', 'label', {})
  grid(l, 1, 1, (u, v) => [-1.3 + 0.42 * u, 0.668 - 0.285 * v, -c[2] + 0.002 - recess])
  l.done()
}

// The bay is drawn a little wider than it is, and squeezed when it is placed.
for (const g of parts) for (const p of g.p) p.x /= piano.scale
bake(new URL('../../src/places/bridge/shops/pleyel.bin', import.meta.url), {
  finishes: ['gloss', 'lustre', 'goods', 'steel', 'cloth'],
  cell: 0.022,
  low: V(-2.6, 0.15, -3.3),
  dims: [208, 158, 156],
  below: (q, p) => q.y < floor && p.y >= floor - 0.001 && p.z < -recess,
})
