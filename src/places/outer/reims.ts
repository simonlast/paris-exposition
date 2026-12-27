import { CatmullRomCurve3, Color, Vector3 } from 'three'
import { spread } from '../../kit/signs/block.ts'
import { Form, letters, raised, type XYZ } from '../cours/form.ts'
import { bush, sheet, shorn, sward, turfed } from '../../plants/gardens.ts'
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
  smoked = 0x50493f,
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
    f.use('stone', 0x6b655a, f.vary(0.05))
    f.quad(
      [w(t, -1), y - rise, z],
      [w(t, 1), y - rise, z],
      [w(t, 1), y - 0.02, z],
      [w(t, -1), y - 0.02, z],
    )
    f.box((w(t, 1) + w(t, -1)) / 2, y - 0.04, z - 0.01, w(t, 1) - w(t, -1), 0.04, 0.05, 0.012)
    if (i === flight.n - 1) continue
    f.use('stone', 0x827b6e, f.vary(0.05))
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
// Low hoops of wire along the front of the lawns.
function hoops(f: Form) {
  f.use('metal', 0x77756a)
  const line = (p: readonly P[]) => {
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]]
      const long = hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(long / 0.12))
      for (let k = 0; k < n; k++)
        f.tube(
          Array.from({ length: 9 }, (_, j): XYZ => {
            const t = (k + (2 * j) / 8) / n
            const [x, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
            return [x, lawnAt(x, z) + 0.36 * sin((PI * j) / 8) ** 0.7, z]
          }),
          0.0028,
          4,
        )
    }
  }
  line([
    [-1.14, 5.3],
    [-1.18, 7.2],
    [-1.4, 8.6],
    [-2.05, 9.15],
    [-3.13, 9.85],
    [-4.2, 9.25],
  ])
  line([
    [1.14, 5.3],
    [1.18, 7.1],
    [1.66, 8.55],
    [2.0, 8.7],
    [2.65, 8.92],
    [3.75, 9.25],
    [4.5, 6.9],
  ])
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
            const from = Math.max(0, (1.13 - abs(i ? b[0] : a[0])) / abs(b[0] - a[0]))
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

// Dark at the top, `y`, and gone at the foot of each streak.
function soot(f: Form, half: number, y: number, z: number) {
  const [columns, rows] = [12, 7]
  const long = Array.from({ length: columns + 1 }, () => 0.12 + 1.5 * f.random() ** 2.2)
  const [top, clean] = [smoked, pale].map((hex) => new Color(hex))
  const at = (i: number, j: number): XYZ => [
    -half + (2 * half * i) / columns,
    y - (long[i] * j) / rows,
    z,
  ]
  const tint = (j: number): XYZ => {
    const c = top.clone().lerp(clean, 1 - (1 - j / rows) ** 1.6)
    return [c.r, c.g, c.b]
  }
  f.use('stone', 0xffffff)
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < rows; j++) {
      const [a, b, c, d] = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)]
      f.tri(a, b, c, undefined, undefined, [tint(j + 1), tint(j + 1), tint(j)])
      f.tri(a, c, d, undefined, undefined, [tint(j + 1), tint(j), tint(j)])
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
const sunk = 0.055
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
  f.use('stone', 0xa39d91)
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
  f.use('stone', 0xa8a194)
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
    const w = 0.085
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
  f.use('stone', 0xc5bfb4)
  const say = (word: string, i: number, a: number, b: number, h = 0.182, up = 0) => {
    const [l, r] = [text(a), text(b)]
    // The letters of the plate are broad and stand close, so the drawing is made narrow and stretched.
    const broad = Math.max(1, (r - l) / (0.7 * h * word.length))
    const drawn = spread(word, 0, row(i) + up, (r - l) / broad, h, 0.17 * h)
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
  // Accents, a hooked flourish before the first line and rays after the last ones.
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
  for (const [i, a, b] of [
    [2, 812, 832],
    [2, 838, 850],
    [5, 720, 790],
    [5, 760, 826],
    [5, 815, 880],
    [5, 840, 905],
    [5, 885, 930],
  ])
    f.bar(
      [text(a), row(i) + (a % 20 ? 0.01 : 0.0), back + 0.02],
      [text(b), row(i) + 0.165, back + 0.02],
      0.034,
      0.03,
    )
  // Two rows of small triangles over the letters.
  for (let k = 0; k < 2; k++) {
    const y = 5.29 + 0.095 * k,
      half = slope(y) - 0.13
    const m = Math.floor(half / 0.094)
    for (let i = -m; i <= m; i++) {
      f.use('stone', 0xb7b1a6)
      const x = i * 0.094
      const u = (i + k) % 2 ? -1 : 1
      f.slab(
        [
          [x - 0.038, y - 0.034 * u],
          [x + 0.038, y - 0.034 * u],
          [x, y + 0.036 * u],
        ],
        back,
        0.012,
      )
    }
  }
  f.use('stone', pale)
  f.box(0, 5.455, back + 0.02, 2 * slope(5.5) - 0.19, 0.035, 0.04, 0.008)
  laurel(f)
}
// A leaf of laurel from stalk to tip, full in the middle, with a furrow along it.
function blade(f: Form, a: P, b: P, w: number, z: number, high: number, bend = 0.08) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]],
    long = hypot(dx, dy)
  const [ex, ey] = [dx / long, dy / long]
  const n = 10,
    across = [-1, -0.72, -0.3, 0, 0.3, 0.72, 1]
  const rise = [0, 0.75, 1, 0.72, 1, 0.75, 0]
  const at = (i: number, j: number): XYZ => {
    const t = i / n
    const half = (w / 2) * sin(PI * t ** 0.82) ** 0.8
    const off = across[j] * half + bend * long * sin(PI * t)
    return [
      a[0] + ex * long * t - ey * off,
      a[1] + ey * long * t + ex * off,
      z + high * rise[j] * sin(PI * (0.08 + 0.86 * t)) ** 0.6,
    ]
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < across.length - 1; j++)
      f.quad(at(i, j + 1), at(i, j), at(i + 1, j), at(i + 1, j + 1))
}
// Every leaf as it lies on the plate: stalk, tip and width there.
const leaves: readonly (readonly [number, number, number, number, number, number?])[] = [
  [500, 430, 562, 185, 78],
  [480, 495, 604, 300, 92, -0.08],
  [622, 520, 622, 325, 82],
  [482, 622, 562, 458, 76, -0.06],
  [470, 590, 432, 425, 56],
  [472, 682, 378, 556, 62],
  [622, 690, 570, 458, 70, -0.05],
  [642, 652, 704, 474, 62, -0.1],
  [502, 692, 566, 556, 48],
  [640, 706, 774, 618, 58, -0.12],
  [618, 738, 588, 636, 42],
  [388, 900, 288, 790, 60],
  [402, 852, 334, 700, 58],
  [442, 742, 346, 650, 72],
  [352, 1012, 262, 848, 80],
  [292, 1042, 234, 895, 50],
  [242, 1062, 198, 955, 40],
  [392, 1032, 506, 982, 62, -0.08],
  [378, 992, 456, 940, 36],
  [280, 1072, 544, 1150, 84, 0.06],
  [300, 1086, 404, 1152, 40, 0.08],
  [622, 1000, 538, 1122, 60],
  [662, 1000, 606, 1092, 42],
  [602, 990, 516, 1062, 44],
  [800, 1052, 548, 1146, 76, -0.06],
  [812, 1070, 688, 1152, 44, -0.06],
  [832, 1082, 780, 1160, 44],
  [860, 1082, 872, 1162, 44],
  [822, 1020, 846, 815, 72, -0.06],
  [852, 1032, 884, 895, 54, -0.08],
  [872, 1062, 936, 958, 50, -0.1],
  [892, 1092, 962, 1142, 40],
  [762, 962, 804, 755, 72, -0.08],
  [768, 990, 688, 930, 40],
  [702, 1002, 792, 1042, 34],
]
function laurel(f: Form) {
  const k = 0.1953 / 127
  leaves.forEach(([x, y, X, Y, w, bend], i) => {
    f.use('stone', 0xc3bdb2, f.vary(0.04))
    blade(f, crop(x, y), crop(X, Y), 1.42 * w * k, back - sunk + 0.012 + 0.018 * (i % 3), 0.05, bend)
  })
  const stem = (r: number, ...p: P[]) => {
    f.use('stone', 0xbbb5aa)
    f.tube(
      soft(p.map(([x, y]): XYZ => [...crop(x, y), back - sunk + 0.045])),
      (t) => r * (1 - 0.5 * t),
      7,
    )
  }
  stem(0.018, [128, 1138], [270, 1072], [368, 1002], [408, 850], [446, 745])
  stem(0.018, [965, 1128], [862, 1062], [762, 978], [640, 958])
  stem(0.013, [500, 705], [482, 640], [478, 500])
  stem(0.013, [606, 742], [628, 650], [636, 560])
  for (const [x, y] of [
    [690, 945],
    [672, 985],
    [735, 1010],
    [520, 1005],
    [410, 935],
  ]) {
    f.use('stone', 0xc3bdb2)
    const [u, v] = crop(x, y)
    berry(f, u, v)
  }
  // The dove, flying to the left, turns its head back to the twig.
  const z = back + 0.012
  const feather = (a: P, b: P, w: number, up: number, bend: number) => {
    f.use('stone', 0xc9c2b1, f.vary(0.025))
    blade(f, crop(...a), crop(...b), w * k, z + up, 0.026, bend)
  }
  feather([560, 905], [742, 852], 60, 0, 0.08)
  feather([570, 895], [790, 812], 56, 0.006, 0.08)
  feather([575, 880], [818, 742], 58, 0.012, 0.09)
  feather([560, 850], [700, 770], 54, 0.022, 0.05)
  feather([560, 840], [745, 728], 52, 0.028, 0.06)
  feather([550, 830], [792, 662], 54, 0.034, 0.07)
  const flesh = (r: (t: number) => number, ...p: P[]) => {
    f.use('stone', 0xccc5b4)
    f.tube(soft(p.map(([x, y]): XYZ => [...crop(x, y), z + 0.012])), r, 12)
  }
  const s = (t: number) => sin(PI * Math.min(0.999, 0.06 + 0.88 * t)) ** 0.7
  flesh((t) => 0.075 * s(t), [470, 880], [510, 905], [570, 908], [640, 880], [690, 850])
  flesh((t) => 0.052 - 0.018 * t, [505, 912], [466, 880], [450, 825], [462, 772], [492, 748])
  flesh((t) => 0.044 * s(t), [470, 756], [500, 742], [532, 744])
  flesh((t) => 0.014 * (1 - 0.85 * t), [528, 744], [562, 748], [592, 756])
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
    f.use('stone', 0xa7a093)
    f.box(s * 1.485, from, face - 0.2, 0.32, foot - from, 0.18)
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
// A leaf of the gate, pushed inwards: upright bars and rows of drops between them.
function gate(f: Form, s: number) {
  const wide = 0.93,
    [low, high] = [sole + 0.02, 3.28]
  f.at(s * 0.95, 0, 1.47, s * 74, () => {
    f.use('metal', iron)
    // Towards the middle of the door before it was opened.
    const u = (x: number) => -s * x
    for (const x of [0.02, wide - 0.02]) f.box(u(x), low, 0, 0.035, high - low, 0.035, 0.004)
    for (const y of [low, low + 0.1, high - 0.03]) f.box(u(wide / 2), y, 0, wide, 0.03, 0.03, 0.004)
    const n = 3,
      pitch = wide / n
    for (let i = 1; i < 2 * n; i++) f.box(u((i * pitch) / 2), low, 0, 0.014, high - low, 0.014)
    const tall = 0.45
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 5; k++) {
        const y0 = low + 0.13 + tall * k - (i % 2 ? tall / 2 : 0)
        const drop = Array.from({ length: 21 }, (_, j): XYZ => {
          const t = j / 20,
            side = t < 0.5 ? 1 : -1,
            v = t < 0.5 ? 2 * t : 2 - 2 * t
          const y = Math.min(high - 0.03, Math.max(low + 0.1, y0 + tall * v))
          return [u((i + 0.5) * pitch + side * 0.47 * pitch * sin(PI * v ** 1.5) ** 0.8), y, 0]
        })
        f.tube(drop, 0.013, 6)
      }
  })
}
const panel = face - 0.02
// Left panel: scrolls and shells one over the other. Places in the crop of the plate.
const side = (x: number, y: number): P => [
  ((470 + x / 4) / 1.0243 - 696) / 127,
  3.39 + (1230 - (1255 + y / 4) / 1.0243) / 125.8,
]
function scrolls(f: Form) {
  const carve = (r: number, ...p: P[]) => {
    f.use('stone', 0xb7b1a6, f.vary(0.03))
    f.tube(
      soft(p.map(([x, y]): XYZ => [...side(x, y), panel + 0.006])),
      (t) => 1.45 * r * (0.55 + 0.45 * sin(PI * t)),
      8,
    )
  }
  const petal = (x: number, y: number, X: number, Y: number, w: number, bend = 0.1) => {
    f.use('stone', 0xbdb7ad, f.vary(0.04))
    blade(f, side(x, y), side(X, Y), 2 * w, panel - 0.004, 0.045, bend)
  }
  const spiral = (x: number, y: number, r: number, way: number, from: number) =>
    carve(
      0.02,
      ...Array.from({ length: 22 }, (_, i): P => {
        const a = from + way * (i / 21) * 3.2 * PI,
          q = r * (1 - 0.8 * (i / 21))
        return [x + q * cos(a), y + q * sin(a)]
      }),
    )
  carve(0.026, [165, 60], [235, 75], [262, 140], [235, 220], [180, 290], [160, 335])
  petal(170, 330, 262, 285, 0.1)
  petal(165, 260, 205, 150, 0.09, -0.1)
  petal(180, 240, 245, 120, 0.06, 0.1)
  spiral(212, 440, 52, 1, -1.6)
  carve(0.02, [160, 360], [215, 362], [262, 400], [265, 500], [225, 570], [160, 585])
  petal(170, 480, 175, 390, 0.05)
  petal(250, 560, 262, 460, 0.04, -0.1)
  carve(0.024, [160, 600], [215, 610], [235, 680], [210, 760], [155, 800])
  spiral(198, 640, 34, -1, 1)
  for (let i = 0; i < 6; i++) petal(150, 800 - 8 * i, 212 + 5 * i, 780 - 36 * i, 0.035, -0.12)
  for (let i = 0; i < 5; i++) carve(0.011, [145, 830 + 17 * i], [175, 822 + 17 * i], [205, 830 + 17 * i])
  carve(0.018, [262, 560], [255, 700], [268, 840], [250, 980])
  for (let i = 0; i < 9; i++) {
    const a = -1.45 + (i / 8) * 2.9
    petal(168, 1015, 178 + 48 * cos(a), 1010 + 88 * sin(a), 0.034, 0.02)
  }
  carve(0.02, [175, 925], [222, 960], [230, 1020], [205, 1085], [165, 1130])
}
// Right panel: two stems wound round each other, with long leaves and a volute at the foot.
function plait(f: Form) {
  const carve = (r: number, ...p: P[]) => {
    f.use('stone', 0xb7b1a6, f.vary(0.03))
    f.tube(soft(p.map(([x, y]): XYZ => [...side(x, y), panel + 0.012])), () => 1.4 * r, 8)
  }
  const petal = (x: number, y: number, X: number, Y: number, w: number, bend: number) => {
    f.use('stone', 0xbdb7ad, f.vary(0.04))
    blade(f, side(x, y), side(X, Y), 2 * w, panel - 0.004, 0.042, bend)
  }
  carve(
    0.02,
    [1700, 90],
    [1745, 90],
    [1765, 140],
    [1740, 200],
    [1725, 280],
    [1752, 380],
    [1735, 480],
    [1690, 570],
    [1662, 660],
    [1660, 780],
    [1680, 880],
    [1665, 990],
    [1690, 1060],
  )
  carve(0.017, [1660, 110], [1690, 180], [1720, 250], [1775, 330], [1778, 440], [1735, 540], [1700, 600])
  for (let i = 0; i < 5; i++) petal(1735 - 6 * i, 120 + 32 * i, 1652, 90 + 40 * i, 0.04, 0.12)
  for (let i = 0; i < 6; i++) petal(1745 - 7 * i, 330 + 38 * i, 1650, 285 + 44 * i, 0.048, 0.12)
  for (let i = 0; i < 11; i++) petal(1672, 690 + 28 * i, 1784, 590 + 34 * i, 0.05, i < 6 ? -0.14 : 0.12)
  petal(1690, 1000, 1782, 960, 0.05, 0.1)
  carve(
    0.02,
    ...Array.from({ length: 24 }, (_, i): P => {
      const a = -2.4 + (i / 23) * 3.4 * PI,
        r = 42 * (1 - 0.8 * (i / 23))
      return [1724 + r * cos(a), 1042 + r * sin(a)]
    }),
  )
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
  // Darker shrubs at both sides and behind, where the plan crowds them.
  for (const [u, v, r, h] of [
    [-3.9, 7.4, 0.75, 1.5],
    [-3.3, 8.6, 0.5, 0.9],
    [4.0, 7.2, 0.8, 1.7],
    [4.9, 4.9, 0.85, 1.9],
    [5.2, 3.0, 0.85, 1.8],
    [5.5, 1.0, 0.85, 1.7],
    [5.3, -0.9, 0.9, 1.9],
    [4.6, -2.6, 0.9, 1.8],
    [3.3, -3.4, 0.8, 1.7],
    [-2.7, -2.4, 0.6, 1.3],
    [-0.7, -3.2, 0.5, 1.2],
    [1.7, -3.6, 0.6, 1.3],
    [-5.0, 0.1, 0.55, 1.2],
    [-5.6, -1.6, 0.6, 1.2],
  ])
    bush(u, v, r, h, lawnAt(u, v) - 0.03)
}
