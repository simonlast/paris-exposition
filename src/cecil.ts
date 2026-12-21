import { ShapeUtils, Vector2, type BufferGeometry, type Material } from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { Mold } from './geometry/mold.ts'
import { shoe } from './eastGoods.ts'
import { turned } from './turned.ts'

// Rapport général XI pl. XXI. Loupot's silhouettes in the dark
// imitation-leather field are distinct from the stock inside the vitrine.
function silhouette(name: string, a: number[]) {
  const g = new Mold(),
    p: Vector2[] = []
  for (let j = 0; j < a.length; j += 2) p.push(new Vector2(a[j] / 100, a[j + 1] / 100))
  if (ShapeUtils.isClockWise(p)) p.reverse()
  const n = p.length
  for (const z of [-0.004, 0.007]) for (const v of p) g.p.push(v.x, v.y, z)
  for (const [i, j, k] of ShapeUtils.triangulateShape(p, []))
    g.indices.push(i, k, j, n + i, n + j, n + k)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    g.indices.push(i, j, j + n, i, j + n, i + n)
  }
  const geo = g.geometry()
  geo.name = name
  return geo
}
// Left pump, middle sling-back, low court shoe and the single
// silhouette below the case, from plate XXI in centimetres.
const boot = silhouette(
  'Cécil · boot',
  [
    -13, 37, -10, 35, -8, 33, -1, 34, 5, 34, 6, 10, 5, -5, 4, -22, 6, -25, 12, -30, 19, -31, 24, -34, 27,
    -36, 7, -34, -1, -32, -2, -34, -10, -34, -10, -15, -11, 7, -11, 19, -10, 29, -11, 33, -14, 35,
  ],
)
const heel = silhouette(
  'Cécil · pump',
  [
    -14, 1, -13, 11, -11, 14, -7, 16, -4, 13, 0, 8, 1, 3, 2, -2, 4, -5, 7, -6, 11, -9, 15, -15, 9, -12,
    -3, -5, -5, -2, -6, 4, -7, 7, -11, 8, -12, 1,
  ],
)
const strap = silhouette(
  'Cécil · sling-back',
  [
    -14, -17, -12, -11, -9, -7, -6, -3, -6, 5, -3, 6, -7, 9, -2, 12, 0, 8, 8, 14, 14, 16, 13, 6, 11, 6,
    11, 14, 8, 13, 3, 9, 1, 7, 0, 0, -1, -4, -6, -10,
  ],
)
const pump = silhouette(
  'Cécil · court shoe',
  [
    -8, -19, -8, -11, -6, -4, -6, 3, -4, 6, -1, -2, 2, 4, 7, 14, 8, 18, 10, 13, 10, 3, 9, 2, 8, 9, 7, 9,
    3, 3, -2, -11, -5, -16,
  ],
)
const curved = silhouette(
  'Cécil · low pump',
  [
    -17, -10, -14, -7, -9, -4, -3, -3, -1, -2, 2, 4, 6, 7, 12, 12, 14, 7, 13, 3, 12, -3, 10, -4, 11, 4,
    8, 4, 6, 1, 4, -5, -2, -7,
  ],
)
const arch = (() => {
  const g = new Mold()
  g.line(
    [
      [-0.045, 0.033, 0],
      [-0.025, 0.093, 0],
      [0.018, 0.163, 0],
      [0.05, 0.185, 0],
      [0.077, 0.176, 0],
    ],
    0.0036,
    5,
  )
  return g.geometry()
})()
function feather() {
  const g = new Mold()
  function curve(width: number, ...p: number[][]) {
    g.line(
      p.map(([x, y]) => [x, y, -0.135 * x]),
      width,
      6,
    )
  }
  curve(
    0.012,
    [0, 0],
    [0, 0.58],
    [0.112, 0.636],
    [0.241, 0.705],
    [0.345, 0.792],
    [0.431, 0.887],
    [0.51, 1.01],
  )
  curve(
    0.006,
    [0, 0.019],
    [0.063, 0.033],
    [0.125, 0.102],
    [0.184, 0.197],
    [0.277, 0.292],
    [0.362, 0.411],
    [0.442, 0.606],
    [0.51, 1.01],
  )
  for (const [x, y, u, v] of [
    [0.062, 0.611, 0.044, 0.035],
    [0.119, 0.641, 0.097, 0.09],
    [0.181, 0.675, 0.159, 0.166],
    [0.24, 0.705, 0.23, 0.242],
    [0.293, 0.753, 0.303, 0.333],
    [0.344, 0.792, 0.371, 0.438],
    [0.391, 0.842, 0.424, 0.57],
    [0.433, 0.887, 0.468, 0.748],
  ]) {
    curve(0.007, [x, y], [(x + u) * 0.5 - 0.01, (y + v) * 0.5], [u, v])
  }
  const geo = g.geometry()
  geo.name = 'Cécil · wing'
  return geo
}
const comb = feather()
function inscription() {
  const g = new Mold()
  // Coordinates local to the engraved glass, before its transverse scaling.
  function pen(w: number, a: number[], x = 0, y = 0, s = 1) {
    const p: [number, number, number][] = []
    for (let i = 0; i < a.length; i += 2) p.push([(x + s * a[i]) / 100, (y + s * a[i + 1]) / 100, 0])
    if (w >= 4 && p.length >= 5) {
      const q: [number, number, number][] = [p[0]]
      for (let i = 1; i < p.length; i++)
        for (const f of [0.25, 0.75]) {
          q.push([p[i - 1][0] * (1 - f) + p[i][0] * f, p[i - 1][1] * (1 - f) + p[i][1] * f, 0])
        }
      q.push(p[p.length - 1])
      g.line(q, w / 200, 8)
    } else g.line(p, w / 200, 6)
  }
  pen(6.6, [47, 43, 43, 48, 36, 49, 30, 47, 24, 42, 20, 34, 19, 24, 21, 14, 25, 8, 33, 5, 42, 6, 53, 12])
  pen(4, [35, 23, 40, 25, 45, 29, 46, 34, 42, 37, 37, 36, 34, 30, 34, 23, 37, 18, 42, 16, 48, 18])
  pen(4.3, [62, 34, 60, 37, 56, 36, 53, 31, 52, 24, 54, 19, 58, 17, 63, 20])
  pen(4.6, [69, 37, 69, 17])
  pen(4, [69, 42, 69, 45])
  pen(4.5, [80, 44, 79, 23, 80, 18, 84, 20])
  for (const x of [89, 94]) pen(1.9, [x, 48, x, 45, x - 2, 43])
  pen(1.8, [18, 65, 16, 64, 16, 55, 18, 54])
  pen(1.4, [20, 57, 25, 59, 24, 61, 22, 61, 20, 58, 21, 55, 24, 54, 26, 55])
  const S = [4, 6, 2, 7, 0, 6, 1, 4, 4, 2, 3, 0, 0, 0]
  for (const x of [28, 59, 65, 91]) pen(1.5, S, x, 54)
  pen(2.4, [43, 64, 41, 66, 38, 65, 35, 61, 35, 56, 37, 52, 43, 49, 53, 48, 61, 50, 69, 53])
  pen(1.5, [41, 65, 41, 54, 41, 59, 44, 61, 45, 60, 45, 54])
  pen(1.4, [51, 54, 51, 61, 48, 61, 47, 57, 48, 54, 51, 56])
  for (const x of [53, 71]) pen(1.5, [0, 7, 0, 1, 1, 0, 4, 1, 4, 7, 4, 0], x, 54)
  pen(1.6, [78, 54, 78, 61, 78, 59, 82, 61])
  pen(1.4, [84, 57, 89, 59, 88, 61, 86, 61, 84, 58, 85, 55, 88, 54, 90, 55])
  const geo = g.geometry().scale(1, 1, 0.205)
  geo.name = 'les Chaussures Cecil'
  return geo
}
// The pale stand behind the high heel has several dark lozenges on
// its shaft in Plate XXI. The rear suspension is a reconstruction.
const spray = (() => {
  const g = new Mold()
  g.line(
    [
      [0, 0.092, 0],
      [0, 0.31, 0],
      [0.012, 0.402, 0],
      [0, 0.463, 0],
    ],
    0.008,
    6,
  )
  for (const k of [-1, 1]) {
    g.line(
      [
        [0, 0.111, 0],
        [k * 0.051, 0.179, 0],
        [k * 0.041, 0.254, 0],
        [k * 0.028, 0.322, 0],
        [k * 0.038, 0.407, 0],
        [k * 0.102, 0.456, 0],
      ],
      0.007,
      6,
    )
    g.line(
      [
        [0, 0.378, 0],
        [k * 0.063, 0.395, 0],
        [k * 0.119, 0.435, 0],
        [k * 0.122, 0.482, 0],
        [k * 0.081, 0.456, 0],
        [0, 0.419, 0],
      ],
      0.006,
      6,
    )
  }
  return g.geometry()
})()
const trim = (() => {
  const g = new Mold()
  const path: [number, number][] = [
    [-0.178, 0.002],
    [-0.148, 0.002],
    [-0.127, 0.053],
    [-0.108, 0.044],
    [-0.051, 0.007],
    [-0.031, 0.003],
    [0.056, 0.003],
    [0.088, 0.012],
  ]
  for (const k of [-1, 1])
    g.line(
      path.map(([x, y]) => [x, y, 0.036 * k]),
      0.0032,
      5,
    )
  g.line(
    [
      [-0.151, 0.092, -0.034],
      [-0.126, 0.114, -0.044],
      [-0.09, 0.139, -0.032],
      [-0.077, 0.145, 0],
      [-0.09, 0.139, 0.032],
      [-0.126, 0.114, 0.044],
      [-0.151, 0.092, 0.034],
    ],
    0.0055,
    6,
  )
  return g.geometry()
})()
const name = inscription()
const lip = silhouette(
  'Cécil · folding frame',
  [-44, -24, 44, -24, 44, -19.18, 0, -4.71, -44, -9.41],
).rotateX(Math.PI / 2)
const bulb = turned('Cécil · light', [
  [0, 0],
  [0.034, 0.014],
  [0.042, 0.065],
  [0.027, 0.115],
  [0.013, 0.137],
  [0, 0.137],
])
export function cecil(
  put: Put,
  m: Finishes,
  cube: BufferGeometry,
  plane: BufferGeometry,
  glass: Material,
) {
  const hide = 0x2d2625,
    silver = 0xdbd7c9,
    parchment = 0xe9dcc5
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c = hide,
    metal = false,
    a = 0,
  ) {
    put(cube, metal ? m.bronze : m.stone, c, x, y, z, w, h, d, 0, 0, a)
  }
  const pivot = 0.14
  // The two base lines turn below the small showcase. Exact angle of
  // the folded face behind each shoe model cannot follow from one photo.
  for (const k of [-1, 1]) {
    const span = 1.786 - k * pivot,
      drop = k < 0 ? 0.205 : 0.54,
      a = k * Math.atan2(drop, span),
      length = Math.hypot(span, drop)
    function point(u: number, d: number) {
      return [
        pivot + k * u * Math.cos(a) + d * Math.sin(a),
        -0.058 - k * u * Math.sin(a) + d * Math.cos(a),
      ]
    }
    function section(
      lo: number,
      hi: number,
      b: number,
      t: number,
      d: number,
      depth: number,
      c = hide,
      metal = false,
    ) {
      const [x, z] = point((lo + hi) / 2, d - depth / 2)
      box(x, (b + t) / 2, z, hi - lo, t - b, depth, c, metal, a)
    }
    section(0, length, 0.214, 0.49, 0, 0.14, 0xb5aa98)
    section(0, length, 0.49, 1.19, 0, 0.1)
    section(0.44, length, 1.19, 2.239, 0, 0.1)
    section(0, length, 2.239, 2.493, 0, 0.1)
    section(0, 0.45, 2.493, 3.444, 0, 0.1)
    section(length - 0.065, length, 2.493, 3.444, 0, 0.15)
    section(0, length, 3.444, 3.708, 0, 0.17)
    section(0.45, length - 0.065, 2.493, 3.444, -0.0275, 0.04, 0xa39b88)
    const w = length - 0.515
    const [u, v] = point(0.45 + w * 0.5, -0.027)
    put(
      name,
      m.stone,
      parchment,
      u - 0.5 * w * Math.cos(a),
      2.505,
      v + 0.5 * w * Math.sin(a),
      w,
      1.357,
      1,
      0,
      0,
      a,
    )
    put(
      plane,
      m.secondaryGlass,
      0xffffff,
      u + 0.02 * Math.sin(a),
      2.969,
      v + 0.02 * Math.cos(a),
      w,
      0.946,
      1,
      0,
      0,
      a,
    )
    for (const y of [2.493, 3.443])
      section(0.45, length - 0.064, y - 0.018, y + 0.018, 0.01, 0.08, 0x978b78, true)
    for (const [geo, f, y] of [
      [boot, 0.797, 1.051],
      [k < 0 ? heel : strap, 0.798, 2.083],
      [pump, 0.389, 1.171],
      [strap, 0.516, 1.742],
    ] as const) {
      if (k > 0 && geo === strap && f < 0.6) continue
      const [x, z] = point(length * f, 0.002)
      const angle = a + (k === 1 && geo !== strap ? Math.PI : 0)
      const size = k === 1 && geo === strap ? 0.78 : 1
      put(geo, m.bronze, silver, x, y, z, size, size, 1, 0, 0, angle)
      if (geo === pump) put(arch, m.bronze, silver, x, y, z, 1, 1, 1, 0, 0, angle)
    }
    box(1.778 * k, 1.956, -0.842, 0.072, 3.494, 1.535)
  }
  box(0, 3.667, -0.815, 3.57, 0.078, 1.56, 0x544638)
  box(0, 0.219, -0.811, 3.56, 0.023, 1.042, 0xae9d85)
  // A fluted wing fitting on the arris, distinct from the engraving.
  put(comb, m.bronze, 0x49392e, pivot, 2.461, -0.033, 1, 1, 1)
  box(pivot, 2.75, -0.052, 0.035, 0.584, 0.048, 0x574938, true)
  for (let j = 0; j <= 11; j++)
    put(bulb, m.bronze, 0x967f63, pivot, 2.477 + j * 0.047, -0.022, 0.37, 0.15, 0.37, Math.PI / 2)
  const front = -0.216
  for (const s of [-1, 1]) {
    box(pivot + 0.424 * s, 1.711, -0.701, 0.039, 1.048, 1.013, parchment)
    const tip = s < 0 ? -0.1 : -0.186
    box(pivot + 0.43 * s, 1.711, (tip - 0.25) * 0.5, 0.05, 1.045, 0.25 + tip, parchment)
    box(pivot, 1.714 + 0.526 * s, -0.714, 0.88, 0.034, 1.007, parchment)
    put(lip, m.stone, parchment, pivot, 1.714 + 0.526 * s, -0.001, 1, 2.83, 1)
  }
  box(pivot, 1.71, -1.19, 0.877, 1.054, 0.051, 0xb39c84)
  put(plane, glass, 0xffffff, pivot, 1.71, front, 0.863, 1.05, 1)
  // Stand-offs at each side of the physical fold, behind the low shoe.
  box(pivot - 0.086, 0.952, -0.071, 0.019, 0.026, 0.042, hide)
  box(pivot + 0.093, 1.037, -0.084, 0.018, 0.025, 0.069, hide)
  put(curved, m.bronze, silver, pivot, 0.992, -0.053, 1, 1, 1)
  box(0.31, 2.102, -0.495, 0.009, 0.258, 0.009, silver, true)
  put(bulb, m.opal, parchment, 0.31, 1.969, -0.495, 1, 1, 1)
  box(-0.108, 1.268, -0.389, 0.086, 0.131, 0.009, 0xc1b69c, false, -0.117)
  for (const [i, [x, y, z]] of [
    [-0.049, 1.2049, -0.743],
    [0.137, 1.2049, -0.456],
    [0.372, 1.475, -0.751],
    [0.057, 1.619, -0.592],
  ].entries()) {
    if (i > 1) {
      box(x - 0.066, y - 0.014, z, 0.337, 0.028, 0.236, 0xcbb698)
      box(x - 0.066, y - 0.03, (z - 1.18) / 2, 0.018, 0.022, 1.18 + z, 0x96765d, true)
    }
    const turn = i === 2 ? -0.71 : i === 1 ? 0.752 : -0.362
    const tint = [0x7b5943, 0x352428, 0xdfccb4, 0x594033][i]
    put(shoe, m.ceramic, tint, x, y, z, 1, 1, 1, 0, 0, turn)
    // A pale sole and raised throat are visible on the upper model.
    put(trim, m.bronze, i % 2 ? silver : 0x9b7858, x, y, z, 1, 1, 1, 0, 0, turn)
    if (i === 3) {
      put(spray, m.bronze, 0xc1aa7b, x - 0.131, y + 0.003, z - 0.074, 1, 1, 1, 0, 0, turn)
      for (let j = 0; j < 6; j++) {
        const k = j % 2 === 0 ? 1 : -1
        put(
          bulb,
          m.stone,
          0x604130,
          x - 0.131 + k * 0.039,
          y + 0.145 + j * 0.052,
          z - 0.062,
          0.43,
          0.39,
          0.43,
          0.033,
          -k * 0.42,
        )
      }
    }
  }
}
