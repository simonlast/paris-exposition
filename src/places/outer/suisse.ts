import { Form, type XYZ } from '../cours/form.ts'
import { chair } from './autricheGarden.ts'
import { shrub } from './shrub.ts'
import { slates } from './slates.ts'
import {
  beam,
  beds,
  benches,
  deep,
  eave,
  floor,
  mouth,
  poles,
  pots,
  seats,
  sill,
  slatBench,
  slope,
  wall,
  wide,
} from './suissePlan.ts'

// The house of Swiss tourism: shingled walls that curve out under a great shingled roof, a white
// beam round the house with a row of framed pictures above it, and green lattice benches. After
// photograph 00159149 of the ministry, and plate A45553, which shows its east side in colour.
const white = 0xe6e2d6
const shingles = [0x9a8a70, 0x9f9076, 0x94846a, 0xa3957c, 0x978870, 0x8f8068]
const roofing = [0x8f887c, 0x959082, 0x898275, 0x9a9284, 0x8d867b, 0x857e73]
const green = 0x71907b
const curtain = 0xefeade
const dark = 0x2c2a26

export function suisse() {
  const f = new Form(81)
  // Each side in its own frame: x from its left end as seen from outside, z towards the viewer.
  f.at(0, 0, 0, 0, () => front(f))
  f.at(wide, 0, -deep, 180, () => front(f))
  f.at(0, 0, -deep, 90, () => side(f))
  f.at(wide, 0, 0, -90, () => side(f))
  roof(f)
  closed(f)
  garden(f)
  return f
}

// Rows of narrow shingles between two edges that may lean. `path` runs up the wall and gives how
// far each height stands out from it.
function cladding(
  f: Form,
  left: (out: number) => number,
  right: (out: number) => number,
  path: readonly (readonly [number, number])[],
) {
  const gauge = 0.082
  const lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]))
  const long = lengths.reduce((a, b) => a + b, 0)
  const at = (t: number): [number, number] => {
    let k = 0
    while (k < lengths.length - 1 && t > lengths[k]) t -= lengths[k++]
    const u = t / lengths[k]
    return [
      path[k][0] + (path[k + 1][0] - path[k][0]) * u,
      path[k][1] + (path[k + 1][1] - path[k][1]) * u,
    ]
  }
  const rows = Math.max(1, Math.round(long / gauge))
  for (let row = 0; row < rows; row++) {
    const [o0, y0] = at((row * long) / rows)
    const [o1, y1] = at(((row + 1) * long) / rows)
    const [l0, r0, l1, r1] = [left(o0), right(o0), left(o1), right(o1)]
    let x = l0 - 0.07 * f.random()
    while (x < r0 - 0.005) {
      const w = 0.05 + 0.04 * f.random()
      const [a, b] = [Math.max(l0, x), Math.min(r0, x + w - 0.004)]
      x += w
      if (b - a < 0.006) continue
      const lift = 0.011 + 0.006 * f.random()
      const low = y0 - 0.006 * f.random()
      const top = (e: number) => l1 + ((e - l0) / (r0 - l0)) * (r1 - l1)
      f.use('wood', shingles[Math.floor(f.random() * shingles.length)], f.vary(0.05))
      f.quad(
        [a, low, o0 + lift],
        [b, low, o0 + lift],
        [top(b), y1, o1 + 0.004],
        [top(a), y1, o1 + 0.004],
      )
      f.quad([a, low, o0 - 0.004], [b, low, o0 - 0.004], [b, low, o0 + lift], [a, low, o0 + lift])
      f.quad(
        [b, low, o0 - 0.004],
        [top(b), y1, o1 - 0.004],
        [top(b), y1, o1 + 0.004],
        [b, low, o0 + lift],
      )
    }
  }
}
const upright = (from: number, to: number) =>
  [
    [0, from],
    [0, to],
  ] as const
// The wall beyond the beam curves out to the eaves.
const cove = Array.from({ length: 10 }, (_, i): [number, number] => {
  const a = (i / 9) * (Math.PI / 2)
  return [0.66 * (1 - Math.cos(a)), 2.3 + 0.7 * Math.sin(a)]
})

// A window: white frame, bars, curtains behind and dark beyond. x from a to b, y from c to d.
function glazing(
  f: Form,
  a: number,
  b: number,
  c: number,
  d: number,
  lights: number,
  { cross = false, drawn = 0.75, z = 0 } = {},
) {
  const [w, h] = [b - a, d - c]
  f.use('wood', white)
  for (const y of [c, d - 0.055]) f.box((a + b) / 2, y, z - 0.03, w, 0.055, 0.1, 0.006)
  for (let i = 0; i <= lights; i++) {
    const x = a + 0.028 + (i * (w - 0.056)) / lights
    f.box(x, c + 0.05, z - 0.03, i % lights ? 0.05 : 0.056, h - 0.1, 0.09, 0.006)
  }
  if (cross) f.box((a + b) / 2, c + h * 0.7, z - 0.035, w - 0.1, 0.028, 0.05)
  f.use('pane', 0xdfe8e6)
  f.quad([a, c, z - 0.045], [b, c, z - 0.045], [b, d, z - 0.045], [a, d, z - 0.045])
  for (let i = 0; i < lights; i++) {
    const [l, r] = [a + (i * w) / lights + 0.05, a + ((i + 1) * w) / lights - 0.05]
    // Two short curtains, gathered to the sides of the light.
    const half = ((r - l) / 2) * Math.min(1, drawn + 0.25 * f.random())
    for (const [p, q] of [
      [l, l + half],
      [r - half, r],
    ])
      drape(f, p, q, c + 0.05, d - 0.05, z - 0.13)
  }
}
function drape(f: Form, a: number, b: number, low: number, high: number, z: number) {
  f.use('leaf', curtain)
  const n = Math.max(6, Math.round((b - a) / 0.022))
  const at = (i: number, y: number): XYZ => [
    a + ((b - a) * i) / n,
    y,
    z + 0.016 * Math.sin(i * 1.9 + a * 7) + (y === low ? 0.008 * Math.sin(i * 0.9) : 0),
  ]
  for (let i = 0; i < n; i++) {
    f.paint(curtain, 0.95 + 0.05 * Math.sin(i * 1.9 + a * 7))
    f.quad(at(i, low), at(i + 1, low), at(i + 1, high), at(i, high))
  }
}
// The beam and the row of framed pictures above it. What they showed cannot be read, so the glass
// is left dark.
function pictures(f: Form, a: number, b: number, n: number) {
  f.use('wood', white)
  f.box((a + b) / 2, beam.y, 0.02, b - a, beam.h, 0.2, 0.012)
  const [low, high] = [beam.y + beam.h, eave.y]
  for (let i = 0; i <= n; i++)
    f.box(a + 0.05 + (i * (b - a - 0.1)) / n, low, -0.025, 0.075, high - low, 0.07, 0.006)
  f.use('wood', 0x4a4136)
  f.box((a + b) / 2, low, -0.1, b - a, high - low, 0.05)
  for (let i = 0; i < n; i++) {
    const [l, r] = [a + 0.13 + (i * (b - a - 0.1)) / n, a - 0.03 + ((i + 1) * (b - a - 0.1)) / n]
    f.use('wood', 0x6d6047, f.vary(0.08))
    for (const y of [low + 0.03, high - 0.09]) f.box((l + r) / 2, y, -0.06, r - l, 0.035, 0.03)
    for (const x of [l, r]) f.box(x, low + 0.03, -0.06, 0.035, high - low - 0.09, 0.03)
    f.use('glass', 0x3b4240, f.vary(0.12))
    f.quad(
      [l, low + 0.05, -0.062],
      [r, low + 0.05, -0.062],
      [r, high - 0.08, -0.062],
      [l, high - 0.08, -0.062],
    )
  }
}

// The short sides look at the neighbours: a long window over a bed, between two benches.
function side(f: Form) {
  const long = deep
  const [a, b] = [beam.side, long - beam.side]
  const [l, r] = [long / 2 - 1.77, long / 2 + 1.77]
  const [c, d] = [1.1, 2.08]
  const all = (x: number) => () => x
  cladding(f, all(0), all(long), upright(0.02, c))
  cladding(f, all(0), all(l), upright(c, d))
  cladding(f, all(r), all(long), upright(c, d))
  cladding(f, all(0), all(long), upright(d, beam.y + 0.02))
  cladding(f, all(0), all(a), upright(beam.y, 2.3))
  cladding(f, all(b), all(long), upright(beam.y, 2.3))
  cladding(f, (o) => -o, all(a), cove)
  cladding(f, all(b), (o) => long + o, cove)
  // The ends of the coves beside the pictures.
  f.use('wood', shingles[2])
  for (const x of [a, b])
    for (let i = 1; i < cove.length; i++) {
      const [p, q] = [cove[i - 1], cove[i]]
      const out = x === a ? 1 : -1
      const line: XYZ[] = [
        [x, p[1], -0.02],
        [x, p[1], p[0]],
        [x, q[1], q[0]],
        [x, q[1], -0.02],
      ]
      if (out < 0) line.reverse()
      f.quad(line[3], line[2], line[1], line[0])
    }
  core(f, [
    [0, long, 0, c],
    [0, l, c, d],
    [r, long, c, d],
    [0, long, d, beam.y + 0.1],
    [0, a, beam.y, 3],
    [b, long, beam.y, 3],
  ])
  glazing(f, l, r, c, d, 6, { drawn: 0.3 })
  f.use('wood', white)
  f.box((l + r) / 2, c - 0.04, 0.05, r - l + 0.12, 0.045, 0.2, 0.008)
  pictures(f, a, b, 8)
}
// Boarding behind the shingles.
function core(f: Form, pieces: number[][]) {
  f.use('wood', 0x7a6c55)
  for (const [a, b, c, d] of pieces) f.box((a + b) / 2, c, -wall / 2 - 0.005, b - a, d - c, wall - 0.01)
}

// The long sides, both with a wide mouth between glazed cases. A door stands at each corner.
function front(f: Form) {
  const all = (x: number) => () => x
  const top = beam.y
  f.use('stone', 0xd2cabb)
  f.box(wide / 2, 0.005, -0.35, wide - 2 * mouth.a + 0.5, floor, 1.1, 0.015)
  for (const e of [-1, 1]) {
    const m = (x: number) => (e < 0 ? x : wide - x)
    const span = (p: number, q: number): [number, number] => (e < 0 ? [p, q] : [wide - q, wide - p])
    // The door with its step.
    const [a, b] = span(beam.front, 1.33)
    f.use('wood', white)
    f.box(m(0.31), 0, -0.05, 0.09, top, 0.16, 0.008)
    f.box(m(1.33), 0, -0.05, 0.1, top, 0.16, 0.008)
    f.box((a + b) / 2, 2.05, -0.05, b - a, top - 2.05, 0.14)
    f.use('wood', 0xe9e5d8, 0.97)
    f.box(m(0.82), 0.07, -0.05, 0.92, 1.98, 0.05)
    f.use('wood', white, 0.93)
    for (const [y, h] of [
      [0.18, 0.72],
      [1, 0.95],
    ]) {
      f.box(m(0.82), y, -0.021, 0.68, h, 0.012, 0.005)
      f.box(m(0.82), y + 0.05, -0.013, 0.58, h - 0.1, 0.014, 0.006)
    }
    f.use('metal', 0x8d8468)
    f.tube(
      [
        [m(1.2), 1.02, -0.02],
        [m(1.2), 1.02, 0.03],
        [m(1.1), 1.02, 0.035],
      ],
      0.011,
      7,
    )
    f.use('stone', 0xd2cabb)
    f.box(m(0.82), 0, 0.17, 1.15, 0.07, 0.4, 0.012)
    // The end of the wall beside it, then a parapet with two wide windows.
    const [l, r] = span(0, 0.27)
    cladding(f, all(l), all(r), upright(0.02, top + 0.12))
    core(f, [[l, r, 0, top + 0.2]])
    const [p, q] = span(1.38, mouth.a)
    cladding(f, all(p), all(q), upright(0.02, sill))
    core(f, [[p, q, 0, sill]])
    f.use('wood', white)
    f.box((p + q) / 2, sill - 0.02, 0.03, q - p, 0.045, 0.2, 0.008)
    const mid = m(3.05)
    f.use('wood', 0x8a7b64)
    f.box(mid, sill, -0.03, 0.2, top - sill, 0.12, 0.008)
    for (const [u, v] of [
      [p, mid - 0.1],
      [mid + 0.1, q],
    ])
      glazing(f, u, v, sill + 0.02, top, v - u > 1.2 ? 2 : 1, { drawn: 0.4 })
    // The case that narrows the way in, glazed on its slant.
    const [ax, bx] = [m(mouth.a), m(mouth.b)]
    const turn = (Math.atan2(mouth.d - 0.1, mouth.b - mouth.a) * 180) / Math.PI
    const slant = Math.hypot(mouth.b - mouth.a, mouth.d - 0.1)
    const face = () => {
      core(f, [[0, slant, 0, sill]])
      cladding(f, all(0), all(slant), upright(floor, sill))
      f.use('wood', white)
      f.box(slant / 2, sill - 0.02, 0.02, slant, 0.045, 0.16, 0.008)
      f.box(slant / 2, top - 0.02, -0.03, slant, 0.14, 0.12)
      glazing(f, 0, slant, sill + 0.02, top, 2, { drawn: 0.4 })
    }
    if (e < 0) f.at(ax, 0, -0.1, -turn, face)
    else f.at(bx, 0, -mouth.d, turn, face)
    f.use('wood', white)
    f.box(m(mouth.a), 0, -0.07, 0.14, top, 0.17, 0.01)
    f.box(m(mouth.b), 0, -mouth.d, 0.12, top + 0.1, 0.12, 0.01)
    f.use('plaster', 0xe7e1d3)
    const [s, t] = span(3.8, mouth.b)
    f.box((s + t) / 2, 0, -mouth.d - 0.06, t - s, 3, 0.08)
  }
  pictures(f, beam.front, wide - beam.front, 12)
  for (const [l, r] of [
    [0, beam.front],
    [wide - beam.front, wide],
  ] as const) {
    const w = l ? 1 : -1
    cladding(f, l ? all(l) : (o) => -o, l ? (o) => wide + o : all(r), cove)
    core(f, [[l, r, 2.1, 3]])
    f.use('wood', shingles[1])
    for (let i = 1; i < cove.length; i++) {
      const [p, q] = [cove[i - 1], cove[i]]
      const x = l || r
      const line: XYZ[] = [
        [x, p[1], -0.02],
        [x, p[1], p[0]],
        [x, q[1], q[0]],
        [x, q[1], -0.02],
      ]
      if (w > 0) f.quad(line[3], line[2], line[1], line[0])
      else f.quad(line[0], line[1], line[2], line[3])
    }
  }
}

function roof(f: Form) {
  const { out, y } = eave
  const top = y + 0.12
  const [l, r, n, s] = [-out, wide + out, -deep - out, out]
  const run = deep / 2 + out
  const peak = top + run * slope
  const [a, b]: XYZ[] = [
    [l + run, peak, -deep / 2],
    [r - run, peak, -deep / 2],
  ]
  const [sw, se, ne, nw]: XYZ[] = [
    [l, top, s],
    [r, top, s],
    [r, top, n],
    [l, top, n],
  ]
  const laid = { gauge: 0.1, width: 0.115, colours: roofing, lift: 0.014, bed: 0x4b463e }
  slates(f, [sw, se, b, a], laid)
  slates(f, [ne, nw, a, b], laid)
  slates(f, [nw, sw, a], laid)
  slates(f, [se, ne, b], laid)
  // Hips and ridge, closed with doubled shingles.
  const cap = (p: XYZ, q: XYZ) => {
    const long = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
    const count = Math.round(long / 0.12)
    const flat = Math.hypot(q[0] - p[0], q[2] - p[2])
    const [dx, dz] = [(q[0] - p[0]) / flat, (q[2] - p[2]) / flat]
    // Across a hip each wing falls with its slope.
    const drop = p[1] === q[1] ? 0.13 * slope * 0.8 : 0.13 * slope * Math.SQRT1_2
    for (let i = 0; i < count; i++) {
      const at = (t: number, u: number, h: number): XYZ => {
        const k = t / count
        return [
          p[0] + (q[0] - p[0]) * k - dz * u,
          p[1] + (q[1] - p[1]) * k + h - (Math.abs(u) / 0.13) * drop,
          p[2] + (q[2] - p[2]) * k + dx * u,
        ]
      }
      f.use('stone', roofing[Math.floor(f.random() * roofing.length)], f.vary(0.05))
      for (const u of [-0.075, 0.075]) {
        const line = [at(i, 0, 0.04), at(i, u, 0.032), at(i + 1.1, u, 0.018), at(i + 1.1, 0, 0.026)]
        if (u < 0) line.reverse()
        f.quad(line[0], line[1], line[2], line[3])
        const foot = [at(i, 0, 0.01), at(i, u, 0.002), at(i, u, 0.032), at(i, 0, 0.04)]
        if (u < 0) foot.reverse()
        f.quad(foot[0], foot[1], foot[2], foot[3])
      }
    }
  }
  // The caps start a little outside the corner, so that no gap shows over the gutter.
  const from = ([x, h, z]: XYZ, i: number, j: number): XYZ => [
    x + 0.05 * i,
    h - 0.05 * slope,
    z + 0.05 * j,
  ]
  cap(from(sw, -1, 1), a)
  cap(from(nw, -1, -1), a)
  cap(from(se, 1, 1), b)
  cap(from(ne, 1, -1), b)
  cap(a, b)
  // Boarded soffit, white fascia and a zinc gutter.
  const edge = (x: number, z: number, turn: number, long: number) =>
    f.at(x, 0, z, turn, () => {
      f.use('wood', white)
      f.box(long / 2, y - 0.03, -0.025, long, 0.12, 0.03, 0.006)
      f.use('zinc', 0xb9bab4)
      f.tube(
        [
          [0.02, top - 0.02, 0.05],
          [long - 0.02, top - 0.02, 0.05],
        ],
        0.05,
        8,
      )
      f.use('wood', 0x7d6f58)
      f.box(long / 2, y + 0.01, -out / 2 - 0.13, long - 0.04, 0.04, out + 0.22)
      for (let i = 0; i * 0.14 < long; i++) {
        const [p, q] = [i * 0.14, Math.min(long, (i + 1) * 0.14 - 0.008)]
        const c = (e: number) => Math.min(long - out - 0.05, Math.max(out + 0.05, e))
        f.use('wood', 0x9c8d73, f.vary(0.08))
        f.quad(
          [p, y - 0.005, -0.03],
          [c(p), y - 0.005, -out - 0.05],
          [c(q), y - 0.005, -out - 0.05],
          [q, y - 0.005, -0.03],
        )
      }
    })
  const [w, d] = [r - l, s - n]
  edge(l, s, 0, w)
  edge(r, n, 180, w)
  edge(l, n, 90, d)
  edge(r, s, -90, d)
  // A pipe from each corner of the gutter back to the wall and down.
  for (const [x, z, i, j] of [
    [0, 0, -1, 1],
    [wide, 0, 1, 1],
    [wide, -deep, 1, -1],
    [0, -deep, -1, -1],
  ]) {
    f.use('zinc', 0xc9c8c0)
    const at = (o: number, h: number): XYZ => [x + i * o, h, z + j * o]
    f.tube(
      [
        at(out - 0.04, top - 0.04),
        at(out - 0.05, y - 0.08),
        at(0.1, 2.28),
        at(0.09, 2.12),
        at(0.09, 0.02),
      ],
      0.04,
      9,
    )
    f.use('metal', 0x8b8b85)
    for (const h of [0.5, 1.75]) f.tube([at(0.09, h), at(0.09, h + 0.03)], 0.048, 9)
  }
  dormer(f, 0, -deep / 2 - 0.35, 90, 2.35, 5)
  dormer(f, wide, -deep / 2 + 0.35, -90, 2.35, 5)
  dormer(f, wide / 2 + 0.25, 0, 0, 4.4, 7)
  dormer(f, wide / 2 - 0.25, -deep, 180, 4.4, 7)
  function dormer(g: Form, x: number, z: number, turn: number, w: number, lights: number) {
    // Origin on the wall line at the middle, z outwards.
    g.at(x, 0, z, turn, () => {
      const set = -0.55
      const at = (h: number) => (h - top) / slope - out
      const foot = top + (out - set) * slope
      const head = foot + 0.88
      const h = w / 2
      glazing(g, -h, h, foot + 0.02, head, lights, { z: set, drawn: 0.4 })
      g.use('wood', white)
      g.box(0, foot - 0.06, set + 0.05, w + 0.16, 0.1, 0.16, 0.01)
      g.use('wood', dark)
      g.quad([-h, foot, set - 0.3], [h, foot, set - 0.3], [h, head, set - 0.3], [-h, head, set - 0.3])
      // Shingled cheeks down to the slope.
      const rows = 10
      for (const e of [-1, 1])
        for (let i = 0; i < rows; i++) {
          const [y0, y1] = [foot + (i * (head - foot)) / rows, foot + ((i + 1) * (head - foot)) / rows]
          const back = -at(y1) - 0.02
          let q = set
          while (q > back) {
            const n = Math.max(back, q - 0.07 - 0.045 * g.random())
            g.use('wood', roofing[Math.floor(g.random() * roofing.length)], 0.8 * g.vary(0.08))
            const line: XYZ[] = [
              [e * (h + 0.014), y0, n],
              [e * (h + 0.014), y0, q - 0.003],
              [e * h, y1, q - 0.003],
              [e * h, y1, n],
            ]
            if (e > 0) line.reverse()
            g.quad(line[0], line[1], line[2], line[3])
            q = n
          }
        }
      // Its roof falls gently forward and runs back into the slope, hipped at its corners.
      const rise = 0.16
      const lip = head + 0.05
      const [f0, side] = [set + 0.14, h + 0.12]
      const meet = (y: number) => -at(y)
      const crown = (y0: number, z0: number) => {
        // Where a plane rising by `rise` from the front edge meets the great slope.
        const back = (y0 - top + rise * z0 - out * slope) / (rise - slope)
        return [back, y0 + rise * (z0 - back)]
      }
      const [zb, yb] = crown(lip, f0)
      const flank = meet(lip)
      const front: XYZ[] = [
        [-side, lip, f0],
        [side, lip, f0],
        [side - 0.3, yb, zb],
        [0.3 - side, yb, zb],
      ]
      const tiles = { ...laid, under: 0x8d7f68 }
      slates(g, front, tiles)
      for (const e of [-1, 1]) {
        const line: XYZ[] = [
          [e * side, lip, f0],
          [e * side, lip, flank - 0.1],
          [e * (side - 0.3), yb, zb],
        ]
        slates(g, line, tiles)
      }
      g.use('wood', white)
      g.box(0, lip - 0.075, f0 - 0.02, 2 * side, 0.075, 0.03)
      for (const e of [-1, 1])
        g.box(e * (side - 0.015), lip - 0.075, (f0 + flank) / 2, 0.03, 0.075, f0 - flank)
    })
  }
}

// No picture shows the rooms. Shut doors close the two mouths, and the windows look on dark behind
// their curtains. The leaves are inferred.
function closed(f: Form) {
  const [l, r] = [mouth.b + 0.06, wide - mouth.b - 0.06]
  const top = beam.y + 0.1
  const doors = () => {
    f.use('wood', 0x8b7652)
    f.box(wide / 2, 0.02, 0.58, wide - 2 * mouth.a, floor - 0.02, 1.16)
    f.use('plaster', 0xe7e1d3)
    f.box(wide / 2, 2.98, 0.55, wide - 2 * mouth.a + 0.2, 0.03, 1.2)
    f.box(wide / 2, top, -0.03, r - l + 0.3, 3 - top, 0.08)
    f.use('wood', white)
    f.box(wide / 2, top - 0.09, 0, r - l, 0.09, 0.12, 0.008)
    const half = (r - l) / 2
    for (const e of [-1, 1]) {
      const x = wide / 2 + (e * half) / 2
      f.use('wood', 0xe9e5d8, 0.97)
      f.box(x, floor, 0, half - 0.008, top - 0.09 - floor, 0.05)
      f.use('wood', white, 0.93)
      for (const [y, h] of [
        [floor + 0.12, 0.7],
        [floor + 0.95, 0.98],
      ]) {
        f.box(x, y, 0.028, half - 0.24, h, 0.012, 0.005)
        f.box(x, y + 0.05, 0.036, half - 0.34, h - 0.1, 0.014, 0.006)
      }
    }
    f.use('metal', 0x8d8468)
    const k = wide / 2 + 0.06
    f.tube(
      [
        [k, 1.08, 0.02],
        [k, 1.08, 0.07],
        [k + 0.1, 1.08, 0.075],
      ],
      0.011,
      7,
    )
  }
  f.at(0, 0, -mouth.d, 0, doors)
  f.at(wide, 0, mouth.d - deep, 180, doors)
  f.use('plaster', dark)
  const back = 0.42
  for (const e of [0, 1])
    f.at(e * wide, 0, -e * deep, e * 180, () => {
      for (const [a, b] of [
        [back, mouth.b],
        [wide - mouth.b, wide - back],
      ])
        f.box((a + b) / 2, 0.02, -mouth.d - 0.14, b - a, 2.98, 0.04)
    })
  for (const x of [back, wide - back]) f.box(x, 0.02, -deep / 2, 0.04, 2.98, deep - 2 * back)
  f.box(wide / 2, 3, -deep / 2, wide - 0.4, 0.03, deep - 0.4)
}

function garden(f: Form) {
  for (const [x, z, turn] of benches) f.at(x, 0, z, turn, () => bench(f))
  const leaves = [0x2f4426, 0x3b5430, 0x496539, 0x5a7746]
  for (const e of [-1, 1]) {
    const at = (o: number) => (e < 0 ? -o : wide + o)
    // Low shrubs under the window, inside a stone edging.
    for (let z = beds.n + 0.35, i = 0; z < beds.s - 0.2; z += 0.52, i++) {
      const h = 0.72 + 0.28 * f.random()
      shrub(f, {
        x: at(0.48 + 0.08 * Math.sin(i * 2.7)),
        z,
        rx: 0.44,
        rz: 0.42,
        h,
        square: 2,
        crown: 0.75,
        foot: 0.8,
        leaf: 0.085,
        density: 420,
        colours: leaves,
      })
    }
    // Pot plants on the window sill.
    for (let z = -deep / 2 - 1.6; z < -deep / 2 + 1.7; z += 0.36) {
      const h = 0.2 + 0.16 * f.random()
      f.use('tile', 0xa8694a, f.vary(0.1))
      f.lathe(
        at(0.09),
        z,
        [
          [1.1, 0.045],
          [1.2, 0.06],
          [1.21, 0.065],
          [1.21, 0.05],
        ],
        12,
      )
      shrub(f, {
        x: at(0.1),
        z,
        y: 1.18,
        rx: 0.13,
        rz: 0.16,
        h,
        square: 2,
        crown: 0.8,
        foot: 0.7,
        leaf: 0.055,
        density: 700,
        colours: leaves,
      })
    }
    const kerb = at(beds.out)
    for (let z = beds.n; z < beds.s; z += 0.42) {
      f.use('stone', 0xb0a793, f.vary(0.1))
      f.box(kerb, -0.02, z + 0.2, 0.1, 0.1 + 0.02 * f.random(), 0.4, 0.015)
    }
  }
  // Evergreens in tubs on both sides of the way in.
  for (const [x, z] of pots) {
    f.use('wood', 0x5e6a58)
    f.box(x, 0, z, 0.42, 0.42, 0.42, 0.012)
    f.use('wood', 0x3d2f24)
    f.box(x, 0.41, z, 0.36, 0.012, 0.36)
    for (const [y, r, h] of [
      [0.42, 0.3, 0.7],
      [0.85, 0.25, 0.65],
      [1.25, 0.17, 0.55],
    ])
      shrub(f, {
        x: x + 0.03 * Math.sin(y * 9),
        z,
        y,
        rx: r,
        rz: r,
        h,
        square: 2.1,
        crown: 0.6,
        foot: 0.8,
        leaf: 0.05,
        density: 800,
        colours: leaves,
      })
  }
  chair(f, wide + 0.78, 0, -deep + 0.3, 100)
  longBench(f)
  for (const [x, z, turn] of seats) f.at(x, 0, z, turn, () => foldingChair(f))
  for (const [x, z] of poles) {
    f.use('wood', 0xe8e6df)
    f.tube(
      [
        [x, 0, z],
        [x, 6, z],
        [x, 12.5, z],
      ],
      (t) => 0.045 - 0.018 * t,
      10,
    )
    f.ball(x, 12.54, z, 0.075, 40, [0xc8a24a], 0.03, 1)
    f.use('stone', 0xb0a793)
    f.box(x, -0.02, z, 0.2, 0.05, 0.2, 0.015)
  }
}
// The long folding bench beside the flagpole, on crossed legs.
function longBench(f: Form) {
  const { x, n, s, h } = slatBench
  f.use('wood', 0xc9c3b2)
  for (const d of [-0.15, -0.05, 0.05, 0.15])
    f.box(x + d, h - 0.025, (n + s) / 2, 0.085, 0.025, s - n, 0.005)
  f.use('metal', 0x5a5f58)
  for (let k = 0; k < 5; k++) {
    const z = n + 0.2 + (k * (s - n - 0.4)) / 4
    for (const e of [-1, 1])
      f.bar([x - 0.19 * e, 0, z + 0.012 * e], [x + 0.19 * e, h - 0.03, z + 0.012 * e], 0.022, 0.012)
  }
}
// A garden chair that folds: iron strips and wooden slats. It faces the viewer.
function foldingChair(f: Form) {
  f.use('metal', 0x5a5f58)
  for (const e of [-1, 1]) {
    const x = 0.185 * e
    f.tube(
      [
        [x, 0, 0.21],
        [x, 0.4, -0.12],
        [x, 0.78, -0.2],
      ],
      0.009,
      7,
    )
    f.tube(
      [
        [x * 0.9, 0, -0.22],
        [x * 0.9, 0.4, 0.17],
      ],
      0.009,
      7,
    )
  }
  for (const [y, z] of [
    [0.02, 0.2],
    [0.02, -0.21],
  ])
    f.tube(
      [
        [-0.18, y, z],
        [0.18, y, z],
      ],
      0.007,
      6,
    )
  f.use('wood', 0xc9c3b2)
  for (let i = 0; i < 6; i++) f.box(0, 0.4, 0.17 - i * 0.055, 0.38, 0.014, 0.04, 0.004)
  for (const [y, z] of [
    [0.58, -0.155],
    [0.68, -0.177],
  ])
    f.box(0, y, z, 0.38, 0.055, 0.014, 0.004)
}
// A long green bench with a lattice of crossed laths in its back, as in A45553. z is its front.
function bench(f: Form) {
  const w = 1.72
  f.use('wood', green)
  for (const x of [-w / 2, w / 2]) {
    f.box(x, 0, -0.2, 0.065, 0.86, 0.06, 0.006)
    f.box(x, 0, 0.2, 0.065, 0.62, 0.06, 0.006)
    f.box(x, 0.6, 0.01, 0.075, 0.04, 0.5, 0.008)
    f.box(x, 0.3, 0, 0.045, 0.06, 0.36)
  }
  for (const z of [-0.12, -0.02, 0.08, 0.18]) f.box(0, 0.4, z, w, 0.03, 0.085, 0.006)
  f.box(0, 0.32, 0.2, w, 0.08, 0.03, 0.004)
  f.box(0, 0.32, -0.19, w, 0.08, 0.03, 0.004)
  f.box(0, 0.82, -0.2, w, 0.055, 0.055, 0.006)
  f.box(0, 0.48, -0.2, w, 0.045, 0.045, 0.005)
  const [low, high] = [0.52, 0.83]
  const step = 0.172
  for (const s of [-1, 1])
    for (let i = -2; i < 11; i++) {
      const at = (y: number) => -w / 2 + i * step + ((s < 0 ? high - y : y - low) / (high - low)) * 0.45
      const y0 = (x: number) =>
        low + (s < 0 ? 1 - (x - i * step + w / 2) / 0.45 : (x - i * step + w / 2) / 0.45) * (high - low)
      let [a, b]: [number, number][] = [
        [at(low), low],
        [at(high), high],
      ]
      const edge = w / 2 - 0.02
      const trim = (p: [number, number]): [number, number] =>
        p[0] > edge ? [edge, y0(edge)] : p[0] < -edge ? [-edge, y0(-edge)] : p
      if (Math.min(a[0], b[0]) > edge || Math.max(a[0], b[0]) < -edge) continue
      ;[a, b] = [trim(a), trim(b)]
      f.bar([a[0], a[1], -0.2 + s * 0.008], [b[0], b[1], -0.2 + s * 0.008], 0.028, 0.016)
    }
}
