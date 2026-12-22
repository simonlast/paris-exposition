import { court, seated } from './clichyCourt.ts'
import {
  BufferGeometry,
  Float32BufferAttribute,
  ExtrudeGeometry,
  Shape,
  Vector2,
  Vector3,
  BoxGeometry,
} from 'three'
import { backedPane, beam, both, box, drum, group, relief } from './kit.ts'
import { bows, depth, figure, gallery, level, pylon, terrace, turn, width } from './clichySites.ts'
import { grow, thicket } from './bedding.ts'
import { sward } from './gardens.ts'
import { clichySign, type ClichyFace } from './signs/clichy.ts'
import { inscribe } from './signs/relief.ts'
import { turned } from './turned.ts'

const plaster = 0xe6dec8,
  edge = 0xf0e9d6,
  base = 0xbeb6a6,
  lead = 0x55504b,
  ink = 0x191b22,
  bronze = 0x947043,
  sill = 0.816,
  head = 3.27
// The three oblique views share the same chamfer. Preserve it on the
// sill and all the stepped cornices. The aerial shows it again at the
// north-west corner and square corners on the river road.
const cx = width / 2,
  cz = turn - depth / 2
const perimeter = [
  [0, -3.02],
  [0, 0],
  [turn, turn],
  [width, turn],
  [width, turn - depth],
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
function lettering(face: ClichyFace, x: number, y: number, z: number, bearing = 0) {
  inscribe('clichy-' + face, clichySign(face), x, y, z, ink, bearing)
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
// Two bronze-faced fins stand one behind the other, each under a crystal of
// leaded glass. A white blade wall carries the taller one back over the roof.
// A45499S and A45568S. The open finial is seen nearly edge-on in June. In
// A45571X its outline is square-shouldered with two clipped upper corners.
const fins = { x: -0.02, wide: 0.92, deep: 0.98, tall: 6.72, low: 5.95, gap: 2.35 }
function fin(z: number, high: number) {
  const { x, wide, deep } = fins
  box(x, 0, z, wide, high, deep, bronze)
  for (let i = -4; i <= 4; i++) {
    box(x - wide / 2 - 0.018, 0.8, z + i * 0.107, 0.045, high - 0.86, 0.055, i % 2 ? 0x796042 : 0xac874e)
    box(x + i * 0.1, 0.8, z + deep / 2 + 0.014, 0.052, high - 0.86, 0.036, i % 2 ? 0x84683f : 0xa58249)
  }
  box(x, high, z, wide + 0.04, 0.05, deep + 0.04, 0x6d583c)
  crystal(x - 0.16, high + 0.05, z)
}
function crystal(x: number, y: number, z: number) {
  const r = 0.26,
    corner = (k: number) => [x + r * Math.cos(k * 1.047), z + r * Math.sin(k * 1.047)]
  drum(x, y, z, r * 0.98, 0.86, 0xdfe3dc, 6)
  for (let k = 0; k < 6; k++) {
    const [a, b] = corner(k),
      [c, d] = corner(k + 1)
    beam(a, y, b, a, y + 0.86, b, 0.022, 0.022, lead)
    beam(a, y + 0.86, b, x, y + 1.06, z, 0.02, 0.02, lead)
    beam(a, y + 0.86, b, c, y + 0.86, d, 0.018, 0.018, lead)
    beam(a, y + 0.22, b, (a + c) / 2, y + 0.3, (b + d) / 2, 0.016, 0.016, lead)
    beam(c, y + 0.22, d, (a + c) / 2, y + 0.3, (b + d) / 2, 0.016, 0.016, lead)
  }
  drum(x, y + 0.86, z, r * 0.9, 0.19, 0xe8ebe4, 6, 0.12)
}
function mast() {
  const { x, tall, low, gap } = fins
  group(0, 0, pylon, 0, () => {
    fin(0, tall)
    fin(-gap, low)
    // The blade wall, and the wire that steadies the finial.
    box(2.1, head, 0, 3.4, tall - head - 0.06, 0.42, plaster)
    box(2.1, tall - 0.06, 0, 3.46, 0.05, 0.5, edge)
    box(-0.55, 0, -gap / 2 + 0.05, 1.3, sill - 0.05, 4.1, plaster)
    box(-0.55, sill - 0.05, -gap / 2 + 0.05, 1.36, 0.05, 4.16, edge)
    const y = tall + 0.95,
      w = 0.46
    for (const s of both) {
      beam(x - 0.02, y - 0.7, s * w, x - 0.02, y + 1.02, s * w, 0.035, 0.035, bronze)
      beam(x - 0.02, y + 1.02, s * w, x - 0.02, y + 1.42, s * w * 0.52, 0.03, 0.03, bronze)
      for (const v of [0.11, 0.29]) {
        beam(x - 0.02, y - 0.6, s * v, x - 0.02, y + 1.0, s * v, 0.018, 0.018, bronze)
        beam(x - 0.02, y + 1.0, s * v, x - 0.02, y + 1.42, 0.02 * s, 0.016, 0.016, bronze)
      }
    }
    for (const [v, half] of [
      [0.3, w],
      [0.86, w],
      [1.42, w * 0.52],
    ])
      beam(x - 0.02, y + v, -half, x - 0.02, y + v, half, 0.022, 0.022, bronze)
    beam(x + 0.1, y + 0.1, 0, 3.7, tall, 0, 0.02, 0.02, lead)
  })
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
  mast()
  // The glazed roof light, dark from above in the aerial plan.
  box(7.35, 6.06, -6, 6.3, 0.3, 6.7, plaster)
  box(7.35, 6.36, -6, 6, 0.1, 6.4, 0x6d7378)
  for (let i = -3; i <= 3; i++) box(7.35 + i * 0.95, 6.4, -6, 0.05, 0.09, 6.4, lead)
  for (let i = 0; i < perimeter.length; i++) {
    const [x, z] = perimeter[i],
      [X, Z] = perimeter[(i + 1) % perimeter.length],
      w = Math.hypot(X - x, Z - z)
    group((x + X) / 2, 0, (z + Z) / 2, (Math.atan2(Z - z, X - x) * 180) / Math.PI, () => {
      const wall = (from: number, to: number) => {
        box((from + to - w) / 2, sill, -0.34, to - from, head - sill, 0.64, plaster)
      }
      if (i === 2) {
        // One window beside the corner, then plain wall. A45499S.
        group((3 - w) / 2, 0, 0, 0, () => showcase(3, 2))
        wall(3, w)
      } else if (i < 2 || i === 5) showcase(w, i === 5 ? 6 : i)
      else wall(0, w)
      // The west face carries three lines too. Too oblique to read, so they repeat.
      if (i === 0) lettering('front', 0.1, head, 0)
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
function border(x: number, a: number, b: number, wide: number, level = gallery.count * gallery.rise) {
  const z = 0.5 * (a + b),
    d = b - a
  box(x, level, z, wide, 0.132, d, base)
  box(x, level + 0.132, z, wide - 0.094, 0.018, d - 0.094, 0x594333)
  // Pelargoniums of every red and pink, uneven and spilling over the edge,
  // with leafier plants among them. A45571X and A47098.
  const mixed = [0x9c2f24, 0xb8462f, 0xd9a090, 0xe6d3c4, 0xa83a3a, 0xc9776c]
  const lie = { y: level + 0.13, shade: 0.1 }
  thicket('pelargonium', [x, a + 0.05], [x, b - 0.05], Math.ceil(d / 0.2), {
    ...lie,
    size: 0.7,
    depth: wide * 0.75,
    uneven: 0.35,
    colours: mixed,
  })
  thicket('foliage', [x, a + 0.1], [x, b - 0.1], Math.ceil(d / 0.6), {
    ...lie,
    size: 0.6,
    depth: wide * 0.6,
    uneven: 0.4,
  })
}
function grass() {
  const g = new BoxGeometry(1, 1, 1),
    p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) < 0 ? 0 : p.getX(i) + 0.5 + 0.22)
  g.computeVertexNormals()
  return g
}
// Turf on a slope, from the foot at x to the head at X.
function slope(key: string, x: number, X: number, z: number, d: number, low: number, high: number) {
  sward(key, () => {
    const g = new BufferGeometry(),
      a = z - d / 2,
      b = z + d / 2
    g.setAttribute(
      'position',
      new Float32BufferAttribute([x, low, a, x, low, b, X, high, a, X, high, b], 3),
    )
    g.setIndex(x < X ? [0, 1, 2, 2, 1, 3] : [0, 2, 1, 2, 3, 1])
    g.computeVertexNormals()
    return g
  })
  const n = Math.max(1, Math.round(d / 0.56)),
    m = Math.max(1, Math.round(Math.abs(X - x) / 0.56))
  const lean = new Vector3(low - high, X - x, 0).normalize()
  if (lean.y < 0) lean.negate()
  grow(
    'sward',
    Array.from({ length: n * m }, (_, i) => {
      const t = ((i % m) + 0.5) / m,
        v = z - d / 2 + ((Math.floor(i / m) + 0.5) * d) / n
      return {
        x: x + (X - x) * t,
        y: low + (high - low) * t,
        z: v,
        height: 0.9 + 0.25 * Math.sin(i * 1.7),
        turn: (i * 7 * Math.PI) / 2,
        tilt: lean,
      }
    }),
  )
}
function steps() {
  const g = gallery,
    center = g.entry,
    span = g.tread * g.count,
    x = g.edge - span,
    w = g.half * 2
  for (let i = 0; i < g.count; i++) {
    box(x + (i + 0.5) * g.tread, 0, center, g.tread, (i + 1) * g.rise, w, plaster)
    box(x + i * g.tread - 0.007, (i + 1) * g.rise - 0.029, center, 0.017, 0.029, w, edge)
  }
  for (const l of both) {
    const z = center + l * (g.half + 0.1)
    relief('clichy-grade', grass, (x + g.edge) / 2, 0, z, span, level, 0.2, plaster)
    const a = l < 0 ? g.north : center + g.half + 0.2,
      b = l < 0 ? center - g.half - 0.2 : g.south
    const side = (a + b) * 0.5
    slope('clichy-slope' + l, x, g.edge, side, b - a, 0.13, level + 0.03)
    box(x - 0.05, 0, side, 0.13, 0.153, b - a, base)
    box(g.edge + 0.069, level - 0.04, z, 0.139, 0.202, 0.2, edge)
    box(x - 0.05, 0, z + l * 0.07, 0.34, 0.26, 0.34, edge)
  }
  // Towards the river the steps run the full length of the platform.
  const length = g.south - g.north
  for (let i = 0; i < g.count; i++) {
    const u = g.back + span - (i + 0.5) * g.tread
    box(u, 0, (g.north + g.south) / 2, g.tread, (i + 1) * g.rise, length, plaster)
  }
}
function arcade() {
  const g = gallery,
    d = g.south - g.north,
    z = (g.north + g.south) * 0.5,
    center = (g.west + g.east) * 0.5,
    w = g.east - g.west,
    h = 3.238
  box((g.edge + g.back) * 0.5, 0, z, g.back - g.edge, level, d, 0xd4cbb9)
  steps()
  const wing = bows[0].x + width
  for (const v of [g.north + 0.1, g.south - 0.1])
    box(
      (wing + g.back + g.tread * g.count) / 2,
      0,
      v,
      g.back + g.tread * g.count - wing,
      level + 0.42,
      0.2,
      plaster,
    )
  // Continuous roof. A45571X gives the high east fascia, A45590 the opposing
  // device on a much shorter raised strip.
  box(center, h + 0.194, z, w + 0.35, 0.361, d, plaster)
  box(center, h + 0.555, z, w - 0.346, 0.043, d, edge)
  // Where it meets each pavilion a taller, broader bay carries the fascia out
  // to the west. A45590 shows its corner pier, the aerial both of them.
  for (const [a, b] of [
    [g.north, g.porches[0] + 0.18],
    [g.porches[1] - 0.18, g.south],
  ]) {
    const lo = g.porch - 0.18,
      hi = g.east + 0.18
    box((lo + hi) / 2, h, (a + b) / 2, hi - lo, 0.94, b - a, plaster)
    box((lo + hi) / 2, h + 0.94, (a + b) / 2, hi - lo + 0.07, 0.04, b - a + 0.07, edge)
    border(g.porch - 0.456, a + 0.1, b - 0.1, 0.528)
    const pier = a === g.north ? g.porches[0] : g.porches[1]
    box(g.porch, 0, pier, 0.346, h, 0.346, plaster)
    box(g.porch, 0, pier, 0.36, level + 0.188, 0.362, base)
  }
  for (const x of [g.west, g.east]) {
    const west = x === g.west,
      cap = west ? 0.322 : 0.96,
      face = x + (west ? -0.181 : 0.181)
    const lo = g.porches[0] + 0.18,
      hi = g.porches[1] - 0.18
    box(x, h, (lo + hi) / 2, 0.36, 0.598, hi - lo, plaster)
    for (const [a, b] of [
      [lo, g.exit - 1.3],
      [g.exit + 1.3, hi],
    ])
      box(x, h + 0.574, (a + b) / 2, 0.407, 0.043, b - a, edge)
    box(x, h + 0.598, g.exit, 0.36, cap, 2.6, plaster)
    box(x, h + 0.598 + cap, g.exit, 0.402, 0.043, 2.652, edge)
    if (west) lettering('west', face, h + 0.46, g.exit, 90)
    else lettering('east', face, h, g.exit, -90)
    for (const a of g.piers) {
      box(x, level, a, 0.346, h - level, 0.346, plaster)
      box(x, level, a, 0.359, 0.188, 0.362, base)
      box(x, h - 0.052, a, 0.353, 0.052, 0.354, edge)
    }
    // The tiny repeats line the underside of the inner ledge.
    box(x + (west ? 0.181 : -0.181), h + 0.071, (lo + hi) * 0.5, 0.069, 0.119, hi - lo, 0xcac1b0)
    for (let i = 0; i < 61; i++)
      drum(
        x + (west ? 0.241 : -0.241),
        h + 0.137,
        lo + ((i + 0.5) * (hi - lo)) / 61,
        0.039,
        0.063,
        0xb4a990,
        6,
      )
    const step = west ? g.entry : g.exit
    const [first, last] = west ? g.porches : [g.north, g.south]
    for (const [a, b] of [
      [first, step - g.half],
      [step + g.half, last],
    ])
      border(x + (west ? -0.456 : 0.455), a + 0.1, b - 0.1, 0.528)
  }
  for (let i = 0; i < 5; i++) {
    const a = g.north + 1.74 + ((d - 3.48) * i) / 4
    drum(center, h + 0.169, a, 0.183, 0.027, lead)
    drum(center, h + 0.155, a, 0.134, 0.023, edge)
  }
  // The doors of both pavilions open under the gallery.
  for (const [v, s] of [
    [g.north, 1],
    [g.south, -1],
  ]) {
    const at = 48.3
    box(at, level, v + s * 0.02, 2.02, 2.36, 0.09, 0x2c2a2b)
    box(at, level + 2.34, v + s * 0.05, 2.2, 0.09, 0.16, edge)
    for (const u of [-0.5, 0.5]) {
      box(at + u, level + 0.1, v + s * 0.075, 0.86, 2.12, 0.035, 0x40383a)
      box(at + u, level + 0.55, v + s * 0.1, 0.62, 1.55, 0.02, 0x4f5358)
    }
  }
  // A strip of turf lies level between the flowers and the head of the slope.
  const lawn = g.porch - 0.72 - g.edge
  for (const [a, b] of [
    [g.north, g.entry - g.half],
    [g.entry + g.half, g.south],
  ])
    slope('clichy-strip' + a, g.edge, g.edge + lawn, (a + b) / 2, b - a, level + 0.03, level + 0.03)
}
// Two ends replace both generic towers. The open arcade is emitted once.
export function clichy() {
  for (const b of bows) group(b.x, 0, b.z, 0, pavilion)
  arcade()
  court()
  seated(figure.x, figure.z)
  // A45499S. The raised garden before the southern front, with a slope of
  // turf to the court, an urn at its corner and a brown rail behind.
  const { x, east, z, south, high } = terrace,
    d = south - z,
    mid = (z + south) / 2,
    front = x - 1.526
  box((x + east) / 2, 0, mid, east - x, high, d, base)
  box((x + east) / 2, high - 0.03, mid, east - x + 0.03, 0.041, d + 0.03, edge)
  slope('clichy-terrace', front, x, mid, d, 0.13, high - 0.05)
  for (const v of [z + 0.05, south - 0.05])
    relief('clichy-grade', grass, x - 0.763, 0, v, 1.526, 0.709, 0.1, plaster)
  box(front - 0.04, 0, mid, 0.13, 0.153, d, base)
  box(front, 0, south - 0.12, 0.26, 0.62, 0.26, edge)
  relief('clichy-vase', vase, x + 0.42, 0.862, z + 0.62, 0.98, 1.24, 0.98, plaster)
  drum(x + 0.42, 1.99, z + 0.62, 0.255, 0.067, 0x544433)
  for (let i = 0; i < 9; i++)
    relief(
      'clichy-leaf',
      spray,
      x + 0.42 + 0.17 * Math.sin(i * 2.4),
      2.03 + 0.03 * (i % 3),
      z + 0.62 + 0.17 * Math.cos(i * 2.4),
      1.28,
      0.91 + (i % 4) * 0.202,
      1.21,
      0x625e35,
      i * 37,
    )
  const rail = 0x6b4a35
  for (let v = z + 1.35; v < south; v += 1.16) box(x + 0.3, high, v, 0.11, 0.98, 0.11, rail)
  for (const y of [0.18, 0.82]) box(x + 0.3, high + y, (z + 1.35 + south) / 2, 0.07, 0.1, d - 1.4, rail)
  for (let v = z + 1.5; v < south - 0.05; v += 0.145) box(x + 0.3, high + 0.2, v, 0.03, 0.66, 0.05, rail)
  border(x - 0.2, z + 0.3, south - 0.3, 0.42, high - 0.12)
}
