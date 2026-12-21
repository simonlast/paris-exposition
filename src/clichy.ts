import { court } from './clichyCourt.ts'
import {
  BufferGeometry,
  Float32BufferAttribute,
  ExtrudeGeometry,
  Shape,
  Vector2,
  BoxGeometry,
} from 'three'
import { backedPane, beam, both, box, drum, group, relief } from './kit.ts'
import { bows, depth, gallery, level, turn, width } from './clichySites.ts'
import { inscription } from './clichySigns.ts'
import { turned } from './turned.ts'

const plaster = 0xe6dec8,
  edge = 0xf0e9d6,
  base = 0xbeb6a6,
  lead = 0x55504b,
  ink = 0x26272a,
  bronze = 0x947043,
  sill = 0.816,
  head = 3.27
// The three oblique views share the same chamfer. Preserve it on the
// sill and all the stepped cornices, including the hidden east end.
const cx = width / 2,
  cz = turn - depth / 2
const perimeter = [
  [0, -3.02],
  [0, 0],
  [turn, turn],
  [width - turn, turn],
  [width, 0],
  [width, 2 * turn - depth],
  [width - turn, turn - depth],
  [turn, turn - depth],
  [0, 2 * turn - depth],
]
function course(y: number, h: number, out: number, c: number) {
  relief(
    'clichy-shell',
    () => {
      const s = new Shape(perimeter.map(([x, z]) => new Vector2(x - cx, cz - z)))
      return new ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2)
    },
    cx,
    y,
    cz,
    1 + out / cx,
    h,
    1 + out / (depth / 2),
    c,
  )
}
function lettering(
  face: Parameters<typeof inscription>[0],
  x: number,
  y: number,
  z: number,
  bearing = 0,
) {
  relief('clichy-' + face, () => inscription(face), x, y, z, 1, 1, 1, ink, bearing)
}
// A45499S has an open lozenge above a much darker hanging. The
// figured surface reads clearly, its pattern and use are uncertain.
function pleats() {
  const xyz: number[] = [],
    idx: number[] = []
  for (let i = 0; i <= 32; i++) {
    const t = i / 32,
      k = xyz.length / 3
    for (const [h, r, b] of [
      [0, 0.565, 1],
      [0.079, 0.535, 1],
      [0.74, 0.368, 0.76],
      [1.137, 0.292, 0.65],
      [1.246, 0.331, 0.48],
      [1.438, 0.218, 0.18],
    ]) {
      const fall = 0.1 * Math.cos(t * 8.3) + 0.041 * Math.sin(18 * t)
      xyz.push(
        (2 * t - 1) * r,
        h + 0.087 + b * fall,
        0.065 * Math.cos(Math.PI * t) + b * (i % 2 ? 0.028 : -0.035),
      )
    }
    if (i) for (let j = k; j < k + 5; j++) idx.push(j - 6, j, j + 1, j - 6, j + 1, j - 5)
  }
  const g = new BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  g.computeVertexNormals()
  return g
}
function hanging(tall: boolean) {
  if (!tall) {
    for (const s of both) {
      const x = 0.56 * s
      box(x, sill, -0.13, 0.824, 0.184, 0.22, 0x5a493c)
      box(x, sill + 0.184, -0.235, 0.519, 1.68, 0.04, s < 0 ? 0x705244 : 0x605244)
      for (const a of both) box(x + 0.236 * a, sill + 0.184, -0.206, 0.022, 1.68, 0.021, 0xb19466)
      box(x, sill + 1.86, -0.229, 0.77, 0.026, 0.038, bronze)
    }
    return
  }
  box(0, sill, -0.144, 1.348, 0.097, 0.278, 0x74665a)
  box(-0.05, sill + 0.096, -0.252, 1.195, 1.006, 0.026, 0x574039)
  box(0, sill + 0.096, -0.194, 0.084, head - sill - 0.096, 0.055, bronze)
  box(0.09, 2.398, -0.189, 0.4, 0.046, 0.153, lead)
  relief('clichy-fabric', pleats, 0.092, 0.967, -0.128, 1, 1, 1, 0x7f7265)
  for (const s of both) {
    beam(0, head, -0.157, s * 0.202, 2.933, -0.157, 0.021, 0.021, 0xb49d76)
    beam(0, 2.611, -0.157, s * 0.202, 2.933, -0.157, 0.021, 0.021, 0xb49d76)
    beam(0.09, 2.49, -0.145, s * 0.35 + 0.09, 2.323, -0.149, 0.054, 0.054, 0xcbbc9f)
    if (s === 1)
      for (const i of [0, 1, 2, 3]) {
        const y = 1.168 + i * 0.127
        beam(
          -0.358 + i * 0.034,
          y,
          -0.119,
          -0.143 + i * 0.034,
          y + 0.092,
          -0.119,
          0.146,
          0.023,
          0x968365,
        )
        beam(-0.143 + i * 0.034, y + 0.092, -0.119, 0.089 + i * 0.034, y, -0.119, 0.146, 0.023, 0x968365)
      }
  }
  box(0, 2.916, -0.156, 0.382, 0.016, 0.016, bronze)
}
function showcase(w: number, i: number) {
  // The back of the window is a glossy opaque sheet. The bronze
  // frame sits in front of the display instead of covering the glass.
  backedPane(
    0,
    sill,
    -0.348,
    w - 0.16,
    head - sill,
    0.04,
    i === 2 ? 0x646272 : i % 2 ? 0x393945 : 0x494344,
  )
  for (const s of both) {
    const x = (w / 2 - 0.119) * s
    box(x, sill, -0.215, 0.24, head - sill, 0.43, plaster)
    box(x - 0.133 * s, sill, -0.045, 0.032, head - sill, 0.066, lead)
    box(x - 0.151 * s, sill, -0.05, 0.007, head - sill, 0.035, bronze)
  }
  for (const y of [sill, head - 0.041]) box(0, y, -0.049, w - 0.457, 0.041, 0.073, lead)
  box(0, head - 0.037, -0.135, w - 0.47, 0.037, 0.092, bronze)
  for (const s of both) box(s * (w * 0.39), sill, -0.299, 0.037, head - sill, 0.05, ink)
  if (i === 1) {
    hanging(true)
    box(-w * 0.5 + 0.161, head - 1.09, 0.006, 0.014, 1.09, 0.014, lead)
  } else {
    box(0, sill, -0.031, 0.024, head - sill, 0.032, lead)
    if (i === 0 || i === 6) hanging(false)
    else if (i === 3 || i === 5 || i === 4) {
      for (const a of both) {
        const x = a * 0.391
        box(x, sill, -0.038, 0.046, head - sill, 0.067, lead)
        for (const h of [sill + 0.129, head - 0.42]) box(x * 0.5, h, -0.038, 0.368, 0.026, 0.067, bronze)
        box(a * 0.066, 1.656, 0.037, 0.016, 0.37, 0.021, bronze)
        for (const y of [1.69, 1.978]) box(a * 0.066, y, -0.111, 0.018, 0.018, 0.295, bronze)
      }
    } else {
      for (const s of both) {
        const x = s * w * 0.25
        box(x, sill, -0.183, w * 0.215, 0.295, 0.256, 0x685c54)
        box(x, sill + 0.29, -0.181, w * 0.226, 0.031, 0.269, 0x94826e)
        for (const a of both) {
          box(x + a * 0.289, sill, -0.249, 0.084, head - sill, 0.136, 0x7b6455)
          box(x + a * 0.246, sill, -0.275, 0.018, head - sill, 0.048, 0xb59e86)
        }
        relief(
          'clichy-vase',
          vase,
          x,
          sill + 0.321,
          -0.161,
          0.309,
          s === 1 ? 0.62 : 0.46,
          0.304,
          s === 1 ? 0xf6ebd1 : 0xe3bc91,
        )
      }
    }
  }
}
function vase() {
  return turned(
    'Clichy vase',
    [
      [0, 0],
      [0.34, 0],
      [0.43, 0.105],
      [0.499, 0.377],
      [0.477, 0.633],
      [0.33, 0.918],
      [0.378, 0.979],
      [0.378, 1],
      [0.286, 1],
      [0.262, 0.92],
      [0, 0.87],
    ],
    12,
  )
}
function mast() {
  // The finial is seen nearly edge-on in June. Its open outline in
  // A45571X is square-shouldered with two clipped upper corners.
  box(0.106, 0, -3.74, 0.772, 6.32, 1.12, bronze)
  for (let i = -4; i <= 4; i++)
    box(-0.28, 0.19, -3.74 + i * 0.121, 0.047, 6.14, 0.063, i % 2 ? 0x796042 : 0xac874e)
  box(0.109, 6.31, -3.74, 0.814, 0.052, 1.18, 0x6d583c)
  for (const s of both) {
    const z = -3.74 + s * 0.738
    box(0.095, 6.355, z, 0.174, 0.719, 0.187, edge)
    beam(0.095, 7.071, z, 0.095, 7.374, z - s * 0.11, 0.064, 0.064, base)
    box(0.095, 7.375, z - s * 0.11, 0.027, 0.586, 0.029, bronze)
    beam(0.095, 7.961, z - s * 0.11, 0.095, 8.234, z - s * 0.36, 0.025, 0.025, bronze)
    beam(0.095, 7.049, z, 3.28, 5.898, z, 0.017, 0.017, lead)
  }
  box(0.095, 6.327, -3.74, 0.133, 0.057, 1.665, base)
  box(0.095, 8.22, -3.74, 0.025, 0.029, 0.774, bronze)
  for (let i = -1; i <= 1; i++) {
    const z = -3.74 + i * 0.401
    for (const s of both) {
      box(0.095, 6.383, z + s * 0.166, 0.016, 1.362, 0.017, bronze)
      beam(0.095, 7.74, z + s * 0.166, 0.095, 8.011, z, 0.018, 0.018, bronze)
    }
  }
}
function pavilion() {
  course(0, 0.126, 0.184, base)
  course(0.124, 0.057, 0.196, edge)
  course(0.181, sill - 0.181, 0, plaster)
  course(sill - 0.036, 0.036, 0.024, edge)
  course(sill, head - sill, -0.497, 0x37332d)
  course(head, 1.504, 0, plaster)
  course(head + 1.504, 0.048, 0.042, lead)
  course(head + 1.552, 0.096, 0.106, edge)
  course(4.918, 0.472, -0.338, plaster)
  course(5.39, 0.063, -0.29, edge)
  course(5.453, 0.572, -1.368, plaster)
  course(6.025, 0.065, -1.296, edge)
  group(0, 0.32, 0, 0, mast)
  box(0.106, 0, -3.74, 0.772, 0.323, 1.12, bronze)
  for (let i = 0; i < perimeter.length; i++) {
    const [x, z] = perimeter[i],
      [X, Z] = perimeter[(i + 1) % perimeter.length],
      w = Math.hypot(X - x, Z - z)
    group((x + X) / 2, 0, (z + Z) / 2, (Math.atan2(Z - z, X - x) * 180) / Math.PI, () => {
      if (i === 2 || i === 6) {
        const a = i === 2 ? 3 : w * 0.5
        group((a - w) / 2, 0, 0, 0, () => showcase(a, i))
        group(a * 0.5, 0, 0, 0, () => showcase(w - a, i === 6 ? 3 : 4))
      } else if (i === 8) box(0, sill, -0.34, w, head - sill, 0.64, plaster)
      else showcase(w, i)
      if (i === 1) lettering('corner', 0, head, 0)
      if (i === 2) lettering('front', 1.5 - w / 2, head, 0)
    })
  }
}

// Leaves emerge in alternating fans along both edges of the beds.
// Raised, lobed flower heads break up the almost black horizon on A45590.
function spray() {
  const verts: number[] = [],
    indices: number[] = []
  for (let i = 0; i < 7; i++) {
    const t = 2.4 * i,
      r = 0.146 + 0.074 * Math.sin(5 * i),
      h = 0.17 + 0.072 * Math.cos(i * 4.3),
      u = Math.cos(t),
      v = Math.sin(t),
      k = verts.length / 3
    verts.push(
      0,
      0,
      0,
      u * r * 0.68 - v * 0.092,
      h * 0.9,
      v * r * 0.68 + u * 0.092,
      u * r,
      h * 0.92,
      v * r,
      u * r * 0.65 + v * 0.074,
      h * 0.83,
      v * r * 0.65 - u * 0.074,
      u * r * 0.49,
      h,
      v * r * 0.49,
    )
    for (let j = 0; j < 4; j++) indices.push(k + j, k + ((j + 1) % 4), k + 4)
  }
  const g = new BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new Float32BufferAttribute(verts, 3))
  g.computeVertexNormals()
  return g
}
function florets() {
  return turned(
    'Flower',
    [
      [0, 0],
      [0.042, 0.034],
      [0.055, 0.061],
      [0.032, 0.052],
      [0, 0.027],
    ],
    6,
  )
}
function border(x: number, a: number, b: number, wide: number) {
  const z = 0.5 * (a + b),
    d = b - a
  box(x, level, z, wide, 0.132, d, base)
  box(x, level + 0.132, z, wide - 0.094, 0.018, d - 0.094, 0x594333)
  const n = Math.floor(d / 0.176)
  for (let i = 0; i < n; i++) {
    const v = a + ((i + 0.5) * d) / n,
      u = x + 0.107 * Math.sin(i * 2.05)
    for (const s of both) {
      const scale = 0.814 + 0.242 * Math.sin(1.65 * i + 0.88 * s)
      relief(
        'clichy-leaf',
        spray,
        x + s * 0.111,
        level + 0.143,
        v,
        1,
        scale,
        1,
        s === 1 ? 0x535633 : 0x414b2a,
        s * 60 + i * 53,
      )
    }
    if (i % 4 !== 2) {
      const y = level + 0.354 + 0.06 * Math.sin(1.65 * i)
      beam(u, level + 0.145, v, u + 0.022, y + 0.02, v, 0.011, 0.013, 0x52562d)
      relief(
        'clichy-corolla',
        florets,
        u + 0.022,
        y,
        v,
        1,
        1,
        1,
        [0x8d3928, 0xae5742, 0xe0bba1, 0x993021, 0xb78274][i % 5],
      )
    }
  }
}
function grass() {
  const g = new BoxGeometry(1, 1, 1),
    p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) < 0 ? 0 : p.getX(i) + 0.5 + 0.22)
  g.computeVertexNormals()
  return g
}
function stairs(west: boolean) {
  const g = gallery,
    center = west ? g.entry : g.exit,
    s = west ? 1 : -1,
    inner = west ? g.edge : g.back,
    span = g.tread * g.count,
    x = inner - s * span,
    w = g.half * 2
  for (let i = 0; i < g.count; i++) {
    box(x + s * (i + 0.5) * g.tread, 0, center, g.tread, (i + 1) * g.rise, w, plaster)
    box(x + s * (i * g.tread - 0.007), (i + 1) * g.rise - 0.029, center, 0.017, 0.029, w, edge)
  }
  for (const l of both) {
    const z = center + l * (g.half + 0.1)
    relief('clichy-grade', grass, (x + inner) / 2, 0, z, span, level, 0.2, plaster, west ? 0 : 180)
    const a = l < 0 ? g.north : center + g.half + 0.2,
      b = l < 0 ? center - g.half - 0.2 : g.south
    const side = (a + b) * 0.5
    relief('clichy-grade', grass, (x + inner) / 2, 0, side, span, 0.616, b - a, 0x757c43, west ? 0 : 180)
    box(x - s * 0.05, 0, side, 0.13, 0.153, b - a, base)
    box(inner + s * 0.069, level - 0.04, z, 0.139, 0.202, 0.2, edge)
    box(x, 0, z, 0.23, 0.212, 0.2, edge)
  }
}
function chair(x: number, z: number) {
  const wood = 0x987455
  for (const s of both) {
    const a = x + s * 0.167
    beam(a, level, z - 0.217, a, level + 0.467, z + 0.177, 0.018, 0.021, lead)
    beam(a, level, z + 0.191, a, level + 0.443, z - 0.16, 0.018, 0.021, lead)
    beam(a, level + 0.43, z - 0.159, a, level + 0.81, z - 0.21, 0.021, 0.019, lead)
  }
  for (const h of [0.702, 0.799]) box(x, level + h - 0.046, z - 0.202, 0.395, 0.057, 0.02, wood)
  for (let i = -2; i <= 2; i++) box(x, level + 0.448, z + i * 0.071, 0.406, 0.021, 0.06, wood)
}
function arcade() {
  const g = gallery,
    d = g.south - g.north,
    z = (g.north + g.south) * 0.5,
    center = (g.west + g.east) * 0.5,
    w = g.east - g.west,
    h = 3.238
  box((g.edge + g.back) * 0.5, 0, z, g.back - g.edge, level, d, 0xd4cbb9)
  stairs(true)
  stairs(false)
  // Continuous roof. A45571X gives the high east fascia, A45590 the
  // opposing device on a much shorter raised strip.
  // A short return onto the pavilion keeps the end of the TAPIS line clear.
  const cut = g.piers[0],
    inset = cut - g.north
  box(center, h + 0.194, z + inset * 0.5, w + 0.35, 0.361, d - inset, plaster)
  box(center, h + 0.555, z + inset * 0.5, w - 0.346, 0.043, d - inset, edge)
  // The high transverse return starts beside the last letter. The
  // oblique west beam lands over the first post, not on the glazing.
  const tuck = 0.706
  relief(
    'clichy-gable',
    () => {
      const points = [
        [g.west + tuck, g.north],
        [g.east + 0.17, g.north],
        [g.east + 0.17, cut],
        [g.west, cut],
      ]
      const shape = new Shape(points.map(([x, v]) => new Vector2(x - center, z - v)))
      return new ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2)
    },
    center,
    h + 0.194,
    z,
    1,
    0.876,
    1,
    plaster,
  )
  box(center, h, cut - 0.162, w + 0.34, 1.106, 0.326, plaster)
  box(center, h + 1.103, cut - 0.154, w + 0.41, 0.038, 0.347, edge)
  const angle = (Math.atan2(inset, -tuck) * 180) / Math.PI,
    length = Math.hypot(inset, tuck)
  box(g.west + tuck / 2, h, g.north + inset / 2, length, 1.105, 0.36, plaster, angle)
  box(g.west + tuck / 2, h + 1.103, g.north + inset / 2, length, 0.037, 0.393, edge, angle)
  for (const x of [g.west, g.east]) {
    const west = x === g.west,
      cap = west ? 0.322 : 0.96,
      face = x + (west ? -0.181 : 0.181)
    const lo = west ? cut : g.north
    box(x, h, (lo + g.south) / 2, 0.36, 0.598, g.south - lo, plaster)
    for (const [a, b] of [
      [lo, g.exit - 1.082],
      [g.exit + 1.082, g.south],
    ])
      box(x, h + 0.574, (a + b) / 2, 0.407, 0.043, b - a, edge)
    box(x, h + 0.598, g.exit, 0.36, cap, 2.164, plaster)
    box(x, h + 0.598 + cap, g.exit, 0.402, 0.043, 2.216, edge)
    if (west) lettering('west', face, h + 0.46, g.exit, 90)
    else lettering('east', face, h, g.exit, -90)
    for (const a of g.piers) {
      box(x, level, a, 0.346, h - level, 0.346, plaster)
      box(x, level, a, 0.359, 0.188, 0.362, base)
      box(x, h - 0.052, a, 0.353, 0.052, 0.354, edge)
    }
    // The tiny repeats line the underside of the inner ledge.
    box(
      x + (west ? 0.181 : -0.181),
      h + 0.071,
      (lo + g.south) * 0.5,
      0.069,
      0.119,
      g.south - lo,
      0xcac1b0,
    )
    for (let i = 0; i < 61; i++)
      drum(
        x + (west ? 0.241 : -0.241),
        h + 0.137,
        lo + ((i + 0.5) * (g.south - lo)) / 61,
        0.039,
        0.063,
        0xb4a990,
        6,
      )
    const step = west ? g.entry : g.exit
    for (const [a, b] of [
      [g.north, step - g.half],
      [step + g.half, g.south],
    ])
      border(x + (west ? -0.456 : 0.455), a + 0.1, b - 0.1, 0.528)
  }
  for (let i = 0; i < 5; i++) {
    const a = g.north + 1.74 + ((d - 3.48) * i) / 4
    drum(center, h + 0.169, a, 0.183, 0.027, lead)
    drum(center, h + 0.155, a, 0.134, 0.023, edge)
  }
  group(g.east - 0.357, 0, g.north, 90, () => {
    for (const u of [1.69, 2.208, 2.74, 5, 5.53, 6.084, 12.65, 13.17, 13.699]) chair(u, 0)
  })
}
// Two ends replace both generic towers. The open arcade is emitted once.
export function clichy() {
  for (const b of bows) group(b.x, 0, b.z, 0, pavilion)
  arcade()
  court()
  // The urn and front bank interrupt the foot of the south display in A45499S.
  box(43.48, 0, 179.168, 4.26, 0.828, 1.084, base)
  box(43.48, 0.826, 179.17, 4.289, 0.041, 1.109, edge)
  relief('clichy-vase', vase, 41.98, 0.862, 179.186, 0.91, 1.185, 0.91, plaster)
  relief('clichy-grade', grass, 40.596, 0, 179.17, 1.526, 0.686, 1.084, 0x727838)
  relief('clichy-grade', grass, 40.596, 0, 179.734, 1.526, 0.709, 0.088, plaster)
  drum(41.98, 1.941, 179.186, 0.239, 0.067, 0x544433)
  for (let i = 0; i < 4; i++)
    relief(
      'clichy-leaf',
      spray,
      42.014 + 0.133 * Math.sin(i * 2),
      1.99,
      179.18 + 0.106 * Math.cos(i * 2),
      1.28,
      0.91 + i * 0.202,
      1.21,
      0x625e35,
      i * 37,
    )
  box(40.635, 0, 179.726, 1.594, 0.137, 0.117, base)
  border(43.91, 178.72, 179.54, 0.728)
}
