import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import painted from './autricheCases.json' with { type: 'json' }
import { hallRoom, receptionRoom as Q } from './autrichePlan.ts'
import { basket, checks, rough, turned, type Ring } from './autricheWares.ts'

// The reception room behind the door AUSTRIA, from photographs 258867 and 259256 of the museum in
// Vienna: patched lime plaster with small flowers pressed into it, a carved band under the ceiling,
// arched cases that stand out of the walls and a tall window to the east. Heights count from the sill of the
// front door. Its colours are inferred, for both photographs are black and white.
type P = [number, number]
const lime = 0xb4aa9a
const white = 0xe7dfcf
const dark = 0x3a2c23

export function reception(f: Form) {
  const { w, e, n, s, h, half, top } = Q
  const [span, deep] = [e - w, s - n]
  floor(f)
  f.use('stucco', 0xc6bdad)
  // Thick, since a thin slab lets the sun slip in along its edge.
  f.box((w + e) / 2, h, (n + s) / 2, span + 0.3, 0.35, deep + 0.3)
  const wall = (
    x: number,
    z: number,
    turn: number,
    long: number,
    gap: [number, number, number],
    fill: () => void,
  ) =>
    f.at(x, 0, z, turn, () => {
      const [a, b, up] = gap
      f.use('plaster', lime)
      f.slab(
        [
          [-0.06, 0],
          [a, 0],
          [a, up],
          [b, up],
          [b, 0],
          [long + 0.06, 0],
          [long + 0.06, h + 0.02],
          [-0.06, h + 0.02],
        ],
        -0.06,
        0.06,
      )
      frieze(f, long)
      fill()
    })
  const door = Q.door - w
  const arches = (at: number) => {
    niche(f, at - Q.niche)
    niche(f, at + Q.niche)
  }
  // North: the way in from the avenue.
  wall(w, n, 0, span, [door - half, door + half, top], () => {
    moulding(f, door - half, door + half, top)
    arches(door)
    flowers(f, span, door, 3)
  })
  // South: a shut door of four panels to the rooms behind.
  const back = span - door
  wall(e, s, 180, span, [back - half, back + half, top], () => {
    moulding(f, back - half, back + half, top)
    f.use('wood', 0x14100d)
    f.box(back, 0, -0.115, 2 * half + 0.1, top + 0.05, 0.03)
    f.use('wood', dark)
    for (let k = 0; k < 4; k++)
      f.box(
        back - half + ((k + 0.5) * half) / 2,
        0.012,
        -0.075,
        half / 2 - 0.006,
        top - 0.015,
        0.045,
        0.004,
      )
    f.use('metal', 0x5d5138)
    f.box(back - 0.09, 1.02, -0.045, 0.045, 0.2, 0.012, 0.003)
    f.tube(
      [
        [back - 0.09, 1.16, -0.04],
        [back - 0.09, 1.16, 0.012],
        [back - 0.19, 1.15, 0.014],
      ],
      0.009,
      8,
    )
    arches(back)
    flowers(f, span, back, 8)
    goods(f, back)
  })
  // West: through to the long hall. East: the tall window behind an iron rail.
  wall(w, s, -90, deep, [s - hallRoom.east[1], s - hallRoom.east[0], hallRoom.door], () => {
    moulding(f, s - hallRoom.east[1], s - hallRoom.east[0], hallRoom.door)
    flowers(f, deep, deep / 2, 5)
  })
  const [a, b] = [Q.window[0] - n, Q.window[1] - n]
  wall(e, n, 90, deep, [a, b, h - 0.27], () => {
    flowers(f, deep, deep / 2, 13)
    f.use('plaster', white)
    for (const x of [a - 0.02, b + 0.02]) f.box(x, 0, -0.01, 0.045, h - 0.27, 0.08, 0.006)
    f.box((a + b) / 2, h - 0.29, -0.01, b - a, 0.045, 0.08, 0.006)
    f.use('metal', 0x26221f)
    f.box((a + b) / 2, 0.98, 0.02, b - a + 0.06, 0.03, 0.04, 0.004)
    for (let k = 0; k < 7; k++) f.box(a + ((k + 1) * (b - a)) / 8, 0, 0.02, 0.022, 0.98, 0.022)
  })
}

// Pale slabs about 0.86 m square, laid in line with the front door.
function floor(f: Form) {
  const { w, e, n, s } = Q
  const size = 0.86
  const gap = 0.0025
  f.use('stone', 0x857b6c)
  f.box((w + e) / 2, -0.1, (n + s) / 2, e - w + 0.5, 0.094, s - n + 0.7)
  // Sills in the two doorways.
  f.use('stone', 0xb0a591)
  f.box(Q.door, -0.05, n / 2, 2 * Q.half, 0.05, n - 0.06)
  f.box(
    (hallRoom.e + w) / 2,
    -0.05,
    (hallRoom.east[0] + hallRoom.east[1]) / 2,
    w - hallRoom.e,
    0.0505,
    hallRoom.east[1] - hallRoom.east[0],
  )
  const cuts = (from: number, to: number, start: number) => {
    const list = [from]
    for (let v = start; v < to - 0.02; v += size) if (v > from + 0.02) list.push(v)
    return [...list, to]
  }
  const [xs, zs] = [cuts(w - 0.06, e + 0.06, Q.door - 5 * size), cuts(n - 0.33, s + 0.12, n + 0.3)]
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j < zs.length; j++) {
      f.use('stone', 0xc3b8a5, f.vary(0.05))
      f.box(
        (xs[i] + xs[i - 1]) / 2,
        -0.03,
        (zs[j] + zs[j - 1]) / 2,
        xs[i] - xs[i - 1] - gap,
        0.03,
        zs[j] - zs[j - 1] - gap,
        0.002,
      )
    }
}

// Three fillets, one behind the other, round a door.
function moulding(f: Form, a: number, b: number, top: number) {
  f.use('plaster', white)
  const u = (out: number, inner: number, z: number, d: number) =>
    f.slab(
      [
        [a - out, 0],
        [a - inner, 0],
        [a - inner, top + inner],
        [b + inner, top + inner],
        [b + inner, 0],
        [b + out, 0],
        [b + out, top + out],
        [a - out, top + out],
      ],
      z,
      d,
    )
  u(0.085, -0.004, 0, 0.014)
  u(0.062, -0.004, 0.014, 0.012)
  u(0.03, -0.004, 0.026, 0.012)
  // The reveal behind them.
  f.quad([a, 0, -0.3], [a, 0, 0.02], [a, top, 0.02], [a, top, -0.3])
  f.quad([b, 0, 0.02], [b, 0, -0.3], [b, top, -0.3], [b, top, 0.02])
  f.quad([a, top, 0.02], [b, top, 0.02], [b, top, -0.3], [a, top, -0.3])
}

// The carved band, a relief of leaves, animals and blocks. Its light and shade in photograph 259256
// give the height of every point, 16 mm apart. The other walls repeat the south one.
let grid: number[] | undefined
function frieze(f: Form, long: number) {
  const { w, h: rows, data } = painted.frieze
  grid ??= Array.from(atob(data), (c) => c.charCodeAt(0) / 255)
  const high = grid
  const [wide, tall, deep] = [7.2, 0.25, 0.034]
  const step = wide / (w - 1)
  const count = Math.round(long / step)
  const z = (i: number, j: number) =>
    high[Math.max(0, Math.min(rows - 1, j)) * w + (((i % w) + w) % w)] * deep
  const at = (i: number, j: number): XYZ => [
    (i * long) / count,
    Q.h + 0.012 - (tall * j) / (rows - 1),
    0.012 + z(i, j),
  ]
  const normal = (i: number, j: number) =>
    new Vector3(
      -(z(i + 1, j) - z(i - 1, j)) / (2 * step),
      ((z(i, j + 1) - z(i, j - 1)) * (rows - 1)) / (2 * tall),
      1,
    ).normalize()
  f.use('stucco', 0xd9d0bf)
  for (let j = 0; j < rows - 1; j++)
    for (let i = 0; i < count; i++) {
      const [a, b, c, d] = [
        [i, j + 1],
        [i + 1, j + 1],
        [i + 1, j],
        [i, j],
      ] as P[]
      f.tri(at(...a), at(...b), at(...c), [normal(...a), normal(...b), normal(...c)])
      f.tri(at(...a), at(...c), at(...d), [normal(...a), normal(...c), normal(...d)])
    }
  // Its lower edge.
  f.box(long / 2, Q.h - 0.268, 0.008, long, 0.014, 0.016, 0.003)
}

// An arched case: a thin shell that stands 0.36 m out of the wall on a ribbed foot, with three
// shelves that rest on one upright and grow shorter towards the top.
const shelf = [
  { y: 0.96, half: 0.31 },
  { y: 1.85, half: 0.275 },
  { y: 2.74, half: 0.235 },
]
const foot = 0.17
function niche(f: Form, x: number) {
  const [r, thin, deep, spring] = [0.415, 0.035, 0.36, 3.03]
  const line = (q: number): P[] => [
    [x + q, foot],
    ...Array.from({ length: 25 }, (_, i): P => [
      x + q * Math.cos((i * Math.PI) / 24),
      spring + q * Math.sin((i * Math.PI) / 24),
    ]),
    [x - q, foot],
  ]
  const [out, inn] = [line(r), line(r - thin)]
  f.use('plaster', white)
  for (let i = 1; i < out.length; i++) {
    const [a, b, c, d] = [out[i - 1], out[i], inn[i], inn[i - 1]]
    f.quad([...a, deep], [...b, deep], [...c, deep], [...d, deep])
    f.quad([...a, 0], [...b, 0], [...b, deep], [...a, deep])
    f.quad([...d, deep], [...c, deep], [...c, 0], [...d, 0])
  }
  // The foot: a slab, a ribbed band and a plinth.
  f.box(x, foot - 0.035, 0.215, 2 * r + 0.17, 0.035, 0.43, 0.004)
  f.box(x, 0, 0.2, 2 * r + 0.1, 0.03, 0.4, 0.003)
  f.box(x, 0.03, 0.19, 2 * r + 0.08, foot - 0.065, 0.38)
  const ribs = 22
  const wide = 2 * r + 0.1
  for (let k = 0; k < ribs; k++)
    f.box(
      x - wide / 2 + ((k + 0.5) * wide) / ribs,
      0.032,
      0.388,
      wide / ribs - 0.013,
      foot - 0.069,
      0.024,
      0.004,
    )
  for (const e of [-1, 1])
    for (let k = 0; k < 8; k++)
      f.box(x + (e * wide) / 2, 0.032, 0.03 + k * 0.047, 0.024, foot - 0.069, 0.034, 0.004)
  f.box(x, foot, 0.16, 0.03, shelf[2].y - foot, 0.31, 0.002)
  for (const { y, half } of shelf) f.box(x, y, 0.17, 2 * half, 0.022, 0.33, 0.003)
}

// The pots in the two cases of the south wall that the photograph shows. Its small figures are
// left out until they can be carved.
const glaze = {
  cream: 0xddd4bd,
  ink: 0x25262b,
  green: 0x55705a,
  brown: 0x5d3f2b,
  ochre: 0xb98a45,
  blue: 0x3f5a78,
}
function goods(f: Form, back: number) {
  const put = (side: number, dx: number, y: number, fn: () => void) =>
    f.at(back + side * Q.niche + dx, y, 0.19, 0, fn)
  // The wall is seen from the north, so -1 is the case beside the window.
  put(-1, -0.17, foot, () => {
    // A rough jug, thick as bark.
    rough(
      f,
      glaze.cream,
      [
        [0, 0.075],
        [0.05, 0.1],
        [0.16, 0.12],
        [0.3, 0.145],
        [0.42, 0.15],
        [0.5, 0.135],
        [0.54, 0.15],
      ],
      0.02,
      9,
    )
    f.tube(
      [
        [0.13, 0.47, 0],
        [0.2, 0.43, 0],
        [0.19, 0.3, 0],
        [0.125, 0.2, 0],
      ],
      0.014,
      8,
    )
  })
  put(-1, 0.17, foot, () => {
    const body: Ring[] = [
      [0, 0.085],
      [0.04, 0.1],
      [0.17, 0.112],
      [0.3, 0.1],
      [0.33, 0.09],
      [0.325, 0.08],
      [0.2, 0.09],
    ]
    turned(f, glaze.ink, body)
    checks(f, body, glaze.cream, 0.03, 0.3, 5, 12, (i, j) => j % 2 === 0 && i % 3 !== 2)
  })
  put(-1, 0.16, shelf[0].y + 0.022, () => {
    const body: Ring[] = [
      [0, 0.06],
      [0.03, 0.07],
      [0.12, 0.1],
      [0.2, 0.105],
      [0.28, 0.08],
      [0.31, 0.055],
      [0.36, 0.058],
      [0.375, 0.062],
      [0.37, 0.05],
      [0.3, 0.045],
    ]
    rough(f, glaze.ochre, body, 0.006, 21)
  })
  put(-1, -0.13, shelf[1].y + 0.022, () => {
    const body: Ring[] = [
      [0, 0.035],
      [0.03, 0.04],
      [0.15, 0.06],
      [0.25, 0.066],
      [0.262, 0.03],
      [0.3, 0.024],
      [0.44, 0.034],
      [0.445, 0.028],
      [0.3, 0.018],
    ]
    turned(f, glaze.cream, body)
    checks(f, body, glaze.ink, 0.02, 0.25, 7, 14, (i, j) => (i + j) % 2 === 0)
    checks(f, body, glaze.ink, 0.3, 0.43, 4, 8, (_, j) => j % 2 === 0)
  })
  put(-1, 0, shelf[2].y + 0.022, () => {
    // Three cups on bent arms.
    f.use('glaze', glaze.brown)
    f.box(0, 0, 0, 0.13, 0.12, 0.1, 0.012)
    for (const e of [-1, 0, 1]) {
      f.tube(
        [
          [0.03 * e, 0.11, 0],
          [0.09 * e, 0.16, 0],
          [0.075 * e, 0.24, 0],
        ],
        0.014,
        8,
      )
      f.lathe(
        0.075 * e,
        0,
        [
          [0.23, 0.014],
          [0.25, 0.03],
          [0.32, 0.036],
          [0.318, 0.029],
          [0.255, 0.02],
          [0.25, 0],
        ],
        16,
      )
    }
  })
  put(1, -0.17, foot, () => {
    const body: Ring[] = [
      [0, 0.06],
      [0.03, 0.05],
      [0.07, 0.09],
      [0.14, 0.115],
      [0.2, 0.1],
      [0.23, 0.09],
      [0.25, 0.1],
      [0.245, 0.088],
      [0.18, 0.09],
    ]
    turned(f, glaze.green, body)
    checks(f, body, glaze.cream, 0.08, 0.21, 3, 14, (i, j) => (i + 2 * j) % 4 === 0)
  })
  put(1, 0.16, foot, () => {
    rough(
      f,
      glaze.brown,
      [
        [0, 0.1],
        [0.05, 0.108],
        [0.07, 0.1],
        [0.18, 0.104],
        [0.2, 0.112],
        [0.22, 0.103],
        [0.34, 0.104],
        [0.36, 0.113],
        [0.48, 0.11],
        [0.475, 0.098],
        [0.4, 0.094],
      ],
      0.012,
      5,
    )
  })
  put(1, -0.14, shelf[0].y + 0.022, () => {
    const body: Ring[] = [
      [0, 0.045],
      [0.02, 0.055],
      [0.05, 0.05],
      [0.08, 0.06],
      [0.16, 0.103],
      [0.24, 0.1],
      [0.29, 0.06],
      [0.31, 0.056],
      [0.47, 0.066],
      [0.48, 0.072],
      [0.475, 0.06],
      [0.32, 0.048],
    ]
    turned(f, glaze.cream, body)
    checks(f, body, glaze.ink, 0.09, 0.28, 6, 16, (i, j) => (i + j) % 2 === 0)
    checks(f, body, glaze.ink, 0.33, 0.46, 4, 1, (_, j) => j % 2 === 0)
    for (const e of [-1, 1])
      f.tube(
        [
          [0.062 * e, 0.44, 0],
          [0.095 * e, 0.44, 0],
          [0.095 * e, 0.38, 0],
          [0.06 * e, 0.36, 0],
        ],
        0.009,
        8,
      )
  })
  put(1, 0.14, shelf[1].y + 0.022, () => {
    rough(
      f,
      glaze.blue,
      [
        [0, 0.045],
        [0.03, 0.052],
        [0.14, 0.088],
        [0.22, 0.092],
        [0.28, 0.07],
        [0.305, 0.04],
        [0.32, 0.036],
        [0.335, 0.046],
        [0.33, 0.034],
        [0.3, 0.03],
      ],
      0.004,
      31,
    )
  })
  put(1, 0, shelf[2].y + 0.022, () => basket(f, 0.125, 0.33))
}

// Single flowers, shells and leaves of plaster, set here and there on the walls.
function flowers(f: Form, long: number, door: number, seed: number) {
  const roll = (k: number) => {
    const v = Math.sin((seed * 3.7 + k) * 78.233) * 43758.5453
    return v - Math.floor(v)
  }
  for (let k = 0; k < 14; k++) {
    const x = 0.25 + ((long - 0.5) * (k + 0.15 + 0.7 * roll(k))) / 14
    const y = 0.75 + 2.85 * roll(k + 40)
    // Clear of the doors, the window and the cases.
    if (Math.abs(x - door) < 0.95 && y < 3.9) continue
    if (long > 6 && Math.abs(Math.abs(x - door) - Q.niche) < 0.55) continue
    f.use('stucco', lime, 1.08)
    const [turn, size] = [roll(k + 9) * 6.28, 0.055 + 0.045 * roll(k + 5)]
    const petals = [5, 3, 7][k % 3]
    for (let p = 0; p < petals; p++) {
      const a = turn + (p * (k % 3 === 1 ? 1.4 : 2 * Math.PI)) / petals
      const q = (d: number, side: number, lift: number): XYZ => [
        x + size * (d * Math.cos(a) - side * Math.sin(a)),
        y + size * (d * Math.sin(a) + side * Math.cos(a)),
        size * lift,
      ]
      const [root, tip, l, r, mid] = [
        q(0.05, 0, 0.35),
        q(1.05, 0, 0.05),
        q(0.6, 0.3, 0),
        q(0.6, -0.3, 0),
        q(0.6, 0, 0.42),
      ]
      f.tri(root, r, mid)
      f.tri(r, tip, mid)
      f.tri(tip, l, mid)
      f.tri(l, root, mid)
    }
    if (k % 3 !== 1)
      f.at(
        x,
        y,
        0,
        0,
        () =>
          f.lathe(
            0,
            0,
            [
              [size * 0.3, size * 0.24],
              [size * 0.48, size * 0.17],
              [size * 0.55, 0],
            ],
            10,
          ),
        Math.PI / 2,
      )
  }
}
