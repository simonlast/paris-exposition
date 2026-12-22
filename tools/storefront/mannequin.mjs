// Shop mannequins for the baked displays: a wax head with waved hair, legs in
// silk with strapped shoes, hands, the upper part of a coat, and fur in
// shells. First made for Fourrures MAX. See crafts/shop-goods.md.
//   const { head, legs, hand } = mannequins(kit)
// The atlas of the shop needs the regions face, wax, hose, shoe and the hair.
import { Matrix4 } from 'three'
import { V } from './cloth.mjs'
import { blend, capsule, egg, mesh } from './figure.mjs'
import { on } from './parts.mjs'
import { curve } from './shoes.mjs'

const tau = 2 * Math.PI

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
  // Head in metres from the bridge of the nose, facing +z.
  function head(
    at,
    {
      painted = true,
      hair = 'blond',
      bob = true,
      knot = false,
      sleek = false,
      flat = false,
      slick = false,
      slender = 1,
      ripple = 1,
      crop = -0.19,
      cell = 0.0048,
    } = {},
  ) {
    // A long narrow face, as the fashion was.
    const frame = at.clone().multiply(new Matrix4().makeScale(0.93, 1.035, 1))
    const E = (x, y, z, a, b, c) => egg(V(x, y, z), V(a, b, c))
    const C = (a, b, r, s) => capsule(V(...a), V(...b), r, s)
    const mirrored = (f) => (p) => f(V(Math.abs(p.x), p.y, p.z))
    const skull = blend(
      0.022,
      E(0, 0.026, -0.076, 0.07, 0.092, 0.092),
      E(0, -0.012, -0.05, 0.062, 0.082, 0.066),
      E(0, -0.066, -0.034, 0.041, 0.042, 0.05),
      E(0, -0.088, -0.012, 0.0165, 0.014, 0.016),
      mirrored(E(0.033, -0.026, -0.02, 0.02, 0.018, 0.018)),
      mirrored(C([0.012, 0.02, 0.006], [0.043, 0.015, -0.013], 0.0075, 0.0065)),
    )
    // Slick heads have a long straight nose with the mouth close under it.
    const long = slick ? 0.0065 : 0
    const nose = blend(
      0.007,
      C(
        [0, slick ? 0.03 : 0.013, slick ? 0.009 : 0.006],
        [0, -0.024 - long, slick ? 0.0275 : 0.024],
        0.0048,
        0.0058,
      ),
      E(0, -0.0272 - long, slick ? 0.026 : 0.0225, 0.0066, 0.0062, 0.0082),
      mirrored(E(0.0088, -0.0285 - long, 0.0095, 0.0052, 0.0052, 0.0062)),
    )
    const mouth = blend(
      0.0035,
      mirrored(C([0.002, -0.0482 - long, 0.0118], [0.0165, -0.0512 - long, 0.0035], 0.0036, 0.0018)),
      C([-0.007, -0.0562 - long, 0.0098], [0.007, -0.0562 - long, 0.0098], 0.0045),
    )
    const lids = mirrored(
      painted
        ? E(0.031, 0.0022, -0.0078, 0.0142, 0.0102, 0.0112)
        : E(0.031, 0, -0.0068, 0.0152, 0.0108, 0.0122),
    )
    // Without paint a deep socket reads as a hole, so the eyes stay half shut.
    const sockets = mirrored(
      painted
        ? E(0.031, 0.003, 0.016, 0.0185, 0.0125, 0.0165)
        : E(0.031, 0.007, 0.0195, 0.0185, 0.0085, 0.0165),
    )
    const neck = blend(
      0.03,
      C([0, -0.06, -0.066], [0, -0.17, -0.078], 0.043 * slender, 0.047 * slender),
      ...(crop < -0.15 ? [C([0, -0.17, -0.078], [0, -0.24, -0.07], 0.05, 0.09)] : []),
    )
    // An ear shows only when the hair is drawn back.
    const [ey, ez] = slick ? [-0.016, -0.026] : [0, 0]
    const shellOfEar = blend(
      0.004,
      mirrored(E(0.0685, ey - 0.004, ez - 0.0735, 0.0125, 0.0245, 0.0165)),
      mirrored(E(0.0665, ey - 0.0285, ez - 0.0665, 0.007, 0.0085, 0.0075)),
    )
    const conch = mirrored(E(0.0815, ey - 0.0035, ez - 0.0705, 0.0095, 0.0165, 0.0098))
    const ear = (p) => Math.max(shellOfEar(p), -conch(p))
    const flesh = (p) => {
      const a = blend(0.009, skull, nose)(p)
      const carved = -blend(0.001, sockets)(p)
      const k = 0.008,
        h = Math.max(k - Math.abs(a - carved), 0) / k
      const hollow = Math.max(a, carved) + (h * h * k) / 4
      return blend(
        0.012,
        blend(
          0.0035,
          blend(
            0.004,
            () => hollow,
            () => lids(p),
          ),
          () => mouth(p),
        ),
        () => neck(p),
        ...(knot || slick ? [ear] : []),
      )(p)
    }
    // Waved hair, close to the skull, with a roll at the nape.
    // Or combed flat and drawn back to a knot, or flat with curls at the nape.
    // Slick, it is pressed close with one long wave from the crown to the temple.
    const wave = slick
      ? (p) => {
          const d = p.y - 0.024 - 0.57 * (-p.z - 0.054)
          const back = Math.min(1, Math.max(0, (-0.022 - p.z) / 0.03))
          return back * 0.0055 * Math.exp(-((d / 0.009) ** 2)) - back * 0.002 * Math.exp(-(((d - 0.017) / 0.012) ** 2)) + 0.0004 * Math.sin((p.y - 0.57 * p.z) * 700) // prettier-ignore
        }
      : knot
        ? (p) => 0.0007 * ripple * Math.sin((p.y - 0.55 * p.z) * 420 + 40 * p.x)
        : (p) =>
            (sleek || flat ? 0.1 : 1) *
            0.0022 *
            Math.sin(p.y * 160 + 26 * Math.atan2(p.x, p.z + 0.07) * 0.16)
    const shell = blend(
      sleek ? 0.006 : 0.014,
      E(0, 0.028, -0.079, 0.0765, 0.098, 0.0965),
      mirrored(E(0.064, slick ? 0.01 : -0.02, -0.056, 0.0155, bob ? 0.044 : 0.03, 0.034)),
      ...(sleek && !slick
        ? [-0.05, -0.03, -0.01, 0.012, 0.034, 0.053].flatMap((x, i) => [
            E(x, -0.052 - 0.006 * (i % 2), -0.158 + 5 * x * x, 0.0125, 0.0135, 0.0125),
            E(x + 0.008, -0.073 + 0.007 * (i % 2), -0.15 + 5 * x * x, 0.0115, 0.0125, 0.0115),
          ])
        : flat || slick
          ? []
          : [C([-0.034, -0.066, -0.142], [0.034, -0.066, -0.142], 0.02)]),
      E(0, -0.03, -0.12, 0.066, 0.058, 0.05),
      ...(knot ? [E(0, -0.035, -0.187, 0.044, 0.04, 0.034)] : []),
    )
    // The hairline, as how far forward the hair reaches at each height. Drawn
    // back, it leaves the lobe of the ear free. A bob falls over the cheek in a
    // wave that ends in a point.
    const edge = slick
      ? curve([[-0.12, -0.13], [-0.05, -0.124], [-0.022, -0.121], [-0.012, -0.108], [-0.005, -0.086], [0.004, -0.064], [0.018, -0.046], [0.036, -0.024], [0.054, 0], [0.07, 0.026], [0.084, 0.055]]) // prettier-ignore
      : knot
      ? curve([[-0.12, -0.112], [-0.05, -0.1], [-0.018, -0.092], [0.004, -0.084], [0.017, -0.06], [0.045, -0.037], [0.062, -0.018], [0.073, 0.004], [0.084, 0.05]]) // prettier-ignore
      : curve([[-0.12, -0.11], [-0.075, -0.082], [-0.052, -0.052], [-0.034, -0.028], [-0.014, -0.03], [0.008, -0.037], [0.024, -0.03], [0.036, -0.012], [0.045, 0.006], [0.056, 0.05]]) // prettier-ignore
    const covered = (p) => {
      let line = 0.8 * (p.z - edge(p.y) + (knot ? 0.1 : 0.2) * Math.abs(p.x))
      // Shingled hair ends in a clean line above the nape.
      if (flat) line = Math.max(line, 0.8 * (-0.024 - 0.25 * Math.max(0, p.z + 0.07) - p.y))
      return Math.max(shell(p) + 0.008 * Math.exp(line / 0.011), line)
    }
    solid(flesh, V(-0.1, -0.235, -0.18), V(0.1, 0.13, 0.034), painted ? 'face' : 'wax', {
      frame,
      cell,
      tint: 1.06,
      hidden: (p) => p.y < crop || (hair && covered(p) < -0.008),
      // 240 by 330 pixels at 0.75 mm. The sides and back run off the paint.
      uv: painted
        ? (p) => {
            const away = Math.max(0, -0.03 - p.z) * 0.9
            return [
              Math.max(0.01, Math.min(0.99, 0.5 + (p.x + Math.sign(p.x) * away) / 0.18)),
              Math.max(0.01, Math.min(0.99, 0.5 - p.y / 0.2475)),
            ]
          }
        : undefined,
    })
    if (!hair) return
    solid((p) => covered(p) + wave(p), V(-0.1, -0.1, knot ? -0.235 : -0.2), V(0.1, 0.15, 0.03), hair, {
      frame,
      cell: cell * 1.15,
      finish: slick ? 'gloss' : 'wax',
      uv: slick
        ? (p) => [(p.y + 0.57 * p.z) * 7 + 0.5, p.z * 0.8]
        : (p) => [(Math.atan2(p.x, -(p.z + 0.07)) / tau) * 3 + 0.5, p.y * (sleek || flat ? 0.7 : 5.2)],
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
    solid(
      (p) => Math.max(creased(p), -throat(p), p.y - collar + 0.3 * Math.max(0, p.z)),
      V(-0.34, 0.99, -0.2),
      V(0.34, 1.68, 0.27),
      'black',
      {
        frame: f,
        cell: 0.0125 * cell,
        finish: 'cloth',
        tint: 1.25,
        fill: 0.12,
        uv: (p) => [p.x * 2.4 + p.z, p.y * 2],
      },
    )
  }
  return { solid, head, legs, hand, lay, normals, shells, outward: OUT, yoke }
}
