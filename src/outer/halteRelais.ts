import { Vector3 } from 'three'
import { grassPlot } from '../gardens.ts'
import { Form, letters, type XYZ } from '../cours/form.ts'

// Marcel Bernard's café-restaurant Halte-relais, from Cnum plate II-51 and the
// autochrome A45626S of 1 July 1925. Both cameras and all main dimensions were
// solved together to about 2 pixels. Colours are those of the autochromes.
// Local x runs north-east along the long front, y up, z out over the terrace.
export const relais = {
  length: 18.7,
  depth: 8.5,
  floor: 3.5,
  soffit: 3.24,
  roof: 9.15,
  parapet: 9.5,
  // The taller part behind the trellis starts here.
  tall: 11.2,
  top: 12,
  beam: 11.05,
  terrace: 3.5,
  balcony: 3.35,
}
const { length: L, depth: D, floor, soffit, roof, parapet, tall, top, beam, terrace, balcony } = relais

const white = 0xece7da,
  cream = 0xe3dccb,
  red = 0x9c6b56,
  tile = 0x744639,
  joint = 0x8d6353,
  brown = 0x5d3830,
  sign = 0x4c4843,
  bark = 0x5d4a37,
  dark = 0x33302c
const leaves = [0x3f5a2c, 0x4e6d34, 0x5f7d3d, 0x72904a]
const blooms = [0xc8402f, 0xd9574a, 0xe3a0a0, 0xf0e6d8]

type P = [number, number]
const rect = (l: number, b: number, r: number, t: number): P[] => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]

// Metal window: frame, bars and clear glass in a wall opening.
function glazed(f: Form, [l, b, r, t]: number[], cols: number, rows: number, z: number, dim = 0) {
  f.use('wood', white)
  const w = 0.06
  f.box((l + r) / 2, b, z, r - l, w, 0.07)
  f.box((l + r) / 2, t - w, z, r - l, w, 0.07)
  for (let i = 0; i <= cols; i++)
    f.box(l + ((r - l) * i) / cols, b, z, i % cols ? 0.045 : w, t - b, 0.07)
  for (let i = 1; i < rows; i++) f.box((l + r) / 2, b + ((t - b) * i) / rows, z, r - l, 0.035, 0.05)
  // The rooms read dark behind the glass.
  if (dim) {
    f.use('wood', 0x4a443a)
    f.quad(
      [l - 0.4, b - 0.1, z - dim],
      [r + 0.4, b - 0.1, z - dim],
      [r + 0.4, t + 0.1, z - dim],
      [l - 0.4, t + 0.1, z - dim],
    )
  }
  f.use('pane', 0x9aa8a4)
  f.quad([l, b, z], [r, b, z], [r, t, z], [l, t, z])
}
// Printed stuff of the bay curtains: brown squares set in squares on cream.
function patterned(f: Form, [l, b, r, t]: number[], z: number, step = 0.2) {
  const tints = [0x7a4a30, 0x9a6238, 0x6a3f2c, 0xb98a4c, 0x7a4a30]
  const nx = Math.max(1, Math.round((r - l) / step)),
    ny = Math.max(1, Math.round((t - b) / step))
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const [x, y] = [l + ((i + 0.5) * (r - l)) / nx, b + ((j + 0.5) * (t - b)) / ny]
      const [w, h] = [(r - l) / nx, (t - b) / ny]
      f.use('plaster', 0xe4d5ae)
      f.box(x, y - h / 2, z - 0.006, w, h, 0.01)
      f.use('stone', tints[(i * 2 + j * 3) % tints.length])
      f.box(x, y - h * 0.26, z, w * 0.5, h * 0.52, 0.012)
      f.use('stone', 0xe9e2cd)
      f.box(x, y - h * 0.12, z + 0.003, w * 0.22, h * 0.24, 0.012)
    }
}
// Plants spilling over an edge from a to b. Uneven clumps, some hanging low.
function spill(f: Form, a: XYZ, b: XYZ, out: [number, number], drop: number, thick = 1) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const n = Math.ceil(l * 7)
  for (let i = 0; i < n; i++) {
    const t = (i + f.random()) / n
    const c: XYZ = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
    const long = drop * (0.25 + 0.95 * f.random() ** 1.6),
      lift = 0.1 + 0.22 * f.random()
    for (let k = 0; k < 62 * thick; k++) {
      const u = f.random(),
        s = (f.random() - 0.5) * 0.36
      const down = u < 0.35 ? lift * (1 - u / 0.35) : -long * ((u - 0.35) / 0.65)
      const away = 0.05 + 0.16 * f.random() * (1 - 0.5 * u)
      const p: XYZ = [
        c[0] + out[0] * away + s * Math.abs(out[1]),
        c[1] + down,
        c[2] + out[1] * away + s * Math.abs(out[0]),
      ]
      const flowering = f.random() < 0.2 && u < 0.7
      f.leaf(
        p,
        new Vector3(out[0], 0.35, out[1]),
        flowering ? 0.065 : 0.115,
        flowering ? blooms : leaves,
      )
    }
  }
}
// A climber up a post, thick at the head.
function climber(f: Form, x: number, z: number, y0: number, y1: number, n: number) {
  f.use('wood', bark)
  f.tube(
    [0, 0.3, 0.6, 1].map((t): XYZ => [
      x + 0.1 * Math.sin(t * 9 + x),
      y0 + (y1 - y0) * t,
      z + 0.1 * Math.cos(t * 8),
    ]),
    0.014,
    5,
  )
  for (let i = 0; i < n; i++) {
    const t = f.random() ** 0.7,
      a = f.random() * 6.283,
      r = (0.08 + 0.16 * f.random()) * (0.6 + t * 0.9)
    f.leaf(
      [x + Math.cos(a) * r, y0 + (y1 - y0) * t, z + Math.sin(a) * r],
      new Vector3(Math.cos(a), 0.3, Math.sin(a)),
      0.11,
      leaves,
    )
  }
}

// Square tiles of the lower storey: a red wall with a net of pale joints.
function tiled(f: Form, l: number, b: number, r: number, t: number, z: number, holes: number[][] = []) {
  f.use('stone', tile)
  f.slab(
    rect(l, b, r, t),
    z - 0.25,
    0.25,
    holes.map(([a, c, d, e]) => rect(a, c, d, e)),
  )
  f.use('stone', joint)
  const net = (n: number, at: (i: number) => [number, number, number, number]) => {
    for (let i = 1; i < n; i++) {
      const [x, y, w, h] = at(i)
      // Joints stop at the openings.
      const spans: [number, number][] = [[0, 1]]
      for (const [a, c, d, e] of holes) {
        const hit = w > h ? y > c && y < e : x > a && x < d
        if (!hit) continue
        const [p, q] = w > h ? [(a - x) / w, (d - x) / w] : [(c - y) / h, (e - y) / h]
        const last = spans.pop()!
        spans.push([last[0], p], [q, last[1]])
      }
      for (const [p, q] of spans)
        if (q > p)
          w > h
            ? f.quad(
                [x + p * w, y, z + 0.002],
                [x + q * w, y, z + 0.002],
                [x + q * w, y + h, z + 0.002],
                [x + p * w, y + h, z + 0.002],
              )
            : f.quad(
                [x, y + p * h, z + 0.002],
                [x + w, y + p * h, z + 0.002],
                [x + w, y + q * h, z + 0.002],
                [x, y + q * h, z + 0.002],
              )
    }
  }
  const step = 0.155
  net(Math.round((t - b) / step), (i) => [l, b + i * step, r - l, 0.012])
  net(Math.round((r - l) / step), (i) => [l + i * step, b, 0.012, t - b])
}
// Letters each on its own dark square, as on the front.
function board(f: Form, text: string, r: number, y: number) {
  const pitch = 0.459,
    h = 0.33
  ;[...text].forEach((c, i) => {
    const x = r - (text.length - i - 0.5) * pitch
    f.use('wood', 0xd8d0bd)
    f.box(x, y, 0.02, pitch, h, 0.04, 0.004)
    f.use('wood', sign)
    f.box(x, y + 0.018, 0.035, pitch - 0.03, h - 0.036, 0.04, 0.004)
    f.use('plaster', 0xefe9da)
    // A broad stroke beside a thin one.
    if (c === 'S') {
      f.bar([x - 0.11, y + 0.06, 0.058], [x + 0.11, y + 0.27, 0.058], 0.075, 0.012)
      f.box(x - 0.1, y + 0.05, 0.058, 0.16, 0.03, 0.012)
      f.box(x + 0.1, y + 0.25, 0.058, 0.16, 0.03, 0.012)
      return
    }
    const wide = c === 'I' ? 0 : 0.2
    f.at(x - wide / 2, y + 0.05, 0.058, 0, () => {
      const v = (a: number, w: number) => f.box(a, 0, 0, w, 0.23, 0.012)
      const bar = (b: number, a = 0.1, w = 0.2) => f.box(a, b, 0, w, 0.035, 0.012)
      const lean = (a: XYZ, b: XYZ, w: number) => f.bar(a, b, w, 0.012)
      if ('REF'.includes(c)) {
        v(0.03, 0.09)
        bar(0.195)
        bar(0.1, 0.09, 0.15)
        if (c === 'E') bar(0)
        if (c === 'R') {
          f.box(0.185, 0.1, 0, 0.035, 0.13, 0.012)
          lean([0.1, 0.1, 0], [0.19, 0.01, 0], 0.05)
        }
      } else if (c === 'T') {
        v(0.1, 0.09)
        bar(0.195, 0.1, 0.27)
      } else if (c === 'U') {
        v(0.03, 0.09)
        v(0.19, 0.035)
        bar(0)
      } else if (c === 'C') {
        v(0.03, 0.09)
        bar(0)
        bar(0.195)
      } else if (c === 'N') {
        v(0.02, 0.035)
        v(0.2, 0.035)
        lean([0.03, 0.2, 0], [0.19, 0.03, 0], 0.08)
      } else if (c === 'A') {
        lean([0, 0.01, 0], [0.1, 0.22, 0], 0.035)
        lean([0.1, 0.22, 0], [0.19, 0.01, 0], 0.09)
        bar(0.05, 0.1, 0.14)
      }
    })
  })
}

function longFront(f: Form) {
  // Upper wall over the tiled ground floor.
  const high: number[][] = [0.22, 1.06, 1.9, 3.63, 4.45, 5.23].map((x) => [x, 7.43, x + 0.57, 7.85])
  const lower = [
    [15.4, 6.06, 16.8, 6.95],
    [17.57, 6.06, 18.35, 6.95],
  ]
  const bay = [5.2, 4.55, 10.3, 6.65],
    door = [3.95, floor, 4.75, 6.2]
  f.use('plaster', white)
  f.slab(
    rect(0, 3.54, L, roof),
    -0.3,
    0.3,
    [...high, ...lower, bay, door].map(([l, b, r, t]) => rect(l, b, r, t)),
  )
  for (const [l, b, r, t] of [...high, ...lower]) {
    glazed(f, [l, b, r, t], 1, 1, -0.1, 0.5)
    // Flat raised border.
    f.use('plaster', white)
    f.slab(rect(l - 0.1, b - 0.09, r + 0.1, t + 0.09), 0, 0.03, [rect(l, b, r, t)])
  }
  for (const [l, r, y] of [
    [0.05, 2.62, 7.27],
    [3.5, 5.9, 7.27],
    [15.25, 16.95, 5.88],
    [17.42, 18.5, 5.88],
  ])
    f.box((l + r) / 2, y, 0.04, r - l, 0.07, 0.12, 0.008)
  f.use('wood', dark)
  f.box(4.35, floor, -0.27, 0.8, 2.7, 0.05)
  // Coping, the fine string below it, and the ledge under the trellis.
  f.use('plaster', white)
  f.box(tall / 2, roof, -0.12, tall, parapet - roof - 0.1, 0.36, 0.012)
  f.use('plaster', cream)
  f.box(tall / 2, parapet - 0.1, -0.08, tall + 0.1, 0.1, 0.5, 0.01)
  f.box((tall + L) / 2, 7.82, 0.05, L - tall, 0.12, 0.18, 0.01)
  f.use('plaster', 0xbdb6a7)
  f.box(tall / 2, 8.18, 0.004, tall, 0.022, 0.012)
  f.use('plaster', red)
  f.box((1.75 + L) / 2, 3.24, 0.03, L - 1.75, 0.3, 0.14, 0.01)

  // Bay window in two steps: a light by the door, then the deep one.
  const [near, deep] = [2.12, 3.18]
  f.use('plaster', white)
  f.box(5.54, 6.63, near / 2, 1.66, 0.85, near, 0.012)
  f.box(8.43, 6.63, deep / 2, 4.24, 0.98, deep, 0.012)
  f.box(5.54, floor, near / 2, 1.66, 1.08, near, 0.012)
  f.box(8.43, floor, deep / 2, 4.1, 1.08, deep, 0.012)
  f.use('plaster', cream)
  f.box(5.5, 7.46, near / 2 + 0.03, 1.8, 0.07, near + 0.1, 0.01)
  f.box(8.45, 7.59, deep / 2 + 0.05, 4.42, 0.08, deep + 0.16, 0.01)
  f.use('plaster', white)
  for (const [x, z, w, d] of [
    [4.93, near - 0.13, 0.42, 0.26],
    [6.22, near - 0.13, 0.32, 0.26],
    [6.58, deep - 0.13, 0.36, 0.26],
    [10.18, deep - 0.13, 0.6, 0.26],
    [10.4, 0.18, 0.16, 0.36],
  ])
    f.box(x, 4.5, z, w, 2.2, d)
  const light = (l: number, r: number, z: number, bars: number[]) => {
    f.use('wood', white)
    f.box((l + r) / 2, 4.55, z, r - l, 0.07, 0.09)
    f.box((l + r) / 2, 6.58, z, r - l, 0.06, 0.09)
    f.box((l + r) / 2, 6.02, z, r - l, 0.06, 0.08)
    for (const q of [0.012, ...bars, 0.988]) f.box(l + (r - l) * q, 4.55, z, 0.065, 2.08, 0.08)
    f.use('pane', 0x9aa8a4)
    f.quad([l, 4.55, z], [r, 4.55, z], [r, 6.63, z], [l, 6.63, z])
  }
  light(5.14, 6.06, near - 0.1, [0.5])
  light(6.76, 9.88, deep - 0.1, [0.24, 0.74])
  f.at(6.4, 0, (near + deep) / 2 - 0.15, 90, () => light(-0.36, 0.36, 0, []))
  f.at(10.46, 0, deep / 2, -90, () => light(-1.2, 1.2, 0, [0.5]))
  // Curtains as drawn in plate II-51.
  patterned(f, [6.8, 6.1, 9.85, 6.56], deep - 0.2, 0.17)
  patterned(f, [7.52, 5.32, 9.05, 6.0], deep - 0.2, 0.17)
  f.at(6.46, 0, (near + deep) / 2 - 0.15, 90, () => patterned(f, [-0.33, 4.65, 0.33, 6.0], -0.05, 0.17))
  f.use('plaster', 0xcfc8b6)
  for (let i = 0; i < 9; i++) f.box(5.66 + i * 0.045, 4.62, near - 0.2 + 0.02 * (i % 2), 0.05, 1.4, 0.03)
  // The dark room behind, with its floor and a table laid by the window.
  f.use('wood', 0x4d4238)
  f.box(7.6, 4.5, 0.15, 5.6, 2.15, 0.05)
  f.box(8.3, 4.5, deep / 2, 4, 0.05, deep - 0.3)
  f.use('plaster', 0x8b8272)
  f.box(8.3, 6.56, deep / 2, 4, 0.05, deep - 0.4)

  // Red balcony box with a white fillet along its foot, and its soffit.
  const [bl, br] = [4.25, 10.6]
  f.use('plaster', red)
  f.box((bl + br) / 2, 3.08, balcony, br - bl, 0.94, 0.18, 0.012)
  f.box(br - 0.08, 3.08, balcony / 2, 0.16, 0.94, balcony, 0.012)
  f.use('plaster', 0xc98f76)
  f.box((bl + br) / 2, 3.33, balcony + 0.1, br - bl, 0.05, 0.03, 0.006)
  f.use('plaster', 0xb5a593)
  f.box((bl + br) / 2, 3.1, balcony / 2, br - bl, 0.28, balcony)
  spill(f, [4.4, 4.05, balcony + 0.05], [6.2, 4.05, balcony + 0.05], [0, 1], 0.85, 1.25)
  spill(f, [6.2, 4.05, balcony + 0.05], [10.6, 4.05, balcony + 0.05], [0, 1], 0.62, 0.8)
  spill(f, [br, 4.05, balcony], [br, 4.05, 1.1], [1, 0], 0.7)
  // Lamps strung below it and on along the wall.
  const hang = (a: XYZ, b: XYZ, n: number, sag: number) => {
    const at = (t: number): XYZ => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
      a[2] + (b[2] - a[2]) * t,
    ]
    f.use('metal', 0x2e2c28)
    f.tube(
      Array.from({ length: 13 }, (_, i) => at(i / 12)),
      0.006,
      4,
    )
    for (let i = 0; i < n; i++) {
      const [x, y, z] = at((i + 0.5) / n)
      f.use('metal', 0x35322c)
      f.lathe(
        x,
        z,
        [
          [y - 0.05, 0.014],
          [y, 0.014],
        ],
        6,
      )
      f.use('plaster', 0xf6efda)
      f.lathe(
        x,
        z,
        [
          [y - 0.15, 0],
          [y - 0.13, 0.026],
          [y - 0.095, 0.033],
          [y - 0.05, 0.015],
        ],
        8,
      )
    }
  }
  hang([5.4, 3.06, balcony + 0.04], [8.1, 3.08, balcony + 0.04], 9, 0.1)
  hang([8.1, 3.08, balcony + 0.04], [10.6, 3.1, balcony + 0.04], 8, 0.05)
  hang([10.6, 3.1, balcony], [L, 3.16, 0.12], 16, 0.12)

  board(f, 'CAFE', 4.02, 4.34)
  // The acute accent of CAFÉ.
  f.use('plaster', 0xefe9da)
  f.bar([3.78, 4.62, 0.06], [3.86, 4.66, 0.06], 0.025, 0.012)
  board(f, 'RESTAURANT', 4.68, 3.83)

  // Flat slab over the entrance and stair, sloping up into the bay.
  f.use('plaster', white)
  const slope: P[] = [
    [-3.62, 4.58],
    [1.72, 4.58],
    [4.72, 6.62],
    [4.72, 7.2],
    [4.2, 7.2],
    [1.3, 4.72],
    [-3.65, 4.72],
  ]
  f.slab(slope, 0, near)
  f.use('plaster', red)
  // Tapered brackets under the slab.
  for (const x of [-3.5, -0.2, 1.05])
    f.at(x, 0, 0, 90, () =>
      f.slab(
        [
          [-near + 0.02, 4.32],
          [0, 4.02],
          [0, 4.44],
          [-near + 0.02, 4.44],
        ],
        -0.09,
        0.18,
      ),
    )
}

function stair(f: Form) {
  // Straight flight clear of the wall, from the terrace to the balcony. Its red
  // cheek steps up in five blocks, each with a box of white hydrangeas.
  const steps = 22,
    [x0, x1, z0, z1] = [-1.1, 4.3, 2.15, 3.3]
  f.use('stone', 0xd8d0bf)
  for (let i = 0; i < steps; i++) {
    const w = (x1 - x0) / steps
    f.box(
      x0 + (i + 0.5) * w,
      (i * floor) / steps,
      (z0 + z1) / 2,
      w + 0.03,
      floor / steps,
      z1 - z0,
      0.008,
    )
  }
  f.use('plaster', red)
  const cheek: P[] = [
    [-0.05, 0],
    [0.35, 0],
    [0.35, 0.28],
    [5.2, 3.08],
    [5.2, 4.02],
    [4.18, 4.02],
    [4.18, 3.45],
    [3.09, 3.45],
    [3.09, 2.82],
    [2.02, 2.82],
    [2.02, 2.15],
    [1.05, 2.15],
    [1.05, 1.59],
    [-0.05, 1.59],
  ]
  f.slab(cheek, z1, 0.14)
  // Dark caps, and a small lamp bracket on every block.
  for (const [x, y] of [
    [0, 1.59],
    [1.1, 2.15],
    [2.07, 2.82],
    [3.14, 3.45],
  ]) {
    f.use('plaster', 0x8d4d38)
    f.box(x + 0.22, y, z1 + 0.06, 0.52, 0.05, 0.24, 0.008)
    f.use('metal', dark)
    f.box(x + 0.3, y - 0.42, z1 + 0.19, 0.05, 0.13, 0.09, 0.006)
    hydrangea(f, x + 0.62, y - 0.02, z1 + 0.05)
  }
  f.use('plaster', 0xb5a593)
  f.box(4.7, 3.1, (z0 + z1) / 2, 0.95, 0.38, z1 - z0)
}
function hydrangea(f: Form, x: number, y: number, z: number) {
  for (let i = 0; i < 150; i++) {
    const a = f.random() * 6.283,
      q = Math.sqrt(f.random()) * 0.52
    f.leaf(
      [x + q * Math.cos(a), y - 0.12 + 0.36 * f.random(), z + 0.6 * q * Math.sin(a)],
      new Vector3(Math.cos(a), 0.8, Math.sin(a)),
      0.13,
      leaves,
    )
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4,
      q = 0.13 * Math.sqrt(i)
    f.ball(
      x + q * Math.cos(a),
      y + 0.2 + 0.09 * f.random() - q * 0.15,
      z + 0.7 * q * Math.sin(a),
      0.1,
      46,
      [0xf4f1e6, 0xe6e6d8, 0xdfe5cf],
      0.05,
      0.9,
    )
  }
  // Trails down the face of the cheek.
  for (let k = 0; k < 3; k++) {
    const u = x - 0.3 + 0.28 * k + 0.1 * f.random(),
      l = 0.35 + 0.5 * f.random()
    for (let i = 0; i < 34; i++) {
      const t = f.random()
      f.leaf(
        [u + 0.08 * Math.sin(t * 7 + k), y - t * l, z + 0.1 + 0.05 * f.random()],
        new Vector3(0, 0.3, 1),
        0.075,
        leaves,
      )
    }
  }
}

function groundFloor(f: Form) {
  const hatch = [0.22, 2.13, 1.5, 2.91],
    strip = [5.67, 2.2, 9.23, 2.85],
    way = [12.4, 0.06, 13.8, 2.5]
  tiled(f, 0, 0, L, 3.54, 0, [hatch, strip, way])
  glazed(f, hatch, 1, 1, -0.12, 0.5)
  glazed(f, strip, 5, 1, -0.12, 0.5)
  f.use('plaster', red)
  f.slab(rect(hatch[0] - 0.02, hatch[1] - 0.09, hatch[2] + 0.13, hatch[3] + 0.08), 0, 0.03, [
    rect(hatch[0], hatch[1], hatch[2], hatch[3]),
  ])
  f.use('wood', 0x4b2c22)
  for (const x of [12.75, 13.45]) f.box(x, 0.06, -0.12, 0.69, 2.44, 0.05)
  // Menu cards on the wall.
  for (const [x, y, w, h] of [
    [-0.55, 1.75, 0.36, 0.62],
    [4.3, 1.75, 0.3, 0.45],
    [11.25, 2.2, 0.32, 0.34],
  ]) {
    const z = x < 0 ? 0.36 : 0.02
    f.use('plaster', 0xe9e3d0)
    f.box(x, y, z, w, h, 0.02, 0.003)
    f.use('metal', 0x5b554c)
    for (let i = 0; i < 6; i++)
      f.box(
        x - 0.01 * (i % 3),
        y + h * (0.12 + i * 0.13),
        z + 0.012,
        w * (0.75 - 0.12 * (i % 3)),
        0.012,
        0.003,
      )
  }
  f.use('stone', 0xb8ae9b)
  f.box(L / 2, 0, -D / 2, L, 0.06, D)
  f.use('plaster', white)
  // Behind the tiles at the corner, and a hair before their edge.
  f.box(L - 0.148, 0, -D / 2 + 1.44, 0.304, soffit, D - 2.92)
  // Towards the garden the ground floor stands back under the overhang, as
  // the photograph from the terrace of L'Esprit Nouveau shows it: a dark wall
  // with one row of lights, and room for tables in its shade.
  const recess = -D + 2.9
  f.use('stone', 0x4a332b)
  f.box(L / 2, 0, recess + 0.15, L, soffit, 0.3)
  f.at(L / 2, 0, recess, 180, () => {
    for (let i = 0; i < 6; i++) glazed(f, [-7.6 + i * 2.5, 2.05, -5.7 + i * 2.5, 2.8], 2, 1, 0.03)
    f.use('wood', 0x3b2a22)
    for (let i = 0; i < 7; i++) f.box(-8.9 + i * 2.5, 0, 0.03, 0.1, soffit, 0.05)
  })
  for (const x of [0.4, 6.4, 12.4, L - 0.25]) f.box(x, 0, -D + 0.3, 0.2, soffit, 0.2)
  f.use('plaster', white)
  f.use('plaster', 0xcfc6b3)
  f.quad([0, soffit, -D], [L, soffit, -D], [L, soffit, 0], [0, soffit, 0])
}

function shortFront(f: Form) {
  // Faces south-west. Along it local u runs from the back to the corner.
  f.at(0, 0, 0, 90, () => {
    const w = (a: number, b: number) => [-b, 5.6, -a, 7.35]
    const holes = [w(1.0, 1.95), w(2.15, 3.0), w(3.5, 6.2)]
    f.use('plaster', white)
    f.slab(
      rect(-D, soffit, 0, roof),
      -0.3,
      0.3,
      holes.map(([l, b, r, t]) => rect(l, b, r, t)),
    )
    holes.forEach((h, i) => glazed(f, h, i === 2 ? 4 : 2, 2, -0.1, 0.6))
    f.box(-D / 2, roof, -0.12, D + 0.1, parapet - roof - 0.1, 0.36, 0.012)
    f.use('plaster', cream)
    f.box(-D / 2, parapet - 0.1, -0.06, D + 0.2, 0.1, 0.52, 0.01)
    f.use('plaster', 0xbdb6a7)
    f.box(-D / 2, 8.18, 0.004, D, 0.022, 0.012)
    // Terrace, its red edge and the boxes of climbers along it.
    f.use('plaster', 0xb5a593)
    f.box(-D / 2, 3.1, terrace / 2, D, 0.3, terrace)
    f.use('plaster', red)
    f.box(-D / 2 + 0.15, 2.72, terrace, D + 0.3, 0.72, 0.18, 0.012)
    spill(f, [-D, 3.75, terrace + 0.05], [-0.7, 3.7, terrace + 0.05], [0, 1], 0.95, 1.7)
    spill(f, [-D, 3.95, terrace], [-1.2, 3.85, terrace], [0, 1], 0.4, 1.3)
    f.use('plaster', red)
    for (const x of [-8.3]) f.box(x, 0, terrace - 0.2, 0.22, 2.75, 0.22, 0.012)
    // White trellis rail behind the climbers.
    f.use('wood', white)
    for (let i = 0; i < 26; i++) {
      const x = -3.55 + i * 0.13
      f.bar([x, 3.5, terrace - 0.1], [x + 0.45, 4.25, terrace - 0.1], 0.018, 0.01)
      f.bar([x + 0.45, 3.5, terrace - 0.12], [x, 4.25, terrace - 0.12], 0.018, 0.01)
    }
    // Glazed cabin at the far end of the terrace.
    const [cl, cr] = [-6.6, -3.65]
    f.use('plaster', white)
    f.box((cl + cr) / 2, floor, terrace / 2, cr - cl, 0.8, terrace, 0.012)
    f.box((cl + cr) / 2, 6.1, terrace / 2, cr - cl, 0.55, terrace, 0.012)
    f.use('plaster', cream)
    f.box((cl + cr) / 2, 6.64, terrace / 2 + 0.06, cr - cl + 0.3, 0.08, terrace + 0.3, 0.012)
    f.use('plaster', white)
    for (const x of [cl + 0.1, (cl + cr) / 2, cr - 0.1]) f.box(x, 4.3, terrace - 0.1, 0.2, 1.8, 0.2)
    f.box(cr - 0.1, 4.3, 0.35, 0.2, 1.8, 0.7)
    glazed(f, [cl + 0.2, 4.3, (cl + cr) / 2 - 0.1, 6.1], 2, 3, terrace - 0.1)
    glazed(f, [(cl + cr) / 2 + 0.1, 4.3, cr - 0.2, 6.1], 2, 3, terrace - 0.1)
    f.at(cr - 0.1, 0, 0, -90, () => glazed(f, [-terrace + 0.2, 4.3, -0.7, 6.1], 3, 2, 0))
    // Lower wall in shade, and a grey boarded screen before it.
    f.use('plaster', 0x5b4a40)
    f.slab(rect(-D, 0, -0.25, soffit), -0.25, 0.25, [rect(-3.4, 0.06, -2, 2.4)])
    f.use('wood', 0x4a3428)
    for (const x of [-3.05, -2.35]) f.box(x, 0.06, -0.12, 0.68, 2.34, 0.05)
    f.use('wood', 0xa9a99c)
    for (let i = 0; i < 24; i++)
      f.box(-7.3 + i * 0.17, 0.35, terrace - 0.35 + 0.02 * (i % 2), 0.165, 2.35, 0.03, 0.004)
  })
  // Slab wall of the terrace towards the lawn, with the painted sign over it.
  const edge = 0.24
  f.use('plaster', red)
  f.box(-2.25, 2.6, edge, 2.8, 0.76, 0.16, 0.012)
  f.box(-3.52, 3.3, edge, 0.24, 1.15, 0.16, 0.01)
  f.use('wood', 0x3b423c)
  f.box(-2, 2.82, edge + 0.09, 0.86, 0.46, 0.03, 0.004)
  f.use('plaster', 0xece6d4)
  letters(f, 'THE', -2.18, 3.13, edge + 0.108, 0.3, 0.085, 0.018, 0.006)
  letters(f, 'I OO', -1.76, 3.13, edge + 0.108, 0.22, 0.085, 0.018, 0.006)
  letters(f, 'GATEAUX', -2, 2.99, edge + 0.108, 0.6, 0.085, 0.018, 0.006)
  letters(f, 'I SO', -1.86, 2.86, edge + 0.108, 0.24, 0.085, 0.018, 0.006)
  emblem(f, edge)
  // Planter on the slab, before the sunshades.
  f.use('plaster', red)
  f.box(-2.05, 4.7, edge, 2.5, 0.66, 0.2, 0.012)
  spill(f, [-3.3, 5.36, edge], [-0.8, 5.36, edge], [0, 1], 0.1, 0.8)
  spill(f, [-3.4, 5.36, edge], [-2.7, 5.36, edge], [0, 1], 0.5, 1.2)
  // The post at the corner. It rises through the sign tower.
  f.use('plaster', 0xa97c66)
  f.box(-0.3, 0, 0.06, 0.6, 9.98, 0.56, 0.03)
  f.box(-0.3, 9.98, 0.06, 0.46, 0.1, 0.42, 0.03)
  f.box(-0.3, 10.05, 0.06, 0.34, 3.75, 0.34, 0.02)
  f.use('plaster', 0xd9cfbd)
  f.box(-0.3, 0, 0.06, 0.63, 0.5, 0.6, 0.012)
  // A tall advertising bottle stands beside it.
  f.use('metal', 0x5b2a20)
  f.lathe(
    -1.35,
    -0.5,
    [
      [0, 0.2],
      [0.1, 0.25],
      [1.15, 0.25],
      [1.45, 0.17],
      [1.75, 0.085],
      [2.2, 0.08],
    ],
    20,
  )
  f.use('plaster', 0xc9b89a)
  f.lathe(
    -1.35,
    -0.5,
    [
      [0.5, 0.256],
      [0.95, 0.256],
    ],
    20,
  )
  f.use('metal', 0x4f78a0)
  f.lathe(
    -1.35,
    -0.5,
    [
      [2.12, 0.1],
      [2.3, 0.1],
      [2.32, 0],
    ],
    20,
  )
  // Tables with white cloths and blue wicker chairs in its shade.
  for (const [x, z, cloth] of [
    [-1.1, 0.9, 1],
    [-2.1, -1, 0],
    [-2.2, -2.7, 0],
    [-1.1, -3.4, 1],
  ]) {
    f.use('wood', 0xb8a585)
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as P[])
      f.box(x + a * 0.27, 0, z + b * 0.27, 0.045, 0.72, 0.045, 0.004)
    f.use('plaster', cloth ? 0xf1ece0 : 0xc9b590)
    f.box(x, 0.72, z, cloth ? 0.74 : 0.68, 0.03, cloth ? 0.74 : 0.68, 0.008)
    // The cloth hangs deepest at its corners.
    if (cloth)
      for (const turn of [0, 90, 180, 270])
        f.at(x, 0, z, turn, () => {
          f.slab(
            [
              [-0.37, 0.4],
              [0, 0.58],
              [0.37, 0.4],
              [0.37, 0.74],
              [-0.37, 0.74],
            ],
            0.36,
            0.012,
          )
        })
    for (const turn of [35, 215])
      f.at(
        x + 0.72 * Math.sin((turn * Math.PI) / 180),
        0,
        z - 0.72 * Math.cos((turn * Math.PI) / 180),
        turn,
        () => {
          f.use('wood', cloth ? 0xb39a72 : 0x3f5688)
          for (const [a, b] of [
            [-0.21, -0.2],
            [0.21, -0.2],
            [-0.21, 0.2],
            [0.21, 0.2],
          ] as P[])
            f.box(a, 0, b, 0.035, b < 0 ? 0.92 : 0.44, 0.035, 0.004)
          f.box(0, 0.4, 0, 0.46, 0.05, 0.44, 0.01)
          f.box(0, 0.56, -0.2, 0.44, 0.38, 0.03, 0.01)
        },
      )
  }
  // Two striped sunshades on the terrace.
  for (const [x, z, r] of [
    [-1.75, -1.25, 1.35],
    [-1.9, -3.1, 1.25],
  ])
    sunshade(f, x, floor + 0.35, z, r)
}
// Painted sign between terrace and slab: an adjustable spanner crossing a fork
// that ends in a spoon, with a tyre and a glass. Traced from A45626S.
function emblem(f: Form, z: number) {
  const at = (x: number, y: number): P => [-3.41 + (x - 345) * 0.00754, 4.52 - (y - 288) * 0.00694]
  const shape = (pts: P[], colour: number, d: number) => {
    f.use('plaster', colour)
    const q = pts.map(([x, y]) => at(x, y))
    let area = 0
    q.forEach(([x, y], i) => {
      const [a, b] = q[(i + 1) % q.length]
      area += x * b - a * y
    })
    f.slab(area < 0 ? q.reverse() : q, z, 0.05 + d)
  }
  // Ground, cut in three steps on either side of its foot.
  shape(
    [
      [340, 286],
      [692, 286],
      [692, 372],
      [668, 372],
      [668, 400],
      [636, 400],
      [636, 424],
      [612, 424],
      [612, 458],
      [450, 458],
      [450, 424],
      [420, 424],
      [420, 400],
      [392, 400],
      [392, 372],
      [340, 372],
    ],
    0xdcca9c,
    0,
  )
  const [rust, blue, ink] = [0x8a5546, 0x5b6fb8, 0x5a3c34]
  // Spanner: shaft, collar, milled ring and jaws.
  shape(
    [
      [372, 306],
      [390, 296],
      [470, 362],
      [456, 380],
    ],
    rust,
    0.012,
  )
  shape(
    [
      [394, 330],
      [414, 316],
      [436, 336],
      [418, 354],
    ],
    ink,
    0.016,
  )
  shape(
    [
      [440, 372],
      [476, 346],
      [500, 368],
      [466, 396],
    ],
    rust,
    0.016,
  )
  for (let i = 0; i < 4; i++)
    shape(
      [
        [446 + i * 8, 376 + i * 6],
        [472 + i * 8, 354 + i * 6],
        [475 + i * 8, 357 + i * 6],
        [449 + i * 8, 379 + i * 6],
      ],
      0xe0cda0,
      0.019,
    )
  shape(
    [
      [462, 392],
      [508, 366],
      [530, 382],
      [526, 404],
      [512, 396],
      [500, 406],
      [504, 422],
      [488, 440],
      [472, 436],
      [484, 418],
      [474, 404],
    ],
    rust,
    0.02,
  )
  // Tyre.
  const ring = (cx: number, cy: number, r: number, w: number, colour: number, from = 0, to = 6.283) => {
    f.use('plaster', colour)
    const n = 28
    for (let i = 0; i < n; i++) {
      const p = (k: number): XYZ => {
        const a = from + ((to - from) * k) / n
        const [x, y] = at(cx + r * Math.cos(a), cy + r * Math.sin(a))
        return [x, y, z + 0.06]
      }
      f.bar(p(i), p(i + 1), w, 0.012)
    }
  }
  ring(488, 320, 27, 0.05, 0x9a7a55)
  ring(488, 320, 17, 0.022, ink)
  ring(490, 322, 8, 0.03, ink)
  // Glass on its stem.
  const line = (pts: P[], colour: number, w: number) => {
    f.use('plaster', colour)
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [at(...pts[i - 1]), at(...pts[i])]
      f.bar([...a, z + 0.058] as XYZ, [...b, z + 0.058] as XYZ, w, 0.01)
    }
  }
  line(
    [
      [548, 296],
      [554, 336],
      [566, 354],
      [578, 362],
      [592, 354],
      [603, 336],
      [607, 296],
      [548, 296],
    ],
    blue,
    0.022,
  )
  line(
    [
      [553, 316],
      [565, 311],
      [578, 317],
      [592, 311],
      [605, 316],
    ],
    blue,
    0.02,
  )
  line(
    [
      [578, 362],
      [578, 412],
    ],
    blue,
    0.022,
  )
  line(
    [
      [556, 416],
      [578, 410],
      [603, 416],
    ],
    blue,
    0.022,
  )
  // Fork above, spoon below, one blue shaft.
  shape(
    [
      [552, 410],
      [622, 344],
      [629, 352],
      [560, 419],
    ],
    blue,
    0.024,
  )
  shape(
    [
      [616, 350],
      [620, 334],
      [634, 322],
      [648, 326],
      [651, 340],
      [640, 352],
      [626, 358],
    ],
    blue,
    0.026,
  )
  for (const [x, y] of [
    [630, 324],
    [640, 330],
    [648, 338],
  ] as P[])
    shape(
      [
        [x, y],
        [x + 26, y - 27],
        [x + 32, y - 23],
        [x + 7, y + 6],
      ],
      blue,
      0.026,
    )
  shape(
    Array.from({ length: 22 }, (_, i): P => {
      const a = (i * 2 * Math.PI) / 22,
        [p, q] = [27 * Math.cos(a), 15 * Math.sin(a)]
      return [543 + p * 0.75 + q * 0.66, 425 - p * 0.66 + q * 0.75]
    }),
    blue,
    0.028,
  )
  shape(
    Array.from({ length: 18 }, (_, i): P => {
      const a = (i * 2 * Math.PI) / 18,
        [p, q] = [16 * Math.cos(a), 6 * Math.sin(a)]
      return [543 + p * 0.75 + q * 0.66, 424 - p * 0.66 + q * 0.75]
    }),
    0x8091cf,
    0.031,
  )
}
export function sunshade(f: Form, x: number, y: number, z: number, r: number) {
  f.use('metal', 0xd8d2c4)
  f.tube(
    [
      [x, y, z],
      [x, y + 2.55, z],
    ],
    0.022,
    8,
  )
  const n = 32,
    bands = 13,
    ring = (k: number): P => [k / bands, 2.55 - 0.5 * (k / bands) ** 1.7]
  const at = (i: number, [q, h]: P): XYZ => {
    const a = (i * 2 * Math.PI) / n,
      rib = 1 - 0.03 * (i % 4 ? 1 : 0)
    return [x + Math.cos(a) * r * q * rib, y + h, z + Math.sin(a) * r * q * rib]
  }
  for (let i = 0; i < n; i++)
    for (let k = 0; k <= bands; k++) {
      // Grey-blue stripes round a cream shade, and an ochre valance.
      f.use('plaster', k === bands ? 0xd09a4e : k % 2 ? 0x9aa3a6 : 0xeee5d2)
      const p = ring(Math.min(k, bands)),
        q: P = k < bands ? ring(k + 1) : [1.01, 1.84]
      f.quad(at(i, p), at(i + 1, p), at(i + 1, q), at(i, q))
      f.quad(at(i, q), at(i + 1, q), at(i + 1, p), at(i, p))
    }
}

function roofGarden(f: Form) {
  // Terrace floor, rails and a pergola along two sides of the lower part.
  f.use('stone', 0xb7ab98)
  f.box(tall / 2, roof - 0.12, -D / 2, tall, 0.14, D)
  const [l, r, n, s] = [0.02, tall - 0.12, -D + 0.25, -0.2]
  f.use('metal', 0x7d5a48)
  for (const y of [9.66, 9.9]) {
    f.bar([l, y, s], [r, y, s], 0.028)
    f.bar([l, y, n], [r, y, n], 0.028)
    f.bar([l, y, n], [l, y, s], 0.028)
  }
  f.use('wood', white)
  const xs = [4.32, 6.0, 7.7, 9.4, r],
    zs = [-4.5, -6.2, -7.75]
  for (const x of xs) for (const z of [s, -2.75]) f.box(x, 9.2, z, 0.18, beam - 9.2, 0.18, 0.01)
  for (const z of zs) for (const x of [l, 2.6]) f.box(x, 9.2, z, 0.18, beam - 9.2, 0.18, 0.01)
  for (const z of [s, -2.75]) f.box((2.6 + r) / 2, beam, z, r - 2.4, 0.24, 0.1, 0.008)
  for (const x of [l, 2.6]) f.box(x, beam, (-2.4 + n) / 2, 0.1, 0.24, -n - 2.2, 0.008)
  // Slats across the beams, their ends clear of them.
  for (let i = 0; i < 20; i++) f.box(3.12 + i * 0.42, beam + 0.24, -1.45, 0.065, 0.13, 3.5)
  for (let i = 0; i < 14; i++) f.box(1.25, beam + 0.24, -2.75 - i * 0.42, 3.5, 0.13, 0.065)

  // Sign tower: three white posts and the red one, a deck, four boards, a cap.
  f.use('plaster', white)
  for (const [x, z] of [
    [2.66, s],
    [l - 0.05, -2.25],
    [2.66, -2.25],
  ])
    f.box(x, parapet - 0.1, z, 0.4, 12.75 - parapet, 0.4, 0.012)
  f.box(1.25, 11.18, (s - 2.25) / 2, 2.8, 0.28, 2.3, 0.012)
  f.box(1.2, 12.68, (s - 2.25) / 2, 3.5, 0.12, 3, 0.012)
  const face = (w: number) => {
    f.use('wood', brown)
    f.box(0, 11.45, 0, w, 1.23, 0.05)
    f.use('plaster', 0xf2ecdd)
    letters(f, 'RELAIS', 0, 12.08, 0.035, w * 0.93, 0.52, 0.115, 0.025)
    letters(f, 'ESSENCE', 0.02, 11.8, 0.035, w * 0.56, 0.17, 0.045, 0.02)
    letters(f, 'HUILE', -w * 0.3, 11.53, 0.035, w * 0.36, 0.17, 0.045, 0.02)
    letters(f, 'PNEUS', w * 0.27, 11.53, 0.035, w * 0.41, 0.17, 0.045, 0.02)
  }
  f.at(1.2, 0, s + 0.05, 0, () => face(2.52))
  f.at(-0.08, 0, -1.22, 90, () => face(1.7))
  f.at(1.2, 0, -2.3, 180, () => face(2.5))
  f.at(2.72, 0, -1.22, -90, () => face(1.7))

  // Young climbers on the posts and a few pots behind the rail.
  xs.forEach((x, i) => climber(f, x, s + 0.03, 9.3, beam + 0.15, [190, 330, 120, 300, 200][i]))
  for (const z of zs) climber(f, l - 0.03, z, 9.3, beam + 0.1, 210)
  spill(f, [7.0, beam + 0.2, s + 0.05], [8.3, beam + 0.2, s + 0.05], [0, 1], 0.3)
  for (let i = 0; i < 8; i++) {
    const x = 1 + i * 1.22
    spill(f, [x - 0.3, 9.5, s - 0.15], [x + 0.3, 9.5, s - 0.15], [0, 1], 0.1, 0.8)
  }
}

function tallPart(f: Form) {
  // Upper storey behind square trellis.
  const window = [15.14, 8.42, 16.95, 10.36]
  f.use('stone', brown)
  f.slab(rect(tall, 7.94, L, top - 0.2), -0.28, 0.3, [rect(window[0], window[1], window[2], window[3])])
  glazed(f, window, 3, 2, -0.1, 0.5)
  const side = (turn: number, x: number, z: number, w: number) =>
    f.at(x, 0, z, turn, () => {
      f.use('stone', brown)
      f.slab(rect(-w / 2, roof - 0.06, w / 2, top - 0.2), -0.3, 0.3)
    })
  side(90, tall, -D / 2, D)
  side(-90, L, -D / 2, D)
  side(180, (tall + L) / 2, -D, L - tall)
  f.at((tall + L) / 2, 0, -D - 0.02, 180, () =>
    f.slab(rect(-(L - tall) / 2 + 0.5, 7.9, (L - tall) / 2, top - 0.2), 0, 0.02),
  )
  f.use('plaster', white)
  f.box((tall + L) / 2, top - 0.2, -D / 2, L - tall + 0.2, 0.22, D + 0.2, 0.012)
  f.use('wood', white)
  const cell = 0.36
  const lattice = (w: number, y0: number, y1: number, hole?: number[]) => {
    const open = (x: number, y: number) =>
      hole && x > hole[0] && x < hole[2] && y > hole[1] && y < hole[3]
    for (let i = 0; i <= Math.round(w / cell); i++) {
      const x = (i * w) / Math.round(w / cell)
      for (let j = 0; j < Math.round((y1 - y0) / cell); j++) {
        const y = y0 + j * cell
        if (!open(x, y + cell / 2)) f.box(x, y, 0.1, 0.03, cell, 0.022)
      }
    }
    for (let j = 0; j <= Math.round((y1 - y0) / cell); j++)
      for (let i = 0; i < Math.round(w / cell); i++) {
        const x = ((i + 0.5) * w) / Math.round(w / cell)
        if (!open(x, y0 + j * cell))
          f.box(x, y0 + j * cell - 0.017, 0.12, w / Math.round(w / cell), 0.03, 0.022)
      }
  }
  f.at(tall, 0, 0, 0, () =>
    lattice(L - tall, 7.96, 11.7, [window[0] - tall, window[1], window[2] - tall, window[3]]),
  )
  f.at(tall, 0, -D, 90, () => lattice(D, 9.5, 11.7))
  f.at(L - 0.7, 0, -D, 180, () => lattice(L - tall - 0.7, 7.96, 11.7))
  for (let k = 0; k < 5; k++)
    climber(f, tall + 0.5 + k * 1.75 + (k % 2) * 0.4, 0.14, 7.5, 8.6 + 1.7 * f.random(), 170)
  // Shell of the two storeys below, seen from the back and the aerial view.
  f.use('plaster', white)
  f.at(L, 0, -D / 2, -90, () =>
    f.slab(rect(-D / 2, soffit, D / 2, roof), -0.3, 0.3, [
      rect(-2.6, 5, -1.2, 6.6),
      rect(1.2, 5, 2.6, 6.6),
    ]),
  )
  // The side towards L'Esprit Nouveau, by rays through the photograph taken
  // from its hanging garden. The lattice stops 0.7 m short of the corner.
  f.at(L / 2, 0, -D, 180, () => {
    const at = (t: number) => t - L / 2
    const lights = [1.1, 4.85, 8.6, 12.35].map((t) => [at(t), 5.42, at(t + 2.3), 6.56])
    f.use('plaster', white)
    f.slab(
      rect(at(0), 3.36, at(L), roof),
      -0.3,
      0.3,
      lights.map(([l, b, r, t]) => rect(l, b, r, t)),
    )
    for (const [l, b, r, t] of lights) {
      f.use('plaster', white)
      f.slab(rect(l - 0.1, b - 0.09, r + 0.1, t + 0.1), 0, 0.03, [rect(l, b, r, t)])
      f.box((l + r) / 2, b - 0.18, 0.05, r - l + 0.34, 0.08, 0.16, 0.008)
      f.use('wood', white)
      for (const y of [b, t - 0.07]) f.box((l + r) / 2, y, -0.08, r - l, 0.07, 0.09)
      for (const x of [l + 0.035, l + 0.62, r - 0.62, r - 0.035]) f.box(x, b, -0.08, 0.07, t - b, 0.09)
      f.use('pane', 0x9aa8a4)
      f.slab(rect(l, b, r, t), -0.1, 0)
      f.use('wood', 0x4a443a)
      f.quad(
        [l - 0.4, b - 0.1, -0.8],
        [r + 0.4, b - 0.1, -0.8],
        [r + 0.4, t + 0.1, -0.8],
        [l - 0.4, t + 0.1, -0.8],
      )
    }
    // Dark string along the edge of the overhang, and the ledge of the lattice.
    f.use('plaster', 0x3f2d27)
    f.box(0, 3.22, 0.06, L + 0.5, 0.3, 0.44, 0.012)
    f.use('plaster', cream)
    f.box(at(3.9), 7.8, 0.05, 7.4, 0.12, 0.18, 0.01)
  })
  f.at(L, 0, -D / 2, -90, () => {
    for (const x of [-1.9, 1.9]) glazed(f, [x - 0.7, 5, x + 0.7, 6.6], 2, 2, -0.12)
  })
  f.use('wood', 0x5c4c3c)
  f.box(L / 2, floor - 0.02, -D / 2, L - 0.6, 0.04, D - 0.6)
  f.use('plaster', 0xd9d2c2)
  f.box(L / 2, roof - 0.3, -D / 2, L - 0.6, 0.05, D - 0.6)
}

// Triangular lawn before the terrace, by floor rays through plate II-51. Low
// hoops edge it and bands of small plants cross it.
export const bed: P[] = [
  [-5.35, 9.86],
  [1.71, 4.54],
  [13.3, 15.31],
  [-8.66, 19.34],
]
// The middle, where the grass is a hand higher than at the hoops.
const heart: P = [0.4, 12.2]
export function halteLawn() {
  // How far out a point lies, from 0 in the middle to 1 at the outline.
  const out = (x: number, z: number) =>
    Math.max(
      ...bed.map((a, k) => {
        const b = bed[(k + 1) % 4]
        const nx = b[1] - a[1],
          nz = a[0] - b[0]
        return (
          ((x - heart[0]) * nx + (z - heart[1]) * nz) / ((a[0] - heart[0]) * nx + (a[1] - heart[1]) * nz)
        )
      }),
    )
  grassPlot('halte-lawn', bed, (x, z) => 0.055 + 0.1 * Math.max(0, 1 - out(x, z)))
}
function garden(f: Form) {
  const c = heart
  const inset = (k: number, t: number): P => [
    c[0] + (bed[k][0] - c[0]) * t,
    c[1] + (bed[k][1] - c[1]) * t,
  ]
  f.use('stone', 0x59643a)
  for (let k = 0; k < 4; k++) {
    const [a, b] = [bed[k], bed[(k + 1) % 4]]
    f.tri([c[0], 0.14, c[1]], [b[0], 0.04, b[1]], [a[0], 0.04, a[1]])
    f.quad([b[0], -0.1, b[1]], [a[0], -0.1, a[1]], [a[0], 0.05, a[1]], [b[0], 0.05, b[1]])
    // Hoops of bent rod, each springing from the middle of the last.
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.round(l / 0.2)
    f.use('metal', 0x4b5245)
    for (let i = 0; i < n; i++) {
      const p = (t: number, y: number): XYZ => [
        a[0] + ((b[0] - a[0]) * (i + t)) / n,
        y,
        a[1] + ((b[1] - a[1]) * (i + t)) / n,
      ]
      f.tube([p(0, 0), p(0.12, 0.2), p(0.6, 0.29), p(1.2, 0.29), p(1.68, 0.2), p(1.8, 0)], 0.008, 4)
    }
    f.use('stone', 0x59643a)
  }
  // Bands of low plants: one round the bed, and three patches inside.
  const plant = (x: number, z: number, r: number) =>
    f.ball(
      x,
      0.08,
      z,
      r,
      70,
      [0x3f5a2c, 0x5a7538, 0x6f8a45, f.random() < 0.4 ? 0xc65a4a : 0x4e6d34],
      0.09,
      0.75,
    )
  for (let k = 0; k < 4; k++) {
    const [a, b] = [inset(k, 0.8), inset((k + 1) % 4, 0.8)]
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.42)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.3 * f.random()) / n
      if (Math.abs(t - 0.5) < 0.12) continue
      plant(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.15 + 0.1 * f.random())
    }
  }
  for (const [x, z] of [
    [0.1, 8.4],
    [6.0, 12.6],
    [-3.4, 15.2],
  ])
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        r = 0.26 * Math.sqrt(i)
      plant(x + r * Math.cos(a), z + r * Math.sin(a) * 0.7, 0.16 + 0.1 * f.random())
    }
}

// The clipped cone, and loose shrubs of the July autochromes.
function yard(f: Form) {
  const [x, z, h, r] = [5.6, 11.4, 3.1, 1.15]
  f.use('wood', 0x2c3a22)
  f.lathe(
    x,
    z,
    [
      [0.05, r * 0.8],
      [0.7, r * 0.86],
      [1.9, r * 0.5],
      [h - 0.15, 0],
    ],
    16,
  )
  for (let i = 0; i < 4200; i++) {
    const t = f.random() ** 1.25,
      a = f.random() * 6.283,
      q = r * Math.min(1, 0.85 + t) * (1 - t ** 1.5) + 0.08 * f.random()
    f.leaf(
      [x + q * Math.cos(a), 0.08 + h * t, z + q * Math.sin(a)],
      new Vector3(Math.cos(a), 0.6, Math.sin(a)),
      0.1,
      [0x2f4427, 0x3f5a30, 0x56703a, 0x7c8f52],
    )
  }
  for (const [u, v, w] of [
    [4.2, 13.4, 0.75],
    [7.2, 13.2, 0.8],
    [8.4, 14, 0.65],
  ])
    f.ball(u, w * 0.6, v, w, 900, [0x33482a, 0x43592f, 0x5b7540], 0.12, 0.85)
}

export function halteRelais() {
  const f = new Form(110)
  longFront(f)
  stair(f)
  groundFloor(f)
  shortFront(f)
  roofGarden(f)
  tallPart(f)
  garden(f)
  yard(f)
  return f
}
