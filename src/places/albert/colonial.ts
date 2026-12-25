import { Matrix4 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { painting } from '../../kit/paintings.ts'
import { colonial } from './colonialPlan.ts'

// Colonial Art (A148 on plate XI), over the quay. The entrance block follows
// A46139S, A46140S, A48001S and A48002S, laid flat with the cameras of
// tools/colonial.py, and the wings follow what the trees leave open there and
// in A45449. The river side is in no photograph we have: it repeats the court
// side on the outline of the plan.
//
// Everything stands in the frame of the front: u to the right as the court sees
// it, z out towards the court.
// Nearly neutral: red over blue 1.21, green between. Under the even sky of A46139S the walls are 1.12 of the
// sky, and in shade 1.0 to 1.2 (A45449, A46203S, A48001S). The cream they had, 1.5, was that of Indochina.
const cream = 0xcfcabe
// Painted timber, near black in A45449 and A46203S and only faintly brown in the sun.
const brown = 0x292420
const dark = 0x27221d
const both = [-1, 1]
type P2 = readonly [number, number]
const rect = (x0: number, x1: number, y0: number, y1: number) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
]
const { half, front, middle, wing, back, ridge } = colonial
const wall = front - wing // of the wings, behind the front
const rear = front - back
const ends = [middle - colonial.east, middle - colonial.west] as const
const wood = (f: Form, colour = brown, k = 1) => f.use('wood', colour, k * f.vary(0.1))

// Flat tiles in broken bond, sun-bleached to a grey tan (A48001S), each with its own lift and burn.
const burnt = [0x8b867d, 0x928c82, 0x827d75, 0x979084, 0x88827a, 0x8f887d, 0x7e7971]
type Slope = {
  rows: number
  at: (u: number, t: number) => XYZ // t runs from the top to the eave
  span: (t: number) => P2
  up: XYZ // away from the roof
}
function tiles(f: Form, { rows, at, span, up }: Slope, wide = 0.165) {
  const lift = (p: XYZ, h: number): XYZ => [p[0] + up[0] * h, p[1] + up[1] * h, p[2] + up[2] * h]
  for (let i = 0; i < rows; i++) {
    const t = i / rows,
      e = (i + 1) / rows,
      [l, r] = span((i + 0.5) / rows)
    const first = Math.floor(l / wide) - 1
    for (let k = first; k * wide < r; k++) {
      const a = Math.max(l, (k + (i % 2) / 2) * wide),
        b = Math.min(r, (k + 1 + (i % 2) / 2) * wide - 0.006)
      if (b - a < 0.02) continue
      f.use('tile', burnt[Math.floor(f.random() * burnt.length)], f.vary(0.07))
      const h = 0.021 + 0.007 * f.random(),
        skew = 0.006 * (f.random() - 0.5)
      const [p, q] = [lift(at(a, e), h + skew), lift(at(b, e), h - skew)]
      f.quad(p, q, lift(at(b, t), 0.006), lift(at(a, t), 0.006))
      f.quad(lift(at(a, e), 0), lift(at(b, e), 0), q, p)
    }
  }
  // A dark bed below, for the joints.
  f.use('tile', 0x41362f)
  const n = 44
  for (let i = 0; i < n; i++) {
    const [t, e] = [i / n, (i + 1) / n],
      [l, r] = span(t),
      [L, R] = span(e)
    f.quad(
      lift(at(L, e), -0.012),
      lift(at(R, e), -0.012),
      lift(at(r, t), -0.012),
      lift(at(l, t), -0.012),
    )
  }
}
// Rafters under an eave, with their pale sawn ends, and the boards they carry.
// Beyond the corners `c0` and `c1` of the wall they start at the hip, not at
// the wall. The wall goes on up to the boards.
function rafters(
  f: Form,
  u0: number,
  u1: number,
  wallZ: number,
  eaveZ: number,
  high: number,
  low: number,
  c0 = u0,
  c1 = u1,
  pitch = 0.36,
) {
  const n = Math.round((u1 - u0) / pitch)
  f.use('wood', 0x2b2420)
  f.quad([c0, high, wallZ], [c1, high, wallZ], [u1, low, eaveZ], [u0, low, eaveZ])
  f.use('plaster', 0x8d8474)
  f.quad(
    [c0, low - 0.35, wallZ - 0.004],
    [c1, low - 0.35, wallZ - 0.004],
    [c1, high, wallZ - 0.004],
    [c0, high, wallZ - 0.004],
  )
  for (let i = 0; i <= n; i++) {
    const u = u0 + ((u1 - u0) * i) / n
    const t = u < c0 ? (c0 - u) / (c0 - u0) : u > c1 ? (u - c1) / (u1 - c1) : 0
    if (t < 0.93) {
      wood(f, 0x4c3428)
      f.bar(
        [u, high + (low - high) * t - 0.05, wallZ + (eaveZ - wallZ) * t],
        [u, low - 0.05, eaveZ - 0.05],
        0.075,
        0.09,
      )
    }
    f.use('plaster', 0x61554a, f.vary(0.1))
    f.box(u, low - 0.105, eaveZ - 0.045, 0.07, 0.085, 0.012)
  }
}
// Moulding along the front, [out, height] from below.
function run(f: Form, a: number, b: number, z: number, profile: readonly P2[], turned = true) {
  for (let i = 1; i < profile.length; i++) {
    const [o, y] = profile[i - 1],
      [O, Y] = profile[i],
      k = turned ? 1 : 0
    f.quad([a - k * o, y, z + o], [b + k * o, y, z + o], [b + k * O, Y, z + O], [a - k * O, Y, z + O])
  }
}
const cornice = (y: number, h: number, out: number): P2[] => [
  [0, y],
  [out * 0.45, y + 0.01],
  [out * 0.5, y + h * 0.35],
  [out * 0.85, y + h * 0.45],
  [out, y + h * 0.5],
  [out, y + h * 0.95],
  [0, y + h],
]

// The entrance block below the eaves.
const window = { l: -1.18, r: 1.15, y0: 6.08, y1: 7.78 }
function block(f: Form) {
  const top = 8.75,
    { l, r, y0, y1 } = window,
    door = rect(-1.72, 1.78, -0.2, 4.45)
  const deep = -wall
  f.use('plaster', cream)
  const hole = [
    [l, y0],
    [r, y0],
    [r, y1 - 0.15],
    [r - 0.045, y1 - 0.045],
    [r - 0.15, y1],
    [l + 0.15, y1],
    [l + 0.045, y1 - 0.045],
    [l, y1 - 0.15],
  ]
  f.slab(rect(-half, half, -0.3, top), -0.32, 0.32, [door, hole])
  for (const s of both)
    f.at(s * half, 0, 0, -s * 90, () => {
      f.at(0, 0, 0, 0, () => {
        const flip = s > 0 ? [0, deep] : [-deep, 0]
        f.use('plaster', cream)
        f.quad([flip[0], -0.3, 0], [flip[1], -0.3, 0], [flip[1], top, 0], [flip[0], top, 0])
        f.use('plaster', cream, 0.98)
        run(f, flip[0], flip[1], 0, cornice(5.39, 0.12, 0.09), false)
        run(f, flip[0], flip[1], 0, cornice(5.98, 0.11, 0.08), false)
        run(f, flip[0], flip[1], 0, cornice(7.1, 0.22, 0.08), false)
        // The green belt turns the corner. Its carving is a cast, see colonialPlan.ts.
        f.use('tile', 0x4d5946)
        f.quad(
          [flip[0], 5.5, 0.012],
          [flip[1], 5.5, 0.012],
          [flip[1], 5.99, 0.012],
          [flip[0], 5.99, 0.012],
        )
      })
    })
  f.use('plaster', cream, 0.98)
  run(f, -half, half, 0, cornice(5.39, 0.12, 0.09))
  run(f, -half, half, 0, cornice(5.98, 0.11, 0.08))
  for (const [a, b] of [
    [-half, l - 0.02],
    [r + 0.02, half],
  ]) {
    run(f, a, b, 0, cornice(7.1, 0.22, 0.08))
  }
  // Green lattice fills the wall round the window up to the boards of the eave (A48001S).
  f.use('tile', 0x46534a)
  f.slab(
    [
      [-1.69, 7.3],
      [l - 0.03, 7.3],
      [l - 0.03, y1 - 0.1],
      [l + 0.1, y1 + 0.03],
      [r - 0.1, y1 + 0.03],
      [r + 0.03, y1 - 0.1],
      [r + 0.03, 7.3],
      [1.69, 7.3],
      [1.69, 9.26],
      [-1.69, 9.26],
    ],
    0,
    0.006,
  )
  // Rolled frame round the head of the window.
  f.use('plaster', cream, 0.95)
  f.tube(
    [
      [l - 0.02, 7.32, 0.03],
      [l - 0.02, y1 - 0.14, 0.03],
      [l + 0.03, y1 - 0.03, 0.03],
      [l + 0.14, y1 + 0.03, 0.03],
      [r - 0.14, y1 + 0.03, 0.03],
      [r - 0.03, y1 - 0.03, 0.03],
      [r + 0.02, y1 - 0.14, 0.03],
      [r + 0.02, 7.32, 0.03],
    ],
    0.045,
    10,
  )
  // Four lights between thick posts.
  f.use('pane', 0x7c8288)
  f.quad([l, y0, -0.17], [r, y0, -0.17], [r, y1, -0.17], [l, y1, -0.17])
  f.use('plaster', 0x2e3134)
  f.quad([l, y0, -0.3], [r, y0, -0.3], [r, y1, -0.3], [l, y1, -0.3])
  const holes = [0, 1, 2, 3].map((i) => {
    const w = (r - l) / 4,
      a = l + w * i + (i ? 0.055 : 0.06),
      b = l + w * (i + 1) - (i < 3 ? 0.055 : 0.06),
      t = y1 - 0.08
    return [
      [a, y0 + 0.09],
      [b, y0 + 0.09],
      [b, t - 0.06],
      [b - 0.02, t - 0.02],
      [b - 0.06, t],
      [a + 0.06, t],
      [a + 0.02, t - 0.02],
      [a, t - 0.06],
    ]
  })
  wood(f)
  f.slab(rect(l, r, y0, y1), -0.15, 0.05, holes)
  for (const i of [1, 2, 3]) {
    const x = l + ((r - l) * i) / 4
    wood(f)
    f.box(x, y0, -0.1, 0.085, y1 - y0 - 0.03, 0.06, 0.012)
    wood(f, brown, 1.12)
    f.box(x, y0, -0.065, 0.032, y1 - y0 - 0.03, 0.03, 0.008)
  }
  wood(f, brown, 1.05)
  f.box((l + r) / 2, y0, -0.08, r - l, 0.05, 0.1, 0.012)
  // Cream panels between timber struts that curve out to the eave.
  for (const s of both) {
    const c = s * 2.19
    f.use('plaster', cream, 0.99)
    f.slab(rect(c - 0.415, c + 0.415, 7.32, 8.29), 0, 0.02, [rect(c - 0.31, c + 0.31, 7.44, 8.17)])
    f.slab(rect(c - 0.29, c + 0.29, 7.46, 8.15), 0, 0.014)
    for (const u of [1.72, 2.72]) strut(f, s * u, 0)
    // The struts of the sides, and one set slantwise at the corner.
    f.at(s * half, 0, 0, -s * 90, () => {
      for (const d of [0.3, 1.5, 3, 4.5]) strut(f, s * d, 0)
    })
    f.at(s * half, 0, 0, -s * 45, () => strut(f, 0, -0.04, 1.42, 1.5))
  }
}
// A post on the wall whose head swings out in two steps to carry the eave.
function strut(f: Form, u: number, z: number, reach = 1, thick = 1) {
  f.at(u, 0, z, 90, () => {
    const out = (a: number, b: number) => [a * reach, b]
    wood(f)
    f.slab(
      [
        [0, 7.32],
        out(0.07, 7.32),
        out(0.08, 7.75),
        out(0.13, 7.98),
        out(0.27, 8.17),
        out(0.5, 8.26),
        out(0.55, 8.32),
        out(0.8, 8.39),
        out(0.82, 8.47),
        out(0.5, 8.56),
        [0, 8.8],
      ],
      -0.055 * thick,
      0.11 * thick,
      [],
      true,
    )
    wood(f, brown, 1.1)
    f.slab(
      [
        out(0.02, 8.0),
        out(0.12, 8.07),
        out(0.25, 8.23),
        out(0.48, 8.33),
        out(0.46, 8.37),
        out(0.22, 8.31),
        out(0.06, 8.18),
      ],
      -0.068 * thick,
      0.136 * thick,
      [],
      true,
    )
  })
}

// Roof of the block: one slope from ridge to eave on each side, a hipped skirt
// across the front, and the gable standing on it.
const roof = { top: 11.18, eave: 8.52, out: 1.23, side: 4.58, foot: 9.33, turn: 3.25 }
function gabled(f: Form) {
  const { top, eave, out, side, foot, turn } = roof,
    deep = -11.6 // where it dies into the long roof
  const fall = (top - eave) / side
  for (const s of both) {
    // Side slope. Below the beam its front edge follows the hip.
    const w = Math.hypot(side, top - eave)
    const edge = (t: number) => (t * side < turn ? -0.02 : ((t * side - turn) / (side - turn)) * out)
    const n = Math.hypot(1, fall)
    tiles(f, {
      rows: Math.round(w / 0.118),
      at: (k, t) => [s * side * t, top - (top - eave) * t, -s * k],
      span: (t) => (s > 0 ? [-edge(t), -deep] : [deep, edge(t)]),
      up: [(s * fall) / n, 1 / n, 0],
    })
    // Boards and rafters under the side eaves.
    f.at(s * half, 0, 0, -s * 90, () => {
      const [a, b] = s > 0 ? [-out, 7.2] : [-7.2, out]
      rafters(
        f,
        a,
        b,
        0,
        side - half,
        eave + fall * (side - half) - 0.05,
        eave - 0.03,
        s > 0 ? 0 : a,
        s > 0 ? b : 0,
      )
    })
  }
  const rise = foot - eave,
    slant = Math.hypot(out, rise)
  tiles(f, {
    rows: Math.round(slant / 0.118),
    at: (u, t) => [u, foot - rise * t, out * t],
    span: (t) => [-turn - (side - turn) * t, turn + (side - turn) * t],
    up: [0, out / slant, rise / slant],
  })
  rafters(f, -side + 0.1, side - 0.1, 0, out, foot - 0.1, eave - 0.03, -half, half)
  // Beam of pinkish grey terracotta with a round boss at every half metre (A46139S, A48001S).
  const clay = 0x7f7572
  f.use('tile', clay)
  f.box(0.03, 9.32, -0.08, 6.4, 0.22, 0.22, 0.02)
  f.use('tile', clay, 1.12)
  f.box(0.03, 9.5, -0.07, 6.4, 0.045, 0.27, 0.014)
  for (let i = 0; i < 10; i++) {
    const u = -2.33 + 0.518 * i
    f.use('tile', clay, 1.08)
    f.tube(
      [
        [u, 9.43, 0],
        [u, 9.43, 0.075],
      ],
      0.092,
      20,
    )
    disc(f, u, 9.43, 0.075, 0.092, clay)
  }
  // Pale bed of mortar where the tiles meet it.
  f.use('plaster', 0xa8a199)
  f.box(0.03, 9.315, 0.045, 6.4, 0.04, 0.06, 0.012)
  for (const s of both) {
    // Its ends are drums with a ringed face.
    const u = s * 3.52 + 0.03
    f.use('tile', clay, 0.95)
    f.tube(
      [
        [u, 9.53, -0.3],
        [u, 9.53, 0.09],
      ],
      0.145,
      28,
    )
    disc(f, u, 9.53, 0.09, 0.145, clay)
    disc(f, u, 9.53, 0.1, 0.09, clay)
    // Pedestal and jar.
    pedestal(f, s * 2.93 + 0.03, 9.36, -0.05, 0.33, 0.58)
    jar(f, s * 2.93 + 0.03, 9.92, -0.05)
  }
  pedestal(f, 0, 11.02, -0.12, 0.38, 0.69)
  jar(f, 0, 11.7, -0.12, 1.06)
  // The gable: a wall, a pale moulded rake and glazed tiles along the verge.
  const [w, y] = [2.72, 9.54]
  f.use('plaster', 0xaca498)
  f.slab(
    [
      [-w, y],
      [w, y],
      [0, 11.18],
    ],
    -0.16,
    0.16,
  )
  f.use('plaster', 0xc3bcb2)
  const rake = (inner: number, outer: number, z: number, d: number) => {
    // Measured up from the line of the slope, along the vertical.
    const k = (11.2 - y) / w
    const line = (o: number): P2[] => [
      [-(w + o / k), y],
      [0, 11.2 + o],
      [w + o / k, y],
    ]
    const [a, b] = [line(outer), line(inner)]
    f.slab(
      [a[0], a[1], a[2], b[2], b[1], b[0]].map((p) => [...p]),
      z,
      d,
    )
  }
  rake(-0.27, -0.03, 0, 0.055)
  f.use('plaster', 0xb2a799)
  rake(-0.14, -0.05, 0.05, 0.045)
  f.use('plaster', 0xcbc5bb)
  rake(-0.09, -0.02, 0.09, 0.04)
  f.box(0.03, 9.545, 0.02, 4.1, 0.065, 0.06, 0.01)
  // Verge tiles, blue green, lapped down the slope.
  for (const s of both) {
    const n = 17
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1.15) / n].map((t): P2 => [
        s * (w + 0.12) * t,
        11.26 - (11.26 - 9.55) * t,
      ])
      f.use('tile', [0x7a8584, 0x88928f, 0x707c7e, 0x8f968b][i % 4], f.vary(0.14))
      f.bar([a[0], a[1] - 0.02, 0.02], [b[0], b[1] + 0.012, 0.02], 0.1, 0.3)
    }
    f.use('tile', 0x70776a)
    f.tube(
      [
        [0, 11.27, 0.1],
        [s * (w + 0.1), 9.61, 0.1],
      ],
      0.045,
      8,
    )
    // Hips of the skirt.
    f.use('tile', 0x625852)
    f.tube(
      [
        [s * turn, foot + 0.04, 0],
        [s * (turn + side) * 0.5, (foot + eave) / 2 + 0.03, out / 2],
        [s * side, eave + 0.05, out],
      ],
      0.05,
      8,
    )
  }
  // Ridge running back into the long roof.
  f.use('tile', 0x757c6e)
  f.tube(
    [
      [0, 11.27, 0],
      [0, 11.27, deep],
    ],
    0.1,
    10,
  )
}
function disc(f: Form, u: number, y: number, z: number, r: number, colour: number) {
  f.use('tile', colour, 1.05)
  const p = (a: number, q: number, h: number): XYZ => [u + q * Math.cos(a), y + q * Math.sin(a), z + h]
  const n = 24
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i * 2 * Math.PI) / n, ((i + 1) * 2 * Math.PI) / n]
    f.quad(p(a, r, 0), p(b, r, 0), p(b, r * 0.86, 0.018), p(a, r * 0.86, 0.018))
    f.tri([u, y, z + 0.018], p(a, r * 0.86, 0.018), p(b, r * 0.86, 0.018))
  }
}
function pedestal(f: Form, u: number, y: number, z: number, w: number, h: number) {
  f.use('stone', 0x6d675d, f.vary(0.05))
  f.box(u, y, z, w * 0.88, h * 0.62, w * 0.88, 0.012)
  f.use('stone', 0x78726a, f.vary(0.05))
  f.box(u, y + h * 0.58, z, w * 1.06, h * 0.12, w * 1.06, 0.02)
  f.box(u, y + h * 0.7, z, w * 0.94, h * 0.3, w * 0.94, 0.03)
}
// Glazed jar with a flared mouth of eight petals.
function jar(f: Form, u: number, y: number, z: number, k = 1) {
  f.use('tile', 0x6d7260, f.vary(0.06))
  const p = [
    [0, 0.115],
    [0.03, 0.13],
    [0.1, 0.17],
    [0.18, 0.185],
    [0.26, 0.17],
    [0.33, 0.135],
    [0.39, 0.105],
    [0.43, 0.1],
    [0.48, 0.12],
    [0.53, 0.152],
    [0.56, 0.15],
    [0.54, 0.11],
    [0.46, 0.075],
  ]
  f.lathe(
    u,
    z,
    p.map(([h, r]) => [y + h * k, r * k]),
    56,
    0.055,
    8,
  )
  // A band of curled leaves round the belly.
  for (let i = 0; i < 8; i++)
    f.at(u, y, z, 45 * i + 22, () => {
      f.use('tile', 0x5f6553, f.vary(0.1))
      f.tube(
        [
          [-0.045, 0.1 * k, 0.168 * k],
          [-0.05, 0.2 * k, 0.186 * k],
          [0, 0.29 * k, 0.17 * k],
          [0.05, 0.2 * k, 0.186 * k],
          [0.045, 0.1 * k, 0.168 * k],
        ],
        0.013 * k,
        6,
      )
    })
}

// The canopy over the door: round tiles in glazed rows, hipped at both ends.
const canopy = { l: -1.62, r: 1.7, y: 5.24, eave: 4.6, out: 0.8, flare: 0.82 }
function porch(f: Form) {
  const { l, r, y, eave, out, flare } = canopy
  const bend = (t: number) => 1.55 * t - 0.55 * t * t // steep above, easing out
  const height = (t: number, edge: number) => y - (y - eave) * bend(t) + 0.1 * t * edge ** 6
  // Olive glaze, worn to ochre where the rolls catch the sun (A45449, A46139S).
  const lit = [0x7d7a56, 0x89835b, 0x726f50, 0x928a60, 0x7a7859]
  const point = (s: number, t: number, up = 0): XYZ => {
    // s runs from -1 to 1 along each course, wider at the eave.
    const c = (l + r) / 2,
      w = (r - l) / 2 + flare * t * (0.62 + 0.38 * t)
    return [c + s * w, height(t, Math.abs(s)) + up, 0.02 + out * t]
  }
  const n = 17,
    rows = 13,
    pitch = 2 / n
  for (let j = 0; j < rows; j++) {
    const [t, e] = [j / rows, (j + 1) / rows]
    for (let i = 0; i < n; i++) {
      const mid = -1 + pitch * (i + 0.5)
      // A half-round cover tile. Its lower end is wider and lies over the next one.
      const m = 8
      const rib = (k: number, down: number, wide: number, up: number) => {
        const c = Math.PI * (1 - k / m)
        return point(mid + pitch * wide * Math.cos(c), down, up + 0.07 * Math.sin(c))
      }
      f.use('tile', lit[Math.floor(f.random() * 5)], f.vary(0.13))
      for (let k = 0; k < m; k++) {
        f.quad(
          rib(k, e, 0.36, 0.018),
          rib(k + 1, e, 0.36, 0.018),
          rib(k + 1, t, 0.31, 0.002),
          rib(k, t, 0.31, 0.002),
        )
        // The end of the tile, open to the dark below.
        f.quad(
          rib(k, e, 0.31, 0),
          rib(k + 1, e, 0.31, 0),
          rib(k + 1, e, 0.36, 0.018),
          rib(k, e, 0.36, 0.018),
        )
      }
      // The channel beside it lies in shade, greener and steeped in dirt.
      const from = mid + pitch * 0.3
      if (i === n - 1) continue
      f.use('tile', 0x474d3e, f.vary(0.15))
      for (const [q, r, h, g] of [
        [0, 0.2, 0.004, -0.018],
        [0.2, 0.4, -0.018, 0.004],
      ])
        f.quad(
          point(from + pitch * q, e, h + 0.012),
          point(from + pitch * r, e, g + 0.012),
          point(from + pitch * r, t, g),
          point(from + pitch * q, t, h),
        )
    }
  }
  // Hanging tongues along the eave, blue grey.
  for (let i = 0; i < n; i++) {
    const s = -1 + pitch * (i + 0.5)
    const [x, h, z] = point(s, 1)
    const w = ((r - l) / 2 + flare) * pitch * 0.5
    f.use('tile', 0x5f665a, f.vary(0.14))
    f.slab(
      [
        [x - w * 0.95, h + 0.03],
        [x - w * 0.86, h - 0.03],
        [x - w * 0.5, h - 0.075],
        [x, h - 0.11],
        [x + w * 0.5, h - 0.075],
        [x + w * 0.86, h - 0.03],
        [x + w * 0.95, h + 0.03],
      ],
      z - 0.01,
      0.022,
      [],
      true,
    )
    const [a, b] = point(-1 + pitch * i, 1)
    if (i) disc(f, a, b + 0.03, z + 0.012, 0.052, 0x6d7363)
  }
  // Yellow ridge and hips. The sides below them fall back to the wall.
  f.use('tile', 0x776d49)
  f.box((l + r) / 2, y - 0.02, 0.08, r - l + 0.06, 0.15, 0.16, 0.03)
  for (const s of both) {
    const u = s < 0 ? l : r
    for (const h of [0.02, 0.105]) {
      f.use('tile', 0x776d49, f.vary(0.08))
      f.tube(
        [
          [u + s * (0.08 + 0.5 * h), y + h, 0],
          [u + s * (0.08 + 0.5 * h), y + h, 0.17],
        ],
        0.068,
        14,
      )
    }
    f.use('tile', 0x716845)
    const hip = Array.from({ length: 9 }, (_, i) => point(s, i / 8, 0.055))
    f.tube(hip, 0.052, 10)
    // Side slope, in the same tiles, seen only edgewise.
    for (let i = 0; i < 8; i++) {
      const [a, b] = [i / 8, (i + 1) / 8]
      f.use('tile', lit[i % 5], 0.9)
      const [p, q] = [point(s, a), point(s, b)]
      const list: XYZ[] = [q, [q[0], q[1], 0], [p[0], p[1], 0], p]
      s > 0 ? f.quad(list[0], list[1], list[2], list[3]) : f.quad(list[3], list[2], list[1], list[0])
    }
    // Carved brackets step out below each end.
    f.use('wood', dark)
    const g = (a: number, b: number) => [(s < 0 ? -1.72 : 1.78) + s * a, b]
    f.slab(
      [
        g(0, 3.55),
        g(0.035, 3.52),
        g(0.06, 3.62),
        g(0.12, 3.72),
        g(0.2, 3.76),
        g(0.21, 3.86),
        g(0.13, 3.9),
        g(0.12, 3.97),
        g(0.22, 4.03),
        g(0.33, 4.1),
        g(0.34, 4.18),
        g(0.47, 4.22),
        g(0.49, 4.31),
        g(0.6, 4.35),
        g(0.66, 4.48),
        g(0.7, 4.56),
        g(0, 4.7),
      ],
      0,
      0.14,
      [],
      true,
    )
    f.slab([g(0, 4.0), g(0.3, 4.2), g(0.55, 4.5), g(0, 4.6)], 0.14, 0.5, [], true)
  }
  // Boards below the tiles.
  f.use('wood', 0x221c18)
  const [a, b, c, d] = [point(-1, 1, -0.06), point(1, 1, -0.06), point(1, 0, -0.55), point(-1, 0, -0.55)]
  f.quad(d, c, b, a)
}

// Carved door case of dark timber, with room for the glazed panels.
function doorCase(f: Form) {
  const [L, R] = [-1.72, 1.78],
    inner = [-1.15, 1.2],
    open = [-0.79, 0.85]
  wood(f, dark)
  // Head: a wide tablet in a frame, then the beam.
  f.slab(rect(L, R, 2.94, 4.5), -0.1, 0.18, [
    rect(-1.14, 1.18, 3.47, 4.41),
    rect(-0.8, 0.85, 3.07, 3.35),
  ])
  f.use('wood', 0x211c18)
  f.quad([L, 2.9, 0.0], [R, 2.9, 0.0], [R, 4.5, 0.0], [L, 4.5, 0.0])
  // Dark up to the boards of the roof (A46139S).
  wood(f, dark, 0.9)
  f.slab(rect(L, R, 4.49, 4.76), 0, 0.08)
  for (const [y, h, o] of [
    [3.4, 0.05, 0.11],
    [2.94, 0.06, 0.13],
    [4.44, 0.06, 0.11],
  ]) {
    wood(f, dark, 1.15)
    f.box((L + R) / 2, y, o / 2 + 0.04, R - L, h, o, 0.012)
  }
  for (const s of both) {
    const [a, b] = s < 0 ? [L, inner[0]] : [inner[1], R]
    const c = s < 0 ? -1.425 : 1.505
    // Outer pilaster with an upright strip of green fret.
    wood(f, dark)
    f.slab(rect(a, b, 0.72, 4.45), 0, 0.19, [
      rect(c - 0.135, c + 0.135, 0.88, 2.97),
      rect(c - 0.14, c + 0.14, 3.06, 3.34),
    ])
    f.use('wood', 0x211c18)
    f.quad([a, 0.7, 0.13], [b, 0.7, 0.13], [b, 3.45, 0.13], [a, 3.45, 0.13])
    wood(f, dark, 1.12)
    f.slab(rect(c - 0.165, c + 0.165, 0.85, 3), 0.19, 0.012, [rect(c - 0.137, c + 0.137, 0.878, 2.972)])
    f.slab(rect(c - 0.17, c + 0.17, 3.03, 3.37), 0.19, 0.012, [rect(c - 0.142, c + 0.142, 3.058, 3.342)])
    // Plinth.
    const m = (a + b) / 2 + s * 0.05,
      w = b - a + 0.16
    wood(f, dark, 1.05)
    f.slab(rect(m - w / 2, m + w / 2, 0.17, 0.77), 0, 0.27, [rect(m - 0.27, m + 0.27, 0.42, 0.64)])
    f.use('tile', 0x333d30)
    f.quad(
      [m - 0.28, 0.41, 0.245],
      [m + 0.28, 0.41, 0.245],
      [m + 0.28, 0.65, 0.245],
      [m - 0.28, 0.65, 0.245],
    )
    fretwork(f, m, 0.53, 0.25, 0.5, 0.19)
    for (const [y, h, o] of [
      [0.72, 0.05, 0.31],
      [0.78, 0.045, 0.29],
      [0.14, 0.07, 0.31],
    ]) {
      wood(f, dark, 1.12)
      f.box(m, y, o / 2, w + 0.05, h, o, 0.012)
    }
    f.use('stone', 0xb1a698)
    f.box(m, -0.02, 0.17, w + 0.14, 0.17, 0.42, 0.015)
    // Inner post, lighter and worn, moulded in three shallow steps.
    const [p, q] = s < 0 ? [inner[0], open[0]] : [open[1], inner[1]]
    f.use('wood', 0x332a23, 0.95)
    f.box((p + q) / 2, 0.02, 0.02, q - p, 2.93, 0.16, 0.012)
    f.use('wood', 0x3b3028, 0.95)
    f.box((p + q) / 2, 0.02, 0.09, (q - p) * 0.62, 2.9, 0.06, 0.014)
    f.box(s < 0 ? open[0] - 0.02 : open[1] + 0.02, 0.02, 0.0, 0.05, 2.9, 0.26, 0.01)
    // Hanging bracket: a chain of turned drops under a scroll.
    const u = s * 1.475 + 0.01
    f.at(u, 0, 0.19, 90, () => {
      wood(f, dark, 1.1)
      f.slab(
        [
          [0, 3.62],
          [0.05, 3.64],
          [0.07, 3.8],
          [0.05, 3.88],
          [0.12, 3.98],
          [0.1, 4.08],
          [0.2, 4.2],
          [0.3, 4.33],
          [0.42, 4.42],
          [0.44, 4.52],
          [0, 4.52],
        ],
        -0.05,
        0.1,
        [],
        true,
      )
      for (const [x, y, r] of [
        [0.05, 3.62, 0.032],
        [0.085, 3.76, 0.055],
        [0.09, 3.92, 0.05],
        [0.13, 4.05, 0.055],
        [0.24, 4.22, 0.05],
      ])
        f.tube(
          [
            [x, y, -0.075],
            [x, y, 0.075],
          ],
          r,
          12,
        )
    })
  }
  // Two leaves folded back against the sides, and the stairs between dim walls.
  const deep = -7.75
  f.use('plaster', 0x1c1815)
  for (const s of both) {
    const u = s < 0 ? -0.95 : 1
    s < 0
      ? f.quad([u, 0, 0], [u, 0, deep], [u, 4, deep], [u, 4, 0])
      : f.quad([u, 0, deep], [u, 0, 0], [u, 4, 0], [u, 4, deep])
    wood(f, 0x211812)
    f.box(s < 0 ? open[0] + 0.0 : open[1] - 0.0, 0.03, -0.75, 0.05, 2.85, 0.95, 0.008)
  }
  f.use('plaster', 0x1e1a16)
  f.quad([-0.95, 4, 0], [1, 4, 0], [1, 4, deep], [-0.95, 4, deep])
  f.quad([-0.95, 0, deep], [1, 0, deep], [1, 4, deep], [-0.95, 4, deep])
  f.use('stone', 0x81776a)
  f.quad([-1.72, 0.012, 0.3], [1.78, 0.012, 0.3], [1.78, 0.012, -2.5], [-1.72, 0.012, -2.5])
  for (let i = 0; i < 9; i++) {
    f.use('stone', 0x38322b, f.vary(0.05))
    f.box(
      0.025,
      0,
      -2.4 - 0.3 * i - (deep + 2.4 + 0.3 * i) / -2,
      1.94,
      0.155 * (i + 1),
      -(deep + 2.4 + 0.3 * i),
      0.012,
    )
  }
}
// Small interlaced fret, for the plinths.
function fretwork(f: Form, u: number, y: number, z: number, w: number, h: number) {
  const n = Math.round(w / 0.085)
  f.use('tile', 0x66755a)
  for (let i = 0; i <= n; i++)
    for (const s of both) {
      const x = u - w / 2 + (w * i) / n
      const [a, b] = [x - s * h * 0.42, x + s * h * 0.42].map((q) =>
        Math.max(u - w / 2, Math.min(u + w / 2, q)),
      )
      if (Math.abs(b - a) > 0.02)
        f.bar(
          [a, y - h / 2, z + 0.004 * s],
          [b, y - h / 2 + Math.abs(b - a) / 0.84, z + 0.004 * s],
          0.014,
          0.018,
        )
    }
}

// The long building over the quay. Both long sides are alike.
const post = [5.95, 8.55, 11.05] // galleries: outwards from the middle
const level = { plinth: 1, sill: 1.32, head: 4.3, ledge: 5.62, rail: 6.15, eave: 8.76 }
function side(f: Form, court: boolean) {
  const [l, r] = ends
  f.use('plaster', cream, 0.98)
  // Windows of the ground floor, in pairs outside the entrance.
  const bays: P2[] = both.flatMap((s) =>
    (
      [
        [3.1, 5.17],
        [6.2, 8.3],
        [8.75, 10.42],
      ] as P2[]
    ).map(([a, b]): P2 => (s > 0 ? [a, b] : [-b, -a])),
  )
  if (!court) bays.push([-2.1, -0.2], [0.2, 2.1])
  const upper: P2[] = both.map((s): P2 => (s > 0 ? [11.35, 12.95] : [-12.95, -11.35]))
  const gallery: P2[] = both.map((s): P2 => (s > 0 ? [half - 0.1, 10.92] : [-10.92, -half + 0.1]))
  if (!court) gallery.splice(0, 2, [-10.92, 10.92])
  f.slab(rect(l, r, -7, 8.95), -0.35, 0.35, [
    ...bays.map(([a, b]) => rect(a, b, level.sill, level.head)),
    ...upper.map(([a, b]) => rect(a, b, 7.62, 8.8)),
    ...gallery.map(([a, b]) => rect(a, b, level.ledge - 0.02, 8.85)),
  ])
  for (const [a, b] of bays) casement(f, a, b)
  for (const [a, b] of upper) {
    f.use('plaster', 0x2a2623)
    f.quad([a, 7.6, -0.3], [b, 7.6, -0.3], [b, 8.85, -0.3], [a, 8.85, -0.3])
    wood(f)
    f.slab(
      rect(a, b, 7.62, 8.8),
      -0.22,
      0.05,
      [0, 1, 2].map((i) =>
        rect(a + ((b - a) * i) / 3 + 0.04, a + ((b - a) * (i + 1)) / 3 - 0.04, 7.68, 8.76),
      ),
    )
  }
  f.use('plaster', cream, 0.97)
  // Plinth, and the mouldings of the end bays.
  run(f, l, r, 0, [
    [0.14, -7],
    [0.14, 0.74],
    [0.11, 0.78],
    [0.11, 0.88],
    [0.05, 0.93],
    [0.05, 1],
    [0, 1.02],
  ])
  run(f, l, r, 0, [
    [0, 1.2],
    [0.04, 1.21],
    [0.04, 1.26],
    [0, 1.27],
  ])
  for (const s of both) {
    const [a, b] = s > 0 ? [10.92, r] : [l, -10.92]
    for (const [y, h, o] of [
      [5.56, 0.15, 0.1],
      [6.17, 0.08, 0.06],
      [7.38, 0.2, 0.09],
    ])
      run(f, a, b, 0, cornice(y, h, o))
    if (!court) {
      f.use('tile', 0x66755c)
      f.quad([a, 5.7, 0.02], [b, 5.7, 0.02], [b, 6.18, 0.02], [a, 6.18, 0.02])
      f.use('plaster', cream, 0.97)
    }
  }
  // Ledge of the galleries on its cornice.
  const spans: P2[] = court
    ? [
        [half, 11.12],
        [-11.12, -half],
      ]
    : [[-11.12, 11.12]]
  for (const [a, b] of spans) {
    f.use('plaster', cream)
    f.box((a + b) / 2, 5.2, 0.05, b - a, 0.43, 0.42, 0.015)
    f.use('plaster', cream, 0.95)
    run(f, a, b, 0, [
      [0, 4.98],
      [0.1, 5.02],
      [0.12, 5.1],
      [0.2, 5.14],
      [0.22, 5.2],
      [0.26, 5.21],
    ])
    rail(f, a, b)
  }
  // Inside: a dim loggia with doors in its back wall.
  const deep = -2.7
  f.use('plaster', 0x6f6354)
  const [a, b] = [-10.92, 10.92]
  f.quad([a, 5.5, deep], [b, 5.5, deep], [b, 8.95, deep], [a, 8.95, deep])
  f.use('plaster', 0x8b7e6c)
  f.quad([a, 5.55, -0.3], [b, 5.55, -0.3], [b, 5.55, deep], [a, 5.55, deep])
  f.use('wood', 0x3a2a21)
  f.quad([a, 8.86, deep], [b, 8.86, deep], [b, 8.86, 0], [a, 8.86, 0])
  f.use('plaster', 0x7b6e5d)
  f.quad([a, 5.5, 0], [a, 5.5, deep], [a, 8.95, deep], [a, 8.95, 0])
  f.quad([b, 5.5, deep], [b, 5.5, 0], [b, 8.95, 0], [b, 8.95, deep])
  for (const s of both)
    for (const u of court ? [4.35, 7.2, 9.7] : [1.6, 4.35, 7.2, 9.7]) {
      f.use('pane', 0x34373a)
      f.quad(
        [s * u - 0.7, 5.56, deep + 0.03],
        [s * u + 0.7, 5.56, deep + 0.03],
        [s * u + 0.7, 7.9, deep + 0.03],
        [s * u - 0.7, 7.9, deep + 0.03],
      )
      wood(f)
      f.slab(rect(s * u - 0.8, s * u + 0.8, 5.56, 8), deep + 0.03, 0.05, [
        rect(s * u - 0.7, s * u - 0.03, 5.66, 7.9),
        rect(s * u + 0.03, s * u + 0.7, 5.66, 7.9),
      ])
    }
  for (const s of both) for (const u of court ? post : [1.5, ...post]) pillar(f, s * Math.min(u, 10.85))
  // Plate over the posts.
  for (const [p, q] of gallery) {
    wood(f)
    f.box((p + q) / 2, 8.42, -0.14, q - p, 0.2, 0.17, 0.012)
    wood(f, brown, 0.9)
    f.box((p + q) / 2, 8.12, -0.14, q - p, 0.07, 0.07, 0.008)
  }
}
// Timber post with stepped brackets left and right and out to the eave.
function pillar(f: Form, u: number) {
  wood(f)
  f.box(u, 5.6, -0.12, 0.17, 2.85, 0.17, 0.018)
  wood(f, brown, 1.08)
  f.box(u, 5.6, -0.12, 0.24, 0.28, 0.24, 0.02)
  f.box(u, 7.62, -0.12, 0.22, 0.06, 0.22, 0.01)
  for (const s of both) {
    const g = (a: number, b: number) => [u + s * a, b]
    wood(f)
    f.slab(
      [
        g(0.07, 7.7),
        g(0.13, 7.72),
        g(0.17, 7.82),
        g(0.26, 7.86),
        g(0.29, 7.95),
        g(0.4, 7.99),
        g(0.43, 8.08),
        g(0.56, 8.13),
        g(0.57, 8.2),
        g(0.07, 8.2),
      ],
      -0.165,
      0.09,
      [],
      true,
    )
  }
  f.at(u, 0, -0.04, 90, () => {
    wood(f)
    f.slab(
      [
        [0, 7.9],
        [0.1, 7.95],
        [0.18, 8.1],
        [0.4, 8.24],
        [0.62, 8.38],
        [0.9, 8.6],
        [0.9, 8.68],
        [0, 8.86],
      ],
      -0.05,
      0.1,
      [],
      true,
    )
  })
}
// Open rail of thin bars in a key pattern.
function rail(f: Form, a: number, b: number) {
  const z = -0.08,
    n = Math.max(1, Math.round((b - a) / 0.86)),
    w = (b - a) / n
  for (const [y, h] of [
    [6.14, 0.055],
    [5.98, 0.03],
    [5.68, 0.035],
  ]) {
    wood(f, 0x6b4636)
    f.box((a + b) / 2, y, z, b - a, h, 0.05, 0.008)
  }
  for (let i = 0; i < n; i++) {
    const u = a + w * i
    wood(f, 0x6b4636)
    f.box(u, 5.6, z, 0.05, 0.56, 0.05, 0.006)
    for (const k of [0.32, 0.68]) f.box(u + w * k, 5.7, z, 0.028, 0.44, 0.028)
    f.box(u + w * 0.5, 5.83, z, w * 0.36, 0.028, 0.028)
  }
}
// Tall casement: carved panel below, glass, then a row of small latticed panes.
function casement(f: Form, a: number, b: number) {
  const { sill, head } = level,
    z = -0.2
  // Raised frame round the opening.
  f.use('plaster', cream, 1.01)
  f.slab(
    [
      [a - 0.19, sill],
      [a - 0.19, head + 0.18],
      [b + 0.19, head + 0.18],
      [b + 0.19, sill],
      [b, sill],
      [b, head],
      [a, head],
      [a, sill],
    ],
    0,
    0.035,
  )
  f.use('pane', 0x3d4144)
  f.quad([a, 2.05, z - 0.06], [b, 2.05, z - 0.06], [b, head, z - 0.06], [a, head, z - 0.06])
  f.use('plaster', 0x27221e)
  f.quad([a, sill, z - 0.1], [b, sill, z - 0.1], [b, head, z - 0.1], [a, head, z - 0.1])
  const n = Math.max(2, Math.round((b - a) / 0.5)),
    w = (b - a) / n
  const glass = Array.from({ length: n }, (_, i) =>
    rect(a + w * i + 0.055, a + w * (i + 1) - 0.055, 2.16, 3.68),
  )
  const small = Array.from({ length: 2 * n }, (_, i) =>
    rect(a + (w * i) / 2 + 0.03, a + (w * (i + 1)) / 2 - 0.03, 3.86, head - 0.07),
  )
  wood(f, 0x55301f)
  f.slab(rect(a, b, 2.04, head), z - 0.05, 0.06, [...glass, ...small])
  for (const [y, h, o] of [
    [3.74, 0.07, 0.05],
    [2.04, 0.06, 0.04],
  ]) {
    wood(f, 0x613823)
    f.box((a + b) / 2, y, z + o / 2, b - a, h, o, 0.008)
  }
  for (let i = 0; i < 2 * n; i++) {
    const u = a + (w * (i + 0.5)) / 2
    wood(f, 0x55301f)
    f.box(u, 3.86, z - 0.02, 0.018, head - 3.93, 0.02)
    f.box(u, 4.03, z - 0.02, w / 2 - 0.06, 0.018, 0.02)
  }
  // Lower panels.
  wood(f, 0x55301f)
  f.box((a + b) / 2, sill, z - 0.05, b - a, 2.06 - sill, 0.07)
  for (let i = 0; i < n; i++) {
    const [p, q] = [a + w * i + 0.05, a + w * (i + 1) - 0.05]
    wood(f, 0x6a3d28)
    f.slab(rect(p, q, sill + 0.08, 1.96), z - 0.015, 0.02, [rect(p + 0.04, q - 0.04, sill + 0.12, 1.92)])
    wood(f, 0x5e3524)
    f.box((p + q) / 2, sill + 0.17, z - 0.005, q - p - 0.16, 1.7 - sill, 0.02, 0.008)
  }
  f.use('plaster', cream, 0.98)
  f.box((a + b) / 2, sill - 0.09, 0.02, b - a + 0.3, 0.1, 0.16, 0.012)
}
// The long roof. Its slope is steep below the ridge and eases out to the eave,
// read along the hip in A46140S.
const curve: P2[] = [
  [0, 13.36],
  [0.07, 12.62],
  [0.15, 11.95],
  [0.25, 11.48],
  [0.48, 10.7],
  [0.74, 9.8],
  [1, level.eave],
]
function drop(t: number) {
  const i = Math.max(
    1,
    curve.findIndex(([a]) => a >= t),
  )
  const [[a, p], [b, q]] = [curve[i - 1], curve[i]]
  return p + ((q - p) * (t - a)) / (b - a)
}
function longRoof(f: Form) {
  const over = 1.3,
    [l, r] = [ends[0] - over, ends[1] + over],
    [rl, rr] = [middle - ridge.east, middle - ridge.west],
    rz = front - ridge.z
  const [near, far] = [wall + over, rear - over]
  for (const [z, s] of [
    [near, 1],
    [far, -1],
  ] as const) {
    const run = Math.abs(z - rz)
    tiles(f, {
      rows: 74,
      at: (k, t) => [s * k, drop(t), rz + s * run * t],
      span: (t) => {
        const [a, b] = [rl + (l - rl) * t, rr + (r - rr) * t]
        return s > 0 ? [a, b] : [-b, -a]
      },
      up: [0, 0.86, s * 0.5],
    })
  }
  for (const s of both) {
    const [e, top] = s > 0 ? [r, rr] : [l, rl]
    tiles(f, {
      rows: 60,
      at: (k, t) => [top + (e - top) * t, drop(t), -s * k],
      span: (t) => {
        const [a, b] = [-(rz + (near - rz) * t), -(rz + (far - rz) * t)]
        return s > 0 ? [a, b] : [-b, -a]
      },
      up: [s * 0.7, 0.7, 0],
    })
    for (const z of [near, far]) {
      const path: XYZ[] = Array.from({ length: 22 }, (_, i) => {
        const t = i / 21
        return [
          top + (e - top) * t,
          drop(t) + 0.08 + 0.1 * Math.max(0, t - 0.8) * 5 * (t - 0.8),
          rz + (z - rz) * t,
        ]
      })
      f.use('tile', 0x7f8676)
      f.tube(path, 0.115, 10)
      f.use('tile', 0x8d9381)
      f.tube(
        path.map(([x, y, q]) => [x, y + 0.1, q]),
        0.06,
        8,
      )
    }
    // Post at the end of the ridge.
    f.use('tile', 0x7b8274)
    f.box(top, 13.3, rz, 0.2, 0.5, 0.22, 0.03)
  }
  const n = Math.round((rr - rl) / 0.42)
  for (let i = 0; i < n; i++) {
    f.use('tile', [0x7a8274, 0x878d7a, 0x70786c][i % 3], f.vary(0.13))
    f.box(rl + ((rr - rl) * (i + 0.5)) / n, 13.3, rz, (rr - rl) / n - 0.008, 0.27, 0.19, 0.02)
  }
  f.use('tile', 0x71796c)
  f.tube(
    [
      [rl, 13.58, rz],
      [rr, 13.58, rz],
    ],
    0.075,
    10,
  )
  // Eaves, seen from below.
  const high = 9.25
  f.at(0, 0, 0, 0, () => {
    rafters(f, l + 0.1, r - 0.1, wall, near, high, level.eave - 0.04, ...ends)
  })
  f.at(0, 0, 0, 180, () =>
    rafters(f, -r + 0.1, -l - 0.1, -rear, -far, high, level.eave - 0.04, -ends[1], -ends[0]),
  )
  for (const s of both)
    f.at(s > 0 ? ends[1] : ends[0], 0, 0, -s * 90, () => {
      const [a, b] = s > 0 ? [-near, -far] : [far, near]
      rafters(
        f,
        a + 0.1,
        b - 0.1,
        0,
        over,
        high,
        level.eave - 0.04,
        s > 0 ? -wall : rear,
        s > 0 ? -rear : wall,
      )
    })
}
// Short ends of the long building, plain with the same mouldings, and the
// five-sided bay on the river. Both are inferred from the plan.
function rest(f: Form) {
  f.at(0, 0, wall, 0, () => side(f, true))
  f.at(0, 0, rear, 180, () => {
    side(f, false)
    f.use('plaster', cream, 0.97)
    const bay: P2[] = [
      [-3.4, 0],
      [-1.75, 2.1],
      [1.75, 2.1],
      [3.4, 0],
    ]
    for (let i = 1; i < 4; i++) {
      const [[a, b], [c, d]] = [bay[i - 1], bay[i]],
        w = Math.hypot(c - a, d - b)
      f.at(a, 0, b, (Math.atan2(d - b, c - a) * 180) / -Math.PI, () => {
        f.use('plaster', cream, 0.97)
        f.slab(rect(0, w, -7, 5.5), -0.3, 0.3, [
          rect(w / 2 - 0.75, w / 2 + 0.75, level.sill, level.head),
        ])
        casement(f, w / 2 - 0.75, w / 2 + 0.75)
        run(f, 0, w, 0, cornice(5.35, 0.27, 0.16))
      })
    }
    f.use('zinc', 0x8e9088)
    f.quad([-3.5, 5.62, 0], [-1.8, 5.62, 2.25], [1.8, 5.62, 2.25], [3.5, 5.62, 0])
  })
  for (const s of both)
    f.at(s > 0 ? ends[1] : ends[0], 0, 0, -s * 90, () => {
      const [a, b] = s > 0 ? [-wall, -rear] : [rear, wall]
      f.use('plaster', cream, 0.98)
      const m = (a + b) / 2
      const doors: P2[] = [
        [m - 0.85, m + 0.85],
        [a + 1.4, a + 2.9],
        [b - 2.9, b - 1.4],
      ]
      f.slab(
        rect(a, b, -7, 8.95),
        -0.35,
        0.35,
        doors.map(([p, q]) => rect(p, q, level.sill, level.head)),
      )
      for (const [p, q] of doors) casement(f, p, q)
      f.use('plaster', cream, 0.97)
      run(f, a, b, 0, [
        [0.14, -7],
        [0.14, 0.74],
        [0.11, 0.78],
        [0.11, 0.88],
        [0.05, 0.93],
        [0.05, 1],
        [0, 1.02],
      ])
      for (const [y, h, o] of [
        [5.56, 0.15, 0.1],
        [6.17, 0.08, 0.06],
        [7.38, 0.2, 0.09],
      ])
        run(f, a, b, 0, cornice(y, h, o))
      f.use('tile', 0x66755c)
      f.quad([a, 5.7, 0.02], [b, 5.7, 0.02], [b, 6.18, 0.02], [a, 6.18, 0.02])
    })
}

export const colonialFrame = () =>
  new Matrix4()
    .makeRotationY((-colonial.bearing * Math.PI) / 180)
    .setPosition(colonial.x, 0, colonial.z)
    .multiply(new Matrix4().makeRotationY(Math.PI).setPosition(middle, 0, front))
export function colonialPavilion() {
  const f = new Form(148)
  block(f)
  gabled(f)
  porch(f)
  doorCase(f)
  rest(f)
  longRoof(f)
  return f
}
// The stained glass at the head of the stairs, as far as A46139S shows it.
export const colonialGlass = () =>
  painting(
    'colonial-glass',
    rect(-0.84, 0.35, 1.5, 3.32).map(([a, b]): [number, number] => [a, b]),
    0,
    0,
    -7.7,
    { tone: 0xb9b6a6 },
  )
