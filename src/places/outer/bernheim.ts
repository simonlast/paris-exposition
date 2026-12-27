import { Form, letters, type XYZ } from '../cours/form.ts'
import { artists, artistsBay, bay, house, plate } from './bernheimPlan.ts'

// The house of the art publishers Bernheim-Jeune, and the Maison des Artistes beside it. For the
// first there is the ministry's photograph 00159163, plan VII and A-144_0025 from the air. For the
// second only the plan and the air. See bernheimPlan.ts and docs/places/italy-and-outer.md.
const white = 0xd9d4c8
const lead = 0x8c8f8f
const iron = 0x35383a
const dark = 0x26231f
type P = readonly [number, number]
const rect = (l: number, b: number, r: number, t: number): number[][] => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]
const degrees = (a: P, b: P) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
// Along the wall from a to b, seen from outside with a on the left. x starts at 0.
const along = (f: Form, a: P, b: P, fn: (long: number) => void) =>
  f.at(a[0], 0, a[1], degrees(a, b), () => fn(Math.hypot(b[0] - a[0], b[1] - a[1])))
const bands = [
  [0.86, 0.07, 0.05],
  [3.27, 0.09, 0.08],
  [3.62, 0.035, 0.04],
] as const

export function bernheim() {
  const f = new Form(94)
  const { half, deep, top, cornice } = house
  // Front, sides and back in smooth plaster on a low foot.
  const wall = (a: P, b: P, more: (long: number) => void, holes: number[][][] = []) =>
    along(f, a, b, (long) => {
      f.use('limewash', white)
      f.slab(
        [
          [0, 0],
          [long, 0],
          [long, top],
          [0, top],
        ],
        -0.25,
        0.25,
        holes,
      )
      f.use('limewash', white, 0.95)
      f.box(long / 2, 0, 0.02, long + 0.08, 0.83, 0.08, 0.01)
      more(long)
    })
  const line = (l: number, r: number) => {
    for (const [y, h, out] of bands) f.box((l + r) / 2, y, out / 2, r - l, h, out + 0.02, 0.006)
  }
  const crown = (l: number, r: number) => {
    f.box((l + r) / 2, top, 0.12, r - l, 0.1, 0.5, 0.01)
    f.box((l + r) / 2, top + 0.1, 0.16, r - l, cornice - top - 0.1, 0.6, 0.02)
  }
  wall([-half, 0], [half, 0], () => {
    const mid = half
    for (const s of [-1, 1]) {
      const [l, r] = s < 0 ? [0, mid - 2.24] : [mid + 2.24, 2 * half]
      line(l, r)
      const [p, q] = s < 0 ? [0, mid - 1.36] : [mid + 1.36, 2 * half]
      crown(p - (s < 0 ? 0.4 : 0), q + (s > 0 ? 0.4 : 0))
      flutes(f, mid + s * 2.74, 1.2, 2.98, 1.1)
      flutes(f, mid + s * 2.5, 3.98, 4.62, 1.76)
      // Heavy brackets at the corner and beside the sign.
      for (const x of [0.92 + 0.6, 3.78]) {
        f.use('limewash', white)
        f.box(mid + s * x, top - 0.42, 0.18, 0.36, 0.42, 0.36, 0.015)
        f.box(mid + s * x, top - 0.52, 0.12, 0.28, 0.1, 0.24, 0.015)
      }
    }
    sign(f, mid)
  })
  for (const s of [-1, 1]) {
    const ends: [P, P] =
      s > 0
        ? [
            [half, 0],
            [half, -deep],
          ]
        : [
            [-half, -deep],
            [-half, 0],
          ]
    wall(...ends, (long) => {
      line(0, long)
      crown(-0.4, long + 0.4)
      for (let i = 0; i < 8; i++)
        f.box(0.6 + (i * (long - 1.2)) / 7, top - 0.24, 0.12, 0.2, 0.24, 0.26, 0.012)
      // The rain pipe, close to the front corner.
      const x = s > 0 ? 0.16 : long - 0.16
      f.use('zinc', lead, 1.15)
      f.bar([x, 0.1, 0.11], [x, top - 0.02, 0.11], 0.085, 0.085)
      for (const y of [0.9, 2.4, 3.9]) f.box(x, y, 0.09, 0.13, 0.05, 0.13)
    })
  }
  // The back, with the shallow projection of the plan and a shut door.
  wall([half, -deep], [-half, -deep], (long) => {
    line(0, long / 2 - 1.5)
    line(long / 2 + 1.1, long)
    crown(-0.4, long + 0.4)
    const x = long / 2 - 0.2
    f.box(x, 0, 0.14, 2.6, 3.62, 0.28, 0.015)
    f.use('wood', 0x6a5a48)
    for (const s of [-1, 1]) f.box(x + s * 0.46, 0.12, 0.29, 0.9, 2.3, 0.05, 0.008)
  })
  entry(f)
  cover(f)
  return f
}

// Rounded flutes in the plaster that die away upwards. Their feet make a scalloped shadow.
function flutes(f: Form, x: number, low: number, high: number, wide: number) {
  const n = Math.round(wide / 0.16)
  const w = wide / n
  f.use('limewash', white)
  for (let i = 0; i < n; i++) {
    const c = x - wide / 2 + (i + 0.5) * w
    const at = (k: number, y: number, out: number): XYZ => {
      const a = (k / 6) * Math.PI
      return [c - (w / 2) * Math.cos(a), y, 0.003 + out * Math.sin(a)]
    }
    for (let k = 0; k < 6; k++) {
      f.quad(at(k, low, 0.035), at(k + 1, low, 0.035), at(k + 1, high, 0.004), at(k, high, 0.004))
      f.tri([c, low, 0.003], at(k + 1, low, 0.035), at(k, low, 0.035))
    }
  }
}

// The raised middle of the cornice over the name.
function sign(f: Form, x: number) {
  const { top, cornice } = house
  const out: P[] = [
    [-1.36, top - 0.1],
    [1.36, top - 0.1],
    [1.36, 5.72],
    [0.62, 6.26],
    [-0.62, 6.26],
    [-1.36, 5.72],
  ]
  f.use('limewash', white)
  f.slab(
    out.map(([u, v]) => [x + u, v]),
    -0.4,
    0.4,
    [],
    true,
  )
  // A moulding of three steps follows its top.
  for (const [o, t] of [
    [0.34, 0.12],
    [0.26, 0.24],
    [0.17, 0.33],
  ]) {
    const y = (v: number) => v - t + 0.16
    for (const s of [-1, 1]) {
      f.bar([x + s * 1.4, y(5.7), o / 2], [x + s * 0.62, y(6.27), o / 2], 0.12, o)
      f.box(x + s * 1.36, top + 0.1, o / 2, 0.14, y(5.72) - top - 0.1, o)
    }
    f.box(x, y(6.27) - 0.06, o / 2, 1.3, 0.12, o)
  }
  f.box(x, cornice - 0.7, 0.01, 2.3, 0.2, 0.05)
  // The board, its corners cut at the foot. The three smallest lines cannot be read and are left out.
  f.use('limewash', white, 1.06)
  f.slab(
    [
      [-1.02, 4.84],
      [-0.8, 4.62],
      [0.8, 4.62],
      [1.02, 4.84],
      [1.02, 5.62],
      [0.66, 5.86],
      [-0.66, 5.86],
      [-1.02, 5.62],
    ].map(([u, v]) => [x + u, v]),
    0.02,
    0.05,
  )
  f.use('plaster', dark)
  letters(f, 'BERNHEIM-JEUNE & CIE', x, 5.37, 0.076, 2.0, 0.165, 0.034, 0.012)
  letters(f, "ÉDITEURS D'ART", x, 5.18, 0.074, 1.2, 0.085, 0.015, 0.008)
  letters(f, '83 RUE DU FAUBOURG SAINT-HONORÉ', x, 5.01, 0.074, 2.05, 0.09, 0.017, 0.008)
}

// The bay: a tall niche between two slanting doors, on a low plate.
function entry(f: Form) {
  f.use('stone', 0xb9b2a4)
  const top = 0.13
  for (let i = 1; i < plate.length - 1; i++)
    f.tri(
      [plate[0][0], top, 0],
      [plate[i][0], top, plate[i][1]],
      [plate[i + 1][0], top, plate[i + 1][1]],
    )
  for (let i = 1; i < plate.length; i++) {
    const [a, b] = [plate[i - 1], plate[i]]
    f.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], top, b[1]], [a[0], top, a[1]])
  }
  const roof = 3.74
  for (let i = 1; i < bay.length; i++) {
    const [a, b] = [bay[i - 1], bay[i]]
    along(f, a, b, (long) => {
      const mid = long / 2
      const door = i === 2 || i === 4
      const niche = i === 3
      f.use('limewash', white)
      const holes = door ? [rect(mid - 0.53, 0.26, mid + 0.53, 3.14)] : []
      if (!niche) f.slab(rect(0, 0, long, roof), -0.2, 0.2, holes, true)
      else {
        const open = (o: number, foot: number): number[][] => [
          [mid - 0.55 - o, foot],
          [mid + 0.55 + o, foot],
          [mid + 0.55 + o, 3.62 + 0.4 * o],
          [mid + 0.2 + 0.4 * o, 4.02 + o],
          [mid - 0.2 - 0.4 * o, 4.02 + o],
          [mid - 0.55 - o, 3.62 + 0.4 * o],
        ]
        f.slab(
          [
            [0, 0],
            [long, 0],
            [long, roof],
            [mid + 0.85, roof],
            [mid + 0.85, 3.75],
            [mid + 0.33, 4.34],
            [mid - 0.33, 4.34],
            [mid - 0.85, 3.75],
            [mid - 0.85, roof],
            [0, roof],
          ],
          -0.2,
          0.2,
          [open(0, 1.12)],
          true,
        )
        // Its surround stands forward, and the head runs back to the wall.
        f.slab(
          [
            [mid - 0.87, 0.95],
            [mid + 0.87, 0.95],
            [mid + 0.87, 3.75],
            [mid + 0.35, 4.36],
            [mid - 0.35, 4.36],
            [mid - 0.87, 3.75],
          ],
          0,
          0.07,
          [open(0.02, 1.12)],
        )
        for (const s of [-1, 1]) {
          f.quad(
            ...(s > 0
              ? order(
                  [mid + 0.33, 4.34, 0],
                  [mid + 0.33, 4.34, -1.6],
                  [mid + 0.85, 3.75, -1.6],
                  [mid + 0.85, 3.75, 0],
                )
              : order(
                  [mid - 0.85, 3.75, 0],
                  [mid - 0.85, 3.75, -1.6],
                  [mid - 0.33, 4.34, -1.6],
                  [mid - 0.33, 4.34, 0],
                )),
          )
          f.box(mid + s * 0.59, 1, -0.65, 0.08, 2.75, 1)
        }
        f.quad(
          [mid - 0.33, 4.34, 0],
          [mid + 0.33, 4.34, 0],
          [mid + 0.33, 4.34, -1.6],
          [mid - 0.33, 4.34, -1.6],
        )
        f.use('limewash', 0x6b655b)
        f.slab(rect(mid - 0.62, 1, mid + 0.62, 4.1), -1.1, 0.04)
        f.box(mid, 1.02, -0.6, 1.24, 0.1, 1.1)
        // The block on which a bronze stood. The figure waits with the other statues.
        f.use('limewash', white)
        f.box(mid, 1.12, -0.5, 0.56, 0.42, 0.5, 0.01)
        f.box(mid, 1.04, 0.05, 1.5, 0.08, 0.22, 0.01)
      }
      if (door) leaf(f, mid)
      // Grooves on the piers, and the slab that shades the doors.
      f.use('limewash', white, 0.8)
      if (door)
        for (const s of [-1, 1])
          for (const y of [2.72, 2.8]) f.box(mid + s * 0.61, y, 0, 0.13, 0.018, 0.012)
      f.use('limewash', white)
    })
  }
  hood(f, roof)
}
const order = (a: XYZ, b: XYZ, c: XYZ, d: XYZ): [XYZ, XYZ, XYZ, XYZ] => [a, d, c, b]
function leaf(f: Form, x: number) {
  f.use('stone', 0xb9b2a4)
  f.box(x, 0.13, -0.06, 1.06, 0.13, 0.36, 0.01)
  f.use('metal', iron)
  const z = -0.13
  f.slab(
    rect(x - 0.53, 0.26, x + 0.53, 3.14),
    z,
    0.05,
    [rect(x - 0.46, 0.36, x + 0.46, 2.66), rect(x - 0.46, 2.72, x + 0.46, 3.08)],
    true,
  )
  f.bar([x - 0.41, 1.1, z + 0.09], [x - 0.41, 1.62, z + 0.09], 0.025, 0.025)
  f.use('pane', 0xc9d2d4)
  f.slab(rect(x - 0.48, 0.34, x + 0.48, 3.1), z + 0.02, 0)
  f.use('cloth', dark)
  f.slab(rect(x - 0.6, 0.2, x + 0.6, 3.2), -0.5, 0)
}
// The slab over the doors follows the bay, with a rounded edge.
function hood(f: Form, roof: number) {
  const { half } = house
  const line = (o: number): P[] => [
    [-2.24 - o, 0],
    [-2.24 - o, 0.68 + 0.4 * o],
    [-1.2 - 0.4 * o, 1.56 + o],
    [1.2 + 0.4 * o, 1.56 + o],
    [2.24 + o, 0.68 + 0.4 * o],
    [2.24 + o, 0],
  ]
  const tiers = [
    [0.02, 3.38],
    [0.14, 3.42],
    [0.2, 3.5],
    [0.2, 3.62],
    [0.12, roof],
  ] as const
  f.use('limewash', white)
  for (let t = 1; t < tiers.length; t++) {
    const [low, high] = [line(tiers[t - 1][0]), line(tiers[t][0])]
    for (let i = 1; i < low.length; i++) {
      if (i === 3) {
        // It stops against the surround of the niche.
        for (const s of [-1, 1]) {
          const cut = (p: P): XYZ => [s * 0.87, 0, p[1]]
          const [a, b] = s < 0 ? [low[2], high[2]] : [low[3], high[3]]
          const q: XYZ[] = [
            [a[0], tiers[t - 1][1], a[1]],
            [cut(a)[0], tiers[t - 1][1], a[1]],
            [cut(b)[0], tiers[t][1], b[1]],
            [b[0], tiers[t][1], b[1]],
          ]
          if (s < 0) f.quad(q[0], q[1], q[2], q[3])
          else f.quad(q[1], q[0], q[3], q[2])
        }
        continue
      }
      const y = (k: number) => tiers[k][1]
      f.quad(
        [low[i - 1][0], y(t - 1), low[i - 1][1]],
        [low[i][0], y(t - 1), low[i][1]],
        [high[i][0], y(t), high[i][1]],
        [high[i - 1][0], y(t), high[i - 1][1]],
      )
    }
  }
  const lid = line(0.12)
  f.use('zinc', lead)
  for (let i = 1; i < lid.length - 1; i++)
    f.tri(
      [lid[0][0], roof, lid[0][1]],
      [lid[i][0], roof, lid[i][1]],
      [lid[i + 1][0], roof, lid[i + 1][1]],
    )
}

// Two slopes of zinc behind the cornice, with a raised strip of glass along the ridge.
function cover(f: Form) {
  const { half, deep, cornice } = house
  const ridge = 6.15
  const y = (x: number) => ridge - ((ridge - cornice + 0.05) * Math.abs(x)) / half
  const [front, back] = [-0.4, -deep]
  f.use('zinc', lead)
  for (const s of [-1, 1]) {
    const n = 22
    for (let i = 0; i < n; i++) {
      const [a, b] = [front + ((back - front) * i) / n, front + ((back - front) * (i + 1)) / n]
      f.use('zinc', lead, f.vary(0.06))
      const q: XYZ[] = [
        [0, ridge, a],
        [s * half, y(half), a],
        [s * half, y(half), b],
        [0, ridge, b],
      ]
      if (s > 0) f.quad(q[0], q[1], q[2], q[3])
      else f.quad(q[3], q[2], q[1], q[0])
      f.bar([0, ridge + 0.02, a], [s * half, y(half) + 0.02, a], 0.04, 0.05)
    }
  }
  // A gutter of lead fills the space behind the cornice.
  f.use('zinc', lead, 0.9)
  f.box(0, cornice - 0.12, -0.3, 2 * half, 0.06, 0.7)
  f.box(0, cornice - 0.12, -deep + 0.1, 2 * half, 0.06, 0.6)
  f.use('limewash', white, 0.96)
  for (const z of [front, back])
    f.at(0, 0, z, z === back ? 180 : 0, () =>
      f.slab(
        [
          [-half, cornice - 0.1],
          [half, cornice - 0.1],
          [half, y(half) + 0.04],
          [0, ridge + 0.04],
          [-half, y(half) + 0.04],
        ],
        -0.14,
        0.14,
        [],
        true,
      ),
    )
  // The lantern.
  const [a, b, w] = [-1.7, -deep + 1.3, 1.25]
  const [low, high] = [y(w) + 0.28, ridge + 0.62]
  f.use('zinc', lead, 1.1)
  for (const s of [-1, 1]) f.box(s * w, y(w) - 0.1, (a + b) / 2, 0.1, low - y(w) + 0.1, a - b)
  for (const z of [a, b])
    f.at(0, 0, z, z === b ? 180 : 0, () =>
      f.slab(
        [
          [-w - 0.05, y(w) - 0.2],
          [w + 0.05, y(w) - 0.2],
          [w + 0.05, low],
          [0, high],
          [-w - 0.05, low],
        ],
        -0.05,
        0.05,
        [],
        true,
      ),
    )
  for (const s of [-1, 1]) {
    f.use('glass', 0x8d989b)
    const q: XYZ[] = [
      [0, high, a],
      [s * (w + 0.08), low, a],
      [s * (w + 0.08), low, b],
      [0, high, b],
    ]
    if (s > 0) f.quad(q[0], q[1], q[2], q[3])
    else f.quad(q[3], q[2], q[1], q[0])
    f.use('metal', 0x8a8f8f)
    for (let i = 0; i <= 26; i++) {
      const z = a + ((b - a) * i) / 26
      f.bar([0, high + 0.015, z], [s * (w + 0.08), low + 0.015, z], 0.03, 0.035)
    }
  }
  f.box(0, high - 0.02, (a + b) / 2, 0.14, 0.06, a - b)
}

// The Maison des Artistes. Plan VII gives its walls, posts and the bay of glass. From the air one
// sees white walls below and a dark upper floor under a white head. Two beams join its long sides
// over a low ridged roof that lies inside. Panes and mouldings are kept plain. The doors are shut.
export function maisonArtistes() {
  const f = new Form(95)
  const { half, deep, wall, top, stairs, court } = artists
  const posts = [0, -2.6, -5, -7.4, stairs]
  const sash = (l: number, b: number, r: number, t: number, across: number, up: number) => {
    f.use('wood', 0x3c3833)
    f.slab(rect(l, b, r, t), -0.14, 0.06, [rect(l + 0.07, b + 0.07, r - 0.07, t - 0.07)])
    for (let i = 1; i < across; i++) f.box(l + ((r - l) * i) / across, b, -0.11, 0.045, t - b, 0.05)
    for (let i = 1; i < up; i++) f.box((l + r) / 2, b + ((t - b) * i) / up, -0.11, r - l, 0.045, 0.05)
    f.use('pane', 0xb9c4c6)
    f.slab(rect(l, b, r, t), -0.12, 0)
    f.use('cloth', dark)
    f.slab(rect(l - 0.05, b - 0.05, r + 0.05, t + 0.05), -0.22, 0)
  }
  // Upper floor of dark sashes between white posts, all round.
  const upper = (long: number, n: number) => {
    f.use('limewash', white)
    f.box(long / 2, wall, 0.04, long + 0.2, 0.22, 0.28, 0.012)
    f.slab(
      rect(0, wall, long, top - 0.1),
      -0.2,
      0.2,
      Array.from({ length: n }, (_, i) =>
        rect((long * i) / n + 0.1, wall + 0.3, (long * (i + 1)) / n - 0.1, top - 0.3),
      ),
    )
    // The inner face, seen from above over the roof.
    f.box(long / 2, top - 0.85, -0.27, long - 0.6, 0.7, 0.05)
    for (let i = 0; i < n; i++)
      sash((long * i) / n + 0.1, wall + 0.3, (long * (i + 1)) / n - 0.1, top - 0.3, 3, 4)
  }
  for (const s of [-1, 1]) {
    const ends: [P, P] =
      s > 0
        ? [
            [half, 0],
            [half, -deep],
          ]
        : [
            [-half, -deep],
            [-half, 0],
          ]
    along(f, ...ends, (long) => {
      const u = (z: number) => (s > 0 ? -z : long + z)
      const spans = posts.slice(1).map((z, i) => [u(z), u(posts[i])].sort((p, q) => p - q))
      const holes = spans.map(([l, r]) => rect(l + 0.12, 0.7, r - 0.12, 3.7))
      f.use('limewash', white)
      f.slab(rect(0, 0, long, wall), -0.2, 0.2, holes)
      for (const [l, r] of spans) sash(l + 0.12, 0.7, r - 0.12, 3.7, 3, 4)
      upper(long, 6)
    })
  }
  along(f, [-half, 0], [half, 0], (long) => {
    f.use('limewash', white)
    f.slab(rect(0, 0, long, wall), -0.2, 0.2, [rect(half - 2.3, 0.02, half + 2.3, 3.9)])
    upper(long, 3)
  })
  // The bay: glass from the ground to the upper floor, with a double door in the middle.
  for (let i = 1; i < artistsBay.length; i++)
    along(f, artistsBay[i - 1], artistsBay[i], (long) => {
      if (i === 2) {
        sash(long / 2 - 0.8, 0.1, long / 2 + 0.8, 2.5, 2, 1)
        for (const s of [-1, 1])
          sash(long / 2 + s * 0.98 - 0.18, 0.1, long / 2 + s * 0.98 + 0.18, 2.5, 1, 1)
        sash(0.02, 2.55, long - 0.02, 3.9, 6, 1)
      } else sash(0.04, 0.1, long - 0.04, 3.9, 3, 4)
      f.use('limewash', white)
      for (const x of [0, long]) f.box(x, 0, -0.08, 0.16, 3.95, 0.16, 0.01)
    })
  const flat = (y: number, up: boolean) => {
    const p = artistsBay.map(([x, z]): XYZ => [x * 1.06, y, z * 1.12])
    if (up) f.quad(p[0], p[1], p[2], p[3])
    else f.quad(p[3], p[2], p[1], p[0])
  }
  f.use('limewash', white)
  flat(4.12, true)
  flat(3.9, false)
  for (let i = 1; i < artistsBay.length; i++) {
    const [a, b] = [artistsBay[i - 1], artistsBay[i]].map(([x, z]) => [x * 1.06, z * 1.12])
    f.quad([a[0], 3.9, a[1]], [b[0], 3.9, b[1]], [b[0], 4.12, b[1]], [a[0], 4.12, a[1]])
  }
  // The back, whose way in is shut with boards, and the fenced court behind it.
  along(f, [half, -deep], [-half, -deep], (long) => {
    f.use('limewash', white)
    f.slab(rect(0, 0, long, wall), -0.2, 0.2, [rect(half - 1.05, 0.02, half + 1.05, 3)])
    f.use('wood', 0x5e564b)
    for (let i = 0; i < 12; i++) f.box(half - 0.96 + i * 0.175, 0.02, -0.12, 0.168, 2.98, 0.04, 0.004)
    upper(long, 3)
  })
  const corners: P[] = [
    [court.half, -deep],
    [court.half, court.back],
    [-court.half, court.back],
    [-court.half, -deep],
  ]
  for (let i = 1; i < corners.length; i++)
    along(f, corners[i - 1], corners[i], (long) => {
      f.use('limewash', white)
      for (const x of [0, long]) f.box(x, 0, 0, 0.16, 1.05, 0.16, 0.01)
      if (i === 2) {
        // The plan draws the far end double: a pair of gates, shut.
        for (const s of [-1, 1]) {
          const mid = long / 2 + (s * (long / 2 - 0.05)) / 2
          const wide = long / 2 - 0.19
          for (const y of [0.1, 0.86]) f.box(mid, y, 0, wide, 0.07, 0.05, 0.006)
          for (const e of [-1, 1]) f.box(mid + e * (wide / 2 - 0.03), 0.1, 0, 0.06, 0.83, 0.05, 0.006)
          for (let k = 1; k < 8; k++) f.box(mid + (k / 8 - 0.5) * wide, 0.15, 0, 0.03, 0.73, 0.03)
        }
        f.use('metal', iron)
        f.box(long / 2, 0.55, 0.035, 0.16, 0.035, 0.02)
        return
      }
      f.box(long / 2, 0.92, 0, long, 0.08, 0.1, 0.01)
      f.box(long / 2, 0.2, 0, long, 0.06, 0.06)
      for (let k = 1; k < long / 0.24; k++)
        f.box((k * long) / Math.ceil(long / 0.24), 0.2, 0, 0.035, 0.75, 0.035)
    })
  f.use('roughcast', 0xb9b09f)
  f.quad(
    [-court.half, 0.03, -deep],
    [court.half, 0.03, -deep],
    [court.half, 0.03, court.back],
    [-court.half, 0.03, court.back],
  )
  lid(f)
  return f
}
// The roof inside the head of the walls: two low slopes of zinc with a sharp ridge along the house,
// a gutter either side, and two beams across.
function lid(f: Form) {
  const { half, deep, top } = artists
  const base = top - 0.8
  const [eave, ridge, a, b] = [half - 0.75, base + 0.52, -0.55, -deep + 0.55]
  f.use('zinc', lead)
  const inner = half - 0.27
  f.quad(
    [-inner, base, -0.27],
    [inner, base, -0.27],
    [inner, base, 0.27 - deep],
    [-inner, base, 0.27 - deep],
  )
  const edge = base + 0.12
  for (const s of [-1, 1]) {
    const [low, high] = [(z: number): XYZ => [s * eave, edge, z], (z: number): XYZ => [0, ridge, z]]
    if (s > 0) f.quad(low(a), low(b), high(b), high(a))
    else f.quad(low(b), low(a), high(a), high(b))
    if (s > 0) f.quad([eave, base, a], [eave, base, b], low(b), low(a))
    else f.quad([-eave, base, b], [-eave, base, a], low(a), low(b))
    // Standing seams from the ridge to the gutter.
    const n = 24
    for (let k = 0; k <= n; k++) {
      const z = a + ((b - a) * k) / n
      f.bar([s * eave, edge + 0.012, z], [0, ridge + 0.012, z], 0.022, 0.03)
    }
  }
  f.quad([-eave, base, a], [eave, base, a], [eave, edge, a], [-eave, edge, a])
  f.tri([-eave, edge, a], [eave, edge, a], [0, ridge, a])
  f.quad([eave, base, b], [-eave, base, b], [-eave, edge, b], [eave, edge, b])
  f.tri([eave, edge, b], [-eave, edge, b], [0, ridge, b])
  f.bar([0, ridge + 0.02, a], [0, ridge + 0.02, b], 0.08, 0.05)
  f.use('wood', white)
  for (const s of [-1, 1]) f.box(s * (half - 0.1), top - 0.16, -deep / 2, 0.4, 0.16, deep + 0.2, 0.01)
  for (let i = 0; i <= 3; i++)
    f.box(0, top - 0.16, (-deep * i) / 3 + [-0.1, 0, 0, 0.1][i], 2 * half, 0.16, i % 3 ? 0.2 : 0.4, 0.01)
}
