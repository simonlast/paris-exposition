// Shop mannequins for the baked displays: a wax head with waved hair, legs in
// silk with strapped shoes, hands, the upper part of a coat, and fur in
// shells. First made for Fourrures MAX. See docs/crafts/shop-goods.md.
//   const { head, legs, hand } = mannequins(kit)
// The atlas of the shop needs the regions face, wax, hose, shoe and the hair.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { gunzipSync } from 'node:zlib'
import { Matrix4 } from 'three'
import { V } from './cloth.mjs'
import { blend, capsule, egg, mesh } from './figure.mjs'
import { on } from './parts.mjs'
import { curve } from './shoes.mjs'

const { PNG } = createRequire(import.meta.url)('pngjs')
const tau = 2 * Math.PI
// The direction in which a distance grows fastest.
const slope = (d, p) => {
  const e = 0.0015
  const at = (x, y, z) => d(V(p.x + x, p.y + y, p.z + z))
  return V(
    at(e, 0, 0) - at(-e, 0, 0),
    at(0, e, 0) - at(0, -e, 0),
    at(0, 0, e) - at(0, 0, -e),
  ).normalize()
}

// heads/*.bin: counts, then skin and hair, each as points in 1/100 mm, normals and faces,
// and for the hair its comb.
const heads = {}
export function carved(name) {
  if (heads[name]) return heads[name]
  const raw = gunzipSync(readFileSync(new URL(`./heads/${name}.bin`, import.meta.url)))
  const { buffer } = new Uint8Array(raw)
  const [sv, sf, hv, hf] = new Uint32Array(buffer, 0, 4)
  let at = 16
  const read = (kind, count) => {
    const a = new kind(buffer, at, count)
    at += a.byteLength
    return a
  }
  const three = (a, k) => Array.from({ length: a.length / 3 }, (_, i) => V(a[3 * i], a[3 * i + 1], a[3 * i + 2]).multiplyScalar(k)) // prettier-ignore
  const piece = (points, faces) => ({
    p: three(read(Int16Array, 3 * points), 1e-5),
    n: three(read(Int16Array, 3 * points), 1 / 32000),
    index: read(Uint16Array, 3 * faces),
  })
  const skin = piece(sv, sf),
    hair = piece(hv, hf)
  // How each point of the hair is combed: how far from the parting, and by which strand.
  const comb = read(Int16Array, 2 * hv)
  hair.uv = hair.p.map((_, i) => [0.32 + comb[2 * i + 1] / 31000, comb[2 * i] / 20000])
  return (heads[name] = { skin, hair })
}

// Light on the crests of waved hair and shade between them, by how far the
// neighbours of a point stand above it.
function hollows(piece) {
  if (piece.depth) return piece.depth
  const { p, n, index } = piece
  let near = p.map(() => new Set())
  for (let i = 0; i < index.length; i += 3)
    for (let k = 0; k < 3; k++) {
      near[index[i + k]].add(index[i + ((k + 1) % 3)])
      near[index[i + k]].add(index[i + ((k + 2) % 3)])
    }
  near = near.map((s) => [...s])
  // Twice averaged, so that no single point speckles.
  let bend = p.map((q, i) => {
    let rise = 0,
      far = 1e-9
    for (const k of near[i]) {
      const d = p[k].clone().sub(q)
      rise += d.dot(n[i])
      far += d.lengthSq()
    }
    return rise / far
  })
  for (let r = 0; r < 4; r++)
    bend = bend.map((b, i) => near[i].reduce((a, k) => a + bend[k], b) / (near[i].length + 1))
  // The skull itself bends by about -6 per metre.
  return (piece.depth = bend.map((b) => Math.min(1.3, Math.max(0.42, 1 - 0.01 * (b + 6)))))
}

// Where a point of the head lies on its paint, 240 by 330 pixels at 0.75 mm.
// The sides and back run off it.
const onPaint = (p) => {
  const away = Math.max(0, -0.03 - p.z) * 0.9
  const u = Math.max(0.01, Math.min(0.99, 0.5 + (p.x + Math.sign(p.x) * away) / 0.18)),
    v = Math.max(0.01, Math.min(0.99, 0.5 - p.y / 0.2475))
  // Both sides meet at the nape on plain skin, below the chin of the paint.
  const back = Math.max(0, Math.min(1, (-0.055 - p.z) / 0.03))
  return [u + (0.5 - u) * back, v + (0.96 - v) * back]
}
// The paint itself, for displays that are coloured point by point.
let paint
export function facePaint(p) {
  paint ??= PNG.sync.read(readFileSync(new URL('./heads/face.png', import.meta.url)))
  const [u, v] = onPaint(p),
    x = u * paint.width - 0.5,
    y = v * paint.height - 0.5,
    [i, j] = [Math.floor(x), Math.floor(y)]
  return [0, 1, 2].map((k) => {
    const at = (a, b) => paint.data[4 * ((j + b) * paint.width + i + a) + k]
    const row = (b) => at(0, b) + (at(1, b) - at(0, b)) * (x - i)
    return row(0) + (row(1) - row(0)) * (y - j)
  })
}

// The body under the clothes, 1.68 m tall to the crown, slim as the figures of
// 1925: distance to the skin in metres, negative inside, for a point in the
// frame of the figure (floor between the feet, facing +z). It is closed, with no
// head. Arms are given as [elbow, wrist], left of the picture first, feet as in
// legs(). grow makes room for underclothes.
export function body({
  arms = [
    [V(-0.215, 1.13, -0.015), V(-0.205, 0.89, 0.05)],
    [V(0.215, 1.13, -0.015), V(0.205, 0.89, 0.05)],
  ],
  feet = [
    [-0.065, 0, -0.1],
    [0.065, 0.03, 0.1],
  ],
  heel = 0.055,
  neck = V(0, 1.5, -0.012),
  grow = 0,
} = {}) {
  const both = (f) => [-1, 1].map(f)
  const trunk = blend(
    0.05,
    egg(V(0, 0.905, -0.012), V(0.162, 0.115, 0.103)),
    egg(V(0, 1.06, 0.002), V(0.118, 0.13, 0.084)),
    egg(V(0, 1.235, -0.008), V(0.138, 0.15, 0.092)),
    ...both((i) => egg(V(i * 0.062, 0.885, -0.058), V(0.078, 0.082, 0.072))),
    capsule(V(-0.12, 1.372, -0.022), V(0.12, 1.372, -0.022), 0.042),
    capsule(V(0, 1.38, -0.02), neck, 0.06, 0.044),
  )
  const chest = blend(
    0.028,
    trunk,
    ...both((i) => egg(V(i * 0.066, 1.238, 0.062), V(0.05, 0.054, 0.034))),
  )
  const limbs = [
    ...arms.map(([elbow, wrist], i) =>
      blend(
        0.006,
        egg(V(i ? 0.158 : -0.158, 1.358, -0.02), V(0.047, 0.05, 0.047)),
        capsule(V(i ? 0.164 : -0.164, 1.35, -0.02), elbow, 0.041, 0.034),
        capsule(elbow, elbow.clone().lerp(wrist, 0.3), 0.034, 0.035),
        capsule(elbow.clone().lerp(wrist, 0.3), wrist, 0.035, 0.0225),
      ),
    ),
    ...feet.map(([x, z, turn], i) => {
      const s = i ? 1 : -1,
        to = (l) => V(x + l * Math.sin(turn), 0, z + l * Math.cos(turn))
      const ankle = to(-0.02).setY(heel + 0.045),
        ball = to(0.085).setY(0.03),
        knee = V((x + s * 0.068) / 2, 0.475, z * 0.5 + 0.012),
        calf = ankle
          .clone()
          .lerp(knee, 0.62)
          .add(V(s * 0.004, 0, -0.018))
      return blend(
        0.006,
        capsule(V(s * 0.082, 0.84, -0.01), knee, 0.083, 0.047),
        capsule(knee, calf, 0.047, 0.047),
        capsule(calf, ankle, 0.048, 0.029),
        capsule(ankle, ball, 0.029, 0.026),
      )
    }),
  ]
  // Legs and arms stay apart from each other, and each flows into the trunk.
  return (p) => {
    const t = chest(p)
    let d = t
    for (const limb of limbs) d = Math.min(d, blend(0.045, () => t, limb)(p))
    return d - grow
  }
}

// Hairs stay above the floor and behind the front glass.
export function mannequins({ part, grid, tube }, { floor = 0, front = Infinity } = {}) {
  // Smooth solids, meshed and printed. The face takes its paint from the front.
  function solid(
    d,
    low,
    high,
    region,
    { frame, cell = 0.006, finish = 'wax', tint = 1, uv, fill = 0, hidden = () => false } = {},
  ) {
    const g = mesh(d, low, high, cell),
      o = part(finish, region, { frame, tint, fill })
    // Skin that lies under hair or cloth is never seen, so it is left out.
    const kept = new Map()
    const at = (i) => {
      const p = g.p[i]
      if (!kept.has(i)) kept.set(i, o.v(p.x, p.y, p.z, ...(uv ? uv(p) : [p.x * 5 + p.z * 4, p.y * 4])))
      return kept.get(i)
    }
    const under = g.p.map(hidden)
    for (let i = 0; i < g.index.length; i += 3) {
      const t = [0, 1, 2].map((k) => g.index[i + k])
      if (!t.every((k) => under[k])) o.f(...t.map(at))
    }
    return o.done()
  }
  // A carved head in metres from the bridge of the nose, facing +z, with one of
  // four faces after Siegel's figures of about 1925 (heads/README.md).
  // hat presses the hair flat under a close hat.
  // build makes a face rounder or longer, as each firm had its own girls.
  // sheen is the finish of the hair, 'goods' where the glossy things of a shop are full.
  // small thins out a head that is seen from afar, or only its skin with 'skin'.
  // Its hair is waved and short, drawn to a knot, or slick as on Siegel's figure.
  // other gives the second face for that hair: narrow with waves, long with a knot.
  function head(
    at,
    {
      painted = true,
      hair = 'blond',
      knot = false,
      slick = false,
      crop = -0.19,
      small = false,
      hat = false,
      other = false,
      sheen = 'gloss',
      build = [0.95, 1.02, 1],
      onto,
    } = {},
  ) {
    const stretch = V(...build)
    const frame = at.clone().multiply(new Matrix4().makeScale(stretch.x, stretch.y, stretch.z))
    const style = slick ? 'slick' : (knot ? 'knot' : 'waved') + (other ? (knot ? '-suzy' : '-madrid') : '')
    const { skin } = carved(style + (small ? '-small' : '')),
      { hair: locks } = carved(style + (small === true ? '-small' : ''))
    const gap = (q) => onto(q.clone().multiply(stretch))
    // From the throat down the skin settles onto the neck of the bust, a distance
    // in the head's own frame, so that both are one surface.
    const settled = ({ p, n, index }) => {
      const low = p.map((q) => {
          const t = Math.min(1, Math.max(0, (-0.118 - q.y) / 0.034))
          return t * t * (3 - 2 * t)
        }),
        out = p.map((q) => slope(gap, q))
      return {
        index,
        p: p.map((q, i) => {
          if (!low[i]) return q
          const r = q.clone()
          for (let k = 0; k < 4; k++) r.addScaledVector(slope(gap, r), -gap(r))
          // Its lower edge dips under the skin of the bust, or it draws a line.
          r.addScaledVector(slope(gap, r), -0.0016 * Math.min(1, Math.max(0, (-0.166 - q.y) / 0.014)))
          return r.lerp(q, 1 - low[i])
        }),
        n: n.map((v, i) => v.clone().lerp(out[i], low[i]).normalize()),
      }
    }
    const lay = ({ p, n, index }, o, uv, hidden = () => false, shade = () => 1) => {
      const kept = new Map()
      const v = (i) => {
        // The neck ends in a clean cut.
        if (!kept.has(i))
          kept.set(i, o.v(p[i].x, Math.max(p[i].y, crop), p[i].z, ...uv(p[i], i), shade(i), n[i]))
        return kept.get(i)
      }
      for (let i = 0; i < index.length; i += 3) {
        const t = [index[i], index[i + 1], index[i + 2]]
        if (!t.every((k) => hidden(p[k]))) o.f(...t.map(v))
      }
      o.done()
    }
    lay(
      onto ? settled(skin) : skin,
      part('wax', painted ? 'face' : 'wax', { frame, tint: 1.06 }),
      painted ? onPaint : (p) => [p.x * 5 + p.z * 4, p.y * 4],
      (p) => p.y < crop,
    )
    if (!hair) return
    // A close hat presses the hair to the skull.
    const pressed = ({ p, n, index }) => ({
      n,
      index,
      p: p.map((q) => {
        const t = Math.min(1, Math.max(0, (q.y + 0.03) / 0.05))
        return V(q.x * (1 - 0.16 * t), q.y - 0.004 * t, -0.075 + (q.z + 0.075) * (1 - 0.2 * t))
      }),
    })
    const depth = hollows(locks)
    lay(
      hat ? pressed(locks) : locks,
      part(sheen, hair, { frame }),
      (p, i) => locks.uv[i],
      () => false,
      (i) => depth[i],
    )
  }
  // A head on its bare neck and bust. chest is a list of distances in the frame
  // of the figure, base the pit of the neck and thick its radius there. A whole
  // body() can stand in for it, with hidden for what its clothes cover.
  function bust(
    look,
    frame,
    chest,
    { base = V(0, 1.36, -0.01), thick = 0.052, low, high, cell = 0.0105, hidden = () => false, ...o } = {},
  ) {
    const into = frame.clone().invert().multiply(look),
      back = into.clone().invert(),
      size = look.getMaxScaleOnAxis() / frame.getMaxScaleOnAxis()
    const at = (y, z) => V(0, y, z).applyMatrix4(into)
    const throat = at(-0.136, -0.078)
    const d = blend(
      0.035,
      ...chest,
      // The neck first follows the head, then bends to the chest.
      blend(
        0.012,
        capsule(at(-0.1, -0.082), throat, 0.0385, 0.0375),
        capsule(base, throat, thick, 0.0385),
      ),
    )
    head(look, { ...o, onto: (q) => d(q.clone().applyMatrix4(into)) / size })
    solid(d, low, high, 'wax', {
      frame,
      cell,
      tint: 1.06,
      // Only the neck gives way to that of the head, and no shoulder that rises beside it.
      hidden: (q) => {
        const h = q.clone().applyMatrix4(back)
        return hidden(q) || (h.y > -0.16 && Math.hypot(h.x, h.z + 0.08) < 0.06)
      },
    })
  }
  // Legs in silk and strapped shoes. Feet are given as [x, z, turn].
  function legs(
    frame,
    feet,
    {
      knee = 0.5,
      top: crop = 0.44,
      heel = 0.055,
      region = 'hose',
      shoe = 'shoe',
      cell = 0.0095,
      slim = 1,
      shod,
    } = {},
  ) {
    for (const [i, [fx, fz, yaw]] of feet.entries()) {
      const f = on(frame, fx, 0, fz, 0, yaw)
      const leg = blend(
        slim < 1 ? 0.02 : 0.034,
        capsule(V(0, 0.09, -0.012), V(0, 0.2, -0.016), 0.0255 * slim, 0.0315 * slim),
        capsule(V(0, 0.2, -0.016), V(0, 0.33, -0.014), 0.0315 * slim, 0.0465 * slim),
        capsule(V(0, 0.33, -0.014), V(0, 0.46, 0.002), 0.046 * slim, 0.044 * slim),
        capsule(V(0, 0.46, 0.002), V(0, knee + 0.3, 0.004), 0.0465 * slim, 0.066 * slim),
        egg(V(0, 0.335, -0.034 * slim), V(0.04 * slim, 0.1, 0.031 * slim)),
        egg(V(0, 0.475, 0.018), V(0.03, 0.05, 0.022)),
        capsule(V(0, 0.082, -0.004), V(0, 0.036, 0.084), 0.03, 0.026),
        egg(V(0.0, 0.09, -0.012), V(0.034 * slim, 0.018, 0.026)),
      )
      solid(leg, V(-0.09, 0.03, -0.11), V(0.09, crop, 0.13), region, {
        frame: f,
        cell,
        uv: (p) => [0.5 + p.x * 4, p.y * 2],
      })
      // A shoemaker's own shoe, set under the ankle, in place of the plain one.
      if (shod) {
        shod(f, i)
        continue
      }
      const last = blend(
        0.014,
        capsule(V(0, heel - 0.004, -0.028), V(0, 0.02, 0.062), 0.0255, 0.0285),
        capsule(V(0, 0.02, 0.062), V(i ? -0.004 : 0.004, 0.0135, 0.128), 0.0285, 0.0135),
      )
      const foot = blend(0.012, leg, () => 1)
      solid(
        (p) => {
          const outer = last(p)
          const mouth =
            p.y - (heel + 0.018 - 0.36 * Math.max(0, p.z + 0.01) + 1.1 * Math.max(0, p.z - 0.055))
          return Math.max(Math.min(outer, foot(p) - 0.0025), mouth, 0.002 - p.y)
        },
        V(-0.045, -0.004, -0.075),
        V(0.045, 0.1, 0.155),
        shoe,
        { frame: f, cell: cell * 0.75, finish: 'gloss' },
      )
      tube(
        [V(0, heel, -0.04), V(0, 0.024, -0.043), V(0, 0.001, -0.041)],
        (t) => 0.017 - 0.0085 * Math.min(1, t * 1.5),
        shoe,
        { frame: f, finish: 'gloss', sides: 9 },
      )
      // Strap over the instep.
      tube(
        Array.from({ length: 11 }, (_, k) => {
          const a = Math.PI * (k / 10)
          return V(0.033 * Math.cos(a), 0.063 + 0.036 * Math.sin(a), 0.018 + 0.012 * Math.sin(a))
        }),
        0.0042,
        shoe,
        { frame: f, finish: 'gloss', sides: 5 },
      )
    }
  }
  function hand(
    frame,
    wrist,
    tip,
    { spread = 1, region = 'wax', cell = 0.005, stub = 0.12, root = 0.027 } = {},
  ) {
    const dir = tip.clone().sub(wrist).normalize(),
      side = V(0, 1, 0).cross(dir).normalize(),
      lift = dir.clone().cross(side)
    const f = (d, l, u) =>
      wrist.clone().addScaledVector(dir, d).addScaledVector(side, l).addScaledVector(lift, u)
    // The palm is one soft mass. Fingers keep the gaps between them.
    const palm = blend(
      0.012,
      capsule(f(-stub, 0, 0), f(0, 0, 0), root, 0.0205),
      capsule(f(0, 0.009, 0), f(0.052, 0.011, 0), 0.0155, 0.0145),
      capsule(f(0, -0.009, 0), f(0.052, -0.011, 0), 0.015, 0.014),
    )
    const d = blend(
      0.0035,
      palm,
      ...[-1.5, -0.5, 0.5, 1.5].flatMap((q) => {
        const l = 0.082 - 0.01 * Math.abs(q)
        return [
          capsule(
            f(0.058, q * 0.0135, 0),
            f(0.058 + l * 0.52, q * 0.0155 * spread, 0.004),
            0.0082,
            0.0073,
          ),
          capsule(
            f(0.058 + l * 0.52, q * 0.0155 * spread, 0.004),
            f(0.058 + l, q * 0.0165 * spread, -0.01),
            0.0072,
            0.0048,
          ),
        ]
      }),
      capsule(f(0.012, 0.022, 0), f(0.062, 0.05, -0.008), 0.011, 0.0074),
    )
    const c = f(0.02, 0, 0)
    solid(d, c.clone().addScalar(-0.17), c.clone().addScalar(0.17), region, {
      frame,
      cell,
      tint: 1.05,
    })
  }

  const lay = (p, nx, ny, closed = false) => ({
    p,
    nx,
    ny,
    closed,
    w: closed ? nx : nx + 1,
    id: (i, j) => j * (closed ? nx : nx + 1) + (closed ? i % nx : i),
  })
  function normals({ p, nx, ny, id }) {
    const n = p.map(() => V(0, 0, 0)),
      a = V(0, 0, 0),
      b = V(0, 0, 0)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const q = [id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)]
        a.subVectors(p[q[2]], p[q[0]])
        b.subVectors(p[q[3]], p[q[1]])
        const c = a.clone().cross(b)
        for (const k of q) n[k].add(c)
      }
    return n.map((v) => v.normalize())
  }
  // Hair stands off a hide in shells: the same strands, thinner at each step.
  function shells(
    sim,
    kind,
    {
      n = 6,
      from = 0,
      pile = 0.02,
      su,
      sv,
      droop = 0.4,
      tint = 1,
      root = 0.45,
      fill = 0.5,
      comb = V(0, -1, 0),
      out = 1,
      skip = 1,
    },
  ) {
    const { p, nx, ny, id, closed } = sim,
      normal = normals(sim)
    for (let k = from; k < n; k++) {
      const h = k / (n - 1)
      const o = part('fur', kind + k, { tint: tint * (root + (1.12 - root) * h), fill })
      grid(
        o,
        nx / skip,
        ny / skip,
        (u, v) => {
          const round = Math.round((out < 0 ? 1 - u : u) * nx),
            i = id(closed && round === nx ? 0 : round, Math.round(v * ny))
          const q = p[i]
            .clone()
            .addScaledVector(normal[i], out * pile * h)
            .addScaledVector(comb, pile * droop * h * h)
          return [q.x, Math.max(q.y, floor), Math.min(q.z, front)]
        },
        (u, v) => [u * su + 0.37, v * sv],
      )
      o.done()
    }
  }

  // +1 or -1, so that shells always grow away from the middle of a tube.
  function OUT(p, nx, ny) {
    const sim = lay(p, nx, ny, true),
      n = normals(sim),
      j = Math.floor(ny / 2)
    const c = V(0, 0, 0)
    for (let i = 0; i < nx; i++) c.add(p[sim.id(i, j)])
    c.multiplyScalar(1 / nx)
    let s = 0
    for (let i = 0; i < nx; i++) s += n[sim.id(i, j)].dot(p[sim.id(i, j)].clone().sub(c))
    return s > 0 ? 1 : -1
  }

  // The upper part of a dark coat, in the frame of its figure.
  function yoke(f, arms, collar, cell = 1) {
    // Shoulders, sleeves and the collar that climbs to the nape are one soft
    // mass in the plate, with no seam to be seen.
    const upper = blend(
      0.05,
      egg(V(0, 1.33, -0.005), V(0.19, 0.17, 0.128)),
      egg(V(0, 1.08, -0.004), V(0.165, 0.2, 0.128)),
      capsule(V(0, 1.43, -0.014), V(0, 1.575, -0.004), 0.108, 0.082),
      ...arms.flatMap(([elbow, wrist], i) => [
        capsule(V(i ? 0.145 : -0.145, 1.395, -0.01), elbow, 0.068, 0.058),
        capsule(elbow, wrist, 0.06, 0.066),
      ]),
    )
    const creased = (p) =>
      upper(p) +
      0.0035 * Math.sin(p.y * 58 + 9 * Math.abs(p.x) + 14 * p.z) * Math.min(1, Math.abs(p.x) * 5) +
      0.002 * Math.sin(p.x * 90 + p.y * 13)
    // Open at the neck and hollow at the cuffs.
    const throat = capsule(V(0, 1.5, 0.012), V(0, 1.7, 0.02), 0.058, 0.09)
    // The edge is rolled over, not cut, and finer than the rest or it tears.
    const both = (a, b, k = 0.016) => Math.max(a, b) + Math.max(k - Math.abs(a - b), 0) ** 2 / k / 4
    const coat = (p) => both(both(creased(p), -throat(p)), p.y - collar + 0.3 * Math.max(0, p.z))
    const seam = 1.455
    // The coarse part runs on under the fine one, so that no crack shows.
    for (const [low, high, fine, cut] of [
      [0.99, seam + 0.035, 0.0125 * cell, (p) => coat(p) + 0.004 * Math.min(1, Math.max(0, (p.y - seam + 0.012) / 0.014))], // prettier-ignore
      [seam, 1.68, 0.0086, coat],
    ])
      solid(cut, V(-0.34, low, -0.2), V(0.34, high, 0.27), 'black', {
        frame: f,
        cell: fine,
        finish: 'cloth',
        tint: 1.25,
        fill: 0.12,
        uv: (p) => [p.x * 2.4 + p.z, p.y * 2],
      })
  }
  return { solid, head, bust, legs, hand, lay, normals, shells, outward: OUT, yoke }
}
