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
  bar(stone, 0x403a36, 0, 1.86, -1.58, width + 0.097, 3.72, 0.04)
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
    bar(stone, 0xdad1c4, -0.614, 1.907, -0.866, 2.417, 3.288, 0.039, 0.484)
    bar(stone, 0xb8af9a, -0.297, 0.315, -0.733, 2.78, 0.057, 1.39)
    const cloth = new T.MeshStandardMaterial({ roughness: 0.86, vertexColors: true, side: T.DoubleSide })
    const cx = -0.357
    put(mantle(), cloth, 0xffffff, offset + cx, 0, -0.534, 1, 1, 1)
    metal(cx, 0.361, -0.534, 0.289, 0.036, 0.218, trim)
    metal(cx, 1.101, -0.534, 0.027, 1.475, 0.031, trim)
    metal(cx + 0.025, 1.838, -0.534, 0.168, 0.026, 0.134, trim)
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

// Only the garment is modelled. The light fold, dark right return and
// irregular hem can be distinguished. Hidden stand and fastening estimated.
function mantle() {
  const rows = [
    [0.04, 1.865, 0.097, 0.091],
    [0.038, 1.851, 0.133, 0.116],
    [0.03, 1.824, 0.136, 0.118],
    [0.02, 1.791, 0.109, 0.086],
    [0.001, 1.74, 0.205, 0.127],
    [-0.008, 1.681, 0.244, 0.123],
    [-0.016, 1.563, 0.244, 0.131],
    [-0.025, 1.428, 0.238, 0.156],
    [-0.041, 1.227, 0.274, 0.179],
    [-0.061, 0.977, 0.299, 0.16],
    [-0.072, 0.828, 0.304, 0.142],
  ]
  const pos: number[] = [],
    rgb: number[] = [],
    idx: number[] = []
  const n = 52
  rows.forEach(([offset, y, rx, rz], j) => {
    const t = j / (rows.length - 1)
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n,
        u = Math.cos(a),
        v = Math.sin(a)
      const edge = Math.exp(-120 * (u + 0.31 - t * 0.12) ** 2) * Math.max(v, 0)
      const pleat = Math.cos(10 * a + u * 0.68 + 2.7 * t) + 0.22 * Math.cos(20 * a - t * 0.9)
      const seam = Math.exp(-((y - 1.72 - 0.128 * u) ** 2) * 580) * Math.max(0, v)
      const lift = 0.022 * pleat * (0.6 + t) + 0.043 * edge + 0.027 * seam
      pos.push(
        offset + (rx + lift) * u,
        y + (-0.07 * u + 0.019 * pleat - 0.079 * v) * t ** 8,
        (rz + lift) * v,
      )
      const shade = 0.79 + 0.145 * pleat + 0.06 * edge + 0.12 * seam
      const c = new T.Color(
        u < -0.64 ? 0x86755e : u < -0.46 ? 0x453932 : edge > 0.14 ? 0xe0d1b8 : 0xd0c4ac,
      ).multiplyScalar(shade)
      rgb.push(c.r, c.g, c.b)
      if (j) {
        const b = (j - 1) * n + i,
          d = (j - 1) * n + ((i + 1) % n)
        idx.push(b, d, b + n, b + n, d, d + n)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.name = 'A47154 mantle'
  return g
}
