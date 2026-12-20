import * as T from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import type { workshop } from './boutiques'

// The Lina neighbours have a narrow shared pier in A47154. The
// distant GIMEL view cannot constrain the opposite row as tightly.
// Keep its bay station and standard aperture pending a camera refit.
export function pairedShop(
  put: Put,
  m: Finishes,
  glass: T.Material,
  cube: T.BufferGeometry,
  plane: T.BufferGeometry,
  side: number,
  index: number,
  text: ReturnType<typeof workshop>['text'],
) {
  const { bronze, stone, stucco } = m
  const south = side > 0
  const inner = index === 0 ? -1 : 1
  const width = south ? (index === 1 ? 4.15 : 3.46) : 3.61
  const offset = south ? (index === 1 ? 0.266 : -1.037) : 0
  const dark = 0x2a2422,
    trim = 0x817361,
    pale = 0xeae4d7
  function bar(
    mat: T.Material,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    put(cube, mat, c, x + offset, y, z, w, h, d, 0, 0, angle)
  }
  const metal = (x: number, y: number, z: number, w: number, h: number, d: number, c = dark) =>
    bar(bronze, c, x, y, z, w, h, d)
  for (const sign of [-1, 1]) {
    const edge = (sign * width) / 2
    const span = 2.875 - Math.abs(edge + offset)
    const x = edge + (sign * span) / 2
    bar(stucco, 0xf1e7d3, x, 1.864, -0.38, span, 3.758, 0.762)
    bar(stucco, 0xd6ccb9, x, 0.237, -0.367, span, 0.222, 0.833)
    bar(stucco, 0xd5cab8, edge + sign * 0.066, 1.98, -0.117, 0.132, 3.5, 0.263)
    metal(edge, 1.95, -0.01, 0.039, 3.448, 0.114)
    metal(edge - sign * 0.026, 1.95, 0.022, 0.012, 3.445, 0.015, trim)
    bar(stone, 0x52483f, edge + sign * 0.037, 1.928, -0.858, 0.064, 3.46, 1.647)
  }
  if (south) bar(stucco, 0xf1e7d3, inner * 2.4775 - offset, 3.763, -0.24, 0.795, 0.12, 0.462)
  bar(stone, 0xbdb2a1, 0, 0.186, -0.058, width + 0.195, 0.089, 0.595)
  bar(stone, south && !index ? 0x1a1416 : 0x403a36, 0, 1.86, -1.58, width + 0.097, 3.72, 0.04)
  bar(stone, 0x635949, 0, 3.665, -0.754, width, 0.065, 1.628)
  bar(stone, 0x514840, 0, 0.255, -0.768, width, 0.056, 1.578)
  put(plane, glass, 0xffffff, offset, 1.939, 0.01, width, 3.322, 1)
  metal(0, 0.272, -0.005, width, 0.085, 0.11)
  metal(0, 3.625, -0.009, width, 0.07, 0.12)
  metal(0, 0.312, 0.051, width, 0.012, 0.017, trim)
  if (south && index === 1) {
    // A47154 x1013–1194. Alternating light faces and shadowed returns
    // behind the suspension wires. The interior of the plaque is unresolved.
    const pitch = width / 4
    for (let j = 0; j < 4; j++) {
      const x = -width / 2 + pitch * (j + 0.5)
      for (const i of [-1, 1]) {
        bar(
          stone,
          i < 0 ? 0xe9decb : 0x8b7560,
          x + i * pitch * 0.25,
          1.95,
          -0.614,
          Math.hypot(pitch / 2, 0.325),
          3.36,
          0.024,
          i * Math.atan2(0.325, pitch / 2),
        )
      }
    }
    const x = -0.363
    for (const i of [-1, 1]) {
      metal(x + i * 0.478, 2.966, -0.201, 0.009, 1.347, 0.009)
      metal(x + i * 0.523, 1.825, -0.209, 0.047, 0.974, 0.047)
      metal(x, 1.825 + i * 0.481, -0.208, 1.079, 0.046, 0.047)
    }
    bar(stone, 0x837258, x, 1.825, -0.229, 1.027, 0.944, 0.027)
    metal(0.561, 3.43, 0.013, 2.075, 0.534, 0.102, 0x443833)
    text('SIEGEL', offset + 0.561, 3.45, 0.077, 1.882, 0.493)
  } else if (south) {
    // Vertical fragment only. Nothing beyond ECKER FILS is legible.
    const x = 1.292
    metal(x, 2.622, -0.046, 0.479, 1.964, 0.112)
    for (const i of [-1, 1]) metal(x + i * 0.234, 2.622, 0.011, 0.013, 1.964, 0.02, trim)
    put(ecker, m.opal, 0xe3d5c4, offset + x, 2.562, 0.023, 0.401, 1.647, 0.026)
    // A47154. Top rail and the pale return at left.
    bar(stone, 0xd7d0c0, -0.35, 3.54, -0.071, 2.736, 0.094, 0.127)
    bar(stone, 0x332628, -1.705, 1.937, -0.794, 0.09, 3.396, 1.543)
    bar(stone, 0xe7dfcc, -1.513, 1.937, -0.047, 0.373, 3.396, 0.064)
    bar(stone, 0xe7dfcc, -1.493, 1.937, -0.542, 0.349, 3.396, 0.97)
    bar(stone, 0xb8af9a, -0.297, 0.315, -0.733, 2.78, 0.057, 1.39)
    const cloth = new T.MeshStandardMaterial({ roughness: 0.69, vertexColors: true, side: T.DoubleSide })
    const cx = -0.534
    put(mantle(), cloth, 0xffffff, offset + cx, 0, -0.534, 1, 1, 1, 0, 0, 0.974)
    metal(cx, 0.351, -0.534, 0.154, 0.016, 0.15, trim)
  } else if (index === 1) {
    // A45530 x222–397. Right-hand panel, inset sill, narrow trim
    // and upper recess in the dark storefront across the street.
    metal(0, 3.257, -0.04, width, 0.69, 0.12, 0x503f30)
    put(gimel, m.opal, 0xf3e9cc, offset, 3.287, 0.04, 2.487, 0.523, 0.04)
    for (const i of [-1, 1]) {
      metal(i * 1.513, 3.279, 0.036, 0.074, 0.145, 0.053, 0xe6d5a7)
      metal(i * 1.513, 3.279, 0.041, 0.122, 0.068, 0.057, 0xe6d5a7)
    }
    const x = 0.919
    for (const u of [x - 0.585, x + 0.585]) metal(u, 1.603, 0.005, 0.087, 2.616, 0.093)
    for (const y of [0.958, 2.422]) metal(x, y, 0.012, 1.186, 0.09, 0.098)
    metal(x, 0.623, -0.006, 1.147, 0.642, 0.063, 0x423328)
    for (const i of [-1, 1]) metal(x + i * 0.511, 1.694, 0.047, 0.019, 1.396, 0.018, trim)
    metal(x, 0.752, 0.049, 0.19, 0.105, 0.038, trim)
    metal(-0.746, 0.413, -0.161, 2.116, 0.204, 0.32, 0x5a4939)
    bar(stone, 0x887659, -0.746, 0.533, -0.52, 2.116, 0.04, 1.017)
    bar(stone, 0x887659, x, 2.532, -0.202, 1.081, 0.043, 0.416)
    // Paired hanging folds behind the door. Preserve the opening.
    const drape = new T.PlaneGeometry(0.96, 1.394, 32, 4)
    const points = drape.attributes.position
    for (let j = 0; j < points.count; j++) {
      const u = points.getX(j) / 0.96 + 0.5,
        v = 0.5 - points.getY(j) / 1.394
      points.setY(j, -v * (0.014 + 1.362 * u))
      points.setZ(j, 0.031 * Math.cos(38 * u + v * 0.75) - 0.07 * v)
    }
    drape.computeVertexNormals()
    put(drape, m.valance, 0xad9a83, x, 2.431, -0.168, 1, 1, 1)
  } else {
    // Pale glazed return at x90–195. Match only the visible grid.
    for (let i = 0; i < 6; i++) bar(stone, pale, 0.06 + i * 0.303, 1.947, -0.041, 0.048, 3.354, 0.069)
    for (let i = 0; i < 5; i++) bar(stone, pale, 0.868, 3.453 - i * 0.353, -0.032, 1.736, 0.043, 0.07)
    for (const y of [0.597, 1.026, 2.043]) bar(stone, pale, 0.868, y, -0.022, 1.736, 0.071, 0.078)
  }
}

// Squared G, separate point above the short I and stepped middle of M.
function gimelLetters() {
  const outlines: T.Shape[] = []
  function cut(points: number[]) {
    const start = new T.Shape()
    for (let i = 0; i < points.length; i += 2) {
      if (i) start.lineTo(points[i], points[i + 1])
      else start.moveTo(points[i], points[i + 1])
    }
    start.closePath()
    outlines.push(start)
  }
  cut([
    0, 0, 0, 27, 22, 27, 22, 18, 15, 18, 15, 21, 7, 21, 7, 6, 15, 6, 15, 10, 11, 10, 11, 15, 22, 15, 22,
    0,
  ])
  cut([29, 0, 29, 26, 36, 26, 36, 0])
  const dot = new T.Shape()
  dot.absarc(32.5, 31, 3.4, 0, 2 * Math.PI, false)
  outlines.push(dot)
  cut([43, 0, 43, 27, 48, 27, 58, 18, 68, 27, 73, 27, 73, 0, 66, 0, 66, 17, 58, 10, 50, 17, 50, 0])
  cut([80, 0, 80, 27, 101, 27, 101, 21, 87, 21, 87, 17, 97, 17, 97, 11, 87, 11, 87, 6, 101, 6, 101, 0])
  cut([108, 0, 108, 27, 115, 27, 115, 6, 129, 6, 129, 0])
  const g = new T.ExtrudeGeometry(outlines, {
    depth: 2,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSegments: 1,
    bevelSize: 0.22,
    curveSegments: 6,
  })
  g.center()
  g.computeBoundingBox()
  const v = g.boundingBox!.getSize(new T.Vector3())
  g.name = 'GIMEL'
  return g.scale(1 / v.x, 1 / v.y, 1 / v.z)
}
const gimel = gimelLetters()
// A47154, x1390–1419. The five tall capitals and the much smaller
// second line occupy one vertical strip. Keep the visible fragment.
function eckerLetters() {
  const pieces: T.Shape[] = []
  function part(y: number, points: number[]) {
    const p = new T.Shape()
    for (let i = 0; i < points.length; i += 2) {
      if (i === 0) p.moveTo(points[i], -y - points[i + 1])
      else p.lineTo(points[i], -y - points[i + 1])
    }
    p.closePath()
    pieces.push(p)
  }
  for (const y of [0, 98])
    part(
      y,
      [
        0, 0, 24, 0, 24, 8, 22, 8, 20, 2, 11, 2, 11, 12, 17, 12, 18, 9, 19, 9, 19, 17, 18, 17, 17, 14,
        11, 14, 11, 25, 20, 25, 23, 19, 25, 19, 25, 27, 0, 27, 0, 25, 2, 25, 2, 2, 0, 2,
      ],
    )
  const c = new T.Shape()
  c.moveTo(23, -54)
  c.bezierCurveTo(18, -65, 0, -62, 0, -46)
  c.bezierCurveTo(0, -30, 24, -28, 24, -40)
  c.bezierCurveTo(24, -47, 14, -45, 16, -39)
  c.bezierCurveTo(18, -32, 10, -32, 10, -42)
  c.lineTo(10, -50)
  c.bezierCurveTo(10, -58, 16, -61, 22, -52)
  c.closePath()
  pieces.push(c)
  part(
    65,
    [
      0, 0, 13, 0, 13, 2, 11, 2, 11, 13, 21, 2, 19, 2, 19, 0, 26, 0, 26, 2, 24, 2, 17, 10, 25, 25, 27,
      25, 27, 27, 13, 27, 13, 25, 15, 25, 11, 16, 11, 25, 12, 25, 12, 27, 0, 27, 0, 25, 2, 25, 2, 2, 0,
      2,
    ],
  )
  const r = new T.Shape()
  r.moveTo(0, -130)
  r.lineTo(16, -130)
  r.bezierCurveTo(29, -130, 28, -144, 19, -145)
  for (const [x, y] of [
    [26, 155],
    [27, 155],
    [27, 157],
    [18, 157],
    [12, 146],
    [10, 146],
    [10, 155],
    [12, 155],
    [12, 157],
    [0, 157],
    [0, 155],
    [2, 155],
    [2, 132],
    [0, 132],
  ])
    r.lineTo(x, -y)
  r.closePath()
  const hole = new T.Path()
  hole.moveTo(10, -132)
  hole.lineTo(10, -144)
  hole.bezierCurveTo(19, -144, 19, -132, 10, -132)
  r.holes.push(hole)
  pieces.push(r)
  part(
    163,
    [
      13, 0, 25, 0, 25, 4, 24, 4, 23, 1, 19, 1, 19, 5, 22, 5, 22, 6, 19, 6, 19, 10, 20, 10, 20, 11, 13,
      11, 13, 10, 14, 10, 14, 1, 13, 1,
    ],
  )
  part(176, [15, 0, 23, 0, 23, 1, 21, 1, 21, 10, 23, 10, 23, 11, 15, 11, 15, 10, 16, 10, 16, 1, 15, 1])
  part(
    189,
    [
      13, 0, 20, 0, 20, 1, 19, 1, 19, 10, 23, 10, 24, 7, 25, 7, 25, 11, 13, 11, 13, 10, 14, 10, 14, 1,
      13, 1,
    ],
  )
  part(
    202,
    [
      24, 1, 24, 4, 21, 2, 17, 2, 17, 3, 24, 6, 25, 8, 24, 10, 21, 11, 13, 11, 13, 8, 18, 10, 21, 9, 21,
      8, 14, 5, 13, 3, 14, 1, 17, 0, 21, 0,
    ],
  )
  const g = new T.ExtrudeGeometry(pieces, { depth: 1.1, bevelEnabled: false, curveSegments: 6 })
  g.center()
  g.computeBoundingBox()
  const v = g.boundingBox!.getSize(new T.Vector3())
  g.name = 'ECKER FILS'
  return g.scale(1 / v.x, 1 / v.y, 1 / v.z)
}
const ecker = eckerLetters()

// A47154 (1318–1393,1249–1470). One thin support, a russet taper, two
// long unequal folds and a turned-up collar. The journal describes a
// mannequin, but the face, back of the garment and its cut are unresolved.
function mantle() {
  const pos: number[] = [],
    rgb: number[] = [],
    idx: number[] = []
  const cream = 0xf1ecdc,
    tan = 0x776758,
    deep = 0x483833
  // Each horizontal section gives the centre, two radii and diffuse colour.
  function loft(n: number, rows: number[][], tweak?: (a: number, p: T.Vector3, t: number) => void) {
    const first = pos.length / 3
    for (const [j, [x, y, z, rx, rz, col]] of rows.entries()) {
      const c = new T.Color(col)
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n,
          p = new T.Vector3(x + rx * Math.sin(a), y, z + rz * Math.cos(a))
        tweak?.(a, p, j / (rows.length - 1))
        pos.push(p.x, p.y, p.z)
        rgb.push(c.r, c.g, c.b)
        if (j) {
          const b = first + (j - 1) * n + i,
            d = first + (j - 1) * n + ((i + 1) % n)
          idx.push(b, b + n, d, b + n, d + n, d)
        }
      }
    }
    const end = first + n * (rows.length - 1)
    for (const ix of [first, end]) {
      const center = new T.Vector3(),
        v = pos.length / 3
      for (let k = 0; k < n; k++) center.add(new T.Vector3().fromArray(pos, (ix + k) * 3))
      center.divideScalar(n)
      center.y += ix === first ? -0.005 : 0.019
      pos.push(center.x, center.y, center.z)
      rgb.push(...rgb.slice(ix * 3, ix * 3 + 3))
      for (let k = 0; k < n; k++)
        if (ix === first) idx.push(v, ix + k, ix + ((k + 1) % n))
        else idx.push(v, ix + ((k + 1) % n), ix + k)
    }
  }
  // The pale base flares behind the glazing rail. The post meets the
  // narrow tip and carries through to the inside of the exposed core.
  loft(20, [
    [0, 0.57, 0, 0.012, 0.012, tan],
    [0, 0.432, 0, 0.012, 0.012, cream],
    [0, 0.411, 0, 0.017, 0.017, cream],
    [0, 0.393, 0, 0.032, 0.032, cream],
    [0, 0.374, 0, 0.071, 0.071, cream],
    [0, 0.368, 0, 0.102, 0.102, cream],
    [0, 0.358, 0, 0.107, 0.107, tan],
  ])
  // Plain, undecorated display form.
  loft(32, [
    [0.123, 2.067, 0, 0.009, 0.011, cream],
    [0.123, 2.062, 0, 0.031, 0.039, cream],
    [0.121, 2.048, 0, 0.06, 0.067, cream],
    [0.118, 2.017, 0, 0.079, 0.088, cream],
    [0.114, 1.967, 0, 0.086, 0.095, cream],
    [0.108, 1.927, 0.007, 0.082, 0.098, cream],
    [0.095, 1.889, 0.01, 0.068, 0.085, tan],
    [0.078, 1.853, 0, 0.057, 0.056, tan],
    [0.045, 1.729, 0, 0.057, 0.055, tan],
  ])
  loft(32, [
    [0, 1.8, 0, 0.079, 0.068, deep],
    [0, 1.64, 0, 0.163, 0.092, deep],
    [0, 1.23, 0, 0.101, 0.095, deep],
    [0, 0.63, 0, 0.057, 0.051, 0x724530],
    [0, 0.492, 0, 0.049, 0.061, 0x8b5034],
    [0, 0.48, 0, 0.042, 0.051, cream],
    [0, 0.452, 0, 0.036, 0.046, cream],
  ])
  // Long falling cloth with a slight flare and a folded hem.
  loft(
    76,
    [
      [0.037, 1.805, 0, 0.078, 0.053, tan],
      [0.029, 1.781, 0, 0.134, 0.097, cream],
      [0.021, 1.75, 0, 0.188, 0.131, cream],
      [0.014, 1.715, 0, 0.21, 0.131, cream],
      [0.012, 1.65, 0, 0.201, 0.135, cream],
      [0.004, 1.59, 0.01, 0.188, 0.135, cream],
      [0.003, 1.526, 0.012, 0.179, 0.142, cream],
      [0, 1.41, 0.008, 0.176, 0.133, cream],
      [0, 1.27, 0.009, 0.179, 0.129, cream],
      [0.001, 1.1, 0.013, 0.197, 0.13, cream],
      [0.003, 0.983, 0.014, 0.204, 0.139, cream],
      [0.004, 0.903, 0.014, 0.208, 0.144, cream],
      [0.006, 0.798, 0.012, 0.213, 0.145, cream],
      [0.007, 0.726, 0.01, 0.219, 0.15, cream],
      [0.007, 0.718, 0.01, 0.22, 0.15, tan],
      [0.007, 0.714, 0.01, 0.216, 0.144, tan],
    ],
    (a, p, t) => {
      const u = Math.sin(a),
        v = Math.cos(a)
      const fl =
        0.019 * Math.cos(8 * a + u * 1.3 + 2.4 * t) +
        0.012 * Math.cos(13 * a - 3.1 * t) +
        0.005 * Math.cos(19 * a + 6 * t)
      p.x += fl * u
      p.z += fl * v
      p.y += (0.036 * v - 0.018 * Math.cos(a * 3) + 0.42 * fl - 0.068 * u) * Math.pow(t, 5)
    },
  )
  // A short overfold covers the joins at both shoulders.
  loft(
    64,
    [
      [0.036, 1.82, 0.0, 0.105, 0.092, tan],
      [0.025, 1.797, 0.0, 0.153, 0.138, cream],
      [0.016, 1.752, 0.014, 0.225, 0.153, cream],
      [0.009, 1.718, 0.022, 0.247, 0.156, cream],
      [0.009, 1.709, 0.017, 0.224, 0.142, tan],
      [0.015, 1.69, 0, 0.173, 0.085, tan],
    ],
    (a, p) => {
      p.y += 0.035 * Math.sin(a) - 0.048 * Math.sin(a) ** 2 + 0.014 * Math.cos(8 * a)
      p.z += 0.012 * Math.sin(10 * a)
    },
  )
  // The raised edge stands proud at the right and wraps below the form.
  loft(
    56,
    [
      [0.085, 1.873, 0, 0.091, 0.095, deep],
      [0.093, 1.916, -0.01, 0.101, 0.105, tan],
      [0.096, 1.931, -0.011, 0.12, 0.119, cream],
      [0.095, 1.924, -0.011, 0.133, 0.129, cream],
      [0.087, 1.904, 0, 0.142, 0.136, cream],
      [0.074, 1.857, 0, 0.15, 0.151, cream],
      [0.056, 1.807, 0.015, 0.154, 0.154, tan],
      [0.047, 1.764, 0.015, 0.142, 0.143, tan],
      [0.045, 1.707, 0.01, 0.122, 0.111, tan],
    ],
    (a, p, t) => {
      p.y += (0.057 * Math.sin(a) - 0.051 * Math.cos(a)) * (1 - 0.55 * t) + 0.008 * Math.sin(5 * a + t)
    },
  )
  // Unequal pendant sides. Lift the outermost fold above each elbow.
  for (const s of [-1, 1]) {
    loft(
      36,
      [
        [0.01 + 0.138 * s, 1.748, -0.012, 0.027, 0.045, tan],
        [0.01 + 0.157 * s, 1.722, -0.011, 0.076, 0.08, cream],
        [0.01 + 0.193 * s, 1.677, -0.008, 0.081, 0.095, tan],
        [0.01 + 0.21 * s, 1.62, 0, 0.086, 0.098, tan],
        [0.01 + 0.232 * s, 1.568, 0.009, 0.093, 0.099, cream],
        [0.01 + 0.24 * s, 1.539, 0.011, 0.095, 0.105, tan],
        [0.01 + 0.245 * s, 1.513, 0.022, 0.095, 0.117, cream],
        [0.01 + 0.239 * s, 1.481, 0.026, 0.091, 0.113, tan],
        [0.01 + 0.23 * s, 1.457, 0.017, 0.083, 0.103, tan],
        [0.01 + 0.229 * s, 1.409, 0, 0.068, 0.081, tan],
        [0.01 + 0.228 * s, 1.361, -0.009, 0.066, 0.082, tan],
        [0.01 + 0.225 * s, 1.26, -0.021, 0.064, 0.082, tan],
        [0.01 + 0.227 * s, 1.057, -0.018, 0.068, 0.094, cream],
        [0.01 + 0.236 * s, 0.86, -0.001, 0.069, 0.076, cream],
        [0.01 + 0.239 * s, 0.833, 0, 0.073, 0.083, deep],
        [0.01 + 0.239 * s, 0.796, 0, 0.065, 0.078, deep],
      ],
      (a, p, t) => {
        p.x +=
          0.012 * Math.sin(7 * a + 3 * t) + 0.015 * s * t * t + (s < 0 ? 0.05 * Math.min(1, 3 * t) : 0)
        p.z += 0.016 * Math.sin(5 * a + 7 * t)
        p.y +=
          0.054 * Math.sin(s * a + 0.53) * Math.exp(-27 * (t - 0.37) ** 2) -
          0.011 * Math.sin(3 * a) * t -
          (0.088 * s + 0.066) * t
      },
    )
  }
  // The front lengths fall diagonally, one reaching lower than the other.
  for (const side of [-1, 1]) {
    loft(
      24,
      [
        [0.045 + side * 0.045, 1.771, 0.087, 0.024, 0.047, tan],
        [0.041 + side * 0.049, 1.72, 0.121, 0.036, 0.047, cream],
        [0.028 + side * 0.059, 1.671, 0.138, 0.036, 0.038, cream],
        [0.016 + side * 0.063, 1.51, 0.158, 0.04, 0.042, cream],
        [0.002 + side * 0.059, 1.446, 0.154, 0.043, 0.038, cream],
        [-0.001 + side * 0.043, 1.315, 0.14, 0.049, 0.034, cream],
        [-0.011 + side * 0.053, 1.23, 0.147, 0.054, 0.039, cream],
        [-0.024 + side * 0.072, 1.112, 0.155, 0.06, 0.05, cream],
        [-0.027 + side * 0.091, 1.04, 0.165, 0.064, 0.042, cream],
        [-0.029 + side * 0.091, 0.988, 0.17, 0.069, 0.043, tan],
        [-0.031 + side * 0.092, 0.967, 0.168, 0.068, 0.048, deep],
      ],
      (a, p, t) => {
        p.y += Math.pow(t, 3) * (0.075 * Math.sin(a) + side * 0.124)
        p.x += 0.009 * Math.sin(4 * a + t * 8)
        p.z += 0.009 * Math.cos(5 * a + t * 7) + 0.005 * side
      },
    )
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute(
    'color',
    new T.Uint8BufferAttribute(
      rgb.map((x) => Math.round(x * 255)),
      3,
      true,
    ),
  )
  g.setIndex(idx)
  g.computeVertexNormals()
  g.name = 'A47154 mantle'
  return g
}
