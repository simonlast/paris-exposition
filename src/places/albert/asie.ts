import { CatmullRomCurve3, Matrix4, Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { beamCarving, beamPanel, margin, postCarving, postPanels } from './asiePorch.ts'
import { painting, paper } from '../../kit/paintings.ts'
import {
  asie,
  bays,
  beastHalf,
  beasts,
  heights,
  pilasters,
  post,
  posts,
  steps,
  terrace,
  vases,
  windows,
  wingPanel,
} from './asiePlan.ts'

// Indochina (A150 on plate XI). The court front follows A45445S to A45447S,
// A45449, A46141S, A48003S and A48004S, measured on plates laid flat with the
// solved cameras. The other three sides are in no photograph we have: they keep
// the plan's outline, the cornice and the eave, and stay plain.
// Measured beside its own plinth and gravel, in three plates.
const cream = 0xcbbea4
const grey = 0x85847c // cement plinth and steps
const ash = 0x89877b // carved stone of the porch
const both = [-1, 1]
type P2 = readonly [number, number]
const rect = (x0: number, x1: number, y0: number, y1: number) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
]

// A moulding along a wall that starts at 0. Each point is [out, height]. At an
// outer corner (1) it runs on to the mitre, at an inner corner (-1) it stops short.
type Ends = readonly [number, number]
function run(f: Form, long: number, [a, b]: Ends, profile: readonly P2[]) {
  for (let i = 1; i < profile.length; i++) {
    const [o, y] = profile[i - 1],
      [O, Y] = profile[i]
    f.quad([-a * o, y, o], [long + b * o, y, o], [long + b * O, Y, O], [-a * O, Y, O])
  }
}
const slope = (from: P2, to: P2, n: number, bend: number): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * (t + bend * t * (1 - t))]
  })

// Key pattern of the frieze, traced from fourteen repeats laid over each other.
// The grooves are cut through a thin slab.
function key(f: Form, x0: number, x1: number, y: number, z: number) {
  const n = Math.max(1, Math.round((x1 - x0) / 0.4)),
    p = (x1 - x0) / n,
    tall = 0.3475,
    g = 0.019 // half a groove
  // Each T stands on one edge and reaches almost to the other, its arms bent back.
  // At the ends of the band the arms run into the frame (A48003S, A48004S).
  const holes: number[][][] = [
    rect(x0, x1, y + tall - 0.012, y + tall + 0.006),
    rect(x0, x0 + 0.018, y + 0.012, y + tall - 0.016),
    rect(x1 - 0.018, x1, y + 0.012, y + tall - 0.016),
  ]
  const [left, right] = [x0 + 0.022, x1 - 0.022]
  const tee = (c: number, up: boolean) => {
    if (c < left + 0.03 || c > right - 0.03) return
    const l = Math.max(left, c - 0.143),
      r = Math.min(right, c + 0.143)
    const line: number[][] = [
      [c - g, 0.012],
      [c - g, 0.258],
      [l > left ? l + 2 * g : l, 0.258],
    ]
    if (l > left) line.push([l + 2 * g, 0.212], [l, 0.212])
    line.push([l, 0.276], [r, 0.276])
    if (r < right) line.push([r, 0.212], [r - 2 * g, 0.212])
    line.push([r < right ? r - 2 * g : r, 0.258], [c + g, 0.258], [c + g, 0.012])
    holes.push(line.map(([u, v]) => [u, y + (up ? v : tall - 0.006 - v)]))
  }
  for (let i = 0; i < n; i++) {
    tee(x0 + p * (i + 0.36), false)
    tee(x0 + p * (i + 0.86), true)
  }
  f.use('plaster', cream, 0.2)
  f.quad([x0, y, z], [x1, y, z], [x1, y + tall, z], [x0, y + tall, z])
  f.use('plaster', cream)
  f.slab(rect(x0, x1, y, y + tall + 0.01), z, 0.03, holes)
}

// Window of three lights, dark red, with rounded heads.
function lights(f: Form, x: number, y: number, w: number, h: number, z: number, n = 3, wood = 0x3c2219) {
  // Under the eaves a pane mirrors their dark underside and no sky, so nothing pale stands before
  // the room: only its dark and the drawn curtains show (A46141S, A48004S).
  if (y < 7) {
    f.use('pane', 0x767d79)
    f.quad(
      [x - w / 2, y, z - 0.02],
      [x + w / 2, y, z - 0.02],
      [x + w / 2, y + h, z - 0.02],
      [x - w / 2, y + h, z - 0.02],
    )
  }
  f.use('cloth', 0x191613)
  f.box(x, y - 0.05, z - 0.15, w + 0.4, h + 0.1, 0.04)
  if (n === 3) {
    // Each light has its curtain drawn back from the left, so that its own dark edge shows.
    f.use('plaster', 0x5e6257)
    for (const [a, b] of [
      [0.16, 0.33],
      [0.38, 0.65],
      [0.7, 0.98],
    ])
      for (let i = 0; i < 10; i++) {
        const at = (k: number) => x - w / 2 + w * (a + ((b - a) * k) / 10)
        const deep = (k: number) => z - 0.075 - (k % 2 ? 0.012 : 0)
        f.quad(
          [at(i), y, deep(i)],
          [at(i + 1), y, deep(i + 1)],
          [at(i + 1), y + h, deep(i + 1)],
          [at(i), y + h, deep(i)],
        )
      }
  }
  const holes = Array.from({ length: n }, (_, i) => {
    const a = x - w / 2 + (w * i) / n + 0.05,
      b = a + w / n - 0.1,
      t = y + h - 0.07
    return [
      [a, y + 0.06],
      [b, y + 0.06],
      [b, t - 0.09],
      [b - 0.03, t - 0.03],
      [b - 0.09, t],
      [a + 0.09, t],
      [a + 0.03, t - 0.03],
      [a, t - 0.09],
    ]
  })
  f.use('wood', wood, 0.9)
  f.slab(rect(x - w / 2, x + w / 2, y, y + h), z, 0.045, holes)
  for (let i = 1; i < n; i++) {
    f.use('wood', wood, f.vary(0.1))
    f.box(x - w / 2 + (w * i) / n, y, z + 0.05, 0.05, h, 0.03, 0.008)
  }
}

// Green glazed tiles on an eave that lifts at outer corners. The wall runs from
// 0 to `long`; the eave stands `out` before it.
type Roof = { out: number; low: number; high: number; pitch: number; lift: number }
const main: Roof = { out: 1.24, low: heights.eave, high: heights.roof, pitch: 0.212, lift: 0.34 }
const canopy: Roof = { out: 1.05, low: 6.27, high: 6.93, pitch: 0.232, lift: 0.2 }
// Worn celadon, more grey than green in the sun (A45446S). It mirrors a bright sky in
// A48004S. Against the sunlit wall it throws back .18 of the light in A46141S and .27 in A45449.
// The gloss adds to the paint: a fifth paler than this, the walk showed .4.
// Tile by tile it leans a little to blue-black, green or ochre there, and the worn end tiles vary most.
const glaze = [0x2f362e, 0x373e2d, 0x28322e, 0x3f3f2e, 0x2e3834, 0x363a2b]
const lips = [0x4c4b38, 0x414735, 0x55513c, 0x3a4039]
const any = (f: Form, from: readonly number[]) => from[Math.floor(f.random() * from.length)]
function eaves(f: Form, long: number, [a, b]: Ends, r: Roof, hip = true) {
  const { out, low, high, pitch } = r
  const ends: P2 = [-a * out, long + b * out]
  const lift = (u: number, d: number) => {
    const at = (e: number, s: number) => (e > 0 ? Math.max(0, 1 - s / (out + 1.05)) ** 2.3 : 0)
    return r.lift * (d / out) * (at(a, u - ends[0]) + at(b, ends[1] - u))
  }
  // d is the way out from the wall. The slope hangs a little.
  const top = (u: number, d: number) =>
    high - (high - low) * ((d / out) * 1.18 - 0.18 * (d / out) ** 2) + lift(u, d)
  // How near the wall a row starts, and how far out it can run.
  const near = (u: number) => Math.max(0, a > 0 ? -u : 0, b > 0 ? u - long : 0)
  const far = (u: number) => Math.min(out, a < 0 ? u : out, b < 0 ? long - u : out)
  const n = Math.max(1, Math.round((ends[1] - ends[0]) / pitch)),
    p = (ends[1] - ends[0]) / n
  const tone = () => f.use('tile', any(f, glaze), f.vary(0.2))
  for (let i = 0; i < n; i++) {
    const u = ends[0] + (i + 0.5) * p,
      d0 = near(u),
      d1 = far(u)
    if (d1 - d0 < 0.03) continue
    const m = Math.max(1, Math.ceil((d1 - d0) / 0.24)),
      w = p * 0.4
    for (let j = 0; j < m; j++) {
      const s = d1 - ((d1 - d0) * j) / m,
        t = d1 - ((d1 - d0) * (j + 1)) / m - 0.02
      tone()
      const point = (d: number, k: number, rr: number, up: number): XYZ => {
        const c = (k / 6) * Math.PI
        return [u + rr * Math.cos(c), top(u, Math.max(0, d)) + up + rr * Math.sin(c), d]
      }
      for (let k = 0; k < 6; k++)
        f.quad(
          point(s, k + 1, w, 0.02),
          point(s, k, w, 0.02),
          point(t, k, w * 0.88, 0.012),
          point(t, k + 1, w * 0.88, 0.012),
        )
      if (j === 0) {
        // The end tile hangs down as a shield, one beside the other without a gap.
        // Its lip is worn to the pale body of the tile.
        f.use('tile', any(f, lips), f.vary(0.3))
        const y = top(u, s) + 0.02
        const h = p * 0.485
        const rim = [
          [-h, 0.035],
          [-h, -0.012],
          [-0.86 * h, -0.05],
          [-0.58 * h, -0.095],
          [-0.24 * h, -0.128],
          [0, -0.138],
          [0.24 * h, -0.128],
          [0.58 * h, -0.095],
          [0.86 * h, -0.05],
          [h, -0.012],
          [h, 0.035],
          [0.7 * h, 0.072],
          [0.3 * h, 0.092],
          [-0.3 * h, 0.092],
          [-0.7 * h, 0.072],
        ]
        for (let k = 0; k < rim.length; k++) {
          const [a, b] = [rim[k], rim[(k + 1) % rim.length]]
          const [c, e] = [a, b].map(([q, r]): XYZ => [
            u + 0.8 * q,
            y - 0.02 + 0.8 * (r + 0.02),
            s + 0.022,
          ])
          f.quad([u + a[0], y + a[1], s], [u + b[0], y + b[1], s], e, c)
          f.tri([u, y - 0.02, s + 0.012], c, e)
        }
      }
    }
    // The channel between two rows.
    f.use('tile', 0x474f44, f.vary(0.15))
    const l = u + p * 0.5
    const e = Math.min(far(Math.min(l, ends[1])), out),
      s = near(l)
    if (e - s > 0.03 && i < n - 1) {
      const c: XYZ[][] = []
      for (let j = 0; j <= 4; j++) {
        const d = e + 0.01 - ((e - s) * j) / 4
        c.push([
          [l - p * 0.24, top(l, d) + 0.012, d],
          [l, top(l, d) - 0.018, d],
          [l + p * 0.24, top(l, d) + 0.012, d],
        ])
      }
      for (let j = 0; j < 4; j++)
        for (const k of [0, 1]) f.quad(c[j][k], c[j][k + 1], c[j + 1][k + 1], c[j + 1][k])
    }
  }
  // Boards under the tiles and the fillet along the edge.
  const m = Math.max(2, Math.round((ends[1] - ends[0]) / 0.3))
  for (let i = 0; i < m; i++) {
    const [u, v] = [i, i + 1].map((q) => ends[0] + ((ends[1] - ends[0]) * q) / m)
    const deep = (q: number, d: number): XYZ => [q, top(q, d) - 0.07, d]
    f.use('wood', 0x24231e)
    const [nu, nv, fu, fv] = [near(u), near(v), far(u), far(v)]
    f.quad(deep(u, nu), deep(v, nv), deep(v, Math.max(nv, fv - 0.03)), deep(u, Math.max(nu, fu - 0.03)))
    if (fu >= out && fv >= out)
      f.bar([u, top(u, out) - 0.075, out - 0.05], [v, top(v, out) - 0.075, out - 0.05], 0.05, 0.05)
  }
  // The hip at the right-hand corner belongs to this wall.
  if (b > 0 && hip) {
    const path: XYZ[] = []
    for (let i = 0; i <= 14; i++) {
      const d = (out * 1.03 * i) / 14
      path.push([long + d, top(long + d - 0.001, d) + 0.05 + 0.1 * (i / 14) ** 3, d])
    }
    f.use('tile', 0x434b40)
    for (const [r, y] of [
      [0.075, 0.02],
      [0.055, 0.1],
    ])
      f.tube(
        path.map(([x, h, z]) => [x, h + y, z]),
        r,
        10,
      )
    return path[path.length - 1]
  }
}
// The dragon's curl that ends a hip (A48004S), seen side-on from the diagonal.
function curl(f: Form, [x, y, z]: XYZ, size: number, bearing = 45) {
  f.at(x, y, z, bearing, () => {
    const at = (r: number, a: number, k = 1): XYZ => [
      k * r * Math.cos(a),
      0.44 * size + r * Math.sin(a),
      0,
    ]
    f.use('tile', 0x424a3f)
    // A broad ribbed ring open at the back, a leaf rolled up inside it (A45449, A45446S).
    for (const [out, thick, deep] of [
      [0.36, 0.062, 0],
      [0.29, 0.075, 0.035],
      [0.215, 0.062, 0.02],
    ])
      for (const e of deep ? both : [1]) {
        const ring = Array.from({ length: 27 }, (_, i): XYZ => {
          const t = i / 26
          const [a, b] = at((out - (0.03 + 0.12 * (out - 0.2)) * t) * size, -2.35 + t * 5.5)
          return [a, b, e * deep * size]
        })
        f.tube(ring, (t) => size * thick * (1 - 0.42 * t), 10)
      }
    const inner = Array.from({ length: 21 }, (_, i) =>
      at((0.15 - 0.1 * (i / 20)) * size, -2 - (i / 20) * 5.6),
    )
    f.tube(inner, (t) => size * (0.062 - 0.022 * t), 9)
    for (const a of [-1.9, -1.2, -0.5])
      f.tube(
        [at(0.12 * size, a), at(0.2 * size, a + 0.35), at(0.27 * size, a + 0.95)],
        (t) => size * 0.04 * (1 - 0.8 * t),
        7,
      )
    f.use('tile', 0x475144)
    const stalk = (a: XYZ, b: XYZ, r: number) => {
      f.tube([a, b], size * 0.05, 8)
      f.at(b[0], b[1], b[2], 0, () =>
        f.lathe(
          0,
          0,
          [
            [-r, 0.001],
            [-0.7 * r, 0.7 * r],
            [0, r],
            [0.7 * r, 0.7 * r],
            [r, 0.001],
          ],
          12,
        ),
      )
    }
    stalk(at(0.33 * size, 1.55), at(0.5 * size, 1.55), 0.075 * size)
    stalk(at(0.33 * size, 3.5), at(0.5 * size, 3.3), 0.075 * size)
    stalk(at(0.33 * size, -0.55), at(0.5 * size, -0.4), 0.06 * size)
    f.box(0, -0.02 * size, 0, 0.5 * size, 0.17 * size, 0.14 * size, 0.03 * size)
  })
}
// Stepped corbels under the main eave, and the diagonal set at a corner.
function corbel(f: Form, x: number, z: number, y: number) {
  const parts: [number, number, number, number][] = [
    [0, 0.17, 0.2, 0.17],
    [0.17, 0.17, 0.42, 0.15],
    [0.32, 0.17, 0.66, 0.14],
    [0.47, 0.13, 0.95, 0.12],
  ]
  for (const [up, h, out, w] of parts) {
    f.use('wood', 0x4b453c, f.vary(0.1))
    f.box(x, y + up, z + out / 2 - 0.02, w, h - 0.012, out, 0.02)
    // Rounded nose, paler where it catches the light.
    f.use('stone', 0x6b6557, f.vary(0.1))
    f.box(x, y + up + 0.03, z + out - 0.03, w + 0.02, h - 0.07, 0.07, 0.03)
  }
}
function corbels(f: Form, long: number, [a, b]: Ends) {
  const y = 10.29,
    n = Math.max(2, Math.round(long / 0.535))
  for (let i = 0; i <= n; i++) {
    const x = (long * i) / n
    if ((a < 0 && x < 0.95) || (b < 0 && long - x < 0.95)) continue
    corbel(f, Math.min(long - 0.08, Math.max(0.08, x)), 0, y)
  }
  // The wall between them is lost in shade, except for a strip at the foot.
  f.use('wood', 0x34302a)
  f.box(long / 2, y + 0.2, 0, long, 0.56, 0.05)
  if (b > 0)
    f.at(long, 0, 0, -45, () => {
      for (const [k, out] of [0.72, 1.02, 1.32, 1.58].entries()) {
        f.use('wood', 0x453f36)
        const h = y + 0.02 + k * 0.145
        f.box(0, h, out / 2 - 0.1, 0.13, 0.085, out, 0.02)
        f.box(0, h + 0.05, out - 0.08, 0.12, 0.11, 0.13, 0.03)
      }
    })
}

// Parapet with sunk panels between its piers.
function parapet(f: Form, long: number, [a, b]: Ends) {
  const [y0, y1] = [heights.roof - 0.1, heights.top - 0.09]
  const bays = Math.max(1, Math.round(long / 1.4)),
    w = long / bays
  const holes = Array.from({ length: bays }, (_, i) => {
    // Every other pier is broad and carries a finial.
    const [l, r] = [i, i + 1].map((k) => ((k % 2 === 0) === (bays % 2 === 0) ? 0.25 : 0.13))
    return rect(i * w + l, (i + 1) * w - r, 11.98, y1 - 0.03)
  })
  f.use('plaster', cream)
  f.slab(rect(0, long, y0, y1), -0.045, 0.045, holes)
  f.quad([0, y0, -0.045], [long, y0, -0.045], [long, y1, -0.045], [0, y1, -0.045])
  run(
    f,
    long,
    [a, b],
    [
      [0, y1 - 0.02],
      [0.035, y1 - 0.02],
      [0.035, y1 + 0.02],
      [0.06, y1 + 0.03],
      [0.06, heights.top],
      [-0.3, heights.top],
    ],
  )
  f.quad([long, y0, -0.3], [0, y0, -0.3], [0, heights.top, -0.3], [long, heights.top, -0.3])
}
// Lotus bud on a ring of turned-down petals (A45449), three rows of petals that lap like scales.
function finial(f: Form, x: number, z: number) {
  const y = heights.top
  const [tall, broad] = [0.74, 0.88]
  f.use('stone', 0x86847a, f.vary(0.05))
  f.box(x, y - 0.02, z, 0.42, 0.09, 0.42, 0.015)
  f.lathe(
    x,
    z,
    [
      [0.07, 0.19],
      [0.24, 0.17],
      [0.28, 0.19],
      [0.4, 0.235],
      [0.52, 0.215],
      [0.64, 0.15],
      [0.74, 0.06],
      [0.79, 0.002],
    ].map(([v, r]) => [y + tall * v, broad * r]),
    40,
  )
  const petals = (count: number, turn: number, line: readonly P2[], wide: number) => {
    for (let i = 0; i < count; i++) {
      f.use('stone', 0x86847a, f.vary(0.07))
      const a = ((i + turn) * 2 * Math.PI) / count
      const n = line.length - 1
      const at = (u: number, k: number): XYZ => {
        const t = k / n
        // Broad below the middle, pointed at the end, hollow along the edges.
        const w = wide * Math.sin(Math.PI * Math.min(1, 0.22 + 0.78 * t)) ** 0.6
        const r = broad * line[k][1] - 0.022 * u * u - (t > 0.95 ? 0.004 : 0)
        const b = a + (u * w) / line[k][1]
        return [x + r * Math.sin(b), y + tall * line[k][0], z + r * Math.cos(b)]
      }
      const up = line[n][0] > line[0][0]
      for (let k = 0; k < n; k++)
        for (let q = 0; q < 6; q++) {
          const [u, v] = [q / 3 - 1, (q + 1) / 3 - 1]
          if (up) f.quad(at(u, k), at(v, k), at(v, k + 1), at(u, k + 1))
          else f.quad(at(v, k), at(u, k), at(u, k + 1), at(v, k + 1))
        }
    }
  }
  petals(
    10,
    0,
    [
      [0.25, 0.19],
      [0.225, 0.235],
      [0.18, 0.268],
      [0.12, 0.285],
      [0.075, 0.278],
    ],
    0.085,
  )
  petals(
    10,
    0.5,
    [
      [0.26, 0.19],
      [0.31, 0.245],
      [0.38, 0.282],
      [0.45, 0.288],
      [0.52, 0.268],
    ],
    0.088,
  )
  petals(
    10,
    0,
    [
      [0.36, 0.236],
      [0.44, 0.262],
      [0.52, 0.254],
      [0.59, 0.222],
      [0.64, 0.18],
    ],
    0.08,
  )
  petals(
    7,
    0.25,
    [
      [0.5, 0.222],
      [0.58, 0.206],
      [0.65, 0.168],
      [0.71, 0.112],
      [0.765, 0.035],
    ],
    0.09,
  )
}

type Face = {
  from: P2
  to: P2
  ends: Ends
  holes?: number[][][] // through the wall, in metres from its left end
  fields?: number[][][] // sunk panels of the frieze
  keys?: P2[]
  plinth?: P2[]
  dress?: (f: Form, long: number) => void
}
function face(f: Form, { from, to, ends, holes = [], fields = [], keys = [], plinth, dress }: Face) {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]],
    long = Math.hypot(dx, dz)
  f.at(from[0], 0, from[1], (Math.atan2(dz, dx) * 180) / Math.PI, () => {
    const { belt, crown, plinth: foot } = heights
    f.use('plaster', cream)
    f.slab(rect(0, long, 0.5, heights.roof), -0.35, 0.35, holes)
    f.use('stone', grey)
    for (const [a, b] of plinth ?? [[0, long]])
      f.at(a, 0, 0, 0, () =>
        run(
          f,
          b - a,
          [a ? 0 : ends[0], b < long ? 0 : ends[1]],
          [
            [0.045, -0.15],
            [0.045, foot - 0.03],
            [0.03, foot],
            [0, foot],
          ],
        ),
      )
    // Belt under the frieze and the crown over it, each of three fillets.
    f.use('plaster', cream, 0.97)
    run(f, long, ends, [
      [0, belt - 0.06],
      [0.035, belt - 0.05],
      [0.035, belt - 0.015],
      [0.065, belt - 0.005],
      [0.065, belt + 0.03],
      [0.1, belt + 0.045],
      [0.1, belt + 0.09],
      [0.05, belt + 0.1],
    ])
    run(f, long, ends, [
      [0.05, crown],
      [0.085, crown + 0.012],
      [0.085, crown + 0.06],
      [0.12, crown + 0.075],
      [0.12, crown + 0.13],
      [0.17, crown + 0.15],
      [0.19, crown + 0.19],
      [0.19, crown + 0.25],
      [0, crown + 0.27],
    ])
    // The frieze stands forward of its sunk panels.
    f.use('plaster', cream)
    const [a, b] = [-0.05 * ends[0], long + 0.05 * ends[1]]
    f.slab(rect(Math.min(a, 0), Math.max(b, long), belt + 0.08, crown + 0.02), 0, 0.05, fields)
    for (const [l, r] of keys) for (const y of [7.548, 9.638]) key(f, l, r, y, 0.05)
    dress?.(f, long)
    parapet(f, long, ends)
    corbels(f, long, ends)
    const tip = eaves(f, long, ends, main)
    if (tip) {
      curl(f, [tip[0] - 0.12, tip[1] + 0.02, tip[2] - 0.12], 0.86)
      // Upright where the hip meets the parapet.
      f.use('tile', 0x424a3f)
      f.box(long + 0.09, heights.roof - 0.05, 0.09, 0.17, 0.62, 0.17, 0.03)
    }
  })
}

const [F, W] = [asie.front, asie.wing]
const frontLong = asie.south - asie.north
const at = (u: number) => u + asie.south // along the front from its left end
const field = (l: number, r: number) => rect(l, r, heights.field[0], heights.field[1])
const strip = (f: Form, u: number, w = 0.38) => {
  // Shallow pilaster between two panels, outlined by a groove.
  f.use('plaster', cream, 0.72)
  // Its upper corners are round.
  const shape = (i: number): number[][] => {
    const [l, r, y0, y1, c] = [u - w / 2 + i, u + w / 2 - i, 7.98 + i, 9.648 - i, 0.09 - i]
    const bend = (x: number, from: number) =>
      Array.from({ length: 5 }, (_, k) => [
        x + c * Math.cos(from + (k * Math.PI) / 8),
        y1 - c + c * Math.sin(from + (k * Math.PI) / 8),
      ])
    return [[l, y0], [r, y0], ...bend(r - c, 0), ...bend(l + c, Math.PI / 2)]
  }
  f.slab(shape(0), 0.05, 0.002, [shape(0.014)])
  // A small knot of clouds at its head and foot (A46141S, A48004S): two curls about a bud.
  f.use('plaster', cream)
  for (const [y, up] of [
    [9.8, 1],
    [7.79, -1],
  ]) {
    for (const s of both)
      f.tube(
        Array.from({ length: 13 }, (_, i): XYZ => {
          const a = -0.4 + (i * 4.6) / 12
          const r = 0.08 * (1 - (0.6 * i) / 12)
          return [u + s * (0.09 - r * Math.cos(a)), y + up * r * Math.sin(a), 0.056]
        }),
        (t) => 0.024 - 0.009 * t,
        6,
      )
    f.tube(
      [
        [u, y - up * 0.12, 0.052],
        [u, y, 0.07],
        [u, y + up * 0.1, 0.052],
      ],
      (t) => 0.016 + 0.022 * Math.sin(Math.PI * t),
      7,
    )
  }
}
function walls(f: Form) {
  // The middle, with three windows between two beasts.
  const w = 1.77
  const bay = (u: number) => rect(at(u) - 1.13, at(u) + 1.11, 7.98, 9.62)
  const mouth = [at(posts[0]) - 0.1, at(posts[3]) + 0.1]
  face(f, {
    from: [F, asie.south],
    to: [F, asie.north],
    ends: [1, 1],
    holes: [
      ...windows.map((u) => rect(at(u) - w / 2, at(u) + w / 2, 8.17, 9.365)),
      rect(mouth[0], mouth[1], 0.7, 6.15),
    ],
    fields: [
      ...windows.map(bay),
      field(at(beasts.south) - beastHalf.south, at(beasts.south) + beastHalf.south),
      field(at(beasts.north) - beastHalf.north, at(beasts.north) + beastHalf.north),
    ],
    keys: [
      [at(beasts.south) - beastHalf.south, at(beasts.south) + beastHalf.south],
      ...windows.map((u): P2 => [at(u) - 1.13, at(u) + 1.11]),
      [at(beasts.north) - beastHalf.north, at(beasts.north) + beastHalf.north],
    ],
    plinth: [
      [0, at(-steps.half)],
      [at(steps.half), frontLong],
    ],
    dress: (g) => {
      for (const u of windows) lights(g, at(u), 8.17, w, 1.195, -0.3)
      for (const u of pilasters) strip(g, at(u))
    },
  })
  // The wings, each with a glazed dragon, and the walls that join them.
  for (const s of both) {
    const [inner, outer] = s > 0 ? [asie.north, asie.outerNorth] : [asie.south, asie.outerSouth],
      left = s > 0 ? inner : outer
    const along = (u: number) => left + u
    const c = along(s * wingPanel),
      win = along(s * 10.02),
      long = Math.abs(outer - inner)
    const pil = [8.48, 11.56].map((u) => along(s * u))
    const [p, q] = [Math.min(...pil), Math.max(...pil)]
    const label: Face['holes'] = [rect(c - 1.16, c + 1.16, 0.99, 5.67)]
    face(f, {
      from: [W, left],
      to: [W, s > 0 ? outer : inner],
      ends: s > 0 ? [-1, 1] : [1, -1],
      holes: [rect(win - w / 2, win + w / 2, 8.17, 9.365), ...label],
      fields: [rect(p + 0.2, q - 0.2, 7.98, 9.62), field(0.04, p - 0.2), field(q + 0.2, long - 0.04)],
      keys: [
        [0.04, p - 0.2],
        [p + 0.2, q - 0.2],
        [q + 0.2, long - 0.04],
      ],
      dress: (g) => {
        lights(g, win, 8.17, w, 1.195, -0.3)
        for (const x of pil) strip(g, x)
        // The panel sits in a sunk frame, open for the glazed relief.
        g.use('plaster', cream)
        g.slab(rect(c - 1.16, c + 1.16, 0.99, 5.67), -0.35, 0.29, [
          rect(c - 0.9, c + 0.9, 0.99, 4.5),
          rect(c - 0.9, c + 0.9, 4.785, 5.45),
        ])
        g.quad(
          [c - 0.92, 0.95, -0.12],
          [c + 0.92, 0.95, -0.12],
          [c + 0.92, 5.5, -0.12],
          [c - 0.92, 5.5, -0.12],
        )
        g.box(c, 5.665, 0.012, 2.36, 0.035, 0.05, 0.006)
      },
    })
    const door = 1.62 // from the front corner
    const [a, b]: P2[] =
      s > 0
        ? [
            [F, asie.north],
            [W, asie.north],
          ]
        : [
            [W, asie.south],
            [F, asie.south],
          ]
    const deep = F - W,
      x = s > 0 ? door : deep - door
    face(f, {
      from: a,
      to: b,
      ends: s > 0 ? [1, -1] : [-1, 1],
      holes: [rect(x - 0.42, x + 0.42, 1, 3.86)],
      fields: [field(0.1, deep - 0.1)],
      keys: [[0.1, deep - 0.1]],
      dress: (g) => {
        // Red brown like those over the porch (A46141S).
        lights(g, x, 1, 0.84, 2.86, -0.3, 2, 0x55301f)
        g.use('plaster', cream)
        g.box(x, 4.05, 0.012, 1.24, 0.04, 0.05, 0.006)
        // Only faces turned from the sun stop it, and this one touches the wall it shades: a bright
        // line stood in the corner. A second face inside runs on into that wall and closes it.
        const [l, r] = s > 0 ? [0.4, deep + 0.3] : [-0.3, deep - 0.4]
        for (const [u, v, low, high] of [
          [l, x - 0.46, 0.5, heights.roof],
          [x + 0.46, r, 0.5, heights.roof],
          [x - 0.46, x + 0.46, 3.9, heights.roof],
        ])
          g.quad([u, low, -0.4], [v, low, -0.4], [v, high, -0.4], [u, high, -0.4])
      },
    })
  }
  // The long sides and the back.
  const plain = (from: P2, to: P2, ends: Ends, holes: number[][] = [], tall = true) =>
    face(f, {
      from,
      to,
      ends,
      holes: holes.map(([x, wide]) =>
        rect(x - wide / 2, x + wide / 2, 0.99, !tall ? 3.6 : wide > 1.2 ? 5.45 : 4.4),
      ),
      dress: (g) => {
        for (const [x, wide] of holes) {
          if (!tall) {
            lights(g, x, 0.99, wide, 2.61, -0.3, wide > 1.4 ? 3 : 2, 0x3b2a22)
            continue
          }
          // Blind recesses with a dark glazed tablet above (A45446S).
          g.use('plaster', cream)
          g.box(x, 0.94, -0.36, wide + 0.1, 4.6, 0.06)
          if (wide < 1.2) continue
          g.box(x, 4.52, -0.17, wide, 0.27, 0.3)
          lights(g, x, 4.785, wide, 0.665, -0.26, 6, 0x3a4440)
        }
      },
    })
  const tall = [
    [2.85, 1.9],
    [7.1, 1.6],
    [10.7, 1.5],
    [13.8, 1.6],
    [17.2, 1],
  ]
  plain([W, asie.outerNorth], [-31.2, asie.outerNorth], [1, 1], tall)
  plain(
    [-31.2, asie.outerSouth],
    [W, asie.outerSouth],
    [1, 1],
    tall.map(([x, wide]) => [19 - x, wide]),
  )
  plain([-31.2, asie.outerNorth], [-31.2, -7.5], [1, -1], [[3.3, 1.4]], false)
  plain([-31.2, -7.5], [-34.2, -7.5], [-1, 1])
  plain(
    [-34.2, -7.5],
    [-34.2, 6.95],
    [1, 1],
    [
      [1.6, 1.2],
      [5.2, 1.3],
      [9.4, 1.3],
      [12.9, 1.2],
    ],
    false,
  )
  plain([-34.2, 6.95], [-31.2, 6.95], [1, -1])
  plain([-31.2, 6.95], [-31.2, asie.outerSouth], [-1, 1], [[2.6, 1.4]], false)
}
function roofs(f: Form) {
  f.use('zinc', 0x8f9088)
  const y = heights.roof + 0.15
  const lid = (x0: number, x1: number, z0: number, z1: number) =>
    f.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0])
  lid(-31, W - 0.1, asie.outerNorth + 0.1, asie.outerSouth - 0.1)
  lid(W - 0.2, F - 0.1, asie.north + 0.1, asie.south - 0.1)
  lid(-34, -30.9, -7.4, 6.85)
  // Finials stand on the parapet at every broad pier.
  for (let k = 0; k < 6; k++) finial(f, F - 0.17, -(-6.68 + 2.765 * k))
  for (const s of both) {
    const v = (u: number) => -s * u
    for (const u of [7.75, 10.2, 12.72]) finial(f, W - 0.17, v(u))
    finial(f, -10.6, v(7.2))
    for (const x of [-15, -17.8, -20.6, -23.4, -26.2, -29]) finial(f, x, v(12.78))
  }
}

// The entrance: four carved posts, a beam, glazed reliefs and a roof of its own.
function porch(f: Form) {
  f.at(F, 0, 0, 270, () => {
    const { floor } = heights
    const Z = 0.07 // front of the posts
    const line: number[][] = [[posts[0] - post, 1.02]]
    for (const [i, u] of posts.entries()) {
      line.push([u - post, 1.02], [u + post, 1.02])
      if (i < 3) line.push([u + post, 4.49], [posts[i + 1] - post, 4.49])
    }
    line.push([posts[3] + post, 6.18], [posts[0] - post, 6.18])
    const reliefs = bays.map((u) => rect(u - 0.99, u + 0.99, 5.02, 6))
    const sunk = posts.flatMap((u) => postPanels.map(([l, r, b, t]) => rect(u + l, u + r, b, t)))
    for (const u of posts.slice(0, 3))
      sunk.push(rect(u + beamPanel[0], u + beamPanel[1], beamPanel[2], beamPanel[3]))
    f.use('stone', ash)
    f.slab(line.slice(1), Z - 0.05, 0.05, [...reliefs, ...sunk])
    f.slab(line.slice(1), Z - 0.36, 0.31, reliefs, true)
    for (const [i, u] of posts.entries()) {
      f.at(u, 0, Z, 0, () => {
        postCarving(f, ash)
        if (i < 3) {
          beamCarving(f, ash)
          margin(f, ash, beamPanel, 0.03)
        }
      })
      // The sides that look into the porch carry the same work, a little narrower.
      for (const s of both) {
        if ((i === 0 && s < 0) || (i === 3 && s > 0)) continue
        f.at(u + s * (post + 0.03), 0, Z - 0.18, -s * 90, () => {
          const [l, r, ,] = postPanels[0]
          f.use('stone', ash, 0.98)
          f.slab(
            rect(-0.18, 0.18, 1.02, 4.49),
            -0.03,
            0.03,
            postPanels.slice(1).map(([, , b, t]) => rect(l * 0.84, r * 0.84, b, Math.min(t, 4.46))),
          )
          postCarving(f, ash, 0.84, 4.46)
        })
      }
    }
    for (const [i, u] of posts.entries()) {
      // Moulded foot, as broad as two hands on each side.
      f.use('stone', ash, 1.04)
      f.box(u, floor - 0.02, Z - 0.18, 0.6, 0.07, 0.6, 0.01)
      f.lathe(
        u,
        Z - 0.18,
        [
          [floor + 0.05, 0.36],
          [floor + 0.09, 0.4],
          [floor + 0.16, 0.4],
          [floor + 0.2, 0.35],
        ],
        40,
        0.05,
        10,
      )
      f.box(u, floor + 0.19, Z - 0.18, 0.56, 0.075, 0.56, 0.02)
      // White carved brackets under the beam.
      for (const s of both) {
        if ((i === 0 && s < 0) || (i === 3 && s > 0)) continue
        f.use('stone', 0xb3b0a3)
        const x = u + s * (post + 0.03),
          k = (a: number, b: number) => [x + s * a, b]
        f.slab(
          [
            k(0, 4.49),
            k(0.29, 4.49),
            k(0.31, 4.45),
            k(0.27, 4.39),
            k(0.2, 4.38),
            k(0.18, 4.31),
            k(0.11, 4.27),
            k(0.09, 4.17),
            k(0.04, 4.12),
            k(0, 4.02),
          ],
          Z - 0.24,
          0.14,
          [],
          true,
        )
        for (const [a, b, r] of [
          [0.245, 4.435, 0.045],
          [0.13, 4.33, 0.05],
          [0.055, 4.2, 0.035],
        ])
          f.at(x + s * a, b, Z - 0.17, 0, () =>
            f.lathe(
              0,
              0,
              [
                [-r, 0.002],
                [-0.6 * r, 0.8 * r],
                [0, r],
                [0.6 * r, 0.8 * r],
                [r, 0.002],
              ],
              10,
            ),
          )
      }
      // Scrolled console up to the eave.
      f.at(u, 0, Z, 90, () => {
        f.use('stone', ash, 1.05)
        f.slab(
          [
            [0, 5.2],
            [0.1, 5.18],
            [0.14, 5.26],
            [0.12, 5.42],
            [0.19, 5.66],
            [0.28, 5.84],
            [0.46, 5.98],
            [0.62, 6.08],
            [0.74, 6.12],
            [0.76, 6.22],
            [0.7, 6.27],
            [0, 6.27],
          ],
          -0.085,
          0.17,
          [],
          true,
        )
        for (const [a, b, r, w] of [
          // Three rolls, one on the other, end it.
          [0.105, 5.195, 0.036, 0.21],
          [0.115, 5.262, 0.04, 0.23],
          [0.105, 5.332, 0.036, 0.21],
          [0.68, 6.18, 0.07, 0.22],
          [0.27, 5.86, 0.05, 0.2],
        ])
          f.tube(
            [
              [a, b, -w / 2],
              [a, b, w / 2],
            ],
            r,
            14,
          )
        // The front of the bracket is carved in close waves.
        const wave = new CatmullRomCurve3(
          [
            [0.12, 5.42],
            [0.19, 5.66],
            [0.28, 5.84],
            [0.46, 5.98],
            [0.62, 6.08],
          ].map(([a, b]) => new Vector3(a, b, 0)),
        ).getSpacedPoints(15)
        for (const [i, { x: a, y: b }] of wave.entries())
          f.tube(
            [
              [a - 0.006, b + 0.02, -0.088],
              [a + 0.012, b - 0.012, 0],
              [a - 0.006, b + 0.02, 0.088],
            ],
            i % 2 ? 0.021 : 0.027,
            7,
          )
        for (const e of both)
          for (const [a, b, r] of [
            [0.68, 6.18, 0.045],
            [0.27, 5.86, 0.035],
          ])
            f.tube(
              [
                [a, b, e * 0.105],
                [a, b, e * 0.125],
              ],
              r,
              12,
            )
      })
    }
    // Ears of scrollwork beside the outer posts.
    for (const s of both) {
      const x = (s < 0 ? posts[0] : posts[3]) + s * post
      f.use('stone', ash)
      // A carved plate that widens to the eave, over a small stepped foot (A45449, upper right of the porch).
      const k = (a: number, b: number) => [x + s * a, b]
      f.slab(
        [
          k(0, 5.17),
          k(0.05, 5.17),
          k(0.07, 5.2),
          k(0.13, 5.23),
          k(0.15, 5.29),
          k(0.14, 5.36),
          k(0.11, 5.38),
          k(0.1, 5.44),
          k(0.12, 5.53),
          k(0.19, 5.66),
          k(0.27, 5.79),
          k(0.31, 5.92),
          k(0.33, 6.08),
          k(0.33, 6.24),
          k(0, 6.24),
        ],
        Z - 0.19,
        0.12,
        [],
        true,
      )
      f.use('stone', ash, 1.08)
      const on = (list: P2[]): XYZ[] => list.map(([a, b]) => [x + s * a, b, Z - 0.068])
      f.tube(
        on([
          [0.075, 5.45],
          [0.095, 5.54],
          [0.16, 5.67],
          [0.235, 5.8],
          [0.275, 5.93],
          [0.295, 6.08],
          [0.295, 6.22],
        ]),
        0.016,
        6,
      )
      f.tube(
        on([
          [0.03, 5.42],
          [0.05, 5.58],
          [0.12, 5.72],
          [0.19, 5.84],
          [0.2, 5.95],
          [0.13, 5.99],
          [0.09, 5.92],
          [0.13, 5.88],
        ]),
        (t) => 0.018 - 0.006 * t,
        6,
      )
    }
    // Roof over it. Its ends turn back to the wall.
    const [l, r] = [-4.32, 4.52]
    f.at(l, 0, 0, 0, () => {
      const tip = eaves(f, r - l, [1, 1], canopy)
      if (tip) finialTip(f, tip, 45)
      f.use('tile', 0x424a3f)
      const w = r - l
      f.tube(
        [
          [-0.02, canopy.high + 0.02, 0.05],
          [w + 0.02, canopy.high + 0.02, 0.05],
        ],
        0.09,
        10,
      )
    })
    f.at(r, 0, 0, -90, () => eaves(f, 0.001, [1, 0], canopy, false))
    f.at(l, 0, 0, 90, () => {
      const tip = eaves(f, 0.001, [0, 1], canopy)
      if (tip) finialTip(f, tip, 45)
    })
    f.use('wood', 0x36342e)
    f.box((l + r) / 2, 6.2, 0.5, r - l + 1.92, 0.06, 0.94, 0.01)
  })
}
// The hips of the porch turn up at the end into a stem with a rolled head (A45446S, A45449).
function finialTip(f: Form, [x, y, z]: XYZ, bearing: number) {
  f.at(x, y, z, bearing, () => {
    f.use('tile', 0x6d745f)
    f.tube(
      [
        [-0.6, -0.08, 0],
        [-0.32, -0.05, 0],
        [-0.12, 0.02, 0],
        [0, 0.16, 0],
        [0.025, 0.34, 0],
        [0.01, 0.46, 0],
      ],
      (t) => 0.07 - 0.006 * t,
      12,
    )
    // Two rolls look back along the roof, a leaf hangs from the nape.
    f.tube(
      Array.from({ length: 15 }, (_, i): XYZ => {
        const a = -0.6 + (i * 4.9) / 14
        const r = 0.1 - 0.0045 * i
        return [-0.04 + r * Math.cos(a), 0.5 + r * Math.sin(a), 0]
      }),
      (t) => 0.05 - 0.018 * t,
      10,
    )
    f.tube(
      Array.from({ length: 11 }, (_, i): XYZ => {
        const a = 2.6 - (i * 4.2) / 10
        const r = 0.065 - 0.003 * i
        return [-0.1 + r * Math.cos(a), 0.32 + r * Math.sin(a), 0]
      }),
      (t) => 0.034 - 0.012 * t,
      8,
    )
    for (const [a, b, r] of [
      [0.1, 0.42, 0.045],
      [0.105, 0.3, 0.04],
      [0.085, 0.19, 0.035],
    ])
      f.tube(
        [
          [a - 0.06, b - 0.04, 0],
          [a, b, 0],
          [a + 0.035, b + 0.05, 0],
        ],
        (t) => r * (1 - 0.75 * t),
        8,
      )
  })
}
// Behind the posts: a vestibule with two piers and red carved doors.
function vestibule(f: Form) {
  const { floor } = heights,
    [l, r] = [-4.33, 4.4],
    deep = 3.62, // back wall, from the front
    pier = 2.8
  f.at(F, 0, 0, 270, () => {
    const high = 5.02
    f.use('plaster', 0xcfc7b0)
    // South end, with its door.
    f.at(l, 0, -0.3, 270, () => {
      f.slab(rect(0, deep - 0.3, floor, high), -0.2, 0.2, [rect(1.15, 2.05, floor, 3.42)])
      f.use('stone', 0x8b8a84)
      for (const x of [2.12, 1.08]) f.box(x, floor, 0.03, 0.17, 2.75, 0.08, 0.01)
      f.box(1.6, 3.42, 0.03, 1.22, 0.19, 0.08, 0.01)
      f.use('wood', 0x3c2c25)
      f.box(1.6, floor, -0.16, 0.9, 2.67, 0.05)
      for (const [y, h] of [
        [0.12, 0.8],
        [1.05, 1.45],
      ])
        f.box(1.6, floor + y, -0.12, 0.62, h, 0.025, 0.012)
    })
    f.at(r, 0, -0.3, 90, () => {
      f.use('plaster', 0xcfc7b0)
      f.quad([0.3 - deep, floor, 0], [0, floor, 0], [0, high, 0], [0.3 - deep, high, 0])
    })
    f.use('plaster', 0xbdb6a2)
    f.quad([l, high, -deep], [r, high, -deep], [r, high, -0.2], [l, high, -0.2])
    f.use('plaster', 0xa9a595)
    f.quad([l, floor, -deep], [r, floor, -deep], [r, high, -deep], [l, high, -deep])
    // Raised floor before the doors.
    f.use('stone', 0xa5a296)
    f.box((l + r) / 2, floor - 0.05, -(pier + deep) / 2 + 0.2, r - l, 0.32, deep - pier + 0.4, 0.012)
    const edges = [l, -1.34, 1.47, r]
    for (const [i, u] of edges.entries()) {
      const w = i % 3 ? 0.98 : 0.5,
        x = u + (i === 0 ? w / 2 : i === 3 ? -w / 2 : 0)
      f.use('stone', 0x96948b)
      f.box(x, floor, -(pier + deep) / 2, w, high - floor, deep - pier, 0.015)
      if (i % 3) {
        f.box(x, floor, -pier + 0.2, 0.62, 0.27, 0.55, 0.012)
        f.use('wood', 0x5e3a2a)
        f.box(x, 1.9, -pier + 0.012, 0.4, 2.75, 0.03, 0.005)
      }
    }
    for (const c of [-2.72, 0.065, 2.8]) door(f, c, 1.02, -deep + 0.28, 1.86)
  })
}
// Red lacquered door: a panel over it, a round of open lattice and a fret below.
function door(f: Form, c: number, y: number, z: number, w: number) {
  // Measured against the stone of the piers beside it, where the sun reaches in (A46141S).
  const red = 0x84472f,
    dark = 0x2c1912,
    gilt = 0xc09a55
  f.use('wood', dark)
  f.box(c, y, z - 0.06, w, 4, 0.05)
  const wood = (k = 1) => f.use('wood', red, k * f.vary(0.08))
  wood(0.8)
  for (const s of both) f.box(c + s * (w / 2 - 0.05), y, z, 0.1, 4, 0.12, 0.01)
  for (const h of [0, 0.86, 1.12, 2.88, 3.05, 3.88]) {
    wood()
    f.box(c, y + h, z, w - 0.2, 0.09, 0.09, 0.012)
  }
  wood(0.9)
  f.box(c, y, z, 0.07, 2.9, 0.08, 0.01)
  // Upper panel.
  for (const s of both)
    f.slab(rect(c + s * 0.41 - 0.34, c + s * 0.41 + 0.34, y + 3.2, y + 3.82), z - 0.02, 0.03, [
      rect(c + s * 0.41 - 0.28, c + s * 0.41 + 0.28, y + 3.26, y + 3.76),
    ])
  // The round, framed in its square.
  const m = y + 2.05,
    R = 0.76
  const circle = (r: number) =>
    Array.from({ length: 40 }, (_, i) => [
      c + r * Math.cos((i * Math.PI) / 20),
      m + r * Math.sin((i * Math.PI) / 20),
    ])
  wood()
  f.slab(rect(c - w / 2 + 0.1, c + w / 2 - 0.1, y + 1.2, y + 2.9), z - 0.02, 0.035, [circle(R)])
  f.slab(circle(R + 0.02), z - 0.01, 0.05, [circle(R - 0.05)])
  f.slab(circle(R - 0.1), z - 0.01, 0.04, [circle(R - 0.13)])
  // Fine gilt lines on the rims.
  f.use('metal', gilt)
  for (const q of [R + 0.012, R - 0.108]) f.slab(circle(q), z + 0.03, 0.013, [circle(q - 0.016)])
  const step = 0.125
  wood(1.05)
  for (let i = -6; i <= 6; i++) {
    const d = i * step,
      half = Math.sqrt(Math.max(0, (R - 0.12) ** 2 - d * d))
    if (half < 0.05) continue
    // Two sets of slanting bars, with a stud on each crossing.
    for (const s of both) {
      const [x, h] = [Math.SQRT1_2, s * Math.SQRT1_2]
      f.bar(
        [c - h * d - x * half, m + x * d - h * half, z + 0.006 * s],
        [c - h * d + x * half, m + x * d + h * half, z + 0.006 * s],
        0.018,
        0.02,
      )
    }
  }
  f.use('metal', 0xc4a261)
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const [x, h] = [(i - j) * step * Math.SQRT1_2, (i + j) * step * Math.SQRT1_2]
      if ((i + j) % 2 || Math.hypot(x, h) > R - 0.16) continue
      f.box(c + x, m + h - 0.022, z + 0.018, 0.044, 0.044, 0.022, 0.012)
    }
  // A gilt spray in each corner outside the round (A45449, A48004S).
  for (const s of both)
    for (const t of both)
      for (let k = 0; k < 5; k++) {
        const a = ((k - 2) * Math.PI) / 9
        const [u, v] = [Math.cos(a + Math.PI / 4), Math.sin(a + Math.PI / 4)]
        const [x, h] = [c + s * (w / 2 - 0.14), m + t * 0.8]
        const long = k === 2 ? 0.17 : 0.13
        f.tube(
          [
            [x, h, z + 0.018],
            [x - s * 0.55 * long * u, h - t * 0.55 * long * v, z + 0.034],
            [x - s * long * u, h - t * long * v, z + 0.02],
          ],
          (q) => 0.013 * (1 - 0.6 * q),
          6,
        )
      }
  // Narrow carved strip, then the fretted foot of each leaf.
  for (const s of both) {
    f.use('metal', gilt)
    f.slab(rect(c + s * 0.42 - 0.3, c + s * 0.42 + 0.3, y + 0.98, y + 1.09), z, 0.025)
    const [l, b, u, h] = [c + s * 0.42 - 0.31, y + 0.15, 0.62, 0.66]
    wood(1.15)
    for (const k of [0, 0.075, 0.15, 0.225])
      f.slab(rect(l + k, l + u - k, b + k, b + h - k), z - 0.01, 0.035, [
        rect(l + k + 0.03, l + u - k - 0.03, b + k + 0.03, b + h - k - 0.03),
      ])
    f.box(c + s * 0.42, b, z + 0.005, 0.03, h, 0.03)
    f.use('metal', gilt)
    for (const k of [-0.035, 0.024, 0.174])
      f.slab(rect(l + k, l + u - k, b + k, b + h - k), z + 0.024, 0.006, [
        rect(l + k + 0.009, l + u - k - 0.009, b + k + 0.009, b + h - k - 0.009),
      ])
  }
}
// Steps wrap three sides of the platform.
const worn = [0x9a978b, 0x8a8678, 0x7c7a70, 0x928b7b, 0x858379]
function stairs(f: Form) {
  const rise = heights.floor / (steps.count + 1)
  for (let i = 0; i <= steps.count; i++) {
    const half = steps.half + i * 0.34,
      edge = steps.edge + i * steps.tread,
      y = heights.floor - i * rise
    f.use('stone', 0xa19e93, f.vary(0.03))
    const back = i ? F + 0.02 : F - 3.3
    f.box((edge + back) / 2, y - rise - 0.08, 0, edge - back, rise + 0.08, 2 * half, 0.014)
    // Blocks along the edge, each worn and stained in its own way (A45446S, A46141S).
    const stained = (long: number, n: number, put: (from: number, to: number) => void) => {
      const cuts = Array.from({ length: n + 1 }, (_, k) =>
        k % n ? (long * (k + (i % 2 ? 0.2 : -0.2) + 0.16 * (f.random() - 0.5))) / n : (long * k) / n,
      )
      for (let k = 0; k < n; k++) {
        f.use('stone', worn[Math.floor(f.random() * worn.length)], f.vary(0.14))
        put(cuts[k] + 0.003, cuts[k + 1] - 0.003)
      }
    }
    const [low, high] = [y - rise, rise + 0.002 + 0.004 * f.random()]
    const deep = steps.tread + 0.04
    stained(2 * half, 9, (from, to) =>
      f.box(edge + 0.006 - deep / 2, low, (from + to) / 2 - half, deep, high, to - from, 0.012),
    )
    for (const s of i ? both : [])
      stained(edge - deep - F, 3, (from, to) =>
        f.box(F + (from + to) / 2, low, s * (half + 0.006 - 0.19), to - from, high, 0.38, 0.012),
      )
  }
}
// The flight in the corner to the south, its landing and the railing of straight laths. How the
// laths run in the return is inferred from the part that A46141S and A48004S show.
function sideTerrace(f: Form) {
  const { from, to, edge, post, rail, end, high } = terrace
  const { floor } = heights
  const rise = floor / (steps.count + 1),
    back = asie.wing - 0.05
  f.use('stone', 0xa19e93, 0.97)
  f.box(
    (rail + 0.12 + back) / 2,
    -0.05,
    (from + end + 0.15) / 2,
    rail + 0.12 - back,
    floor + 0.05,
    end + 0.15 - from,
    0.012,
  )
  for (let i = 0; i <= steps.count; i++) {
    const out = edge + i * steps.tread,
      [a, b] = [from - 0.1 * i, to + 0.1 * i],
      n = 3
    for (let k = 0; k < n; k++) {
      const shift = i % 2 ? 0.1 : -0.1
      const cut = (j: number) => a + (b - a) * (j % n ? (j + shift) / n : j / n)
      const [l, r] = [cut(k) + 0.003, cut(k + 1) - 0.003]
      f.use('stone', worn[Math.floor(f.random() * worn.length)], f.vary(0.14))
      f.box(
        (out + rail) / 2,
        floor - (i + 1) * rise - 0.02,
        (l + r) / 2,
        out - rail,
        rise + 0.02,
        r - l,
        0.012,
      )
    }
  }
  const run = (x: number, z: number, turn: number, long: number) =>
    f.at(x, floor, z, turn, () => {
      f.use('oak', 0x5a2f27, 0.95)
      const t = 0.045
      const bar = (u: number, y: number, w: number, h: number) => f.box(u, y, 0, w, h, t, 0.004)
      const [low, mid, top] = [0.07, high - 0.27, high - 0.06]
      for (const y of [low, mid, top]) bar(long / 2, y, long, t)
      const n = Math.round(long / 0.42),
        w = long / n
      for (let i = 0; i < n; i++) {
        const l = i * w
        if (i) bar(l, low, t, high - low - 0.04)
        bar(l + w / 2, mid, t, top - mid)
        // Laths cross between two uprights, high and low by turns.
        const y = low + (mid - low) * (i % 2 ? 0.36 : 0.64)
        bar(l + w / 2, y, w, t * 0.8)
        bar(l + w / 2, i % 2 ? y : low, t * 0.8, i % 2 ? mid - y : y - low)
      }
    })
  // Local x runs with the railing: toward the south along the front, then to the wall.
  run(rail, post, 90, end - post)
  run(rail, end, 180, rail - asie.wing)
  f.use('oak', 0x4a2620, 0.95)
  for (const [z, y] of [
    [post, high + 0.05],
    [end, high],
  ])
    f.box(rail, floor, z, 0.1, y, 0.1, 0.006)
}
// The painted vases of A46202.
const profile: P2[] = [
  [0, 0.13],
  [0.02, 0.131],
  [0.18, 0.187],
  [0.32, 0.243],
  [0.46, 0.264],
  [0.55, 0.262],
  [0.62, 0.252],
  [0.655, 0.226],
  [0.7, 0.177],
  [0.73, 0.142],
  [0.752, 0.104],
  [0.79, 0.1],
  [0.835, 0.107],
  [0.865, 0.129],
  [0.88, 0.143],
]
function handles(f: Form) {
  for (const [x, z, y] of vases) {
    f.use('tile', 0x5f7770)
    for (let k = 0; k < 8; k++)
      f.at(x, y, z, 45 * k + 20, () => {
        for (const e of [-0.014, 0, 0.014])
          f.tube(
            [
              [e, 0.732, 0.15],
              [e, 0.745, 0.18],
              [e, 0.725, 0.205],
              [e, 0.68, 0.212],
              [e, 0.65, 0.226],
            ],
            0.0085,
            6,
          )
      })
    f.use('tile', 0x33413e)
    f.lathe(
      x,
      z,
      [
        [y + 0.88, 0.143],
        [y + 0.876, 0.13],
        [y + 0.84, 0.1],
        [y + 0.6, 0.09],
        [y + 0.6, 0.001],
      ],
      28,
    )
  }
  f.use('stone', 0x9b9789)
  for (const s of both) f.box(-7.95, heights.floor - 0.09, s * 4.77, 0.6, 0.09, 0.6)
}

export const asieFrame = () =>
  new Matrix4().makeRotationY((-asie.bearing * Math.PI) / 180).setPosition(asie.x, 0, asie.z)
export function asiePavilion() {
  const f = new Form(150)
  walls(f)
  roofs(f)
  porch(f)
  vestibule(f)
  stairs(f)
  sideTerrace(f)
  handles(f)
  return f
}
// Pictures copied from the plates, hung in the same frame.
export function asiePictures() {
  const p: number[] = [],
    uv: number[] = [],
    index: number[] = []
  // Each vase takes the painted third three times round.
  const sides = 48,
    top = 0.88
  for (const [i, [x, z, y]] of vases.entries()) {
    const from = p.length / 3
    for (const [h, r] of profile)
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * 2 * Math.PI + 1.1 * i
        p.push(x + r * Math.sin(a), y + h, z + r * Math.cos(a))
        uv.push((k / sides) * 3, h / top)
      }
    for (let j = 1; j < profile.length; j++)
      for (let k = 0; k < sides; k++) {
        const a = from + (j - 1) * (sides + 1) + k,
          b = a + sides + 1
        index.push(a, a + 1, b + 1, a, b + 1, b)
      }
  }
  paper('asie-vase', p, uv, index, { tone: 0x767a68, glaze: true, dye: 0xbcc0c7 })
}
// These face the court, in the frame of a front that looks east.
export function asieFront() {
  const board: [number, number][] = [
    [-0.18, 0],
    [0.18, 0],
    [0.18, 2.48],
    [-0.18, 2.48],
  ]
  painting('asie-board-south', board, -1.34, 1.92, -2.77, { tone: 0x3a2a24, oil: true })
  painting('asie-board-north', board, 1.47, 1.92, -2.77, { tone: 0x3a2a24, oil: true })
  for (const s of both)
    painting(
      'asie-band',
      [
        [-0.9, 0],
        [0.9, 0],
        [0.9, 0.67],
        [-0.9, 0.67],
      ],
      s * wingPanel,
      4.785,
      asie.wing - asie.front - 0.1,
      { tone: 0x6a6f66, glaze: true, dye: 0x676c70 },
    )
}
