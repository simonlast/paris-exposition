import { Vector3 } from 'three'
import { Form, letters, type XYZ } from '../cours/form.ts'

// Marcel Bernard's café-restaurant Halte-relais, from Cnum plate II-51. The
// camera was solved from the two faces meeting at the tall post, whose
// directions and the 9.1 m of the short face come from the October aerial.
// Local x runs north-east along the long front, y up, z out over the terrace.
export const relais = {
  length: 18.6,
  depth: 9.1,
  floor: 3.6,
  soffit: 3.28,
  roof: 8.5,
  parapet: 8.86,
  // The taller part behind the trellis starts here.
  tall: 10.5,
  top: 11.1,
  beam: 10.35,
  terrace: 3.3,
  balcony: 2.3,
}
const { length: L, depth: D, floor, soffit, roof, parapet, tall, top, beam, terrace, balcony } = relais

const white = 0xece7da,
  cream = 0xe3dccb,
  post = 0x8f8779,
  sign = 0x59606a,
  bark = 0x5d4a37,
  dark = 0x33302c,
  green = 0x4a5a45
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
// Coloured leaded lights: small squares set in squares, as in the bay.
function patterned(f: Form, [l, b, r, t]: number[], z: number, step = 0.2) {
  const tints = [0xb5563a, 0xd9b45c, 0x5d7f86, 0xe7dcc0, 0x7b8f5a]
  const nx = Math.max(1, Math.round((r - l) / step)),
    ny = Math.max(1, Math.round((t - b) / step))
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const [x, y] = [l + ((i + 0.5) * (r - l)) / nx, b + ((j + 0.5) * (t - b)) / ny]
      const [w, h] = [(r - l) / nx, (t - b) / ny]
      f.use('metal', 0x3a3833)
      f.box(x, y - h / 2, z, w, 0.012, 0.014)
      f.box(x - w / 2, y - h / 2, z, 0.012, h, 0.014)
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

function longFront(f: Form) {
  // Upper wall over the open ground floor.
  const high: number[][] = [
    ...[0, 1, 2].map((i) => [0.35 + i * 0.68, 7.0, 0.9 + i * 0.68, 7.5]),
    ...[0, 1, 2].map((i) => [3.55 + i * 0.7, 6.95, 4.12 + i * 0.7, 7.42]),
  ]
  const lower = [
    [13.1, 5.75, 14.4, 6.65],
    [16.1, 5.75, 17.3, 6.65],
  ]
  const bay = [5.6, 4.35, 11.6, 6.9],
    door = [4.75, floor, 5.55, 5.9]
  f.use('plaster', white)
  f.slab(
    rect(0, soffit, L, roof),
    -0.3,
    0.3,
    [...high, ...lower, bay, door].map(([l, b, r, t]) => rect(l, b, r, t)),
  )
  for (const w of high) glazed(f, w, 1, 1, -0.12, 0.5)
  for (const w of lower) glazed(f, w, 2, 1, -0.12, 0.5)
  f.use('wood', dark)
  f.box(5.15, floor, -0.25, 0.8, 2.3, 0.05)
  // Coping, and the thin string under the trellis.
  f.use('plaster', white)
  f.box(tall / 2 - 0.05, roof, -0.12, tall + 0.1, parapet - roof, 0.36, 0.012)
  f.use('plaster', cream)
  f.box(tall / 2 - 0.05, parapet - 0.09, -0.1, tall + 0.16, 0.09, 0.46, 0.01)
  f.box((tall + L) / 2, 7.45, 0.03, L - tall, 0.12, 0.14, 0.01)

  // Bay window: a shallow light by the door, then the deep one.
  f.use('plaster', white)
  f.box(6.6, 6.85, 0.42, 2.3, 0.55, 0.86, 0.012)
  f.box(9.7, 6.85, 0.75, 4.05, 0.62, 1.5, 0.012)
  f.box(6.6, floor, 0.42, 2.3, 0.85, 0.86, 0.012)
  f.box(9.7, floor, 0.75, 4.05, 0.85, 1.5, 0.012)
  for (const [x, z] of [
    [5.55, 0.78],
    [7.72, 0.78],
    [7.78, 1.42],
    [11.64, 1.42],
  ])
    f.box(x, 4.4, z, 0.16, 2.5, 0.16)
  f.box(11.66, 4.4, 0.7, 0.1, 2.5, 0.12)
  glazed(f, [5.63, 4.45, 7.64, 6.85], 2, 3, 0.78, 0.6)
  glazed(f, [7.86, 4.45, 11.56, 6.85], 3, 3, 1.44, 1.2)
  patterned(f, [7.9, 6.2, 11.52, 6.82], 1.4)
  patterned(f, [9.15, 4.95, 10.3, 6.15], 1.4)
  f.at(7.76, 0, 1.1, 90, () => glazed(f, [-0.28, 4.45, 0.28, 6.85], 1, 3, 0))
  f.at(11.68, 0, 0.75, -90, () => glazed(f, [-0.65, 4.45, 0.65, 6.85], 2, 3, 0))
  f.use('plaster', 0x6d6455)
  f.box(8.6, floor + 0.86, -0.5, 6, 2.4, 0.05)

  // Balcony with its flower boxes, and the soffit over the tables.
  f.use('plaster', cream)
  f.box((5.4 + L) / 2, soffit, balcony / 2, L - 5.4, 0.3, balcony)
  f.use('plaster', white)
  f.box((5.4 + L) / 2, soffit + 0.05, balcony, L - 5.4, 0.72, 0.16, 0.012)
  f.box(L - 0.05, soffit + 0.05, balcony / 2, 0.14, 0.72, balcony, 0.012)
  spill(f, [6.3, 4.1, balcony + 0.05], [L, 4.1, balcony + 0.05], [0, 1], 0.75, 1.15)

  // Boards with the name of the house.
  const board = (text: string, l: number, r: number, y: number) => {
    f.use('wood', sign)
    f.box((l + r) / 2, y, 0.03, r - l, 0.42, 0.06, 0.006)
    f.use('plaster', 0xefe7d2)
    for (const s of [0.02, 0.37]) f.box((l + r) / 2, y + s, 0.065, r - l - 0.06, 0.025, 0.01)
    letters(f, text, (l + r) / 2, y + 0.085, 0.065, r - l - 0.4, 0.25, 0.045, 0.016)
  }
  board('CAFE', 2.3, 4.5, 4.02)
  // The acute accent of CAFÉ.
  f.use('plaster', 0xefe7d2)
  f.bar([4.12, 4.36, 0.068], [4.22, 4.42, 0.068], 0.03, 0.012)
  board('RESTAURANT', 0.35, 4.5, 3.5)
  f.use('wood', dark)
  f.slab(rect(0.5, 2.1, 1.75, 2.85), 0.01, 0.02)
  glazed(f, [0.5, 2.1, 1.75, 2.85], 2, 1, 0.05)

  // Sloping slab over the stair, from the corner roof up to the bay.
  f.use('plaster', white)
  const slope: P[] = [
    [0.2, 4.5],
    [3, 4.5],
    [6.15, 6.55],
    [6.15, 6.85],
    [5.2, 6.85],
    [2.75, 4.8],
    [0.2, 4.8],
  ]
  f.slab(slope, 0, 1.25)
}

function stair(f: Form) {
  // Straight flight in front of the wall, from the terrace to the balcony.
  const steps = 21,
    [x0, x1, z0, z1] = [0.9, 5.5, 1.3, 2.3]
  f.use('stone', 0xc9c0ae)
  for (let i = 0; i < steps; i++) {
    const w = (x1 - x0) / steps
    f.box(x0 + (i + 0.5) * w, (i * floor) / steps, (z0 + z1) / 2, w, floor / steps, z1 - z0)
  }
  f.use('plaster', white)
  const cheek: P[] = [
    [x0 - 0.1, 0],
    [x0 + 1.5, 0],
    [x1 + 0.9, soffit],
    [x1 + 0.9, floor + 0.75],
    [x1 + 0.1, floor + 0.75],
    [x0 - 0.1, 0.85],
  ]
  f.slab(cheek, z1, 0.14)
  f.box(x1 + 0.5, soffit, (z0 + z1) / 2, 1.1, 0.32, z1 - z0)
  spill(f, [x0 + 0.1, 1.0, z1 + 0.12], [x1 + 0.6, floor + 0.75, z1 + 0.12], [0, 1], 0.42)
}

function groundFloor(f: Form) {
  // Open under the balcony. Bar and kitchen stand behind.
  f.use('plaster', cream)
  f.box(L / 2, 0, -4.2, L, soffit, 0.2)
  f.box(2.2, 0, -0.15, 4.4, soffit, 0.3)
  f.box(L - 0.15, 0, -D / 2, 0.3, soffit, D)
  f.box(L / 2, 0, -D + 0.15, L, soffit, 0.3)
  f.use('plaster', 0xcfc6b3)
  f.quad([0, soffit, -D], [L, soffit, -D], [L, soffit, 0], [0, soffit, 0])
  f.use('stone', 0xb8ae9b)
  f.box(L / 2, 0, -D / 2, L, 0.06, D)
  f.use('plaster', white)
  for (const x of [6.4, 10.3, 14.2, 18.35]) {
    f.box(x, 0, -0.15, 0.3, soffit, 0.3, 0.012)
    f.box(x, 0, balcony - 0.2, 0.18, soffit, 0.18, 0.01)
  }
  f.use('wood', 0x5a3d28)
  f.box(12, 0.06, -3.3, 6.5, 1.05, 0.55, 0.015)
  f.use('metal', 0xb9b3a4)
  f.box(12, 1.11, -3.3, 6.7, 0.05, 0.68, 0.01)
  f.use('wood', 0x46382c)
  for (const y of [1.5, 1.95, 2.4]) f.box(12, y, -4.0, 6.2, 0.04, 0.24)
  for (let i = 0; i < 46; i++) {
    const x = 9 + (i % 23) * 0.27 + f.random() * 0.06,
      y = [1.54, 1.99][Math.floor(i / 23)],
      r = 0.035 + 0.01 * f.random()
    f.use('metal', [0x3f5a3a, 0x6b4a2a, 0x8a8f86, 0x7a2f28][i % 4])
    f.lathe(
      x,
      -4,
      [
        [y, 0],
        [y, r],
        [y + 0.17, r],
        [y + 0.24, r * 0.35],
        [y + 0.31, r * 0.35],
        [y + 0.31, 0],
      ],
      8,
    )
  }
  f.use('wood', dark)
  f.box(7.4, 0.06, -4.08, 1, 2.3, 0.06)
}

function shortFront(f: Form) {
  // Faces south-west. Along it local u runs from the back to the corner.
  f.at(0, 0, 0, 90, () => {
    const w = (a: number, b: number) => [-b, 5.8, -a, 7.1]
    const holes = [w(1.1, 2.1), w(2.3, 3.2), w(3.7, 6.6)]
    const door = [-6.1, floor, -5.2, 5.75]
    f.use('plaster', white)
    f.slab(
      rect(-D, soffit, 0, roof),
      -0.3,
      0.3,
      [...holes, door].map(([l, b, r, t]) => rect(l, b, r, t)),
    )
    holes.forEach((h, i) => glazed(f, h, i === 2 ? 4 : 2, 2, -0.1, 0.6))
    glazed(f, door, 2, 4, -0.12, 0.5)
    f.box(-D / 2, roof, -0.12, D + 0.1, parapet - roof, 0.36, 0.012)
    f.use('plaster', cream)
    f.box(-D / 2, parapet - 0.09, -0.1, D + 0.2, 0.09, 0.46, 0.01)
    f.box(-D / 2, 7.65, 0.02, D, 0.07, 0.08)
    // Terrace on posts over the lower entrance.
    f.box(-D / 2 + 0.2, soffit, terrace / 2, D + 0.4, 0.3, terrace)
    f.use('plaster', white)
    f.box(-D / 2 + 0.2, soffit + 0.05, terrace, D + 0.4, 0.8, 0.16, 0.012)
    f.box(0.35, soffit + 0.05, terrace / 2, 0.16, 0.8, terrace, 0.012)
    for (const x of [-8.6, -4.6, -0.2]) f.box(x, 0, terrace - 0.25, 0.24, soffit, 0.24, 0.012)
    spill(f, [-D, 4.2, terrace + 0.05], [0.3, 4.2, terrace + 0.05], [0, 1], 0.8, 1.2)
    // Glazed cabin at the far end of the terrace.
    f.use('plaster', white)
    f.box(-7.7, floor, terrace / 2, 2.8, 0.75, terrace, 0.012)
    f.box(-7.7, 6.65, terrace / 2 + 0.05, 3, 0.36, terrace + 0.3, 0.012)
    for (const x of [-9.02, -7.7, -6.38]) f.box(x, 4.3, terrace - 0.1, 0.16, 2.4, 0.16)
    f.box(-6.38, 4.3, terrace / 2, 0.14, 2.4, 0.14)
    glazed(f, [-8.94, 4.35, -7.78, 6.65], 2, 3, terrace - 0.1)
    glazed(f, [-7.62, 4.35, -6.46, 6.65], 2, 3, terrace - 0.1)
    f.at(-6.38, 0, terrace / 2, -90, () => {
      glazed(f, [-1.5, 4.35, -0.08, 6.65], 2, 3, 0)
      glazed(f, [0.08, 4.35, 1.5, 6.65], 2, 3, 0)
    })
    // Lower wall, with the entrance to the rooms.
    f.use('plaster', cream)
    f.slab(rect(-D, 0, 0, soffit), -0.25, 0.25, [rect(-3.4, 0.06, -2, 2.4)])
    f.use('wood', green)
    for (const x of [-3.05, -2.35]) f.box(x, 0.06, -0.12, 0.68, 2.34, 0.05)
    f.use('wood', dark)
    f.box(-1, 2.2, 0.06, 1.1, 0.7, 0.05, 0.008)
    f.use('plaster', 0xe9dfc6)
    for (const y of [2.32, 2.5, 2.68]) f.box(-1, y, 0.09, 0.8, 0.06, 0.008)
  })
  // Roof slab at the corner, joining the two balconies round the post.
  f.use('plaster', cream)
  f.box(-0.6, 4.5, 0.55, 2.6, 0.28, 2.2)
  f.use('plaster', post)
  f.box(-0.32, 0, 0.36, 0.66, 9.85, 0.66, 0.02)
  // Two striped sunshades on the terrace.
  for (const [x, z, r] of [
    [-1.75, -2.2, 1.3],
    [-1.8, -4.7, 1.25],
  ])
    sunshade(f, x, floor, z, r)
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
      // Stripes run round the shade in plate II-51.
      f.use('plaster', k % 2 ? 0xa8573f : 0xeee5d2)
      const p = ring(Math.min(k, bands)),
        q: P = k < bands ? ring(k + 1) : [1, 1.86]
      f.quad(at(i, p), at(i + 1, p), at(i + 1, q), at(i, q))
      f.quad(at(i, q), at(i + 1, q), at(i + 1, p), at(i, p))
    }
}

function roofGarden(f: Form) {
  // Terrace floor, rail and pergola over the lower part.
  f.use('stone', 0xb7ab98)
  f.box(tall / 2, roof - 0.12, -D / 2, tall, 0.14, D)
  const [l, r, n, s] = [0.2, tall - 0.2, -D + 0.25, -0.25]
  f.use('metal', 0x6d6a60)
  for (const y of [9.1, 9.32, 9.55]) {
    f.bar([l, y, s], [r, y, s], 0.03)
    f.bar([l, y, n], [r, y, n], 0.03)
    f.bar([l, y, n], [l, y, s], 0.03)
  }
  f.use('wood', white)
  const xs = [0.2, 2.75, 5.3, 7.8, 10.25]
  for (const x of xs)
    for (const z of [n, s]) f.box(x, parapet - 0.3, z, 0.17, beam - parapet + 0.3, 0.17, 0.01)
  for (const z of [-3.2, -6.1]) f.box(l, parapet - 0.3, z, 0.17, beam - parapet + 0.3, 0.17, 0.01)
  for (const z of [n, s, (n + s) / 2]) f.box(tall / 2 - 0.2, beam, z, tall + 1.2, 0.18, 0.1, 0.008)
  for (let i = 0; i < 24; i++) f.box(-0.65 + i * 0.47, beam + 0.18, -D / 2, 0.055, 0.13, D + 1.5)
  for (let i = 0; i < 4; i++)
    f.box(tall / 2 - 0.2, beam + 0.31, -D + i * 2.9 + 0.3, tall + 1.4, 0.035, 0.05)
  // Climbers on the posts, and a tangle over the front beam.
  xs.forEach((x, i) => climber(f, x, s + 0.03, 8.9, beam + 0.2, [230, 420, 160, 380, 260][i]))
  for (const z of [-3.2, -6.1, n]) climber(f, l - 0.03, z, 8.9, beam + 0.15, 300)
  spill(f, [1.6, beam + 0.2, s + 0.05], [4.2, beam + 0.25, s + 0.05], [0, 1], 0.5)
  spill(f, [6.8, beam + 0.2, s + 0.05], [8.3, beam + 0.2, s + 0.05], [0, 1], 0.35)
  spill(f, [l - 0.05, beam + 0.2, -6.6], [l - 0.05, beam + 0.2, -2.4], [-1, 0], 0.45)
  for (let i = 0; i < 9; i++) {
    const x = 0.9 + i * 1.12
    spill(f, [x - 0.3, 8.95, s - 0.1], [x + 0.3, 8.95, s - 0.1], [0, 1], 0.12, 0.8)
  }
}

function tallPart(f: Form) {
  // Upper storey behind square trellis.
  const window = [13.7, 8.15, 15.6, 9.95]
  f.use('plaster', 0xa79a86)
  f.slab(rect(tall, roof - 0.06, L, top - 0.2), -0.3, 0.3, [
    rect(window[0], window[1] + 0.3, window[2], window[3]),
  ])
  glazed(f, [window[0], window[1] + 0.3, window[2], window[3]], 2, 2, -0.1)
  const side = (turn: number, x: number, z: number, w: number) =>
    f.at(x, 0, z, turn, () => {
      f.use('plaster', 0xa79a86)
      f.slab(rect(-w / 2, roof - 0.06, w / 2, top - 0.2), -0.3, 0.3)
    })
  side(90, tall, -D / 2, D)
  side(-90, L, -D / 2, D)
  side(180, (tall + L) / 2, -D, L - tall)
  f.use('plaster', white)
  f.box((tall + L) / 2, top - 0.2, -D / 2, L - tall + 0.2, 0.22, D + 0.2, 0.012)
  f.use('wood', white)
  const cell = 0.44
  const lattice = (w: number, y0: number, y1: number, hole?: number[]) => {
    const open = (x: number, y: number) =>
      hole && x > hole[0] && x < hole[2] && y > hole[1] && y < hole[3]
    for (let i = 0; i <= Math.round(w / cell); i++) {
      const x = (i * w) / Math.round(w / cell)
      for (let j = 0; j < Math.round((y1 - y0) / cell); j++) {
        const y = y0 + j * cell
        if (!open(x, y + cell / 2)) f.box(x, y, 0.1, 0.035, cell, 0.022)
      }
    }
    for (let j = 0; j <= Math.round((y1 - y0) / cell); j++)
      for (let i = 0; i < Math.round(w / cell); i++) {
        const x = ((i + 0.5) * w) / Math.round(w / cell)
        if (!open(x, y0 + j * cell))
          f.box(x, y0 + j * cell - 0.017, 0.12, w / Math.round(w / cell), 0.035, 0.022)
      }
  }
  f.at(tall, 0, 0, 0, () =>
    lattice(L - tall, 7.62, 10.72, [window[0] - tall, window[1], window[2] - tall, window[3]]),
  )
  f.at(tall, 0, -D, 90, () => lattice(D, 8.9, 10.72))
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
  f.at(L / 2, 0, -D, 180, () =>
    f.slab(
      rect(-L / 2, soffit, L / 2, roof),
      -0.3,
      0.3,
      [-7, -3.6, 0, 3.6, 7].map((x) => rect(x - 0.65, 5, x + 0.65, 6.6)),
    ),
  )
  f.at(L, 0, -D / 2, -90, () => {
    for (const x of [-1.9, 1.9]) glazed(f, [x - 0.7, 5, x + 0.7, 6.6], 2, 2, -0.12)
  })
  f.at(L / 2, 0, -D, 180, () => {
    for (const x of [-7, -3.6, 0, 3.6, 7]) glazed(f, [x - 0.65, 5, x + 0.65, 6.6], 2, 2, -0.12)
  })
  f.use('wood', 0x5c4c3c)
  f.box(L / 2, floor - 0.02, -D / 2, L - 0.6, 0.04, D - 0.6)
  f.use('plaster', 0xd9d2c2)
  f.box(L / 2, roof - 0.3, -D / 2, L - 0.6, 0.05, D - 0.6)
}

// Triangular lawn before the terrace, by floor rays through plate II-51. Low
// hoops edge it and bands of small plants cross it.
export const bed: P[] = [
  [-3.6, 8.1],
  [2.4, 3.7],
  [13.9, 13.7],
  [-5.9, 16.8],
]
function garden(f: Form) {
  const c: P = [1.7, 10.6],
    slices = 11
  const inset = (k: number, t: number): P => [
    c[0] + (bed[k][0] - c[0]) * t,
    c[1] + (bed[k][1] - c[1]) * t,
  ]
  f.use('lawn', 0xffffff)
  for (let i = 0; i < slices; i++) {
    const y = 0.05 + (i / (slices - 1)) * 0.05
    f.level(i / (slices - 1))
    for (let k = 0; k < 4; k++) {
      const [a, b] = [bed[k], bed[(k + 1) % 4]]
      f.tri([c[0], y + 0.1, c[1]], [b[0], y, b[1]], [a[0], y, a[1]], undefined, [...c, ...b, ...a])
    }
  }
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
    [1.2, 7.6],
    [6.2, 11.4],
    [-1.6, 13.4],
  ])
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        r = 0.26 * Math.sqrt(i)
      plant(x + r * Math.cos(a), z + r * Math.sin(a) * 0.7, 0.16 + 0.1 * f.random())
    }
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
  return f
}
