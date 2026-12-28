import { CatmullRomCurve3, Color, Vector3 } from 'three'
import { spread } from '../../kit/signs/block.ts'
import { Form, letters, raised, type XYZ } from '../cours/form.ts'
import { bush, sheet, shorn, sward, turfed } from '../../plants/gardens.ts'
import { leafyMound } from '../../plants/flowerBeds.ts'
import {
  edge,
  flight,
  floor,
  front,
  gravel,
  lawnAt,
  ring,
  rings,
  south,
  top,
} from '../../world/reims.ts'

// The mausoleum of the battles of Champagne, cast in concrete: a tent of eight flared sides with a
// lantern through it, and a steep gable of letters and laurel over the door. All of the front is
// read from A47891, the only photograph. The back repeats what shows of the sides, by plan VI.
type P = readonly [number, number]
// Cement as grey as on A47891, where the front is no warmer than the whitewashed kerbs.
const pale = 0xbdb7ac,
  stone = 0xada698,
  // The head of the lantern has an eighth of the light of its shaft in A47891.
  smoked = 0x615a50,
  bronze = 0x756d5b,
  iron = 0x4b4740
const { PI, cos, sin, abs, hypot, atan2 } = Math
const deg = 180 / PI
const face = 2.42
// Middle of the lantern, the tent and the pillar.
const axis = -0.6
// The floor in the measures of the plate.
const sole = 1.38
// A line through a few points, drawn smooth.
const soft = (p: XYZ[], n = 5): XYZ[] =>
  new CatmullRomCurve3(p.map((q) => new Vector3(...q)))
    .getPoints(n * (p.length - 1))
    .map((q) => [q.x, q.y, q.z])

export function reimsMausoleum() {
  const f = new Form(4242)
  ground(f)
  // Heights of the building were read from the plate over a level 17 cm below the walk.
  f.at(0, floor - sole, 0, 0, () => {
    tent(f)
    lantern(f)
    crest(f)
    gable(f)
    porch(f)
    room(f)
  })

  return f
}

const cast = (f: Form, tone = stone) => f.use('stone', tone, f.vary(0.04))

// A disc or ring segment of steps, with two fillets run along each riser.
function ground(f: Form) {
  const [cx, cz] = ring
  const n = 72
  const at = (r: number, y: number, i: number, from: number, to: number): XYZ => {
    const a = from + ((to - from) * i) / n
    return [cx + r * sin(a), y, cz + r * cos(a)]
  }
  // Gravel round the steps and up to the flight.
  f.use('roughcast', 0xaaa396)
  for (let i = 0; i < n; i++)
    f.quad(
      at(1.5, top, i, -PI, PI),
      at(gravel + 0.04, top, i, -PI, PI),
      at(gravel + 0.04, top, i + 1, -PI, PI),
      at(1.5, top, i + 1, -PI, PI),
    )
  f.quad(
    [-flight.half, top - 0.001, 4.6],
    [-flight.half, top - 0.001, flight.z],
    [flight.half, top - 0.001, flight.z],
    [flight.half, top - 0.001, 4.6],
  )
  let low: number = top
  const open = 1.66
  for (const [k, { r, y }] of rings.entries()) {
    const h = y - low
    const section: [number, number][] = [
      [r - 0.035, low],
      [r - 0.035, low + 0.22 * h],
      [r - 0.015, low + 0.3 * h],
      [r - 0.02, low + 0.42 * h],
      [r - 0.04, low + 0.46 * h],
      [r - 0.012, low + 0.58 * h],
      [r - 0.018, low + 0.72 * h],
      [r - 0.03, low + 0.76 * h],
      [r, low + 0.86 * h],
      [r, y - 0.012],
      [r - 0.012, y],
      [k < 3 ? rings[k + 1].r - 0.06 : 1.0, y],
    ]
    for (let i = 0; i < n; i++) {
      f.use('stone', 0x9d9585, 1 + 0.05 * sin(i * 1.7) * sin(i * 0.61))
      for (let j = 1; j < section.length; j++) {
        const [[a, ya], [b, yb]] = [section[j - 1], section[j]]
        f.quad(
          at(a, ya, i, -open, open),
          at(a, ya, i + 1, -open, open),
          at(b, yb, i + 1, -open, open),
          at(b, yb, i, -open, open),
        )
      }
    }
    low = y
  }
  // Low walls that close the steps on both sides.
  for (const s of [-1, 1]) {
    cast(f)
    f.box(s * 4.05, 0, axis, 1.7, 0.88, 0.2, 0.02)
    f.box(s * 4.05, 0.88, axis, 1.74, 0.035, 0.25, 0.012)
  }
  // The flight before the door between its two whitewashed kerbs.
  const rise = top / flight.n
  const w = (t: number, s: number) => s * (flight.half + (flight.wide[s < 0 ? 0 : 1] - flight.half) * t)
  for (let i = 0; i < flight.n; i++) {
    const [t, u] = [i / flight.n, (i + 1) / flight.n]
    const [z, Z] = [t, u].map((k) => flight.z + (flight.foot - flight.z) * k)
    const y = top - rise * i
    f.use('stone', 0x544f46, f.vary(0.05))
    f.quad(
      [w(t, -1), y - rise, z],
      [w(t, 1), y - rise, z],
      [w(t, 1), y - 0.02, z],
      [w(t, -1), y - 0.02, z],
    )
    f.box((w(t, 1) + w(t, -1)) / 2, y - 0.04, z - 0.01, w(t, 1) - w(t, -1), 0.04, 0.05, 0.012)
    if (i === flight.n - 1) continue
    f.use('stone', 0x6f695e, f.vary(0.05))
    f.quad(
      [w(t, -1), y - rise, z],
      [w(u, -1), y - rise, Z],
      [w(u, 1), y - rise, Z],
      [w(t, 1), y - rise, z],
    )
  }
  for (const s of [-1, 1]) {
    f.use('limewash', 0xd9d4c6)
    kerb(
      f,
      [w(0, s) + s * 0.09, top + 0.06, flight.z - 0.08],
      [w(1, s) + s * 0.09, 0.06, flight.foot + 0.03],
    )
    // The side of the flight, which the treads run against.
    f.use('stone', 0x857d6f)
    const cheek: XYZ[] = [
      [w(0, s) + s * 0.012, 0, flight.z],
      [w(1, s) + s * 0.012, 0, flight.foot],
      [w(1, s) + s * 0.012, 0.05, flight.foot],
      [w(0, s) + s * 0.012, top + 0.05, flight.z],
    ]
    const [p, q, r, o] = s < 0 ? [...cheek].reverse() : cheek
    f.quad(p, q, r, o)
  }
  // The flight on the south side, by the plan.
  f.at(south.x, 0, south.z, -atan2(south.way[0], south.way[1]) * deg, () => {
    const run = south.long / south.n
    for (let i = 0; i < south.n; i++) {
      f.use('stone', 0x8d8475, f.vary(0.05))
      f.box(0, 0, (i * run) / 2 - 0.45, 2 * south.half, top - rise * i - rise, i * run + 0.9, 0.012)
    }
    f.use('stone', 0x8d8475, f.vary(0.05))
    f.box(0, 0, -0.45, 2 * south.half, top - 0.002, 0.9, 0.012)
    for (const s of [-1, 1]) {
      f.use('limewash', 0xd9d4c6)
      kerb(
        f,
        [s * (south.half + 0.09), top + 0.06, -0.13],
        [s * (south.half + 0.09), 0.06, south.long + 0.03],
      )
    }
  })
  hoops(f)
}
function kerb(f: Form, a: XYZ, b: XYZ) {
  const n = 14
  f.tube(
    Array.from({ length: n + 1 }, (_, i): XYZ => {
      const t = (1 - cos((PI * i) / n)) / 2
      return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t - 0.05 * (2 * t - 1) ** 6,
        a[2] + (b[2] - a[2]) * t,
      ]
    }),
    (t) => 0.082 * Math.sqrt(1 - cos(PI * t) ** 40) + 0.004,
    14,
  )
}
// The fences of the park along the lawns, as sharp on the plate as any thing in it: bright wires that
// cross in lozenges to a rail at 28 cm, close in round hoops over it, and are held by thin flat posts.
function hoops(f: Form) {
  const line = (p: readonly P[], ground: (x: number, z: number) => number, pitch = 0.105) => {
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]]
      const long = hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(2, Math.round(long / pitch))
      const at = (k: number, y: number): XYZ => {
        const t = k / n
        const [x, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
        return [x, ground(x, z) + y, z]
      }
      f.use('metal', 0x8f8c80)
      for (let k = -1; k < n; k++) {
        // Hands bend such wire, so no two hoops are the same height.
        const tall = 0.078 + 0.01 * sin(5.1 * k + 2.3 * i)
        if (k >= 0 && k + 2 <= n)
          f.tube(
            Array.from({ length: 8 }, (_, j) => {
              const w = (PI * j) / 7
              return at(k + 1 - cos(w), 0.285 + tall * sin(w))
            }),
            0.0032,
            4,
          )
        for (const [from, to] of [
          [k, k + 2.4],
          [k + 2.4, k],
        ]) {
          // Wires that run past an end of the piece stop at its post.
          const cut = (q: number) => Math.max(0, Math.min(n, q))
          const y = (q: number) => 0.02 + (0.265 * (q - from)) / (to - from)
          const [u, v] = [cut(from), cut(to)]
          if (abs(u - v) > 0.2) f.bar(at(u, y(u)), at(v, y(v)), 0.0042, 0.0042)
        }
      }
      for (const y of [0.285, 0.05]) f.bar(at(0, y), at(n, y), 0.0045, 0.0045)
      f.use('metal', 0x8d8b7e)
      const posts = Math.max(1, Math.round(long / 1.7))
      for (let k = i > 1 ? 1 : 0; k <= posts; k++) {
        const [x, y, z] = at((k / posts) * n, 0)
        f.box(x, y - 0.05, z, 0.022, 0.42, 0.012, 0.002)
      }
    }
  }
  line(
    [
      [-1.14, 5.3],
      [-1.18, 7.2],
      [-1.4, 8.6],
      [-2.05, 9.15],
      [-3.13, 9.85],
      [-4.2, 9.25],
      [-4.9, 6.9],
    ],
    lawnAt,
  )
  line(
    [
      [1.14, 5.3],
      [1.18, 7.1],
      [1.66, 8.55],
      [2.0, 8.7],
      [2.65, 8.92],
      [3.75, 9.25],
      [4.5, 6.9],
    ],
    lawnAt,
  )
  // Between the walk and the lawn on which the photographer stood.
  const [l, r] = front
  line(
    [
      [l[0] + 0.1, l[1] + 0.09],
      [r[0] - 0.1, r[1] + 0.11],
    ],
    () => -0.1,
  )
}

// Height and half the width of the tent, from the plate's outline on both sides.
const flare: P[] = [
  [7.12, 0.97],
  [6.1, 1.19],
  [5.1, 1.4],
  [4.3, 1.58],
  [3.7, 1.72],
  [3.35, 1.81],
  [3.0, 1.95],
  [2.7, 2.1],
  [2.3, 2.33],
  [1.9, 2.58],
  [1.6, 2.79],
  [1.4, 2.94],
  [1.22, 3.12],
  [1.1, 3.36],
  [0.8, 3.5],
]
const eighth = 0.4142
function tent(f: Form) {
  // Corners anticlockwise from the front, seen from above with x to the right and z down.
  // At the top the two front corners draw back to the lantern.
  const corner = (h: number, i: number): P => {
    const t = Math.min(1, Math.max(0, (1.58 - h) / 0.61)),
      [fx, fz] = [h * eighth + (W - h * eighth) * t, h + (C - h) * t]
    const c: P[] = [
      [fx, fz],
      [h, h * eighth],
      [h, -h * eighth],
      [h * eighth, -h],
      [-h * eighth, -h],
      [-h, -h * eighth],
      [-h, h * eighth],
      [-fx, fz],
    ]
    const [x, z] = c[(i + 8) % 8]
    return [x, axis + z]
  }
  const fine = flare.flatMap(([y, h], i): P[] =>
    i && y > 3
      ? [0.25, 0.5, 0.75, 1].map((t) => [
          flare[i - 1][0] + (y - flare[i - 1][0]) * t,
          flare[i - 1][1] + (h - flare[i - 1][1]) * t,
        ])
      : [[y, h]],
  )
  for (let i = 0; i < 8; i++)
    for (let k = 1; k < fine.length; k++) {
      const [[y, h], [Y, H]] = [fine[k - 1], fine[k]]
      // Nothing crosses the way in under the gable.
      if (i === 7) continue
      const m = 8
      for (let j = 0; j < m; j++) {
        const p = (h: number, y: number, t: number): XYZ => {
          const [a, b] = [corner(h, i), corner(h, i + 1)]
          let q = t
          if (y < 3.4 && (i === 0 || i === 6)) {
            // Start at the wall of the porch.
            const from = Math.max(0, (1.3 - abs(i ? b[0] : a[0])) / abs(b[0] - a[0]))
            q = i ? t * (1 - from) : from + t * (1 - from)
          }
          return [a[0] + (b[0] - a[0]) * q, y, a[1] + (b[1] - a[1]) * q]
        }
        f.use('stone', y > 4.4 ? 0x9f9787 : stone, 1 + 0.02 * sin(1.3 * k + i))
        f.quad(p(H, Y, j / m), p(H, Y, (j + 1) / m), p(h, y, (j + 1) / m), p(h, y, j / m))
      }
    }
  // The top runs up a little to the lantern.
  for (let i = 0; i < 8; i++) {
    const [a, b] = [corner(flare[0][1], i), corner(flare[0][1], i + 1)]
    cast(f, 0x9f9787)
    f.tri([a[0], 7.12, a[1]], [b[0], 7.12, b[1]], [0, 7.4, axis])
  }
}

// The lantern has four narrow sides to the front and four open ones between them.
const W = 0.535,
  C = 0.18
function lantern(f: Form) {
  const [low, eaves] = [6.0, 10.9]
  const [sill, spring] = [9.72, 10.31]
  const wide = (W - C) * Math.SQRT2,
    deep = (W + C) / Math.SQRT2
  for (let q = 0; q < 4; q++) {
    f.at(0, 0, axis, 90 * q, () => {
      for (const [a, b, tone] of [
        [low, 9.35, pale],
        [9.35, eaves, smoked],
      ]) {
        f.use('stone', tone, f.vary(0.03))
        f.slab(
          [
            [-C, a],
            [C, a],
            [C, b],
            [-C, b],
          ],
          W - 0.1,
          0.1,
        )
      }
    })
    f.at(0, 0, axis, 90 * q + 45, () => {
      f.use('stone', pale, f.vary(0.03))
      const w = wide / 2
      f.slab(
        [
          [-w, low],
          [w, low],
          [w, 9.35],
          [-w, 9.35],
        ],
        deep - 0.1,
        0.1,
      )
      f.use('stone', smoked, f.vary(0.03))
      const r = 0.195
      const arch = [
        [-r, sill],
        [r, sill],
        ...Array.from({ length: 13 }, (_, i) => {
          const a = (PI * i) / 12
          return [r * cos(a), spring + 1.02 * r * sin(a)]
        }),
      ]
      f.slab(
        [
          [-w, 9.35],
          [w, 9.35],
          [w, eaves],
          [-w, eaves],
        ],
        deep - 0.1,
        0.1,
        [arch],
        true,
      )
      // A band of small knobs under the sill.
      for (let i = 0; i < 5; i++)
        for (let k = 0; k < 2; k++)
          f.tube(
            [
              [-0.17 + 0.085 * i + 0.02 * k, 9.56 + 0.07 * k, deep],
              [-0.13 + 0.085 * i + 0.02 * k, 9.6 + 0.07 * k, deep + 0.004],
            ],
            0.014,
            6,
          )
    })
  }
  // Under the head the soot has run down the pale stone in streaks of every length.
  for (let k = 0; k < 8; k++)
    f.at(0, 0, axis, 45 * k, () => {
      const [half, out] = k % 2 ? [wide / 2, deep] : [C, W]
      soot(f, half, 9.352, out + 0.0015)
    })
  // Head: the eight sides bend in to the foot of the crest.
  const bend: P[] = [
    [10.9, 1],
    [11.01, 0.985],
    [11.12, 0.93],
    [11.22, 0.85],
    [11.31, 0.74],
    [11.39, 0.61],
    [11.45, 0.47],
    [11.49, 0.34],
    [11.5, 0],
  ]
  const plan: P[] = [
    [C, W],
    [W, C],
    [W, -C],
    [C, -W],
    [-C, -W],
    [-W, -C],
    [-W, C],
    [-C, W],
  ]
  for (let k = 1; k < bend.length; k++)
    plan.forEach(([x, z], i) => {
      const [X, Z] = plan[(i + 1) % 8]
      const [[y, s], [Y, S]] = [bend[k - 1], bend[k]]
      f.use('stone', smoked, 1 + 0.03 * sin(i * 2.1 + k))
      f.quad(
        [x * s, y, axis + z * s],
        [X * s, y, axis + Z * s],
        [X * S, Y, axis + Z * S],
        [x * S, Y, axis + z * S],
      )
      // Underside, seen through the openings.
      if (k === 1) f.tri([X, 10.88, axis + Z], [x, 10.88, axis + z], [0, 10.88, axis])
    })
}

// Soot hangs from `y` in a bow on every face and runs on down the corners.
function soot(f: Form, half: number, y: number, z: number) {
  const [columns, rows, long] = [14, 16, 1.9]
  const [top, clean] = [smoked, pale].map((hex) => new Color(hex))
  const runs = [-1, 1].map(() => 0.35 + 1.1 * f.random())
  const waver = Array.from({ length: columns + 1 }, () => f.random() - 0.5)
  const at = (i: number, j: number): XYZ => [
    -half + (2 * half * i) / columns,
    y - long * (j / rows) ** 1.3,
    z,
  ]
  const fall = (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
    return 1 - t * t * (3 - 2 * t)
  }
  const tint = (i: number, j: number): XYZ => {
    const u = (2 * i) / columns - 1
    const v = long * (j / rows) ** 1.3
    const bow = -0.08 + 0.36 * abs(u) ** 2.6 + 0.06 * waver[i]
    const corner = runs[u < 0 ? 0 : 1]
    const dark = Math.max(
      fall(bow, bow + 0.15, v),
      0.75 * abs(u) ** 9 * fall(0.3, 0.4 + corner, v),
      0.3 * fall(0.1, 1.5 + 0.7 * waver[i], v),
    )
    const c = clean.clone().lerp(top, dark * fall(long - 0.4, long, v))
    return [c.r, c.g, c.b]
  }
  f.use('stone', 0xffffff)
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < rows; j++) {
      const [a, b, c, d] = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)]
      const [A, B, C, D] = [tint(i, j + 1), tint(i + 1, j + 1), tint(i + 1, j), tint(i, j)]
      f.tri(a, b, c, undefined, undefined, [A, B, C])
      f.tri(a, c, d, undefined, undefined, [A, C, D])
    }
}

// The war cross on two short legs, alike on both sides.
function crest(f: Form) {
  const y0 = 12.03
  for (const s of [-1, 1]) {
    f.use('stone', 0x51483a, f.vary(0.05))
    f.box(s * 0.105, 11.42, axis, 0.13, 0.42, 0.16, 0.01)
  }
  const arm = (turn: number, long: number) => {
    const q = (x: number, y: number): number[] => {
      const a = (turn * PI) / 180
      return [x * cos(a) + y * sin(a), y0 - x * sin(a) + y * cos(a)]
    }
    f.use('stone', 0x5d533d, f.vary(0.06))
    f.slab(
      [q(-0.09, 0.08), q(0.09, 0.08), q(0.15, long), q(0, long - 0.02), q(-0.15, long)],
      axis - 0.055,
      0.11,
      [],
      true,
    )
  }
  arm(0, 0.275)
  arm(90, 0.28)
  arm(270, 0.28)
  arm(180, 0.28)
  // Two swords, crossed.
  for (const s of [-1, 1]) {
    f.use('stone', 0x564c39)
    const p = (t: number, z: number): XYZ => [s * t * 0.8, y0 + t, axis + z]
    f.tube(
      [p(-0.36, 0), p(-0.2, 0), p(0.1, 0), p(0.28, 0)],
      (t) => 0.03 * (1 - 0.85 * Math.max(0, t - 0.6) * 2.5),
      8,
    )
    f.box(s * -0.3, y0 - 0.41, axis, 0.09, 0.12, 0.09, 0.02)
  }
  for (const s of [1, -1])
    f.at(0, 0, axis, s > 0 ? 0 : 180, () => {
      f.use('stone', 0x675b42)
      const disc = (r: number, a: number, b: number) =>
        f.slab(
          Array.from({ length: 28 }, (_, i) => [
            r * cos((i * 2 * PI) / 28),
            y0 + r * sin((i * 2 * PI) / 28),
          ]),
          a,
          b - a,
        )
      disc(0.155, 0.05, 0.075)
      f.tube(
        Array.from({ length: 29 }, (_, i): XYZ => [
          0.145 * cos((i * 2 * PI) / 28),
          y0 + 0.145 * sin((i * 2 * PI) / 28),
          0.077,
        ]),
        0.012,
        6,
      )
      f.use('stone', 0x83775a)
      letters(f, 'RF', 0, y0 - 0.065, 0.082, 0.15, 0.13, 0.022, 0.022)
    })
}

// Place on the front of a point of the plate, from two close crops of it.
const crop = (x: number, y: number): P => [(0.1953 * x - 110.2) / 127, 3.39 + (488 - 0.1953 * y) / 125.8]
const text = (x: number) => (0.4881 * x - 286) / 127
const foot = 3.35,
  apex = 7.19,
  base = 1.66
const slope = (y: number) => (base * (apex - y)) / (apex - foot)
const back = face - 0.075
// The laurel lies deeper than the letters.
const sunk = 0.085
function gable(f: Form) {
  // The two slopes run back into the tent.
  const n = 8
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const [y, Y] = [foot + ((apex - foot) * i) / n, foot + ((apex - foot) * (i + 1)) / n]
      cast(f, 0xa59e90)
      const q: XYZ[] = [
        [s * slope(y), y, face],
        [s * slope(y), y, axis],
        [s * slope(Y), Y, axis],
        [s * slope(Y), Y, face],
      ]
      if (s > 0) f.quad(q[0], q[1], q[2], q[3])
      else f.quad(q[1], q[0], q[3], q[2])
    }
  // Sunk field, frame and the arched beam below. Grime in the field sets off the letters.
  f.use('stone', 0xaca69a)
  f.slab(
    [
      [-slope(3.7), 3.7],
      [slope(3.7), 3.7],
      [slope(5.47), 5.47],
      [-slope(5.47), 5.47],
    ],
    back - 0.1,
    0.1,
  )
  f.use('stone', 0x666056)
  f.slab(
    [
      [-slope(5.4), 5.4],
      [slope(5.4), 5.4],
      [0, apex - 0.02],
    ],
    back - 0.2,
    0.2 - sunk,
  )
  const arc = Array.from({ length: 21 }, (_, i) => {
    const x = 1.33 - (2.66 * i) / 20
    return [x, 3.335 + 0.105 * (1 - (x / 1.33) ** 2)]
  })
  f.use('stone', pale, 1.02)
  f.slab(
    [
      [-base, foot],
      [-base + 0.02, foot],
      ...arc.reverse(),
      [base - 0.02, foot],
      [base, foot],
      [slope(3.72), 3.72],
      [-slope(3.72), 3.72],
    ],
    face - 0.4,
    0.4,
  )
  for (const s of [-1, 1]) {
    f.use('stone', 0xb2ab9e)
    const w = 0.062
    f.slab(
      [
        [s * slope(3.7), 3.7],
        [s * (slope(3.7) - w), 3.7],
        [0, apex - (w * (apex - foot)) / base],
        [0, apex],
      ],
      back - sunk,
      face + 0.012 - back + sunk,
    )
  }
  // Six lines, each on a course that steps out under it.
  const row = (i: number) => 5.0 - 0.2465 * i
  for (let i = 0; i < 6; i++) {
    const y = row(i)
    f.use('stone', pale, f.vary(0.02))
    const w = slope(y - 0.05) - 0.095
    f.slab(
      [
        [-w, y - 0.05],
        [w, y - 0.05],
        [w - 0.014, y - 0.018],
        [-w + 0.014, y - 0.018],
      ],
      back,
      0.055,
    )
  }
  f.use('stone', 0xbfb9ae)
  const say = (word: string, i: number, a: number, b: number, h = 0.196, up = 0) => {
    const [l, r] = [text(a), text(b)]
    // The letters of the plate are broad and stand close, so the drawing is made narrow and stretched.
    const broad = Math.max(1, (r - l) / (0.7 * h * word.length))
    const drawn = spread(word, 0, row(i) + up, (r - l) / broad, h, 0.19 * h)
    const placed = drawn.map((o) =>
      o.map((k) => k.map(([x, y]): [number, number] => [(l + r) / 2 + x * broad, y])),
    )
    raised(f, placed, back, back + 0.058)
  }
  say('MAVSOLEE', 0, 430, 790)
  say('DES', 1, 345, 445, 0.115)
  say('BATAILLES', 1, 475, 818)
  say('DE', 2, 318, 372, 0.115)
  say('CHAMPAGNE', 2, 388, 795)
  say('ERIGE', 3, 300, 485)
  say('A LA', 3, 497, 577, 0.09)
  say('MEMOIRE', 3, 585, 872)
  say('DES', 4, 268, 372, 0.115)
  say('HEROS', 4, 390, 612)
  say('PRIVES', 4, 642, 895)
  say('DE', 5, 240, 295, 0.115)
  say('SEPVLTVRE', 5, 318, 705)
  // Accents, a hooked flourish before the first line and rays after the third.
  for (const [x, i] of [
    [735, 0],
    [310, 3],
    [605, 3],
    [418, 4],
    [858, 4],
  ])
    f.bar(
      [text(x), row(i) + 0.19, back + 0.03],
      [text(x + 14), row(i) + 0.208, back + 0.03],
      0.018,
      0.03,
    )
  f.tube(
    [
      [text(395), row(0) + 0.05, back + 0.03],
      [text(402), row(0) + 0.0, back + 0.03],
      [text(416), row(0) + 0.03, back + 0.03],
      [text(417), row(0) + 0.17, back + 0.03],
    ],
    0.018,
    6,
  )
  for (const [a, b] of [
    [812, 832],
    [838, 850],
  ])
    f.bar(
      [text(a), row(2) + (a % 20 ? 0.01 : 0.0), back + 0.02],
      [text(b), row(2) + 0.165, back + 0.02],
      0.034,
      0.03,
    )
  // The last line ends in one broad zigzag, up and down twice (the large scan of A47891).
  const zigzag = [
    [715, 0.15],
    [721, 0.022],
    [809, 0.162],
    [826, 0.016],
    [902, 0.162],
    [926, 0.016],
  ]
  for (let i = 1; i < zigzag.length; i++) {
    const [[a, y], [b, h]] = [zigzag[i - 1], zigzag[i]]
    f.bar([text(a), row(5) + y, back + 0.029], [text(b), row(5) + h, back + 0.029], 0.036, 0.058)
  }
  // Two rows of small triangles over the letters.
  for (let k = 0; k < 2; k++) {
    const y = 5.29 + 0.095 * k,
      half = slope(y) - 0.13
    const m = Math.floor(half / 0.094)
    for (let i = -m; i <= m; i++) {
      f.use('stone', 0xbdb7ac)
      const x = i * 0.094
      const u = (i + k) % 2 ? -1 : 1
      f.slab(
        [
          [x - 0.034, y - 0.03 * u],
          [x + 0.034, y - 0.03 * u],
          [x, y + 0.032 * u],
        ],
        back,
        0.013,
      )
    }
  }
  laurel(f)
}
// A leaf of laurel from stalk to tip: flat, cut steeply at its edge, with a thin rib along it. The
// leaves lie so close that the ground shows only as dark lines between them (A47891).
function blade(f: Form, a: P, b: P, w: number, z: number, high: number, bend = 0.08) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]],
    long = hypot(dx, dy)
  const [ex, ey] = [dx / long, dy / long]
  const n = 10,
    across = [-1, -0.95, -0.08, 0, 0.08, 0.95, 1]
  const rise = [0, 0.9, 0.86, 1, 0.86, 0.9, 0]
  const at = (i: number, j: number): XYZ => {
    const t = i / n
    const half = (w / 2) * sin(PI * t ** 0.86) ** 0.78
    const off = across[j] * half + bend * long * sin(PI * t)
    return [
      a[0] + ex * long * t - ey * off,
      a[1] + ey * long * t + ex * off,
      z + high * rise[j] * sin(PI * (0.08 + 0.86 * t)) ** 0.3,
    ]
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < across.length - 1; j++)
      f.quad(at(i, j + 1), at(i, j), at(i + 1, j), at(i + 1, j + 1))
}
// Place on the front of a point of the laurel, from a crop of it twice as large again.
const wreath = (x: number, y: number): P => [
  0.000884 * x + 0.0000026 * y - 0.74155,
  0.0000292 * x - 0.000881 * y + 7.1553,
]
// Every leaf as it lies on the plate: stalk, tip and width there.
const leaves: readonly (readonly [number, number, number, number, number, number?])[] = [
  [700, 765, 828, 195, 150, 0.06],
  [702, 775, 922, 380, 185, -0.02],
  [978, 805, 930, 445, 130],
  [680, 925, 628, 625, 95, 0.05],
  [712, 1075, 528, 815, 115, 0.08],
  [700, 1005, 846, 675, 118, -0.03],
  [738, 1115, 857, 875, 86, -0.03],
  [945, 1085, 858, 685, 118, -0.05],
  [985, 1025, 1088, 705, 105, -0.08],
  [968, 1125, 1205, 925, 125, -0.12],
  [915, 1165, 843, 995, 72],
  [700, 1135, 465, 1005, 105, 0.06],
  [600, 1240, 470, 1060, 95, 0.05],
  [560, 1405, 425, 1105, 105, 0.05],
  [535, 1485, 360, 1240, 112, 0.05],
  [555, 1505, 652, 1385, 58],
  [482, 1655, 325, 1335, 128, -0.03],
  [355, 1705, 282, 1430, 102, 0.03],
  [282, 1745, 222, 1550, 76, 0.03],
  [205, 1805, 168, 1705, 38],
  [400, 1742, 815, 1912, 112, 0.05],
  [340, 1798, 565, 1917, 78, 0.02],
  [522, 1712, 765, 1598, 88, 0.04],
  [872, 1645, 700, 1772, 82],
  [918, 1635, 803, 1888, 118, -0.03],
  [1022, 1635, 912, 1805, 78],
  [1082, 1655, 1012, 1770, 62],
  [1252, 1728, 832, 1907, 98, 0.06],
  [1272, 1768, 1055, 1905, 78, 0.04],
  [1292, 1800, 1212, 1917, 82],
  [1392, 1790, 1368, 1922, 84],
  [1185, 1505, 1238, 1035, 135, -0.12],
  [1225, 1575, 1328, 1290, 118, -0.12],
  [1330, 1695, 1396, 1420, 102, -0.08],
  [1402, 1795, 1466, 1575, 88, -0.08],
  [1438, 1845, 1535, 1880, 42],
  [1192, 1490, 1065, 1425, 54, 0.06],
  [1212, 1565, 1105, 1535, 50],
  [1175, 1650, 1085, 1610, 44],
]
function laurel(f: Form) {
  const scale = 0.00088
  leaves.forEach(([x, y, X, Y, w, bend], i) => {
    f.use('stone', 0xc3bdb2, f.vary(0.04))
    blade(
      f,
      wreath(x, y),
      wreath(X, Y),
      1.24 * w * scale,
      back - sunk + 0.022 + 0.012 * (i % 3),
      0.034,
      bend,
    )
  })
  const stem = (r: number, ...p: P[]) => {
    f.use('stone', 0xbbb5aa)
    f.tube(
      soft(p.map(([x, y]): XYZ => [...wreath(x, y), back - sunk + 0.045])),
      (t) => r * (1 - 0.5 * t),
      7,
    )
  }
  stem(0.018, [140, 1862], [310, 1785], [500, 1655], [632, 1545])
  stem(0.014, [490, 1645], [540, 1480], [568, 1330], [615, 1200])
  stem(0.018, [1545, 1892], [1295, 1705], [1160, 1590], [985, 1565])
  stem(0.012, [735, 1145], [700, 950], [688, 780])
  stem(0.012, [930, 1155], [965, 980], [976, 800])
  for (const [x, y] of [
    [985, 1595],
    [945, 1560],
    [1070, 1515],
    [1120, 1500],
    [1242, 1600],
    [1300, 1660],
    [820, 1590],
  ]) {
    f.use('stone', 0xc3bdb2)
    const [u, v] = wreath(x, y)
    berry(f, u, v)
  }
  // The dove, flying to the left, bends its long neck back to the twig over its wing.
  const z = back - 0.012
  const feather = (a: P, b: P, w: number, up: number, bend: number) => {
    f.use('stone', 0xc5beaf, f.vary(0.025))
    blade(f, wreath(...a), wreath(...b), 1.12 * w * scale, z + up, 0.02, bend)
  }
  // The far wing, then the tail and the near wing before it.
  feather([890, 1290], [1245, 1075], 120, 0, 0.02)
  feather([860, 1320], [1262, 1130], 118, 0.005, -0.03)
  feather([850, 1350], [1255, 1195], 105, 0.01, -0.05)
  feather([790, 1440], [1180, 1335], 92, 0.004, -0.03)
  feather([780, 1465], [1090, 1420], 80, 0.008, -0.06)
  feather([770, 1300], [925, 1215], 70, 0.018, 0.04)
  feather([765, 1345], [985, 1255], 78, 0.022, 0.02)
  feather([770, 1390], [1000, 1320], 84, 0.024, -0.02)
  const flesh = (r: (t: number) => number, ...p: P[]) => {
    f.use('stone', 0xc7c0b0)
    f.tube(
      soft(
        p.map(([x, y]): XYZ => [...wreath(x, y), z - 0.034]),
        9,
      ),
      r,
      18,
    )
  }
  const s = (t: number) => sin(PI * Math.min(0.999, 0.06 + 0.88 * t)) ** 0.7
  flesh((t) => 0.066 * s(t), [690, 1405], [745, 1445], [840, 1450], [940, 1420], [1010, 1385])
  flesh((t) => 0.055 - 0.032 * t ** 0.7, [735, 1440], [682, 1385], [660, 1300], [664, 1225], [705, 1180])
  flesh((t) => 0.033 * s(t), [680, 1195], [715, 1170], [765, 1165])
  flesh((t) => 0.012 * (1 - 0.85 * t), [760, 1166], [810, 1163], [862, 1168])
}
function berry(f: Form, x: number, y: number, r = 0.022) {
  f.tube(
    Array.from({ length: 7 }, (_, i): XYZ => [x, y, back - sunk + 0.04 + r * (1 - cos((PI * i) / 6))]),
    (t) => r * sin(PI * Math.min(0.99, Math.max(0.03, t))),
    9,
  )
}

// Everything between the steps and the gable: carved panels, columns with their masts, jambs, gates.
function porch(f: Form) {
  const from = 1.24
  for (const s of [-1, 1]) {
    // The wall from the front back to the hinge of the gate.
    const [a, b]: P[] = [
      [1.3, face],
      [0.97, 1.5],
    ]
    const turn = atan2(a[0] - b[0], a[1] - b[1])
    f.at((s * (a[0] + b[0])) / 2, 0, (a[1] + b[1]) / 2, -s * turn * deg, () => {
      f.use('stone', 0xb5aea3)
      f.box(0, from, 0, 0.07, foot + 0.05 - from, hypot(a[0] - b[0], a[1] - b[1]), 0.006)
    })
    // The carving fills its panel and rises little more than a finger from its ground, which is
    // hardly darker than the leaves (A47891).
    f.use('stone', 0x8f887c)
    f.box(s * 1.485, from, face - 0.1, 0.32, foot - from, 0.196)
    // Column on the second step, with a mast of bronze on it.
    const [x, z] = [s * 1.715, face + 0.02]
    f.use('stone', 0xbab4aa)
    f.lathe(
      x,
      z,
      [
        [from, 0.112],
        [from + 0.05, 0.108],
        [2.2, 0.099],
        [3.0, 0.09],
        [3.03, 0.09],
        [3.04, 0.105],
        [3.06, 0.108],
        [3.075, 0.098],
        [3.16, 0.1],
        [3.24, 0.13],
        [3.27, 0.14],
      ],
      24,
    )
    f.box(x, 3.29, z, 0.31, 0.06, 0.31, 0.012)
    for (const t of [45, 135, 225, 315])
      f.at(x, 0, z, t, () => {
        f.use('stone', 0xbab4aa)
        f.tube(
          Array.from({ length: 24 }, (_, i): XYZ => {
            const w = (i / 23) * 3.3 * PI,
              r = 0.05 * (1 - 0.82 * (i / 23))
            return [0, 3.225 + r * cos(w), 0.15 + r * sin(w)]
          }),
          0.017,
          7,
        )
        f.box(0, 3.19, 0.15, 0.022, 0.075, 0.075, 0.01)
      })
    f.use('metal', bronze)
    f.lathe(
      x,
      z,
      [
        [3.35, 0.05],
        [3.4, 0.046],
        [4.7, 0.041],
        [6.0, 0.028],
        [6.1, 0.026],
        [6.11, 0.034],
        [6.15, 0.03],
        [6.28, 0.004],
      ],
      14,
    )
    gate(f, s)
  }
  f.at(0, 0, 0, 0, () => scrolls(f))
  plait(f)
  // Soffit from the beam back to the room.
  for (const s of [-1, 1]) {
    f.use('stone', 0xb5aea3)
    f.box(s * 0.98, from, 1.28, 0.07, foot + 0.1 - from, 0.5)
    f.use('stone', 0x9d9687)
    f.box(s * 1.46, foot - 0.02, 1.5, 0.34, 0.05, 1.6)
  }
  f.use('stone', 0x8d8679)
  f.quad(
    [-1.32, foot + 0.09, 1.2],
    [1.32, foot + 0.09, 1.2],
    [1.32, foot + 0.09, face - 0.35],
    [-1.32, foot + 0.09, face - 0.35],
  )
}
// A leaf of the gate, pushed inwards: four columns of tall drops, every other one half a drop lower,
// each with an upright bar in it. The iron between them is broad, a double rod with its corners filled.
function gate(f: Form, s: number) {
  const wide = 0.93,
    [low, high] = [sole + 0.02, 3.28]
  // The east leaf stands a little more open to the steps than the west one.
  f.at(s * 0.95, 0, 1.47, s * (s > 0 ? 69 : 82), () => {
    f.use('metal', iron)
    // Towards the middle of the door before it was opened.
    const u = (x: number) => -s * x
    for (const x of [0.02, wide - 0.02]) f.box(u(x), low, 0, 0.035, high - low, 0.035, 0.004)
    for (const y of [low, low + 0.09, high - 0.03]) f.box(u(wide / 2), y, 0, wide, 0.03, 0.03, 0.004)
    // The drops are filled with a pale sheet, most likely ground glass: it ends where the leaf ends,
    // and the shade of the beam falls across it.
    f.use('plaster', 0xc9c4b6)
    f.box(u(wide / 2), low + 0.02, -0.014, wide - 0.03, high - low - 0.03, 0.006)
    f.use('metal', iron)
    const n = 4,
      pitch = wide / n,
      tall = 0.6,
      [from, to] = [low + 0.1, high - 0.02]
    for (let i = 0; i < n; i++) {
      f.box(u((i + 0.5) * pitch), low, 0, 0.02, high - low, 0.016)
      for (let k = -1; k < 4; k++) {
        const y0 = from + tall * k + (i % 2 ? tall / 2 : 0)
        // Widest above the middle and pointed below.
        const side = (e: number, w: number) =>
          Array.from({ length: 13 }, (_, j): XYZ => {
            const v = j / 12
            return [u((i + 0.5) * pitch + e * w * pitch * sin(PI * v ** 1.45) ** 0.85), y0 + tall * v, 0]
          }).filter(([, y]) => y >= from - 0.02 && y <= to)
        for (const e of [-1, 1])
          for (const w of [0.38, 0.49]) {
            const line = side(e, w)
            if (line.length > 2) f.tube(line, 0.014, 6)
          }
      }
    }
  })
}
const panel = face - 0.02
// The narrow panels beside the door, in thick leaves and stems cut deep into the stone. Places are
// pixels of the large scan of A47891, enlarged 6.14 times: the left panel, then the right one.
const west = (x: number, y: number): P => [-1.35 - (392 - x) / 770, 3.312 - (y - 50) / 790]
const east = (x: number, y: number): P => [1.35 + (x - 705) / 770, 3.312 - (y - 50) / 790]
type Site = (x: number, y: number) => P
const limb = (f: Form, at: Site, r: number, ...p: P[]) => {
  f.use('stone', 0xb9b3a8, f.vary(0.03))
  f.tube(
    soft(p.map(([x, y]): XYZ => [...at(x, y), panel + 0.022])),
    (t) => 1.4 * r * (0.72 + 0.28 * sin(PI * t)),
    9,
  )
}
const frond = (f: Form, at: Site, a: P, b: P, w: number, bend = 0.1, up = 0) => {
  f.use('stone', 0xbdb7ad, f.vary(0.04))
  blade(f, at(...a), at(...b), 1.35 * w, panel + up, 0.056, bend)
}
const volute = (
  f: Form,
  at: Site,
  x: number,
  y: number,
  r: number,
  thick: number,
  from: number,
  way = 1,
) =>
  limb(
    f,
    at,
    thick,
    ...Array.from({ length: 22 }, (_, i): P => {
      const a = from + way * (i / 21) * 3.1 * PI,
        q = r * (1 - 0.82 * (i / 21))
      return [x + q * cos(a), y + q * sin(a)]
    }),
  )
const pearl = (f: Form, at: Site, x: number, y: number, r: number) => {
  f.use('stone', 0xbdb7ad)
  const [u, v] = at(x, y)
  f.lathe(
    u,
    panel + 0.03,
    Array.from({ length: 9 }, (_, i) => [
      v - r * cos((PI * i) / 8),
      Math.max(0.001, r * sin((PI * i) / 8)),
    ]),
    12,
  )
}
// Left: a hooked stem over two leaves, a curled shell, an arch with a ring, four hoops and a husk.
function scrolls(f: Form) {
  frond(f, west, [218, 445], [250, 235], 0.11, -0.05)
  frond(f, west, [232, 475], [335, 240], 0.1, -0.06, 0.008)
  frond(f, west, [340, 335], [348, 170], 0.05, 0.1, 0.01)
  frond(f, west, [222, 488], [396, 428], 0.115, 0.05, 0.004)
  limb(
    f,
    west,
    0.028,
    [228, 480],
    [290, 402],
    [345, 330],
    [375, 250],
    [380, 170],
    [350, 100],
    [300, 66],
    [236, 62],
  )
  pearl(f, west, 372, 362, 0.036)
  frond(f, west, [238, 850], [300, 590], 0.16, 0.03)
  limb(f, west, 0.022, [222, 562], [300, 545], [368, 570], [385, 640], [386, 780], [368, 862])
  volute(f, west, 302, 700, 62, 0.026, -1.7)
  limb(f, west, 0.016, [225, 640], [238, 760], [262, 850], [330, 868], [392, 852])
  frond(f, west, [236, 1195], [242, 935], 0.115, -0.05)
  frond(f, west, [310, 1235], [372, 1050], 0.08, -0.1)
  limb(
    f,
    west,
    0.03,
    [225, 892],
    [310, 882],
    [368, 950],
    [385, 1060],
    [370, 1180],
    [348, 1300],
    [382, 1450],
  )
  volute(f, west, 276, 952, 30, 0.012, 0)
  limb(f, west, 0.017, [228, 1215], [290, 1180], [325, 1110], [318, 1020])
  for (const y of [1262, 1290, 1318, 1346])
    limb(f, west, 0.0165, [214, y + 4], [250, y - 6], [288, y + 4])
  frond(f, west, [345, 1580], [372, 1330], 0.09, 0.06)
  frond(f, west, [238, 1690], [262, 1430], 0.1, -0.16)
  limb(f, west, 0.021, [245, 1408], [300, 1452], [322, 1540], [298, 1635], [234, 1692])
}
// Right: two stems plaited over long feathered leaves, with a volute at the foot.
function plait(f: Form) {
  for (const [a, b] of [
    [
      [812, 178],
      [735, 108],
    ],
    [
      [806, 210],
      [722, 152],
    ],
    [
      [806, 248],
      [716, 196],
    ],
    [
      [812, 290],
      [712, 242],
    ],
    [
      [826, 352],
      [716, 300],
    ],
  ] as [P, P][])
    frond(f, east, a, b, 0.052, 0.12)
  pearl(f, east, 842, 192, 0.04)
  for (let i = 0; i < 6; i++)
    frond(f, east, [874 - 14 * i, 545 + 50 * i], [716, 385 + 66 * i], 0.092, 0.12, 0.004 * (i % 2))
  for (let i = 0; i < 10; i++)
    frond(
      f,
      east,
      [776 + (i > 2 && i < 6 ? 34 : 6), 962 + 58 * i],
      [932, 822 + 66 * i],
      0.074,
      i < 6 ? -0.12 : -0.18,
      0.004 * (i % 2),
    )
  frond(f, east, [745, 1500], [742, 1040], 0.085, 0.02)
  limb(
    f,
    east,
    0.021,
    [838, 140],
    [800, 205],
    [812, 290],
    [850, 365],
    [884, 460],
    [890, 550],
    [852, 650],
    [806, 750],
    [788, 835],
  )
  limb(
    f,
    east,
    0.025,
    [928, 340],
    [904, 430],
    [900, 540],
    [928, 640],
    [912, 760],
    [842, 850],
    [762, 925],
    [726, 1010],
    [732, 1110],
    [778, 1230],
    [786, 1390],
    [800, 1500],
  )
  limb(f, east, 0.015, [886, 1010], [892, 1110], [872, 1210], [818, 1325])
  volute(f, east, 846, 1562, 52, 0.022, -2.4)
}

// The room is only a dark ring round the pillar that carries the lantern.
function room(f: Form) {
  const wall: P[] = [
    [0.95, 1.5],
    [1.72, 0.2],
    [1.72, -1.35],
    [0.72, -2.35],
    [-0.72, -2.35],
    [-1.72, -1.35],
    [-1.72, 0.2],
    [-0.95, 1.5],
  ]
  for (let i = 1; i < wall.length; i++) {
    const [a, b] = [wall[i - 1], wall[i]]
    f.use('plaster', 0x2f2b25)
    f.quad([b[0], sole, b[1]], [a[0], sole, a[1]], [a[0], 3.46, a[1]], [b[0], 3.46, b[1]])
  }
  for (let i = 1; i < wall.length - 1; i++) {
    const [a, b, c] = [wall[0], wall[i], wall[i + 1]]
    f.use('plaster', 0x221f1a)
    f.tri([a[0], 3.45, a[1]], [c[0], 3.45, c[1]], [b[0], 3.45, b[1]])
    f.use('stone', 0x4b453b)
    f.tri([a[0], sole + 0.002, a[1]], [b[0], sole + 0.002, b[1]], [c[0], sole + 0.002, c[1]])
  }
  // The foot of the lantern would shine pale in the corners over the door, so a dark board hides it.
  f.use('plaster', 0x221f1a)
  f.quad([-1.4, 3.3, 1.27], [1.4, 3.3, 1.27], [1.4, 3.62, 1.27], [-1.4, 3.62, 1.27])
  f.use('plaster', 0x4a443b)
  f.lathe(
    0,
    axis,
    [
      [sole, 0.62],
      [sole + 0.03, 0.54],
      [sole + 0.09, 0.46],
      [sole + 0.18, 0.4],
      [sole + 0.32, 0.36],
      [sole + 0.6, 0.335],
      [2.6, 0.325],
      [3.46, 0.33],
    ],
    28,
  )
}

export function reimsPlants() {
  // Lawns round the gravel, in two parts between the flights.
  const arc = (from: number, to: number): P[] =>
    Array.from({ length: 41 }, (_, i) => {
      const a = from + ((to - from) * i) / 40
      return [ring[0] + (gravel + 0.02) * sin(a), ring[1] + (gravel + 0.02) * cos(a)]
    })
  const beside = flight.half + 0.12
  const lawns: P[][] = [
    [...edge.slice(5), [beside, flight.z], ...arc(0.2, 4.98)],
    [...edge.slice(0, 5), ...arc(5.42, 6.055), [-beside, flight.z]],
  ]
  lawns.forEach((lawn, i) => {
    sward('reims-' + i, () => sheet(lawn, lawnAt, 0.4))
    turfed(lawn, lawnAt, { tile: 0.36, trim: true })
  })
  const low = () => 0.03
  sward('reims-front', () => sheet(front, low, 1.5))
  turfed(front, low, { tile: 0.45, trim: true })
  // Box clipped to domes along the flight and in the lawns, by the plate and the plan.
  const dome = (u: number, v: number, wide: number, high: number) =>
    shorn(u, lawnAt(u, v) - 0.02, v, [
      [0.4 * wide, 0],
      [0.5 * wide, 0.25 * high],
      [0.49 * wide, 0.55 * high],
      [0.4 * wide, 0.8 * high],
      [0.22 * wide, 0.95 * high],
      [0, high],
    ])
  dome(-1.86, 7.9, 0.62, 0.86)
  dome(2.42, 7.5, 0.62, 0.72)
  dome(-1.52, 5.75, 0.36, 0.42)
  dome(1.72, 5.85, 0.36, 0.42)
  dome(-3.85, 4.67, 0.7, 0.9)
  // Round the lawn over the walk, the first by the plate and the others by the plan.
  dome(-1.19, 11.72, 0.4, 0.37)
  dome(-2.25, 12.15, 0.62, 0.42)
  for (const [u, v] of [
    [2.75, 11.85],
    [-2.5, 14.4],
    [-1.95, 16.84],
    [-0.99, 19.81],
    [1.9, 16.82],
    [2.35, 14.71],
  ])
    dome(u, v, 0.42, 0.4)
  // At the right a dark evergreen stands taller than all shrubs and narrows upwards, with low growth
  // at its foot that hides the crest of the bank (A47891).
  for (const [u, v, wide, tall] of [
    [4.6, 5.8, 1.0, 1.2],
    [4.65, 5.7, 0.8, 1.65],
    [4.6, 5.7, 0.6, 2.05],
    [4.7, 5.65, 0.36, 2.4],
    [3.55, 6.6, 0.7, 0.55],
    [4.3, 6.9, 0.9, 0.75],
    [4.25, 8.0, 0.7, 0.5],
    // A narrow one behind the kerb.
    [5.0, -1.5, 0.6, 0.9],
    [5.0, -1.5, 0.42, 1.6],
  ])
    leafyMound('darkSprig', [u, lawnAt(u, v) - 0.05, v], [wide, 0.9 * tall, wide], 7 * u + v, {
      step: 0.17,
      long: 0.4,
      shade: 0,
    })
  // Darker shrubs at both sides and behind, where the plan crowds them. Those behind are low: over them
  // the sunny arcade of the Alpes-Maritimes shows, and only a narrow evergreen stands before it (A47891).
  for (const [u, v, r, h] of [
    [-3.9, 7.4, 0.75, 1.5],
    [-3.3, 8.6, 0.5, 0.9],
    [4.9, 4.9, 0.85, 1.9],
    [5.2, 3.0, 0.85, 1.8],
    [5.5, 1.0, 0.6, 0.85],
    [4.6, -2.6, 0.7, 0.85],
    [3.3, -3.4, 0.65, 0.8],
    [-2.7, -2.4, 0.6, 1.3],
    [-0.7, -3.2, 0.5, 1.2],
    [1.7, -3.6, 0.5, 0.8],
    [-5.0, 0.1, 0.55, 1.2],
    [-5.6, -1.6, 0.6, 1.2],
  ])
    bush(u, v, r, h, lawnAt(u, v) - 0.03)
}
