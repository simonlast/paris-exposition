import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { blade } from './shrub.ts'

// Pots, glasses and table wares for the cases of the Austrian pavilion, as the photographs of the
// museum in Vienna show their kinds. Every piece stands at the origin of the frame.
export type Ring = [number, number]
type P = [number, number]

export function turned(f: Form, colour: number, line: Ring[]) {
  f.use('glaze', colour)
  f.lathe(0, 0, line, 40)
}

// A hand-built pot: the turned shape with lumps left by the fingers.
export function rough(f: Form, colour: number, line: Ring[], deep: number, seed: number) {
  f.use('glaze', colour)
  const [sides, rows] = [44, 30]
  const top =
    line[line.length - 1][0] > line[line.length - 2][0]
      ? line.length
      : line.findIndex((p, k) => k > 0 && p[0] < line[k - 1][0])
  const outer = line.slice(0, top)
  const tall = outer[outer.length - 1][0]
  const at = (i: number, j: number, inside = 0): XYZ => {
    const y = (tall * j) / rows
    const a = ((i % sides) * 2 * Math.PI) / sides
    const lump =
      Math.sin(5 * a + seed + 14 * y) * Math.sin(3 * a - 23 * y + 2 * seed) +
      0.5 * Math.sin(11 * a + 31 * y + seed)
    const r = radius(outer, y) + deep * 0.6 * lump * Math.min(1, 6 * (y / tall)) - inside
    return [r * Math.sin(a), y, r * Math.cos(a)]
  }
  const normal = (i: number, j: number) => {
    const [a, b, c, d] = [
      at(i + sides - 1, j),
      at(i + 1, j),
      at(i, Math.max(0, j - 1)),
      at(i, Math.min(rows, j + 1)),
    ].map((p) => new Vector3(...p))
    return b.sub(a).cross(d.sub(c)).normalize()
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < sides; i++) {
      const [a, b, c, d] = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ] as P[]
      f.tri(at(...a), at(...b), at(...c), [normal(...a), normal(...b), normal(...c)])
      f.tri(at(...a), at(...c), at(...d), [normal(...a), normal(...c), normal(...d)])
    }
  for (let i = 0; i < sides; i++) {
    f.quad(at(i, rows), at(i + 1, rows), at(i + 1, rows, 0.012), at(i, rows, 0.012))
    f.quad(
      at(i, rows, 0.012),
      at(i + 1, rows, 0.012),
      at(i + 1, rows - 8, 0.012),
      at(i, rows - 8, 0.012),
    )
    f.tri(at(i, rows - 8, 0.012), at(i + 1, rows - 8, 0.012), [0, at(i, rows - 8)[1], 0])
  }
}

export function radius(line: Ring[], y: number) {
  const i = line.findIndex((p, k) => k > 0 && p[0] >= y - 1e-6)
  const [a, b] = [line[Math.max(0, i - 1)], line[Math.max(1, i)]]
  return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0] || 1)
}

// Painted fields a hair above the glaze.
export function checks(
  f: Form,
  line: Ring[],
  colour: number,
  from: number,
  to: number,
  rows: number,
  count: number,
  on: (i: number, j: number) => boolean,
) {
  f.use('glaze', colour)
  const fine = Math.max(2, Math.round(28 / count))
  const at = (a: number, y: number): XYZ => {
    const r = radius(line, y) + 0.0012
    return [r * Math.sin(a), y, r * Math.cos(a)]
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < count; i++) {
      if (!on(i, j)) continue
      for (let k = 0; k < fine; k++)
        for (let m = 0; m < 2; m++) {
          const [a, b] = [
            ((i + k / fine) * 2 * Math.PI) / count,
            ((i + (k + 1) / fine) * 2 * Math.PI) / count,
          ]
          const [y, t] = [
            from + ((to - from) * (j + m / 2)) / rows,
            from + ((to - from) * (j + (m + 1) / 2)) / rows,
          ]
          f.quad(at(a, y), at(b, y), at(b, t), at(a, t))
        }
    }
}

// A pot woven from flat white bands with holes between them.
export function basket(f: Form, r: number, h: number) {
  f.use('glaze', 0xe9e4d6)
  const at = (a: number, y: number, o: number): XYZ => {
    const q = (r + 0.018 * Math.abs(y / h - 0.45) * 2 + o) * (1 + 0.02 * Math.sin(3 * a + 9 * y))
    return [q * Math.sin(a), y, q * Math.cos(a)]
  }
  const [up, round] = [11, 6]
  for (let k = 0; k < up; k++) {
    const a = (k * 2 * Math.PI) / up
    f.tube(
      Array.from({ length: 13 }, (_, i) =>
        at(
          a + 0.05 * Math.sin(i + k),
          (h * i) / 12,
          0.006 * Math.sin((i * round * Math.PI) / 12 + k * Math.PI),
        ),
      ),
      0.011,
      7,
    )
  }
  for (let j = 0; j <= round; j++)
    f.tube(
      Array.from({ length: 67 }, (_, i) =>
        at(
          (i * 2 * Math.PI) / 66,
          Math.max(0.012, Math.min(h, (h * j) / round + 0.006 * Math.sin(i * 0.6 + j))),
          0.006 * Math.cos((i * up * Math.PI) / 66 + j * Math.PI),
        ),
      ),
      j === 0 || j === round ? 0.013 : 0.011,
      7,
    )
  f.lathe(
    0,
    0,
    [
      [0, r * 0.98],
      [0.012, r * 0.98],
      [0.014, 0],
    ],
    30,
  )
}

// Sprigs of three leaves and a flower, painted round a pot between two heights.
export function sprigs(
  f: Form,
  line: Ring[],
  colours: [number, number],
  from: number,
  to: number,
  count: number,
) {
  const tall = to - from
  const mid = radius(line, (from + to) / 2)
  const at = (a: number, u: number, v: number): XYZ => {
    const y = Math.max(from, Math.min(to, from + tall * v))
    const r = radius(line, y) + 0.0014
    const b = a + (u * tall) / Math.max(0.02, mid)
    return [r * Math.sin(b), y, r * Math.cos(b)]
  }
  for (let k = 0; k < count; k++) {
    const a = ((k + 0.2 * Math.sin(k * 5)) * 2 * Math.PI) / count
    const e = k % 2 ? 1 : -1
    f.use('glaze', colours[0])
    for (const [u, v, s, t] of [
      [0, 0.05, 0.3, 0.45],
      [0, 0.15, -0.32, 0.55],
      [0.02, 0.3, 0.22, 0.8],
    ] as const) {
      const side = 0.075
      const [p, q, l, m] = [
        at(a, e * u, v),
        at(a, e * (u + s), v + t * 0.6),
        at(a, e * (u + s * 0.5) - side, v + t * 0.32 + 0.06),
        at(a, e * (u + s * 0.5) + side, v + t * 0.32 - 0.02),
      ]
      f.tri(p, m, q)
      f.tri(p, q, l)
    }
    f.use('glaze', colours[1])
    for (let i = 0; i < 5; i++) {
      const [b, c] = [i * 1.2566, i * 1.2566 + 0.85]
      f.tri(
        at(a, 0, 0.72),
        at(a, 0.19 * Math.cos(b), 0.72 + 0.19 * Math.sin(b)),
        at(a, 0.19 * Math.cos(c), 0.72 + 0.19 * Math.sin(c)),
      )
    }
  }
}
const band = (f: Form, line: Ring[], colour: number, y: number, h: number, sides = 20) => {
  f.use('glaze', colour)
  f.lathe(
    0,
    0,
    [
      [y, radius(line, y) + 0.0012],
      [y + h, radius(line, y + h) + 0.0012],
    ],
    sides,
  )
}
const scale = (line: readonly Ring[], h: number, w = h): Ring[] => line.map(([y, r]) => [y * h, r * w])
// Profiles for a height of one.
const vases: readonly (readonly Ring[])[] = [
  [
    [0, 0.16],
    [0.03, 0.17],
    [0.12, 0.13],
    [0.3, 0.2],
    [0.55, 0.27],
    [0.75, 0.22],
    [0.88, 0.13],
    [0.95, 0.14],
    [1, 0.18],
    [0.98, 0.16],
    [0.88, 0.11],
  ],
  [
    [0, 0.2],
    [0.05, 0.2],
    [0.1, 0.12],
    [0.2, 0.1],
    [0.45, 0.14],
    [0.8, 0.2],
    [1, 0.27],
    [0.99, 0.25],
    [0.8, 0.18],
    [0.4, 0.1],
  ],
  [
    [0, 0.22],
    [0.04, 0.24],
    [0.25, 0.36],
    [0.5, 0.4],
    [0.72, 0.34],
    [0.84, 0.2],
    [0.9, 0.18],
    [1, 0.22],
    [0.98, 0.19],
    [0.86, 0.16],
  ],
  [
    [0, 0.17],
    [0.04, 0.175],
    [0.5, 0.165],
    [0.96, 0.19],
    [1, 0.2],
    [0.99, 0.185],
    [0.5, 0.15],
  ],
  [
    [0, 0.13],
    [0.06, 0.15],
    [0.2, 0.25],
    [0.32, 0.27],
    [0.45, 0.2],
    [0.55, 0.09],
    [0.86, 0.075],
    [1, 0.12],
    [0.99, 0.105],
    [0.86, 0.06],
  ],
]
export function vase(f: Form, kind: number, h: number, ground: number, paint: number, decor: number) {
  const line = scale(vases[kind % vases.length], h)
  f.use('glaze', ground)
  f.lathe(0, 0, line, h > 0.18 ? 22 : 16)
  const [a, b] = [0.2 * h, 0.72 * h]
  if (decor === 0) sprigs(f, line, [paint, 0xc4552f], a, b, 5)
  else if (decor === 1) checks(f, line, paint, a, b, 6, 12, (i, j) => (i + j) % 2 === 0)
  else if (decor === 2) checks(f, line, paint, a, b, 5, 10, (i, j) => (i * 2 + j) % 5 < 2)
  else if (decor === 3)
    for (let k = 0; k < 4; k++) band(f, line, paint, a + ((b - a) * k) / 4, 0.045 * h)
  if (decor < 4) {
    band(f, line, paint, 0.015 * h, 0.02 * h)
    band(f, line, paint, 0.9 * h, 0.025 * h)
  }
}
// A round pot with a lid and two ears, as on the lowest shelves at the east end.
export function tureen(f: Form, r: number, ground: number, paint: number) {
  const body = scale(
    [
      [0, 0.55],
      [0.05, 0.6],
      [0.1, 0.5],
      [0.3, 0.86],
      [0.55, 1],
      [0.78, 0.94],
      [0.95, 0.8],
      [1, 0.84],
      [1, 0.78],
      [0.9, 0.7],
    ],
    0.85 * r,
    r,
  )
  f.use('glaze', ground)
  f.lathe(0, 0, body, 24)
  const lid = scale(
    [
      [0.98, 0.82],
      [1.05, 0.76],
      [1.2, 0.5],
      [1.28, 0.2],
      [1.33, 0.11],
      [1.4, 0.16],
      [1.47, 0.13],
      [1.5, 0],
    ],
    0.85 * r,
    r,
  )
  f.lathe(0, 0, lid, 24)
  for (const e of [-1, 1])
    f.tube(
      [
        [0.92 * r * e, 0.7 * r, 0],
        [1.2 * r * e, 0.74 * r, 0],
        [1.22 * r * e, 0.52 * r, 0],
        [0.97 * r * e, 0.42 * r, 0],
      ],
      0.07 * r,
      8,
    )
  sprigs(f, body, [0x5d7a4a, paint], 0.2 * r, 0.68 * r, 6)
  band(f, body, paint, 0.7 * r, 0.03 * r, 24)
  band(f, lid, paint, 0.92 * r, 0.03 * r, 24)
}
export function teapot(
  f: Form,
  r: number,
  ground: number,
  paint: number,
  finish: 'glaze' | 'metal' = 'glaze',
) {
  const body = scale(
    [
      [0, 0.5],
      [0.06, 0.54],
      [0.4, 0.94],
      [0.75, 1],
      [1.1, 0.8],
      [1.3, 0.52],
      [1.33, 0.5],
    ],
    r,
  )
  f.use(finish, ground)
  f.lathe(0, 0, body, 18)
  f.lathe(
    0,
    0,
    scale(
      [
        [1.32, 0.55],
        [1.42, 0.45],
        [1.56, 0.12],
        [1.64, 0.14],
        [1.75, 0],
      ],
      r,
    ),
    22,
  )
  f.tube(
    [
      [0.86 * r, 0.5 * r, 0],
      [1.3 * r, 0.75 * r, 0],
      [1.45 * r, 1.15 * r, 0],
      [1.62 * r, 1.3 * r, 0],
    ],
    (t) => (0.16 - 0.08 * t) * r,
    10,
  )
  f.tube(
    [
      [-0.72 * r, 1.12 * r, 0],
      [-1.3 * r, 1.2 * r, 0],
      [-1.42 * r, 0.75 * r, 0],
      [-0.94 * r, 0.45 * r, 0],
    ],
    0.07 * r,
    8,
  )
  if (finish === 'metal') return
  sprigs(f, body, [0x5d7a4a, paint], 0.35 * r, 0.98 * r, 5)
  band(f, body, paint, 1.2 * r, 0.05 * r)
}
export function cup(f: Form, r: number, ground: number, paint: number) {
  f.use('glaze', ground)
  f.lathe(
    0,
    0,
    scale(
      [
        [0, 0.7],
        [0.08, 1.1],
        [0.3, 1.75],
        [0.27, 1.68],
        [0.12, 0.7],
        [0.12, 0],
      ],
      r,
    ),
    18,
  )
  const body = scale(
    [
      [0.12, 0.5],
      [0.25, 0.6],
      [0.7, 0.9],
      [1.25, 1],
      [1.24, 0.94],
      [0.7, 0.8],
      [0.4, 0],
    ],
    r,
  )
  f.lathe(0, 0, body, 18)
  f.tube(
    [
      [0.95 * r, 1.1 * r, 0],
      [1.45 * r, 1.1 * r, 0],
      [1.4 * r, 0.65 * r, 0],
      [0.8 * r, 0.55 * r, 0],
    ],
    0.07 * r,
    7,
  )
  band(f, body, paint, 1.08 * r, 0.09 * r)
  f.use('glaze', paint)
  f.lathe(
    0,
    0,
    scale(
      [
        [0.292, 1.74],
        [0.268, 1.62],
      ],
      r,
    ).map(([y, q]) => [y + 0.0015, q]),
    18,
  )
}
// A plate on its foot or, tilted by the caller, leaning on the back of a shelf.
export function dish(f: Form, r: number, ground: number, paint: number, centre = true) {
  f.use('glaze', ground)
  f.lathe(
    0,
    0,
    [
      [0, 0.55 * r],
      [0.05 * r, 0.6 * r],
      [0.16 * r, r],
      [0.145 * r, 0.985 * r],
      [0.055 * r, 0.62 * r],
      [0.05 * r, 0],
    ],
    26,
  )
  f.use('glaze', paint)
  f.lathe(
    0,
    0,
    [
      [0.153 * r, 0.985 * r],
      [0.137 * r, 0.93 * r],
    ],
    26,
  )
  f.lathe(
    0,
    0,
    [
      [0.08 * r, 0.69 * r],
      [0.068 * r, 0.65 * r],
    ],
    26,
  )
  if (!centre) return
  for (let k = 0; k < 8; k++) {
    const a = k * 0.7854
    const p = (d: number, s: number): XYZ => [
      r * (d * Math.cos(a) - s * Math.sin(a)),
      0.056 * r,
      r * (d * Math.sin(a) + s * Math.cos(a)),
    ]
    f.use('glaze', k % 2 ? 0x5d7a4a : paint)
    f.tri(p(0.08, 0), p(0.3, 0.09), p(0.52, 0))
    f.tri(p(0.08, 0), p(0.52, 0), p(0.3, -0.09))
  }
}
export function bowl(
  f: Form,
  r: number,
  ground: number,
  paint: number,
  finish: 'glaze' | 'metal' = 'glaze',
) {
  const line = scale(
    [
      [0, 0.5],
      [0.05, 0.52],
      [0.12, 0.3],
      [0.2, 0.32],
      [0.42, 0.75],
      [0.72, 0.96],
      [0.86, 1],
      [0.84, 0.95],
      [0.6, 0.82],
      [0.35, 0.5],
      [0.3, 0],
    ],
    r,
  )
  f.use(finish, ground)
  f.lathe(0, 0, line, r > 0.08 ? 24 : 16)
  if (finish === 'metal') {
    // Flutes chased up the side.
    for (let k = 0; k < 20; k++) {
      const a = (k * Math.PI) / 10
      f.tube(
        [
          [0.4, 0.3],
          [0.68, 0.5],
          [0.9, 0.7],
        ].map(([q, y]): XYZ => [q * r * Math.sin(a) * 1.02, y * r, q * r * Math.cos(a) * 1.02]),
        0.014 * r,
        5,
      )
    }
    return
  }
  sprigs(f, line, [paint, paint], 0.36 * r, 0.78 * r, 8)
  band(f, line, paint, 0.79 * r, 0.05 * r)
}
export function goblet(f: Form, h: number, colour: number) {
  f.use('glass', colour)
  f.lathe(
    0,
    0,
    scale(
      [
        [0, 0.28],
        [0.02, 0.28],
        [0.05, 0.05],
        [0.42, 0.04],
        [0.52, 0.18],
        [0.75, 0.28],
        [1, 0.31],
        [0.99, 0.295],
        [0.75, 0.26],
        [0.55, 0.15],
      ],
      h,
    ),
    14,
  )
}
export function beaker(f: Form, h: number, colour: number, paint: number) {
  const line = scale(
    [
      [0, 0.2],
      [0.03, 0.27],
      [0.08, 0.12],
      [0.16, 0.1],
      [0.24, 0.24],
      [0.6, 0.27],
      [1, 0.33],
      [0.99, 0.31],
      [0.6, 0.25],
      [0.26, 0.2],
    ],
    h,
  )
  f.use('glass', colour)
  f.lathe(0, 0, line, 20)
  checks(f, line, paint, 0.3 * h, 0.9 * h, 5, 10, (i, j) => (i + j) % 2 === 0)
}
// Leather cases and boxes with a gilt line and clasp.
export function box(f: Form, w: number, h: number, d: number, colour: number, gilt = true) {
  f.use('wood', colour)
  f.box(0, 0, 0, w, h, d, Math.min(0.006, h / 5))
  if (!gilt) return
  f.use('metal', 0xc3a25c)
  f.box(0, h * 0.68, 0, w + 0.0016, 0.002, d + 0.0016)
  f.box(0, h * 0.55, d / 2 + 0.002, 0.016, 0.024, 0.005, 0.001)
}
export function trunk(f: Form, w: number, h: number, d: number, colour: number) {
  box(f, w, h, d, colour)
  f.use('wood', colour, 0.75)
  for (const e of [-1, 1]) f.box(e * w * 0.3, -0.0005, 0, 0.022, h + 0.003, d + 0.004)
  f.tube(
    [
      [-0.045, h, 0],
      [-0.04, h + 0.022, 0],
      [0.04, h + 0.022, 0],
      [0.045, h, 0],
    ],
    0.005,
    6,
  )
}
export function flowersIn(f: Form, y: number, r: number, count: number, colours: number[]) {
  for (let k = 0; k < count; k++) {
    const a = k * 2.4
    const d = r * Math.sqrt((k + 0.5) / count)
    const top: XYZ = [
      d * Math.cos(a),
      y + 0.55 * r + 0.5 * r * (1 - (d / r) ** 2) + 0.1 * r * Math.sin(k * 7),
      d * Math.sin(a),
    ]
    f.use('leaf', 0x55683a)
    f.tube(
      [[0, y - 0.02, 0], [d * 0.4 * Math.cos(a), y + 0.3 * r, d * 0.4 * Math.sin(a)], top],
      0.0028,
      4,
    )
    const out = new Vector3(top[0], 0.6 * r + 0.02, top[2]).normalize()
    const one = new Vector3(0.3, 1, 0.1).cross(out).normalize()
    const two = out.clone().cross(one)
    const size = r * (0.17 + 0.06 * Math.sin(k * 3))
    f.use('leaf', colours[k % colours.length])
    const p = (d: number, e: number, l: number): XYZ =>
      [0, 1, 2].map(
        (i) =>
          top[i] +
          size *
            (d * Math.cos(e) * one.getComponent(i) +
              d * Math.sin(e) * two.getComponent(i) +
              l * out.getComponent(i)),
      ) as unknown as XYZ
    for (let i = 0; i < 7; i++) {
      const e = (i * 2 * Math.PI) / 7
      f.quad(p(0.1, e, 0), p(0.75, e - 0.36, 0.28), p(1.08, e, 0.2), p(0.75, e + 0.36, 0.28))
    }
    f.use('leaf', 0xd8b04a)
    f.tri(p(0.2, 0, 0.12), p(0.2, 2.1, 0.12), p(0.2, 4.2, 0.12))
    if (k % 2 === 0)
      blade(
        f,
        [d * 0.9 * Math.cos(a + 0.8), y + 0.32 * r, d * 0.9 * Math.sin(a + 0.8)],
        new Vector3(Math.cos(a + 0.8), 0.35, Math.sin(a + 0.8)),
        r * 0.42,
        [0x55683a, 0x6d7f45, 0x46592f],
      )
  }
}
// A cloth: a grid of points with smooth normals. `tone` colours each field.
export function soft(
  f: Form,
  at: (i: number, j: number) => XYZ,
  n: number,
  m: number,
  tone: (i: number, j: number) => number,
) {
  const points = Array.from(
    { length: (n + 1) * (m + 1) },
    (_, k) => new Vector3(...at(k % (n + 1), Math.floor(k / (n + 1)))),
  )
  const point = (i: number, j: number) =>
    points[Math.max(0, Math.min(m, j)) * (n + 1) + Math.max(0, Math.min(n, i))]
  const normals = points.map((_, k) => {
    const [i, j] = [k % (n + 1), Math.floor(k / (n + 1))]
    return point(i + 1, j)
      .clone()
      .sub(point(i - 1, j))
      .cross(
        point(i, j - 1)
          .clone()
          .sub(point(i, j + 1)),
      )
      .normalize()
  })
  const p = (i: number, j: number) => points[j * (n + 1) + i].toArray() as XYZ
  const q = (i: number, j: number) => normals[j * (n + 1) + i]
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      f.use('leaf', tone(i, j))
      f.tri(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), [q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)])
      f.tri(p(i, j + 1), p(i + 1, j), p(i, j), [q(i, j + 1), q(i + 1, j), q(i, j)])
    }
}
// The bronze ceiling lamps with a milky bowl that hang in every room and passage.
export function bowlLamp(f: Form, x: number, y: number, z: number) {
  f.use('metal', 0x8d7a55)
  f.lathe(
    x,
    z,
    [
      [y, 0.2],
      [y - 0.02, 0.2],
      [y - 0.03, 0.185],
    ],
    24,
  )
  f.use('glaze', 0xe7ddc6)
  const bowl: number[][] = []
  for (let i = 0; i <= 8; i++)
    bowl.push([
      y - 0.03 - 0.12 * Math.cos((i / 8) * (Math.PI / 2)),
      0.185 * Math.sin((i / 8) * (Math.PI / 2)),
    ])
  f.lathe(x, z, bowl, 24)
}
