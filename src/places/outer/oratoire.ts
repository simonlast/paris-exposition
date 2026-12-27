import { Form, type XYZ } from '../cours/form.ts'
import { bush, dice } from '../../plants/gardens.ts'
import { shrub } from './shrub.ts'
import { ends, floor, head, porch, ring, steps } from '../../world/oratory.ts'

// The Alsatian oratory: logs in pairs under steep shingled gables, a pebbled arch and doors of open
// woodwork, all from A47139. The photograph shows the porch, the left half of the front and the
// first bays of the ring. The right half is the same turned over, and the back carries on, which is
// inferred. The belfry is cut off by the plate above its sill: its walls and cap are the plainest.
// Timber beside the white boards in the same shade: browner and duller than fresh oak (A47139).
const honey = 0x988a69,
  pale = 0xa99d7e,
  dark = 0x64503a,
  lime = 0xaaa89c,
  stone = 0xb4aea0
// Weathered nearly to grey: beside the plaster they are half as bright (A47139).
const shingles = [0x8f8a80, 0x9b958a, 0x857f76, 0xa59e91, 0x928c83, 0x7b766e]
type P = readonly [number, number]
const beam = head + 0.3
// Roofs: height of the ridge and fall for each metre out.
const main = { ridge: 8.5, fall: 1.2, front: 1.32, eave: 3.9, foot: 2.75 }
const small = { ridge: 6.76, fall: 1.36, front: 2.98, eave: 2.2, foot: 2.22 }

export function oratoire() {
  const f = new Form(80)
  ground(f)
  posts(f)
  walls(f)
  porchGable(f)
  greatGable(f)
  roofs(f)
  belfry(f)
  doors(f)
  pots(f)
  fence(f)
  return f
}

function ground(f: Form) {
  steps.forEach(({ y, z, half }, i) => {
    f.use('stone', stone, f.vary(0.04))
    f.box(0, 0, z / 2 + 0.4, 2 * half, y, z - 0.8, 0.012)
    if (!i) return
  })
  f.use('stone', 0x8f8674)
  const around = Array.from({ length: 25 }, (_, i): [number, number] => {
    const a = Math.PI + (i * Math.PI) / 24
    return [Math.cos(a) * (ring.r + 0.2), ring.z + Math.sin(a) * (ring.r + 0.2)]
  })
  const plan: [number, number][] = [
    ...around,
    [ends[1] + 0.2, porch.back + 0.2],
    [-ends[1] - 0.2, porch.back + 0.2],
  ]
  for (let i = 1; i < plan.length - 1; i++) {
    const [a, b, c] = [plan[0], plan[i], plan[i + 1]]
    f.tri([a[0], floor, a[1]], [c[0], floor, c[1]], [b[0], floor, b[1]])
  }
  plan.forEach(([x, z], i) => {
    const [X, Z] = plan[(i + 1) % plan.length]
    f.quad([X, 0, Z], [x, 0, z], [x, floor, z], [X, floor, Z])
  })
}

// A log with its bark off: a carved band under the head and a groove above the foot.
function log(f: Form, x: number, z: number, r: number) {
  const k = f.random()
  f.board([0, 1, 0], () => {
    f.use('oak', k > 0.5 ? honey : 0x89795a, f.vary(0.16))
    f.lathe(
      x,
      z,
      [
        [floor, r * 1.03],
        [0.87, r * 1.02],
        [0.875, r * 0.985],
        [0.895, r * 0.985],
        [0.9, r * 1.015],
        [2, r * (0.995 + 0.02 * k)],
        [3.15, r * 0.985],
        [3.155, r * 0.95],
        [3.175, r * 0.95],
        [3.18, r * 0.985],
        [3.235, r * 0.985],
        [3.24, r * 0.95],
        [3.26, r * 0.95],
        [3.265, r * 0.97],
        [head - 0.03, r * 0.97],
        [head, r * 0.93],
      ],
      22,
      0.008,
      3,
    )
  })
  // Knots, a few to a log.
  f.use('oak', dark, 0.8)
  for (let i = 0; i < 5; i++) {
    const [a, y, wide] = [6.28 * f.random(), 0.98 + 2.1 * f.random(), 0.05 + 0.05 * f.random()]
    const at = (da: number): XYZ => [x + Math.sin(a + da) * r * 0.99, y, z + Math.cos(a + da) * r * 0.99]
    f.tube([at(-wide), at(0), at(wide)], (t) => 0.003 + 0.011 * Math.sin(Math.PI * t), 6)
  }
  // Leaves and tendrils carved round the head: they stand out of a darker sunk ground and catch
  // the light. The plate shows that band, but not its lines.
  f.use('oak', 0x928463)
  f.lathe(
    x,
    z,
    [
      [3.275, r * 0.978],
      [3.28, r * 0.982],
      [head - 0.045, r * 0.982],
      [head - 0.04, r * 0.978],
    ],
    22,
    0.008,
    3,
  )
  const n = 6
  const at = (a: number, y: number, out = 0): XYZ => [
    x + Math.sin(a) * (r * 0.99 + out),
    y,
    z + Math.cos(a) * (r * 0.99 + out),
  ]
  // A leaf is a low ridge between two edges, from its stalk to its tip.
  const leaf = (a: number, y: number, da: number, dy: number, wide: number) => {
    const long = Math.hypot(da * r, dy)
    const [p, q] = [(-dy / long) * wide, ((da * r) / long) * wide]
    const on = (t: number, side: number, out: number) =>
      at(a + da * t + (side * p) / r, y + dy * t + side * q, out)
    const width = [0, 0.75, 1, 0.7, 0]
    for (let i = 0; i < 4; i++) {
      const [t, e] = [i / 4, (i + 1) / 4]
      for (const k of [-1, 1]) {
        const four: [XYZ, XYZ, XYZ, XYZ] = [
          on(t, 0, 0.013),
          on(e, 0, 0.013),
          on(e, k * width[i + 1], 0),
          on(t, k * width[i], 0),
        ]
        if (k > 0) f.quad(...four)
        else f.quad(four[3], four[2], four[1], four[0])
      }
    }
  }
  for (let i = 0; i < n; i++) {
    const a = ((i + k) / n) * 2 * Math.PI
    f.use('oak', pale, f.vary(0.08))
    f.tube(
      [at(a - 0.42, 3.31), at(a - 0.2, 3.37), at(a, 3.46), at(a + 0.02, 3.56), at(a - 0.16, 3.6)],
      0.008,
      5,
    )
    leaf(a - 0.2, 3.37, 0.42, -0.05, 0.026)
    leaf(a - 0.02, 3.44, 0.5, 0.02, 0.03)
    leaf(a + 0.02, 3.52, 0.42, 0.085, 0.026)
    leaf(a - 0.12, 3.41, -0.38, 0.09, 0.026)
  }
}
const circle = (i: number, r = ring.r as number): P => {
  const a = Math.PI + (i * Math.PI) / (ring.n - 1)
  return [Math.cos(a) * r, ring.z + Math.sin(a) * r]
}
function posts(f: Form) {
  for (const s of [-1, 1]) {
    for (const u of porch.posts) {
      log(f, s * u, porch.z, 0.163)
      log(f, s * u, porch.back, 0.14)
    }
    log(f, s * ends[0], porch.back, 0.142)
    log(f, s * ends[1], porch.back, 0.168)
  }
  for (let i = 0; i < ring.n; i++) {
    const [x, z] = circle(i)
    log(f, x, z, 0.14)
  }
}

// One bay between two posts: glass in leads over a rail, and under it a white board with flowers.
function bay(f: Form, a: P, b: P) {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
  const w = Math.hypot(dx, dz) - 0.2
  f.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, (Math.atan2(dz, dx) * 180) / Math.PI, () => {
    const [rail, top] = [1.8, head - 0.02]
    f.use('glass', 0x20262b)
    f.quad([-w / 2, rail, -0.01], [w / 2, rail, -0.01], [w / 2, top, -0.01], [-w / 2, top, -0.01])
    leads(f, -w / 2, rail + 0.17, w / 2, top)
    // The same leads from within, where the open door shows them.
    f.at(0, 0, -0.03, 0, () => leads(f, -w / 2, rail + 0.17, w / 2, top))
    f.use('glass', 0x2c343a)
    f.quad([w / 2, rail, -0.012], [-w / 2, rail, -0.012], [-w / 2, top, -0.012], [w / 2, top, -0.012])
    f.board([1, 0, 0], () => {
      f.use('oak', honey, f.vary(0.08))
      f.box(0, rail, 0.03, w + 0.1, 0.17, 0.2, 0.012)
    })
    f.use('stucco', 0xd9d8cf)
    f.box(0, floor, 0, w + 0.06, rail - floor, 0.05)
    flowers(f, w)
  })
}
// Rounded panes of all sizes, as pebbles lie. The leads run between the middles of neighbours.
function leads(f: Form, l: number, b: number, r: number, t: number) {
  const step = 0.115,
    nx = Math.max(2, Math.round((r - l) / step)),
    ny = Math.round((t - b) / step)
  const knot = (i: number, j: number): XYZ => {
    const free = i > 0 && i < nx && j > 0 && j < ny ? 1 : 0
    const [p, q] = [f.random() - 0.5, f.random() - 0.5]
    return [
      l + ((i + free * 0.62 * p) * (r - l)) / nx,
      b + ((j + 0.5 * (i % 2) * (j < ny ? 1 : 0) + free * 0.62 * q) * (t - b)) / ny,
      0.004,
    ]
  }
  const knots = Array.from({ length: nx + 1 }, (_, i) =>
    Array.from({ length: ny + 1 }, (_, j) => knot(i, j)),
  )
  // Old lead: it hardly shows in the shade and turns pale where the sun touches it (A47139).
  f.use('metal', 0x575c5d)
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= ny; j++) {
      if (i < nx) f.bar(knots[i][j], knots[i + 1][j], 0.007, 0.008)
      if (j < ny) f.bar(knots[i][j], knots[i][j + 1], 0.007, 0.008)
    }
}
// Two flowers one over the other, each with a pair of dark leaves, as the board left of the door has.
function flowers(f: Form, w: number) {
  const z = 0.0262,
    k = Math.min(1, w / 0.3)
  const leafy = (x: number, y: number, lean: number, long: number) => {
    const at = (t: number, o: number): XYZ => [
      x + long * t * Math.sin(lean) + o * Math.cos(lean),
      y + long * t * Math.cos(lean) - o * Math.sin(lean),
      z,
    ]
    const half = (t: number) => 0.035 * k * Math.sin(Math.PI * Math.pow(t, 0.8))
    for (let i = 0; i < 6; i++) {
      const [s, e] = [i / 6, (i + 1) / 6]
      f.quad(at(s, -half(s)), at(s, half(s)), at(e, half(e)), at(e, -half(e)))
    }
  }
  for (const foot of [0.66, 1.2]) {
    f.use('stucco', 0x38463a)
    f.quad([-0.005, foot, z], [0.005, foot, z], [0.005, foot + 0.4, z], [-0.005, foot + 0.4, z])
    leafy(-0.012, foot + 0.05, -0.42, 0.22)
    leafy(0.012, foot + 0.12, 0.42, 0.22)
    const y = foot + 0.43
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      f.use('stucco', i % 2 ? 0x7d87a0 : 0x949cb0)
      leafy(0, y, a, 0.062 * k + 0.012)
    }
    f.use('stucco', 0xb58a4a)
    f.lathe(
      0,
      z,
      [
        [y - 0.012, 0.012],
        [y + 0.012, 0.012],
        [y + 0.013, 0],
      ],
      8,
    )
  }
}
function walls(f: Form) {
  for (let i = 0; i + 1 < ring.n; i++) bay(f, circle(i + 1), circle(i))
  const z = porch.back
  bay(f, [-ends[1], z], [-ends[0], z])
  bay(f, [-ends[0], z], [-porch.posts[1], z])
  bay(f, [-porch.posts[1], z], [-porch.posts[0], z])
  bay(f, [porch.posts[0], z], [porch.posts[1], z])
  bay(f, [porch.posts[1], z], [ends[0], z])
  bay(f, [ends[0], z], [ends[1], z])
  bay(f, circle(0), [-ends[1], z])
  bay(f, [ends[1], z], circle(ring.n - 1))
  // Plates on the heads of the posts.
  const plate = (a: P, b: P, over = 0.1) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [dx, dz] = [((b[0] - a[0]) / long) * over, ((b[1] - a[1]) / long) * over]
    f.board([b[0] - a[0], 0, b[1] - a[1]], () => {
      f.use('oak', honey, 0.92 + 0.14 * f.random())
      f.bar([a[0] - dx, head + 0.12, a[1] - dz], [b[0] + dx, head + 0.12, b[1] + dz], 0.26, 0.25)
    })
  }
  for (let i = 0; i + 1 < ring.n; i++) plate(circle(i), circle(i + 1), 0.04)
  plate(circle(0), [-ends[1], z], 0.2)
  plate(circle(ring.n - 1), [ends[1], z], 0.2)
  plate([-ends[1], z], [ends[1], z], 0.3)
  for (const s of [-1, 1]) plate([s * porch.posts[1], z], [s * porch.posts[1], porch.z], 0.12)
}

const arch = { r: 0.97, y: beam - 0.02 }
const round = (
  x: number,
  y: number,
  r: number,
  n: number,
  from = 0,
  to = 2 * Math.PI,
): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const a = from + ((to - from) * i) / (to - from > 6 ? n : n - 1)
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })
function porchGable(f: Form) {
  const z = porch.z
  // A short beam lies across each pair of posts, its ends rounded below.
  for (const s of [-1, 1]) {
    const [a, b] = [s * 1.32 - 0.57, s * 1.32 + 0.57]
    f.board([1, 0, 0], () => {
      f.use('oak', pale, f.vary(0.06))
      f.slab(
        [
          [a + 0.05, head],
          [b - 0.05, head],
          [b, head + 0.05],
          [b, beam],
          [a, beam],
          [a, head + 0.05],
        ],
        z - 0.19,
        0.38,
        [],
        true,
      )
    })
  }
  const slope = (x: number) => small.ridge - 0.16 - small.fall * Math.abs(x)
  const out = (small.ridge - 0.16 - beam) / small.fall
  const eye = { y: 5.5, r: 0.31 }
  f.use('roughcast', lime)
  f.slab(
    [
      [-out, beam],
      [-arch.r, beam],
      ...round(0, arch.y, arch.r, 33, Math.PI, 0).slice(1, -1),
      [arch.r, beam],
      [out, beam],
      [0, slope(0)],
    ],
    z - 0.16,
    0.22,
    [round(0, eye.y, eye.r, 32)],
    true,
  )
  // Mouldings of the arch and of the round light.
  const hoop = (y: number, r: number, thick: number, o: number, from: number, to: number) =>
    f.tube(
      round(0, y, r, 45, from, to).map(([u, v]): XYZ => [u, v, z + o]),
      thick,
      8,
    )
  f.use('oak', 0x8d7a57)
  f.slab(
    [
      ...round(0, arch.y, arch.r + 0.035, 40, 0, Math.PI),
      ...round(0, arch.y, arch.r - 0.045, 40, Math.PI, 0),
    ],
    z - 0.2,
    0.3,
    [],
    true,
  )
  hoop(arch.y, arch.r + 0.02, 0.018, 0.105, 0, Math.PI)
  hoop(arch.y, arch.r - 0.02, 0.014, 0.105, 0, Math.PI)
  f.use('oak', 0x8d7350)
  hoop(eye.y, eye.r, 0.026, 0.055, 0, 2.03 * Math.PI)
  // A cross with a ray in every corner, before the dark.
  f.board([0, 1, 0], () => {
    f.use('oak', pale, 1.08)
    f.box(0, eye.y - eye.r, z, 0.085, 2 * eye.r, 0.06, 0.006)
    f.box(0, eye.y - 0.04, z, 2 * eye.r, 0.08, 0.062, 0.006)
    for (const a of [1, 3, 5, 7]) {
      const [c, s] = [Math.cos((a * Math.PI) / 4), Math.sin((a * Math.PI) / 4)]
      f.bar([0, eye.y, z], [c * 0.2, eye.y + s * 0.2, z], 0.06, 0.05)
    }
  })
  // Dark pebbles pressed into the plaster: a double row along the arch, five in a bunch on every
  // sixth, and a row along the foot.
  const pebble = (u: number, v: number, size = 0.027) => {
    const r = size * (0.8 + 0.4 * f.random())
    if (v > slope(u) - 0.1 || Math.hypot(u, v - eye.y) < eye.r + 0.05) return
    f.use('stone', [0x5d6470, 0x71767c, 0x565c66][Math.floor(f.random() * 3)])
    const o = z + 0.055
    const rim = Array.from({ length: 7 }, (_, i): XYZ => {
      const a = (i / 7) * 2 * Math.PI + v * 9
      return [u + r * Math.cos(a) * 0.85, v + r * 1.15 * Math.sin(a), o]
    })
    rim.forEach((p, i) => f.tri(p, rim[(i + 1) % 7], [u, v, o + 0.02]))
  }
  for (const [row, n] of [
    [0.105, 34],
    [0.18, 36],
  ] as const)
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * (i + 0.5)) / n,
        r = arch.r + row + 0.008 * (f.random() - 0.5)
      pebble(r * Math.cos(a), arch.y + r * Math.sin(a))
    }
  for (let i = 0; i < 9; i++) {
    const a = (Math.PI * (i + 0.5)) / 9,
      r = arch.r + 0.29
    for (const [p, q] of [
      [0, 0],
      [0.075, 0.035],
      [-0.075, 0.035],
      [0.04, 0.105],
      [-0.04, 0.105],
    ])
      pebble((r + q) * Math.cos(a) - p * Math.sin(a), arch.y + (r + q) * Math.sin(a) + p * Math.cos(a))
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++)
      for (const k of [0, 1]) pebble(s * (arch.r + 0.2 + i * 0.088), beam + 0.06 + k * 0.085)
  barge(f, small, 0.21)
  // Purlins carry the roof out over the gable, each on a rounded bracket.
  for (const s of [-1, 1])
    for (const x of [1.12, 2.0]) {
      const y = small.ridge - 0.3 - small.fall * x
      f.board([0, 0, 1], () => {
        // Pale where it comes out of the plaster, dark behind it, under the roof.
        const back = porch.back + 0.03,
          out = small.front - 0.03
        f.use('oak', honey, 0.95)
        f.box(s * x, y - 0.12, (z + out) / 2, 0.2, 0.2, out - z, 0.012)
        f.use('oak', dark, 0.9)
        f.box(s * x, y - 0.12, (back + z) / 2, 0.2, 0.2, z - back, 0.012)
      })
      f.use('oak', dark)
      f.at(s * x, 0, z + 0.05, -90, () =>
        f.slab(
          [
            [0, y - 0.12],
            [0.36, y - 0.12],
            [0.34, y - 0.2],
            [0.24, y - 0.27],
            [0.13, y - 0.3],
            [0, y - 0.42],
          ],
          -0.05,
          0.1,
          [],
          true,
        ),
      )
    }
}
// Two boards on the edge of a roof, one over the other.
function barge(f: Form, r: typeof small, wide: number) {
  const n = Math.hypot(1, r.fall)
  for (const s of [-1, 1])
    f.board([s, -r.fall, 0], () => {
      const line = (d: number, x: number, z: number): XYZ => [s * x, r.ridge - d * n - r.fall * x, z]
      const strip = (d0: number, d1: number, z0: number, z1: number) => {
        const e = r.foot
        const [a, b, c, d] = [line(d0, 0, z1), line(d0, e, z1), line(d1, e, z1), line(d1, 0, z1)]
        const [A, B, C, D] = [line(d0, 0, z0), line(d0, e, z0), line(d1, e, z0), line(d1, 0, z0)]
        const face = (...q: [XYZ, XYZ, XYZ, XYZ]) =>
          s > 0 ? f.quad(q[3], q[2], q[1], q[0]) : f.quad(...q)
        face(a, b, c, d)
        face(D, C, B, A)
        face(A, B, b, a)
        face(d, c, C, D)
        face(b, B, C, c)
      }
      f.use('oak', pale, 0.98)
      strip(0.02, wide, r.front - 0.06, r.front)
      f.use('oak', honey, 1.02)
      strip(-0.01, 0.09, r.front, r.front + 0.035)
    })
}

// The high gable behind, framed in timber: posts, a beam at its foot and a bent brace to the middle.
function greatGable(f: Form) {
  const z = porch.back
  const y = (x: number) => main.ridge - 0.2 - main.fall * Math.abs(x)
  const foot = head + 0.24,
    wide = ends[1] + 0.1
  f.use('stucco', 0xcac4b2)
  f.slab(
    [
      [-wide, foot],
      [wide, foot],
      [wide, y(wide)],
      [0, y(0)],
      [-wide, y(wide)],
    ],
    z - 0.1,
    0.16,
    // Under the roof of the porch it is open: the arch looks up into the dark rafters.
    [
      [
        [-2.07, foot + 0.02],
        [2.07, foot + 0.02],
        [0, small.ridge - 0.01],
      ],
    ],
    true,
  )
  const front = z + 0.05
  for (const s of [-1, 1]) {
    f.board([0, 1, 0], () => {
      f.use('oak', honey, 0.95)
      f.box(s * 1.42, 4.95, front + 0.03, 0.23, y(1.53) - 4.95, 0.12, 0.01)
    })
    f.board([1, 0, 0], () => {
      f.use('oak', honey, 1.02)
      f.box(s * 2.05, 4.85, front + 0.03, 1.2, 0.26, 0.13, 0.01)
    })
    // The brace bends from the post up to the middle.
    const bend = (r: number): [number, number][] =>
      Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * (Math.PI / 2)
        return [
          s * (1.36 - r * Math.sin(a) * 1.02),
          5.35 + (2 - r * 0.62) * 0 + r * 1.16 * (1 - Math.cos(a)),
        ]
      })
    f.use('oak', honey, 0.9)
    f.slab(
      [
        ...bend(1.3),
        ...bend(1.3)
          .map(([u, v]): [number, number] => [u + s * 0.02, v + 0.2])
          .reverse(),
      ],
      front - 0.02,
      0.1,
      [],
      true,
    )
  }
  f.board([0, 1, 0], () => {
    f.use('oak', honey, 1.05)
    f.box(0, small.ridge - 0.25, front + 0.04, 0.34, y(0) - small.ridge + 0.05, 0.16, 0.012)
  })
  barge(f, main, 0.24)
  corners(f)
  for (const s of [-1, 1])
    f.board([0, 0, 1], () => {
      f.use('oak', dark, 1.1)
      for (const x of [1.5, 2.9])
        f.box(s * x, main.ridge - 0.52 - main.fall * x, main.front - 0.35, 0.2, 0.2, 0.6, 0.012)
    })
}

// Beside the high gable the roof is set back, and a little gable of its own closes it over the
// two posts at the corner.
function corners(f: Form) {
  const [peak, inner, z] = [3.12, 2.62, 1.18]
  const y = (x: number) => main.ridge - 0.05 - main.fall * x
  for (const s of [-1, 1]) {
    const edge = (a: P, b: P, wide: number) => {
      const down = (p: P, d: number, o: number): XYZ => [s * p[0], p[1] - d, z + o]
      f.board([s * (b[0] - a[0]), b[1] - a[1], 0], () => {
        f.use('oak', honey, 1.05)
        const face = (...q: [XYZ, XYZ, XYZ, XYZ]) =>
          s > 0 ? f.quad(...q) : f.quad(q[3], q[2], q[1], q[0])
        const [p, q] = a[0] < b[0] ? [a, b] : [b, a]
        face(down(p, wide, 0.05), down(q, wide, 0.05), down(q, 0, 0.05), down(p, 0, 0.05))
        face(down(p, wide, -0.02), down(q, wide, -0.02), down(q, wide, 0.05), down(p, wide, 0.05))
      })
    }
    edge([peak, y(peak)], [main.eave, y(main.eave)], 0.24)
    edge([inner, y(peak) - 0.6], [peak, y(peak)], 0.24)
    f.use('oak', dark)
    const [a, b, c]: XYZ[] = [
      [s * inner, y(peak) - 0.6, z - 0.03],
      [s * main.eave, y(main.eave), z - 0.03],
      [s * peak, y(peak), z - 0.03],
    ]
    if (s > 0) f.tri(a, b, c)
    else f.tri(b, a, c)
  }
}

// Split shingles in rows. `at` gives the place `along` the row and `out` from the ridge.
function rows(
  f: Form,
  from: number,
  to: number,
  long: (d: number) => number,
  at: (s: number, d: number, up: number) => XYZ,
  fall: number,
) {
  const steep = Math.hypot(1, fall)
  const step = 0.135 / steep
  const n = Math.ceil((to - from) / step)
  for (let k = n; k > 0; k--) {
    const d = from + k * step
    const total = long(d)
    let s = 0
    while (s < total - 1e-4) {
      let e = s + 0.085 + 0.09 * f.random()
      if (total - e < 0.06) e = total
      f.use('wood', shingles[Math.floor(f.random() * shingles.length)], f.vary(0.13))
      const low = Math.min(to + 0.03, d + (f.random() - 0.5) * 0.03),
        lift = 0.026 + 0.014 * f.random(),
        top = Math.max(from, d - 1.35 * step)
      const kk = long(top) / total,
        kl = long(low) / total
      const [a, b, c, g] = [
        at(s * kl, low, lift),
        at((e - 0.005) * kl, low, lift),
        at((e - 0.005) * kk, top, 0.004),
        at(s * kk, top, 0.004),
      ]
      f.quad(a, b, c, g)
      f.quad(at(s * kl, low, 0), at((e - 0.005) * kl, low, 0), b, a)
      s = e
    }
  }
}
function roofs(f: Form) {
  // The great roof goes straight back and round behind.
  const lip = 2.75
  const reach = (d: number) => (d > lip ? 1.16 : main.front) - ring.z
  const place = (s: number, d: number, up: number): XYZ => {
    const y = main.ridge - main.fall * d + up * 0.64
    const r = d + up * 0.77
    const l = reach(d)
    const bow = Math.PI * d
    if (s < l) return [-r, y, ring.z + l - s]
    if (s < l + bow) {
      const a = Math.PI + (s - l) / Math.max(d, 1e-3)
      return [r * Math.cos(a), y, ring.z + r * Math.sin(a)]
    }
    return [r, y, ring.z + (s - l - bow)]
  }
  const long = (d: number) => 2 * reach(d) + Math.PI * d
  // Rows run from left front round the back, seen from outside right to left.
  const turned = (s: number, d: number, up: number) => place(long(d) - s, d, up)
  rows(f, 0.03, main.eave, long, turned, main.fall)
  under(f, 0, main.eave, long, turned)
  for (const s of [-1, 1]) {
    const side = (t: number, d: number, up: number): XYZ => {
      const z = s > 0 ? small.front - t : porch.back - 0.1 + t
      return [s * (d + up * 0.81), small.ridge - small.fall * d + up * 0.58, z]
    }
    const wide = () => small.front - porch.back + 0.1
    rows(f, 0.02, small.eave, wide, side, small.fall)
    under(f, 0, small.eave, wide, side)
  }
  // Ridges closed with doubled shingles.
  for (const { r, back } of [
    { r: small, back: porch.back },
    { r: main, back: ring.z },
  ])
    for (let z = r.front; z > back; z -= 0.15)
      for (const s of [-1, 1]) {
        f.use('wood', shingles[Math.floor(f.random() * shingles.length)], f.vary(0.1))
        const [y, o] = [r.ridge + 0.05, 0.16]
        const q: [XYZ, XYZ, XYZ, XYZ] = [
          [0, y, z],
          [s * o, y - r.fall * o, z],
          [s * o, y - r.fall * o - 0.012, z - 0.17],
          [0, y - 0.012, z - 0.17],
        ]
        if (s > 0) f.quad(...q)
        else f.quad(q[1], q[0], q[3], q[2])
      }
}
// Boards seen from below.
function under(
  f: Form,
  from: number,
  to: number,
  long: (d: number) => number,
  at: (s: number, d: number, up: number) => XYZ,
) {
  const n = 16
  for (let k = 0; k < n; k++) {
    const [d, D] = [from + ((to - from) * k) / n - 0.004, from + ((to - from) * (k + 1)) / n]
    const m = Math.max(1, Math.round(long(D) / 0.5))
    for (let i = 0; i < m; i++) {
      f.use('oak', dark, 0.85 + 0.2 * f.random())
      const p = (s: number, e: number) => at((s / m) * long(e), e, -0.03)
      f.quad(p(i + 1, D), p(i, D), p(i, d), p(i + 1, d))
    }
  }
}

// The belfry stands out over the high gable on a boarded sill.
function belfry(f: Form) {
  const [w, back, front, sill] = [0.4, 0.2, 1.95, 8.02]
  f.board([1, 0, 0], () => {
    for (let i = 0; i < 9; i++) {
      f.use('oak', dark, 0.95 + 0.2 * f.random())
      f.box(
        0,
        sill,
        back + ((front - back) * (i + 0.5)) / 9,
        2 * w - 0.02,
        0.05,
        (front - back) / 9 - 0.008,
      )
    }
    f.use('oak', pale, 0.95)
    f.box(0, sill + 0.05, (back + front) / 2, 2 * w + 0.1, 0.045, front - back + 0.1, 0.005)
    f.use('oak', dark)
    f.box(0, sill + 0.095, (back + front) / 2, 2 * w + 0.04, 0.05, front - back + 0.04)
    f.use('oak', pale)
    f.box(0, sill + 0.145, (back + front) / 2, 2 * w + 0.08, 0.035, front - back + 0.08, 0.005)
  })
  // Boards slope from the front of the sill back to the middle post, which ends in a bracket.
  const steps = 11
  const cove = (t: number, side: number): XYZ => [
    side * (w - 0.02 - 0.16 * t),
    sill - 0.66 * t,
    front - 0.03 - (front - porch.back - 0.12) * t,
  ]
  for (let i = 0; i < steps; i++) {
    f.use('oak', dark, 0.95 + 0.25 * f.random())
    const [t, e] = [i / steps, (i + 1) / steps]
    f.quad(cove(e, -1), cove(e, 1), cove(t, 1), cove(t, -1))
    for (const k of [-1, 1]) {
      const [a, b] = [cove(t, k), cove((i + 1) / steps, k)]
      const q: [XYZ, XYZ, XYZ, XYZ] = [a, b, [b[0], sill, b[2]], [a[0], sill, a[2]]]
      if (k < 0) f.quad(q[1], q[0], q[3], q[2])
      else f.quad(...q)
    }
  }
  f.at(0, 0, porch.back + 0.05, -90, () => {
    f.use('oak', honey, 1.02)
    f.slab(
      [
        [0, 6.7],
        [0.12, 6.75],
        [0.3, 7.32],
        [0.3, 7.5],
        [0, 7.5],
      ],
      -0.16,
      0.32,
      [],
      true,
    )
  })
  const top = 9.35
  f.use('stucco', 0xd5d0c0)
  f.box(0, sill + 0.18, (back + front) / 2 - 0.05, 2 * w - 0.12, top - sill - 0.18, front - back - 0.2)
  f.slab(
    [
      [-w + 0.06, top],
      [w - 0.06, top],
      [0, top + 0.72],
    ],
    back + 0.05,
    front - back - 0.2,
    [],
    true,
  )
  const roof = { ridge: top + 0.86, fall: 1.39, front: front + 0.12, eave: w + 0.2, foot: w + 0.22 }
  for (const s of [-1, 1]) {
    const wide = () => roof.front - back
    const side = (t: number, d: number, up: number): XYZ => [
      s * (d + up * 0.81),
      roof.ridge - roof.fall * d + up * 0.58,
      s > 0 ? roof.front - t : back + t,
    ]
    rows(f, 0.02, roof.eave, wide, side, roof.fall)
    under(f, 0, roof.eave, wide, side)
  }
  barge(f, roof, 0.16)
}

// Two leaves of open woodwork that turn outward: the right one lies back against the front.
function doors(f: Form) {
  const [w, h] = [1, head - floor - 0.12]
  for (const s of [-1, 1])
    f.at(s > 0 ? 0.8 : -0.86, floor + 0.02, s > 0 ? 1.14 : 1, s > 0 ? 4 : 129, () => {
      const x0 = 0
      f.board([0, 1, 0], () => {
        f.use('oak', pale, 0.95)
        for (const x of [0.045, w - 0.045]) f.box(x0 + x, 0, 0, 0.09, h, 0.055, 0.006)
      })
      const rails = [0, 0.3, h - 0.43, h - 0.085]
      f.board([1, 0, 0], () => {
        f.use('oak', pale)
        for (const y of rails) f.box(w / 2, y, 0, w - 0.18, 0.085, 0.05, 0.006)
      })
      for (let i = 0; i < 4; i++) {
        const x = 0.09 + ((i + 0.5) * (w - 0.18)) / 4
        f.board([0, 1, 0], () => {
          f.use('oak', honey, f.vary(0.06))
          if (i < 3) f.box(x + (w - 0.18) / 8, rails[1], 0, 0.075, rails[2] - rails[1], 0.036, 0.004)
          // Spindles sawn out of boards above and below.
          for (const [y, Y] of [
            [0.085, 0.3],
            [h - 0.345, h - 0.085],
          ]) {
            const m = (y + Y) / 2
            f.slab(
              [
                [x - 0.018, y],
                [x + 0.018, y],
                [x + 0.052, m],
                [x + 0.018, Y],
                [x - 0.018, Y],
                [x - 0.052, m],
              ],
              -0.014,
              0.028,
              [],
              true,
            )
          }
        })
      }
      // Turned rings between the bars, as pale as they are (A47139).
      f.use('oak', 0x9c8262)
      for (let i = 0; i < 4; i++)
        for (const y of [0.62, 1.02, 1.42, 1.82, 2.22]) {
          const x = 0.09 + ((i + 0.5) * (w - 0.18)) / 4
          f.at(x, y + (i % 2) * 0.12, 0, 0, () =>
            f.slab(round(0, 0, 0.034, 14), -0.007, 0.014, [round(0, 0, 0.023, 12)], true),
          )
        }
    })
}

const potted = [
  [-0.98, 1.75],
  [1.02, 1.45],
] as const
function pots(f: Form) {
  for (const [x, z] of potted) {
    f.use('stucco', 0xa98a70)
    f.lathe(
      x,
      z,
      [
        [floor, 0.075],
        [floor + 0.12, 0.105],
        [floor + 0.12, 0.125],
        [floor + 0.165, 0.13],
        [floor + 0.165, 0.11],
        [floor + 0.14, 0.105],
        [floor + 0.14, 0],
      ],
      16,
    )
    shrub(f, {
      x,
      z,
      y: floor + 0.13,
      rx: 0.17,
      rz: 0.17,
      h: 0.42,
      leaf: 0.045,
      density: 900,
      colours: [0x33452a, 0x44583a, 0x576b45],
      crown: 0.8,
      foot: 0.5,
    })
  }
}
// Low wire netting before the bed at the left.
function fence(f: Form) {
  const line: P[] = [
    [-4.5, 0.2],
    [-4.35, 1.4],
    [-3.9, 2.5],
    [-3.2, 3.1],
    [-2.25, 3.3],
  ]
  f.use('metal', 0x5a605c)
  line.slice(1).forEach((b, i) => {
    const a = line[i],
      long = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.round(long / 0.085)
    const at = (t: number, y: number): XYZ => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t]
    f.bar(at(0, 0), at(0, 0.42), 0.014)
    f.bar(at(0, 0.38), at(1, 0.38), 0.005)
    f.bar(at(0, 0.03), at(1, 0.03), 0.004)
    for (let k = -4; k < n; k++)
      for (const s of [0, 1]) {
        const [p, q] = [k / n, (k + 4) / n]
        const [c, d] = [Math.max(0, p), Math.min(1, q)]
        const y = (t: number) => 0.03 + 0.35 * (s ? 1 - (t - p) / (q - p) : (t - p) / (q - p))
        f.bar(at(c, y(c)), at(d, y(d)), 0.0026)
      }
  })
}

// Broad-leaved shrubs at the left of the porch and before the ring, darker ones at its right.
export function oratoirePlants() {
  for (const [x, z, r, h] of [
    [-3.5, 1.75, 0.75, 0.95],
    [-2.75, 2.35, 0.7, 0.8],
    [-3.85, 0.7, 0.7, 0.9],
    [-2.15, 2.65, 0.4, 0.55],
  ])
    bush(x, z, r, h, 0, false, 1.5)
  for (const [x, z, r, h] of [
    [2.75, 2.0, 0.8, 1.7],
    [3.6, 1.3, 1.0, 2.3],
    [3.3, 2.75, 0.75, 1.2],
    [4.1, 0.2, 1.0, 2.6],
  ])
    bush(x, z, r, h, 0, false, 1.15)
  const roll = dice(80, 3)
  for (let i = 1; i < 9; i++) {
    const a = Math.PI + (i * Math.PI) / 9,
      r = ring.r + 1 + 0.25 * roll()
    bush(Math.cos(a) * r, ring.z + Math.sin(a) * r, 0.55 + 0.2 * roll(), 0.7 + 0.4 * roll())
  }
}
