import { Form, letters, type XYZ } from '../cours/form.ts'
import { vin, type Point } from './villePlan.ts'

// Kiosks of the Office national du vin at the east end of the garden of the birds, R34 bis on plan
// VI: two eight-sided pavilions joined by short galleries to one in the middle, open to the
// garden. The plan gives every post. Plate LXXX of the report's volume XI, through its solved
// camera, gives the heights, the tent roofs, the rails, the friezes and the hooped chairs. Its half
// of the row is repeated on the other side. The colours, the trellis on roof, friezes and parapets, the
// brackets, the flowers under the friezes and the name RABELAIS are those of A45606S, where that name
// goes on beyond the edge of the plate.
const paint = 0x7885a6
const board = 0x4f5563
const roofing = 0x8d95a3
const lath = 0xa3abb8
const letter = 0xe6e1d2
const { middle, floor, rail, eave, top } = vin

export function wineKiosks() {
  const f = new Form(34)
  f.at(0, 0, middle, 0, () => {
    deck(f)
    hall(f)
    // The row is drawn once and mirrored by hand, so that words read the right way on both sides.
    for (const e of [-1, 1]) {
      pavilion(f, e)
      gallery(f, e)
    }
    for (const [x, z, turn] of vin.chairs) f.at(x, floor, z, turn, () => chair(f))
    f.at(68.95, floor, 0.55, 0, () => table(f))
    terrace(f)
  })
  return f
}

const white = (f: Form) => f.use('wood', paint, f.vary(0.04))
function post(f: Form, x: number, z: number, high = eave - floor) {
  white(f)
  f.box(x, floor, z, 0.085, high, 0.085, 0.006)
}
// One bay between two posts: a frieze between two rails, with a name where the plate shows one.
// Its outer side is the one that sees a on the left and b on the right.
function bay(f: Form, a: Point, b: Point, name = '', size = 0.8) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  f.at(
    (a[0] + b[0]) / 2,
    0,
    (a[1] + b[1]) / 2,
    (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
    () => {
      white(f)
      f.box(0, rail - 0.03, 0, long, 0.06, 0.07, 0.005)
      f.box(0, eave - 0.1, 0, long, 0.1, 0.075, 0.005)
      f.use('wood', board, f.vary(0.04))
      f.box(0, rail + 0.03, 0, long - 0.06, eave - rail - 0.13, 0.03, 0.002)
      brackets(f, long)
      garland(f, long)
      if (!name) return trellis(f, -long / 2 + 0.04, long / 2 - 0.04, rail + 0.03, eave - 0.1, 0.014)
      f.use('stucco', letter)
      const high = 0.21
      letters(f, name, 0, (rail + eave - 0.07) / 2 - high / 2, 0.019, long * size, high, 0.024, 0.008)
    },
  )
}
// A tent roof cut off flat, with ribs on the hips and thin battens across every face.
function tent(f: Form, foot: readonly Point[], head: readonly Point[], low: number, high: number) {
  const n = foot.length
  const at = (p: Point, y: number): XYZ => [p[0], y, p[1]]
  const mix = (a: XYZ, b: XYZ, t: number): XYZ => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const [a, b, c, d] = [at(foot[i], low), at(foot[j], low), at(head[j], high), at(head[i], high)]
    f.use('wood', roofing, f.vary(0.05))
    f.quad(a, d, c, b)
    f.quad(a, b, c, d)
    const lift = (p: XYZ): XYZ => [p[0], p[1] + 0.018, p[2]]
    const long = Math.hypot(b[0] - a[0], b[2] - a[2])
    const up = Math.max(1, Math.round(long / 0.16))
    f.use('wood', lath, f.vary(0.05))
    for (let k = 1; k < up; k++) f.bar(lift(mix(a, b, k / up)), lift(mix(d, c, k / up)), 0.02, 0.022)
    for (let k = 1; k < 9; k++) f.bar(lift(mix(a, d, k / 9)), lift(mix(b, c, k / 9)), 0.02, 0.026)
    white(f)
    f.bar(lift(a), lift(d), 0.07, 0.06)
    f.bar(a, b, 0.09, 0.09)
    f.bar(d, c, 0.06, 0.06)
  }
  const mid = head.reduce((s, p): Point => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0] as Point)
  f.use('wood', roofing)
  for (let i = 0; i < n; i++)
    f.tri(at(mid, high + 0.02), at(head[(i + 1) % n], high + 0.01), at(head[i], high + 0.01))
}
// Height of the parapets over the floor.
const parapet = 1.22
// Laths crossed at 45 degrees and cut to a field, in two layers.
function trellis(f: Form, l: number, r: number, b: number, t: number, z: number) {
  const step = 0.105
  const high = t - b
  for (const e of [1, -1]) {
    f.use('wood', paint, f.vary(0.07))
    for (let x = l - high + step / 2; x < r; x += step) {
      // From (x, b) up to the right by as much as it rises, or its mirror image.
      const [from, to] = [Math.max(0, l - x), Math.min(high, r - x)]
      if (to - from < 0.02) continue
      const at = (s: number): XYZ => [e > 0 ? x + s : l + r - x - s, b + s, z + 0.005 * e]
      f.bar(at(from), at(to), 0.006, 0.02)
    }
  }
}
// Two sawn brackets under the ends of a frieze, each of three steps.
function brackets(f: Form, long: number) {
  white(f)
  for (const e of [-1, 1])
    for (const [i, w] of [0.13, 0.085, 0.045].entries())
      f.box(e * (long / 2 - 0.03 - w / 2), rail - 0.09 - 0.065 * i, 0, w, 0.068, 0.045, 0.012)
}
// Bunches of paper flowers that hang under the frieze.
function garland(f: Form, long: number) {
  if (long < 0.7) return
  for (const e of long > 1.6 ? [-0.3, 0, 0.3] : [-0.24, 0.24])
    for (let i = 0; i < 15; i++) {
      const [x, y, z] = [
        e * long + 0.09 * (f.random() - 0.5),
        rail - 0.07 - 0.36 * (i / 15) - 0.04 * f.random(),
        0.05 * (f.random() - 0.5),
      ]
      const bloom = i % 3 === 0
      f.use(
        'cloth',
        bloom ? [0xd6b3a4, 0xdcc9ae, 0xb98579][i % 9 > 5 ? 2 : (i / 3) % 2] : 0x4d5a45,
        f.vary(0.15),
      )
      const r = bloom ? 0.042 : 0.034
      f.lathe(
        x,
        z,
        [
          [y - r * 0.8, 0],
          [y - r * 0.5, r * 0.75],
          [y, r],
          [y + r * 0.5, r * 0.75],
          [y + r * 0.7, 0],
        ],
        bloom ? 9 : 5,
        0.18,
        bloom ? 5 : 2,
      )
    }
}
const about = (line: readonly Point[], c: Point, k: number) =>
  line.map(([x, z]): Point => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k])

function deck(f: Form) {
  const lay = (l: number, r: number, b: number, t: number) => {
    f.use('stone', 0xb8b1a1)
    f.box((l + r) / 2, 0, (b + t) / 2, r - l, floor - 0.03, t - b, 0.01)
    const n = Math.round((t - b) / 0.14)
    for (let i = 0; i < n; i++) {
      f.use('wood', 0x9a8d76, f.vary(0.1))
      f.box(
        (l + r) / 2,
        floor - 0.03,
        b + ((i + 0.5) * (t - b)) / n,
        r - l + 0.03,
        0.03,
        (t - b) / n - 0.005,
        0.003,
      )
    }
  }
  const { hall, gallery, octagon } = vin
  lay(hall.left, hall.right, -hall.half, hall.half)
  for (const e of [-1, 1]) {
    const [a, b] = [e * hall.half, e * (octagon.z - octagon.r)]
    lay(gallery.left, gallery.right, Math.min(a, b), Math.max(a, b))
    // The floor of an eight-sided pavilion, with three steps to the garden.
    const ring = vin.eight(1, e)
    f.use('wood', 0x9a8d76)
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % 8]
      f.tri([octagon.x, floor, e * octagon.z], [q[0], floor, q[1]], [p[0], floor, p[1]])
      f.quad([q[0], 0, q[1]], [p[0], 0, p[1]], [p[0], floor, p[1]], [q[0], floor, q[1]])
      f.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], floor, q[1]], [p[0], floor, p[1]])
    })
    for (let k = 1; k <= 2; k++) {
      f.use('stone', 0xb8b1a1, f.vary(0.03))
      f.box(
        octagon.x - octagon.r - 0.13 - 0.28 * (2 - k),
        0,
        e * octagon.z,
        0.3,
        (floor * k) / 3,
        1.15,
        0.01,
      )
    }
  }
}

function pavilion(f: Form, e: number) {
  const { octagon } = vin
  const ring = vin.eight(1, e)
  const names: Record<number, string> = e < 0 ? vin.names : {}
  ring.forEach((p, i) => {
    post(f, p[0], p[1])
    bay(f, ring[(i + 1) % 8], p, names[i])
    // Dark boards at the back, where A45606S shows shelves and a counter in the shade.
    if (i === 7 || i === 0) backing(f, p, ring[(i + 1) % 8])
    // Trellis closes every side but the steps and the way to the gallery.
    if (i !== vin.steps && i !== (e < 0 ? vin.inward : vin.outward)) fence(f, p, ring[(i + 1) % 8])
  })
  const c: Point = [octagon.x, e * octagon.z]
  tent(f, about(ring, c, 1.13), about(ring, c, 0.36), eave, top.side)
}
function fence(f: Form, a: Point, b: Point) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  f.at(
    (a[0] + b[0]) / 2,
    floor,
    (a[1] + b[1]) / 2,
    (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
    () => {
      white(f)
      f.box(0, parapet - 0.05, 0, long, 0.05, 0.09, 0.006)
      f.box(0, 0.08, 0, long, 0.05, 0.05, 0.004)
      trellis(f, -long / 2 + 0.03, long / 2 - 0.03, 0.13, parapet - 0.05, 0)
    },
  )
}
function backing(f: Form, a: Point, b: Point) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  f.at(
    (a[0] + b[0]) / 2,
    floor,
    (a[1] + b[1]) / 2,
    (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
    () => {
      const n = Math.round(long / 0.16)
      for (let i = 0; i < n; i++) {
        f.use('wood', 0x46504c, f.vary(0.08))
        f.box(-long / 2 + ((i + 0.5) * long) / n, 0, 0, long / n - 0.004, rail - floor, 0.024, 0.002)
      }
    },
  )
}
function gallery(f: Form, e: number) {
  const { gallery: g, hall, octagon } = vin
  const [from, to] = [e * (octagon.z - octagon.r), e * hall.half]
  for (const x of [g.left, g.right]) {
    // The first post stands off the pavilion, with a trellis over the gap.
    const first = from - e * (x === g.left ? 0.5 : 0.1)
    post(f, x, first)
    const [a, b]: [Point, Point] = [
      [x, Math.max(first, to)],
      [x, Math.min(first, to)],
    ]
    if (x === g.left) {
      const near: [Point, Point] = [
        [x, Math.max(from, first)],
        [x, Math.min(from, first)],
      ]
      bay(f, near[1], near[0])
      fence(f, near[0], near[1])
      bay(f, b, a, e < 0 ? 'RABELAIS' : '', 0.72)
    } else bay(f, a, b)
    fence(f, a, b)
  }
  f.use('wood', roofing)
  f.box(
    (g.left + g.right) / 2,
    eave,
    (from + to) / 2,
    g.right - g.left + 0.5,
    0.05,
    Math.abs(from - to) + 0.1,
    0.01,
  )
  white(f)
  for (const x of [g.left - 0.25, g.right + 0.25])
    f.box(x, eave - 0.03, (from + to) / 2, 0.05, 0.13, Math.abs(from - to) + 0.1, 0.006)
}

function hall(f: Form) {
  const { left, right, half } = vin.hall
  // Pairs of posts at the corners, as the plan has them. The front stands open.
  for (const e of [-1, 1]) {
    for (const [x, z] of [
      [left + 0.05, half - 0.05],
      [left + 0.42, half - 0.05],
      [left + 0.05, half - 0.45],
      [vin.gallery.left - 0.35, half - 0.05],
      [vin.gallery.left, half - 0.05],
      [right - 0.05, half - 0.05],
      [right - 0.05, half - 0.45],
    ])
      post(f, x, e * z)
    const line: Point[] = [
      [left + 0.05, e * (half - 0.05)],
      [right - 0.05, e * (half - 0.05)],
    ]
    if (e < 0) bay(f, line[1], line[0])
    else bay(f, line[0], line[1])
  }
  // The front frieze carries the name of the office.
  f.at(left + 0.05, 0, 0, 90, () => {
    const long = 2 * half - 0.1
    white(f)
    f.box(0, rail - 0.03, 0, long, 0.06, 0.07, 0.005)
    f.box(0, eave - 0.1, 0, long, 0.1, 0.075, 0.005)
    f.use('wood', board)
    f.box(0, rail + 0.03, 0, long - 0.06, eave - rail - 0.13, 0.03, 0.002)
    f.use('stucco', letter)
    letters(f, 'OFFICE NATIONAL DU VIN', 0, rail + 0.09, 0.019, 4.2, 0.25, 0.027, 0.008)
  })
  // A dark wall behind, with a row of openings under the frieze and an oval board on it, whose words
  // nobody can read any more.
  f.at(right - 0.05, 0, 0, 90, () => {
    const long = 2 * half - 0.1
    f.use('wood', board, 0.9)
    f.box(0, floor, 0, long, 0.95, 0.06, 0.004)
    const n = Math.round(long / 0.16)
    for (let i = 0; i < n; i++) {
      f.use('wood', board, 0.8 * f.vary(0.08))
      f.box(-long / 2 + ((i + 0.5) * long) / n, floor + 0.95, 0, long / n - 0.004, 1.35, 0.03, 0.002)
    }
    white(f)
    f.box(0, floor + 0.95, 0.03, long, 0.04, 0.05, 0.004)
    f.use('wood', board)
    const bays = 10
    for (let i = 0; i <= bays; i++)
      f.box(-long / 2 + (i * long) / bays, floor + 2.3, 0, 0.06, eave - floor - 2.4, 0.05, 0.004)
    f.box(0, floor + 2.28, 0, long, 0.06, 0.06, 0.004)
    f.box(0, rail, 0, long, eave - rail, 0.05, 0.004)
    f.use('stucco', 0xa9a593)
    f.slab(
      Array.from({ length: 40 }, (_, i) => [
        0.62 * Math.cos((i / 20) * Math.PI),
        2.18 + 0.36 * Math.sin((i / 20) * Math.PI),
      ]),
      0.016,
      0.02,
    )
  })
  const box = (k: number): Point[] => {
    const [c, w] = [(left + right) / 2, (right - left) / 2]
    return [
      [c - w * k, -half * k],
      [c + w * k, -half * k],
      [c + w * k, half * k],
      [c - w * k, half * k],
    ]
  }
  tent(f, box(1.13), box(0.36), eave + 0.02, top.hall)
}

// A chair with a round hoop for its back and arms, thin legs and a pale slatted seat.
function chair(f: Form) {
  f.use('metal', 0xb9b5a6, f.vary(0.05))
  const hoop: XYZ[] = [[-0.28, 0, -0.22]]
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI
    hoop.push([-0.28 * Math.cos(a), 0.52 + 0.36 * Math.sin(a) ** 0.6, -0.22 - 0.05 * Math.sin(a)])
  }
  hoop.push([0.28, 0, -0.22])
  f.tube(hoop, 0.011, 6)
  for (const x of [-0.21, 0.21])
    f.tube(
      [
        [x, 0, 0.22],
        [x, 0.44, 0.19],
      ],
      0.01,
      6,
    )
  f.tube(
    [
      [-0.24, 0.62, -0.24],
      [0.24, 0.62, -0.24],
    ],
    0.008,
    6,
  )
  for (let i = 0; i < 6; i++) {
    f.use('wood', 0xddd8c9, f.vary(0.06))
    f.box(0, 0.44, -0.2 + 0.078 * i, 0.46, 0.016, 0.062, 0.003)
  }
}
function table(f: Form) {
  f.use('metal', 0x8f8c80)
  f.lathe(
    0,
    0,
    [
      [0, 0.2],
      [0.02, 0.2],
      [0.04, 0.05],
      [0.1, 0.022],
      [0.7, 0.022],
      [0.71, 0.12],
    ],
    16,
  )
  f.use('stone', 0xd8d3c6)
  f.lathe(
    0,
    0,
    [
      [0.71, 0.29],
      [0.735, 0.3],
      [0.735, 0],
    ],
    30,
  )
}
// The paved terrace before the row, one step above the gravel, with the chairs and tables that stand
// on it in A45606S. Its south end is inferred.
function terrace(f: Form) {
  const high = 0.15
  f.use('stone', 0xc4bca8)
  f.box(66.7, 0, -0.9, 5.4, high, 11.6, 0.012)
  for (const [x, z, turn] of [
    [65.9, -4.9, 200],
    [66.7, -4.2, 95],
    [66.1, -3.3, 340],
    [67.1, -3.0, 60],
    [67.5, -5.2, 230],
    [68.2, -4.4, 110],
  ])
    f.at(x, high, z, turn, () => chair(f))
  for (const [x, z] of [
    [66.35, -4.1],
    [67.7, -3.9],
  ])
    f.at(x, high, z, 0, () => table(f))
  f.at(60.1, 0, -4.45, 70, () => iron(f))
}
// A light garden chair of bent iron with a straight back.
function iron(f: Form) {
  f.use('metal', 0xb9b5a6)
  for (const e of [-1, 1]) {
    f.tube(
      [
        [e * 0.2, 0, -0.27],
        [e * 0.185, 0.44, -0.18],
        [e * 0.2, 0.72, -0.21],
        [e * 0.215, 0.95, -0.27],
      ],
      0.009,
      6,
    )
    f.tube(
      [
        [e * 0.2, 0, 0.24],
        [e * 0.18, 0.44, 0.17],
      ],
      0.009,
      6,
    )
  }
  for (const y of [0.62, 0.86])
    f.tube(
      [
        [-0.205, y, -0.225],
        [0, y + 0.02, -0.25],
        [0.205, y, -0.225],
      ],
      0.008,
      6,
    )
  for (let i = 0; i < 6; i++) {
    f.use('wood', 0xddd8c9, f.vary(0.06))
    f.box(0, 0.44, -0.17 + 0.066 * i, 0.4, 0.014, 0.05, 0.003)
  }
}
