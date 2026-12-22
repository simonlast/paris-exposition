// The sculpture court under Le Poète, as A45415 sees it from the path. The
// places come from that plate's camera; the backs of things are estimates.
import * as T from 'three'
import { both } from '../kit.ts'
import {
  ball,
  blend,
  clamp,
  dice,
  fuse,
  limb,
  model,
  painted,
  sheet,
  slab,
  turned,
  type Field,
  type V3,
} from '../southKit.ts'
import { cloud, mix, shade } from './plumet.ts'

const pale = 0xf8f2e5

// Pebbles of many colours set in a brown matrix, cut flat.
const chance = (i: number, j: number, k: number, n: number) => {
  const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + n * 53.3) * 43758.5453
  return v - Math.floor(v)
}
const pebbles = [
  0x85766a, 0x74675e, 0x958779, 0x6a5e57, 0x8a7264, 0xa59a8b, 0x7f7a74, 0xbfb5a7, 0x5e524c, 0x8f836c,
]
function pudding(x: number, y: number, z: number) {
  const s = 0.034 + 0.016 * (cloud(x * 3 + 5, y * 2.5 + z * 3) > 0.5 ? 1 : 0)
  const u = x / s,
    v = y / s,
    w = z / s
  let first = 9,
    second = 9,
    paint = 0
  for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++)
    for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++)
      for (let k = Math.floor(w) - 1; k <= Math.floor(w) + 1; k++) {
        const d = Math.hypot(
          i + chance(i, j, k, 1) - u,
          j + chance(i, j, k, 2) - v,
          k + chance(i, j, k, 3) - w,
        )
        if (d < first) {
          second = first
          first = d
          paint = pebbles[Math.floor(chance(i, j, k, 4) * pebbles.length)]
        } else if (d < second) second = d
      }
  return mix(mix(0x54453d, paint, clamp((second - first) * 4)), 0x74665c, 0.38)
}

// Porphyry shaft, square with cut corners, on a wider lower stage with no
// collar between them. Brown, mottled, with pale pebbles in it.
function trunk() {
  const stage = (y0: number, y1: number, half: number, rows: number) => {
    const c = 0.36 * half
    const ring: [number, number][] = [
      [-half + c, half],
      [half - c, half],
      [half, half - c],
      [half, -half + c],
      [half - c, -half],
      [-half + c, -half],
      [-half, -half + c],
      [-half, half - c],
      [-half + c, half],
    ]
    return sheet(
      112,
      rows,
      (u, v): V3 => {
        const s = u * 8,
          i = Math.min(7, Math.floor(s)),
          t = s - i
        const x = ring[i][0] + (ring[i + 1][0] - ring[i][0]) * t,
          z = ring[i][1] + (ring[i + 1][1] - ring[i][1]) * t
        const y = y0 + (y1 - y0) * v
        const k = 1 - 0.018 * (cloud(x * 34 + z * 29, y * 31) - 0.5)
        return [x * k, y, z * k]
      },
      (x, y, z) => {
        return pudding(x, y, z)
      },
    )
  }
  return fuse(
    stage(0, 1.2, 0.146, 110),
    slab(0, 1.19, 0, 0.215, 0.012, 0.215, 0x807870),
    stage(1.2, 4.1, 0.127, 270),
    slab(0, 4.088, 0, 0.25, 0.012, 0.17, 0x6f6660),
    slab(0, 4.088, 0, 0.17, 0.012, 0.25, 0x6f6660),
    slab(0, 4.087, 0, 0.215, 0.012, 0.215, 0x6f6660),
  )
}

// Handling and rain leave the ridges bright and the hollows nearly black.
const bronze = (d: Field) => (x: number, y: number, z: number) => {
  const h = 0.012
  const bend =
    (d(x + h, y + h, z + h) + d(x - h, y - h, z + h) + d(x - h, y + h, z - h) + d(x + h, y - h, z - h)) /
    h
  const worn = clamp(0.34 + 0.36 * bend + 0.25 * (cloud(x * 9, y * 7 + z * 5) - 0.5))
  return mix(0x1b1914, 0x8a7f66, worn)
}

// Parts shared by both bronzes. Small joins keep the limbs apart from the cloth.
const cut =
  (d: Field, depth: number, f: (x: number, y: number, z: number) => number): Field =>
  (x, y, z) =>
    d(x, y, z) + depth * f(x, y, z)
// Far from the surface one sample answers for its whole block, which spares
// nine tenths of the work when a figure is built.
const sparse = (d: Field, size = 0.05): Field => {
  const seen = new Map<number, number>()
  return (x, y, z) => {
    const i = Math.floor(x / size),
      j = Math.floor(y / size),
      k = Math.floor(z / size)
    const id = (i + 64) * 65536 + (j + 64) * 256 + k + 64
    let far = seen.get(id)
    if (far === undefined) {
      far = d((i + 0.5) * size, (j + 0.5) * size, (k + 0.5) * size)
      seen.set(id, far)
    }
    return Math.abs(far) > size * 1.25 ? far : d(x, y, z)
  }
}
// Fine shallow pleats, gathered unevenly round the body.
const pleat = (t: number) => 0.5 - Math.abs(Math.sin(t)) ** 0.8
function headAt(c: V3, nod: number, hair: Field): Field {
  const co = Math.cos(nod),
    si = Math.sin(nod)
  const face = blend(
    0.012,
    blend(
      0.035,
      ball([0, 0.02, -0.012], 0.088, [0.82, 1.05, 1.02]),
      limb([0, -0.045, 0.028], [0, -0.078, 0.05], 0.04, 0.024),
    ),
    limb([0, 0.026, 0.074], [0, -0.012, 0.09], 0.008, 0.011),
    ball([0, -0.043, 0.074], 0.012, [1.4, 0.6, 0.8]),
    limb([-0.036, 0.032, 0.056], [0.036, 0.032, 0.056], 0.016),
    ball([-0.036, -0.008, 0.04], 0.034),
    ball([0.036, -0.008, 0.04], 0.034),
  )
  const whole = blend(0.008, face, hair)
  return (x, y, z) => {
    const v = y - c[1],
      w = z - c[2]
    return whole(x - c[0], v * co + w * si, w * co - v * si)
  }
}
const cap: Field = cut(ball([0, 0.034, -0.026], 0.1, [0.88, 0.98, 1]), 0.004, (x, y, z) =>
  pleat(Math.atan2(y - 0.03, z + 0.03) * 9 + x * 14),
)
// Shoulder, elbow, wrist, and a hand laid along the last direction.
const arm = (a: V3, b: V3, c: V3, tip: V3) =>
  blend(
    0.03,
    limb(a, [(a[0] * 2 + b[0]) / 3, (a[1] * 2 + b[1]) / 3, (a[2] * 2 + b[2]) / 3], 0.041, 0.038),
    limb(a, b, 0.037, 0.027),
    limb(b, [(b[0] * 2 + c[0]) / 3, (b[1] * 2 + c[1]) / 3, (b[2] * 2 + c[2]) / 3], 0.028, 0.031),
    limb(b, c, 0.028, 0.017),
    limb(c, tip, 0.02, 0.014),
  )
// Bare foot and ankle below the hem.
const foot = (x: number, z: number, out: number) =>
  blend(
    0.03,
    limb([x, 0.26, z - 0.01], [x, 0.09, z - 0.015], 0.036, 0.024),
    ball([x, 0.05, z - 0.03], 0.032),
    limb([x, 0.065, z], [x + out * 0.6, 0.035, z + 0.12], 0.03, 0.026),
    limb([x + out * 0.6, 0.032, z + 0.12], [x + out, 0.026, z + 0.16], 0.028, 0.021),
  )
// A column of cloth from waist to hem, cut off flat above the ankles.
const skirt = (body: Field, hem: number, twist: number, bold: number): Field => {
  const folded = cut(body, 0.003, (x, y, z) => {
    const a = Math.atan2(z, x)
    const slack = clamp((1.12 - y) * 3)
    return (
      slack *
      (pleat(a * 11 + twist * y + 1.2 * Math.sin(2 * a + 1)) +
        2.6 * bold * Math.sin(a * 3 + twist * y * 0.7 + 1))
    )
  })
  return (x, y, z) => Math.max(folded(x, y, z), hem + 0.008 * Math.sin(Math.atan2(z, x) * 11) - y)
}

// The nearer woman. Head bowed under a broad flat basket, one arm up to steady
// it, the other bent across the waist, a cord hanging between them.
export function bearer(): Field {
  const column = blend(
    0.09,
    limb([0, 0.2, 0], [0.005, 0.62, 0.012], 0.128, 0.122),
    limb([0.005, 0.62, 0.012], [0.01, 0.95, 0], 0.122, 0.132),
    limb([0.01, 0.95, 0], [0, 1.13, 0], 0.13, 0.09),
  )
  const chest = blend(
    0.06,
    limb([0, 1.12, 0], [0, 1.2, 0], 0.09, 0.088),
    limb([0, 1.2, 0], [-0.005, 1.4, 0.008], 0.088, 0.105),
    ball([-0.052, 1.385, 0.075], 0.048),
    ball([0.05, 1.395, 0.075], 0.048),
    limb([-0.115, 1.5, 0], [0.115, 1.53, 0], 0.044),
  )
  const blouse = cut(
    chest,
    0.004,
    (x, y, z) => pleat(x * 30 + (y - 1.1) * 9 + z * 6) * clamp((1.45 - y) * 6),
  )
  const belt = limb([-0.02, 1.125, 0.003], [0.02, 1.125, 0.003], 0.084)
  const up = arm([0.145, 1.52, 0], [0.235, 1.66, 0.07], [0.215, 1.86, 0.05], [0.18, 1.915, 0.03])
  const across = arm([-0.145, 1.49, 0], [-0.165, 1.24, 0.07], [0.01, 1.2, 0.135], [0.07, 1.225, 0.135])
  const cord = limb([0.1, 1.87, 0.12], [0.055, 1.24, 0.15], 0.007)
  const basket: Field = (x, y, z) => {
    const u = x + 0.02,
      v = y - 1.875 - 0.16 * x,
      w = z - 0.0
    const r = Math.hypot(u, w)
    const dish = Math.max(r - 0.215 - 0.35 * v, Math.abs(v) - 0.055 - 0.04 * (1 - (r / 0.215) ** 2))
    return dish * 0.85 + 0.004 * pleat(v * 95 + Math.sin(Math.atan2(w, u) * 24) * 0.6)
  }
  const woman = blend(
    0.018,
    skirt(column, 0.215, 0.4, 0.45),
    belt,
    blouse,
    limb([0, 1.5, 0], [0, 1.62, 0.03], 0.04, 0.037),
    up,
    across,
  )
  return blend(
    0.008,
    woman,
    foot(-0.05, 0.02, -0.02),
    foot(0.055, 0.05, 0.03),
    headAt([0, 1.695, 0.05], 0.38, cap),
    basket,
    cord,
  )
}
// Her pair arches right back, breast to the sky, one arm over her head and
// a heavy roll of hair and veil hanging behind it.
export function leaning(): Field {
  const column = blend(
    0.09,
    limb([0, 0.2, 0], [0, 0.65, 0.03], 0.118, 0.106),
    limb([0, 0.65, 0.03], [0, 0.95, 0.03], 0.106, 0.126),
    limb([0, 0.95, 0.03], [0, 1.14, 0.0], 0.124, 0.09),
  )
  const chest = blend(
    0.055,
    limb([0, 1.12, 0], [0, 1.28, -0.005], 0.09, 0.086),
    limb([0, 1.28, -0.005], [0, 1.47, -0.035], 0.088, 0.1),
    ball([-0.054, 1.51, 0.055], 0.047),
    ball([0.054, 1.51, 0.055], 0.047),
    limb([-0.115, 1.58, -0.085], [0.115, 1.58, -0.085], 0.045),
  )
  const sash = cut(limb([-0.02, 1.1, 0.01], [0.02, 1.08, 0.012], 0.103), 0.005, (x, y, z) =>
    pleat(y * 50 + Math.atan2(z, x) * 2),
  )
  const over = arm([0.14, 1.59, -0.09], [0.17, 1.85, -0.05], [0.07, 1.9, -0.21], [0.02, 1.88, -0.26])
  const other = arm(
    [-0.14, 1.59, -0.09],
    [-0.21, 1.81, -0.11],
    [-0.09, 1.88, -0.23],
    [-0.04, 1.87, -0.27],
  )
  const roll = cut(
    blend(
      0.05,
      limb([-0.13, 1.78, -0.26], [-0.02, 1.8, -0.27], 0.04, 0.078),
      limb([-0.02, 1.8, -0.27], [0.14, 1.79, -0.25], 0.078, 0.036),
      limb([0.02, 1.75, -0.28], [0, 1.62, -0.24], 0.06, 0.035),
    ),
    0.008,
    (x, y, z) => pleat(x * 20 + y * 14 - z * 16),
  )
  const woman = blend(
    0.018,
    skirt(column, 0.215, 1.5, 0.35),
    sash,
    chest,
    limb([0, 1.57, -0.08], [0, 1.71, -0.13], 0.041, 0.037),
    over,
    other,
  )
  return blend(
    0.008,
    woman,
    foot(-0.05, 0.03, -0.02),
    foot(0.05, 0.0, 0.03),
    headAt([0, 1.77, -0.165], -0.7, cap),
    roll,
  )
}
export const totem = () => fuse(trunk(), slab(0, 4.1, 0, 0.25, 0.04, 0.26, 0x2c2720))
// Cast apart from its post, since bronze shines and stone does not.
export function casting(pair: boolean) {
  const body = sparse(pair ? leaning() : bearer())
  const g = model(body, [-0.3, 0.004, -0.44], [0.3, 1.99, 0.26], 200, bronze(body))
  g.scale(0.63, 0.63, 0.63).translate(0, 4.118, -0.035)
  g.name = 'cast bronze'
  return g
}

// White palisade, square bars laid as an open grid. The palings end in round tips.
export function palisade(length: number) {
  // Thin pales behind open rails, a strong top rail, and short tips above it.
  const parts = [slab(0, 1.36, 0, length, 0.1, 0.1, pale)]
  for (const y of [0.14, 0.44, 0.74, 1.04]) parts.push(slab(0, y, 0, length, 0.04, 0.045, pale))
  const n = Math.round(length / 0.2)
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * length
    parts.push(slab(x, 0.04, -0.012, 0.042, 1.34, 0.034, shade(pale, 0.985)))
    if (i % 4 === 3) continue
    parts.push(
      slab(x, 1.46, 0, 0.08, 0.13, 0.06, pale),
      painted(
        new T.CylinderGeometry(0.04, 0.04, 0.06, 12, 1, false, 0, Math.PI)
          .rotateZ(Math.PI / 2)
          .rotateY(Math.PI / 2)
          .translate(x, 1.59, 0),
        pale,
      ),
    )
  }
  return fuse(...parts)
}
// Its foot is at 1.96 m.
export function finial() {
  const parts: T.BufferGeometry[] = []
  parts.push(
    turned(
      [
        [0.16, 1.96],
        [0.168, 1.975],
        [0.168, 2.05],
        [0.156, 2.058],
        [0.156, 2.068],
        [0.168, 2.076],
        [0.168, 2.16],
        [0.152, 2.17],
      ],
      28,
      pale,
    ),
  )
  // Two shallow zigzag bands.
  for (const [y, r] of [
    [2.012, 0.168],
    [2.118, 0.168],
  ])
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2
      const g = new T.BoxGeometry(0.036, 0.013, 0.012).rotateZ(k % 2 ? 0.85 : -0.85)
      parts.push(painted(g.translate(0, y, r).rotateY(a), shade(pale, 0.97)))
    }
  const dome: [number, number][] = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 10) * (Math.PI / 2)
    return [0.158 * Math.cos(a) ** 0.8, 2.19 + 0.17 * Math.sin(a)]
  })
  parts.push(
    painted(
      new T.LatheGeometry([new T.Vector2(0.158, 2.17), ...dome.map((p) => new T.Vector2(...p))], 28),
      pale,
    ),
  )
  return fuse(...parts)
}
// The piers: stepped shoulders, a leaf panel on each side, and a round finial
// with two carved bands under its dome.
export function domedPier() {
  const parts = [
    slab(0, 0, 0, 0.5, 0.1, 0.5, pale),
    slab(0, 0.1, 0, 0.44, 1.36, 0.44, pale),
    slab(0, 1.44, 0, 0.5, 0.07, 0.5, pale),
    slab(0, 1.51, 0, 0.38, 0.33, 0.38, shade(pale, 0.86)),
    slab(0, 1.83, 0, 0.47, 0.06, 0.47, pale),
    slab(0, 1.89, 0, 0.36, 0.07, 0.36, pale),
  ]
  for (const i of both)
    for (const j of both) parts.push(slab(i * 0.2, 1.5, j * 0.2, 0.08, 0.34, 0.08, pale))
  for (let side = 0; side < 4; side++) {
    const leaf = sheet(
      44,
      44,

      (u, v): V3 => {
        const x = u - 0.5,
          y = v - 0.5
        let h = 0
        for (let k = 0; k < 26; k++) {
          const a = k * 2.4,
            r = 0.088 * Math.sqrt(k + 0.4)
          const px = x - r * Math.cos(a),
            py = y - r * Math.sin(a)
          const b = k * 5.3,
            s = px * Math.cos(b) + py * Math.sin(b),
            t = -px * Math.sin(b) + py * Math.cos(b)
          h = Math.max(h, 1 - (s / 0.085) ** 2 - (t / 0.042) ** 2 - 0.5 * Math.exp(-((t / 0.008) ** 2)))
        }
        return [x * 0.31, 1.525 + v * 0.29, 0.192 + 0.016 * Math.sqrt(Math.max(h, 0))]
      },
      pale,
    )
    parts.push(leaf.rotateY((side * Math.PI) / 2))
  }
  parts.push(finial())
  return fuse(...parts)
}

// The stone seat faces the path, 3 m long. Its back rises to a round arch with
// stepped shoulders, and a fine band of beads runs low on each arm.
export function archedSeat() {
  const stone = (x: number, y: number, z: number) => mix(0xa7a196, 0xcdc7bb, cloud(x * 5 + z * 7, y * 6))
  const parts = [slab(0, 0, 0.06, 2.6, 0.38, 0.5, stone), slab(0, 0.38, 0.08, 2.6, 0.07, 0.56, stone)]
  const outline = (grow: number) => {
    const q = new T.Shape()
    q.moveTo(-1.5 - grow, 0)
    q.lineTo(-1.5 - grow, 0.82 + grow)
    q.lineTo(-1.12 - grow, 0.82 + grow)
    q.lineTo(-1.12 - grow, 0.92 + grow)
    q.quadraticCurveTo(-0.72, 1.3 + grow, 0, 1.3 + grow)
    q.quadraticCurveTo(0.72, 1.3 + grow, 1.12 + grow, 0.92 + grow)
    q.lineTo(1.12 + grow, 0.82 + grow)
    q.lineTo(1.5 + grow, 0.82 + grow)
    q.lineTo(1.5 + grow, 0)
    q.closePath()
    return new T.ExtrudeGeometry(q, { depth: 0.2, curveSegments: 14, bevelEnabled: false })
  }
  parts.push(painted(outline(0).translate(0, 0, -0.42), stone))
  // A sunk arch in the back leaves a raised rim.
  const rim = sheet(
    30,
    2,
    (u, v): V3 => {
      const a = Math.PI * u,
        r = 0.9 + 0.07 * v
      return [-Math.cos(a) * r, 0.62 + Math.sin(a) * (r - 0.32), -0.215 + 0.03 * Math.sin(v * Math.PI)]
    },
    (x, y, z) => shade(stone(x, y, z), 0.93),
  )
  parts.push(rim)
  for (const i of both) {
    parts.push(
      slab(i * 1.4, 0, 0.06, 0.2, 0.68, 0.62, stone),
      slab(i * 1.4, 0.68, 0.06, 0.23, 0.05, 0.66, stone),
      slab(i * 1.505, 0.16, 0.06, 0.012, 0.045, 0.56, 0x7f7a70),
    )
    for (let k = 0; k < 9; k++)
      parts.push(slab(i * 1.51, 0.168, -0.18 + k * 0.06, 0.012, 0.028, 0.03, 0xc6c0b4))
  }
  return fuse(...parts)
}

// The terracotta over each side of the door. The shaft hides half of it in
// A45415: a draped woman in a cape with her hand on her hip, and a bird in the
// upper left corner. Right of the shaft only a stem and leaves are assumed.
export function terracotta(w: number, h: number) {
  // Flat planes with rounded edges, one above another, as in a cut slab.
  const flat = (inside: number, r = 0.035) => {
    const t = clamp(inside / (r * 1.5))
    return t * t * (3 - 2 * t) * 0.35 + 0.65 * Math.sin((t * Math.PI) / 2)
  }
  type P = [number, number]
  // Signed distance inside a closed outline drawn from the plate.
  const inside = (q: P[]) => {
    const xs = q.map((p) => p[0]),
      ys = q.map((p) => p[1])
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    return (x: number, y: number) => {
      if (x < x0 || x > x1 || y < y0 || y > y1) return -1
      let d = 9,
        odd = false
      for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
        const [ax, ay] = q[j],
          [bx, by] = q[i]
        const dx = bx - ax,
          dy = by - ay
        const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))
        d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t))
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd
      }
      return odd ? d : -d
    }
  }
  const curve = (points: P[], n = 7) =>
    inside(
      new T.CatmullRomCurve3(
        points.map(([x, y]) => new T.Vector3(x, y, 0)),
        true,
        'centripetal',
      )
        .getPoints(points.length * n)
        .slice(1)
        .map((p): P => [p.x, p.y]),
    )
  const bar = (a: P, b: P, r: number, R: number) => (x: number, y: number) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1]
    const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))
    return r + (R - r) * t - Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)
  }
  const robe = curve([
    [-0.36, 2.1],
    [0.24, 2.12],
    [0.29, 1.6],
    [0.31, 1.0],
    [0.36, 0.3],
    [0.38, -0.2],
    [-0.42, -0.2],
    [-0.38, 0.4],
    [-0.33, 1.0],
    [-0.35, 1.4],
    [-0.4, 1.75],
  ])
  const cape = curve([
    [-0.2, 2.44],
    [-0.36, 2.34],
    [-0.58, 2.22],
    [-0.67, 2.12],
    [-0.56, 2.06],
    [-0.34, 2.03],
    [-0.08, 2.05],
    [0.16, 2.1],
    [0.37, 2.16],
    [0.3, 2.26],
    [0.12, 2.36],
    [-0.04, 2.43],
  ])
  const turban = curve([
    [-0.36, 2.6],
    [-0.33, 2.72],
    [-0.2, 2.77],
    [-0.07, 2.73],
    [-0.03, 2.62],
    [-0.12, 2.565],
    [-0.25, 2.545],
  ])
  const face = curve([
    [-0.22, 2.6],
    [-0.05, 2.65],
    [-0.02, 2.6],
    [0.015, 2.53],
    [-0.02, 2.5],
    [-0.02, 2.46],
    [-0.055, 2.42],
    [-0.15, 2.45],
  ])
  const neck = curve([
    [-0.26, 2.52],
    [-0.12, 2.52],
    [-0.06, 2.4],
    [-0.3, 2.38],
  ])
  const upper = bar([-0.58, 2.12], [-0.5, 1.72], 0.095, 0.08),
    lower = bar([-0.5, 1.72], [-0.36, 1.5], 0.08, 0.05),
    hand = bar([-0.36, 1.5], [-0.27, 1.5], 0.045, 0.03),
    far = bar([0.3, 2.12], [0.4, 1.66], 0.07, 0.055),
    fore = bar([0.4, 1.66], [0.22, 1.94], 0.05, 0.036)
  // Two birds, one flying in from the left and one dropping below it.
  const bird = curve([
    [-0.78, 2.93],
    [-0.68, 2.95],
    [-0.55, 2.94],
    [-0.4, 2.86],
    [-0.32, 2.81],
    [-0.35, 2.78],
    [-0.48, 2.81],
    [-0.6, 2.82],
    [-0.68, 2.88],
  ])
  const wing = curve([
    [-0.6, 2.88],
    [-0.52, 3.0],
    [-0.4, 3.02],
    [-0.28, 3.0],
    [-0.34, 2.94],
    [-0.44, 2.88],
  ])
  const diving = curve([
    [-0.42, 2.78],
    [-0.4, 2.7],
    [-0.5, 2.54],
    [-0.6, 2.36],
    [-0.68, 2.33],
    [-0.68, 2.42],
    [-0.6, 2.56],
    [-0.52, 2.7],
  ])
  const second = curve([
    [-0.78, 2.72],
    [-0.7, 2.7],
    [-0.58, 2.6],
    [-0.62, 2.52],
    [-0.72, 2.56],
    [-0.79, 2.64],
  ])
  // Broad leaves close the ground behind her.
  const leaves: ((x: number, y: number) => number)[] = []
  const vein: ((x: number, y: number) => number)[] = []
  const stem = bar([0.6, -0.1], [0.66, 3.05], 0.022, 0.012)
  for (let k = 0; k < 11; k++) {
    const side = k % 2 ? 1 : -1,
      y = 0.2 + k * 0.27,
      x = 0.605 + y * 0.019
    const reach = side > 0 ? 0.2 : 0.27
    const X = x + side * reach,
      Y = y + 0.2
    leaves.push(
      curve(
        [
          [x, y],
          [x + side * reach * 0.35, y + 0.02],
          [x + side * reach * 0.85, y + 0.1],
          [X, Y],
          [x + side * reach * 0.6, y + 0.2],
          [x + side * reach * 0.15, y + 0.12],
        ],
        4,
      ),
    )
    vein.push(bar([x, y], [X, Y], 0.006, 0.003))
  }
  const slab2 = curve([
    [-0.3, 3.0],
    [-0.12, 3.03],
    [-0.1, 2.75],
    [-0.3, 2.74],
  ])
  const at = (x: number, y: number) => {
    let z = 0.003 * cloud(x * 9, y * 9)
    const put = (d: number, top: number, r?: number, more = 0) => {
      if (d > 0) z = Math.max(z, flat(d, r) * (top * 0.8 + more))
    }
    put(slab2(x, y), 0.02)
    put(stem(x, y), 0.03, 0.02)
    leaves.forEach((leaf, k) => {
      const d = leaf(x, y)
      if (d > 0) put(d, 0.032, 0.03, vein[k](x, y) > 0 ? -0.012 : 0)
    })
    const folds = clamp((1.9 - y) * 0.9)
    const cloth = robe(x, y)
    put(
      cloth,
      0.085,
      0.075,
      clamp(cloth * 9) *
        folds *
        0.017 *
        (0.5 - Math.abs(Math.sin((x + 0.05 * (y - 1)) * (15 - 2.4 * y) + 0.7 * Math.sin(y * 1.7)))) -
        0.016 * ((x + 0.02) / 0.4) ** 2,
    )
    put(upper(x, y), 0.105, 0.05)
    put(lower(x, y), 0.112, 0.045)
    put(hand(x, y), 0.112, 0.03)
    put(far(x, y), 0.095, 0.05)
    put(fore(x, y), 0.11, 0.035)
    put(neck(x, y), 0.1, 0.05)
    const c = cape(x, y)
    put(c, 0.125, 0.06, c > 0.02 && c < 0.03 ? -0.006 : 0)
    const f = face(x, y)
    put(f, 0.118, 0.045)
    if (Math.hypot((x + 0.05) / 0.028, (y - 2.565) / 0.012) < 1) z -= 0.008
    put(turban(x, y), 0.14, 0.06, 0.004 * Math.sin((y + x * 0.35) * 95))
    put(bird(x, y), 0.06, 0.03)
    put(wing(x, y), 0.07, 0.02, 0.012 * (0.5 - Math.abs(Math.sin((x * 0.9 - y * 0.35) * 48))))
    put(diving(x, y), 0.055, 0.03, 0.006 * Math.sin((x - y * 0.5) * 70))
    put(second(x, y), 0.05, 0.025, 0.01 * (0.5 - Math.abs(Math.sin((x + y * 0.6) * 50))))
    return z
  }
  return sheet(
    160,
    304,
    (u, v): V3 => [(u - 0.5) * w, v * h, at((u - 0.5) * w, v * h)],
    (x, y, z) => mix(0x6f4f3f, 0xb8957d, clamp(0.36 + z * 3.4 + 0.16 * (cloud(x * 5, y * 5) - 0.5))),
  )
}

// Coloured bulbs on a batten along the outer wall, a bay long.
// Two small openings over the shed on a bracketed ledge, and a tall narrow
// one beside it with a row of bulbs at its head.
export function openings() {
  const parts: T.BufferGeometry[] = [slab(-1.5, 2.5, 0.05, 5.4, 0.06, 0.16, 0xc9c3b8)]
  const hole = (x: number, y: number, w: number, h: number) => {
    parts.push(
      slab(x, y, 0.03, w, h, 0.06, 0x23221f),
      slab(x, y + h, 0.04, w + 0.1, 0.05, 0.09, 0xd2ccc0),
    )
  }
  hole(-3.1, 2.58, 0.34, 0.62)
  hole(-0.9, 2.58, 0.34, 0.62)
  hole(2.35, 1.35, 0.4, 2.0)
  parts.push(slab(2.7, 2.95, 0.06, 1.3, 0.05, 0.12, 0xc9c3b8))
  for (let k = 0; k < 4; k++)
    parts.push(painted(new T.SphereGeometry(0.045, 9, 7).translate(2.2 + k * 0.2, 3.46, 0.07), 0xe3ddd0))
  return fuse(...parts)
}
export function lampRow(length: number) {
  const parts: T.BufferGeometry[] = [slab(0, 2.92, 0, length, 0.07, 0.05, 0xb9b4aa)]
  const n = Math.round(length / 0.33)
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * length
    parts.push(
      slab(x, 2.985, 0.05, 0.035, 0.05, 0.05, 0x4c4a45),
      painted(new T.SphereGeometry(0.045, 9, 7).translate(x, 3.07, 0.06), 0xe3ddd0),
    )
  }
  return fuse(...parts)
}

// A tool shed leans on the wall north of the court. Its blue door faces south.
export function leanTo() {
  const wood = (x: number, y: number, z: number) => mix(0x57534e, 0x7d7871, cloud(x * 9 + z * 3, y * 2))
  const parts = [slab(-0.94, 0, 0, 0.07, 1.86, 3, wood), slab(0, 0, -1.47, 1.8, 1.9, 0.06, wood)]
  const door = (x: number, y: number) => mix(0x2f3a63, 0x465180, cloud(x * 3, y * 9))
  for (let i = 0; i < 9; i++) parts.push(slab(-0.74 + i * 0.187, 0.04, 1.44, 0.181, 1.82, 0.04, door))
  for (const y of [0.3, 1.45]) parts.push(slab(0, y, 1.468, 1.62, 0.09, 0.02, 0x383e57))
  const fill = new T.Shape([
    new T.Vector2(-0.94, 1.84),
    new T.Vector2(0.94, 1.84),
    new T.Vector2(0.94, 2.26),
    new T.Vector2(-0.94, 1.86),
  ])
  parts.push(painted(new T.ShapeGeometry(fill).translate(0, 0, 1.45), wood))
  parts.push(slab(0.5, 0.95, 1.48, 0.035, 0.12, 0.05, 0x2b2b2c))
  for (const i of both) parts.push(slab(i * 0.9, 0, 1.44, 0.09, 1.9, 0.09, wood))
  const roof = slab(0, 0, 0, 2.12, 0.05, 3.2, 0x5d5953).rotateZ(0.21)
  parts.push(roof.translate(0, 2.05, 0))
  return fuse(...parts)
}

// The patio fence by the long hall: grey posts, a dark lattice above and open
// bars below, and a small hood over the doorway behind it.
export function patioFence() {
  const wood = (x: number, y: number, z: number) =>
    mix(0x7a7772, 0xa09c95, cloud(x * 3 + z * 5, y * 2.4))
  const parts: T.BufferGeometry[] = []
  for (const x of [-0.95, 0.95]) parts.push(slab(x, 0, 0, 0.13, 1.72, 0.1, wood))
  parts.push(slab(-0.95, 1.72, 0, 0.15, 0.2, 0.12, 0x5a4334))
  for (const [y, h] of [
    [0.1, 0.09],
    [0.42, 0.08],
    [1.08, 0.09],
    [1.6, 0.1],
  ])
    parts.push(slab(0, y, 0, 1.8, h, 0.07, wood))
  for (const x of [-0.45, 0.1, 0.55]) parts.push(slab(x, 0.1, 0, 0.07, 1, 0.06, wood))
  parts.push(
    slab(0, 0.12, -0.06, 1.8, 0.96, 0.015, 0x2a2826),
    slab(0, 1.16, -0.05, 1.8, 0.44, 0.012, 0x35322f),
  )
  for (let i = -14; i <= 14; i++)
    for (const s of both) {
      const x = i * 0.11
      const a = clamp(x - s * 0.22, -0.89, 0.89),
        b = clamp(x + s * 0.22, -0.89, 0.89)
      const l = Math.abs(b - a)
      if (l < 0.05) continue
      const y0 = 1.17 + (0.43 * (a - (x - s * 0.22))) / (s * 0.44),
        y1 = 1.17 + (0.43 * (b - (x - s * 0.22))) / (s * 0.44)
      const g = new T.BoxGeometry(Math.hypot(b - a, y1 - y0), 0.018, 0.012).rotateZ(
        Math.atan2(y1 - y0, b - a),
      )
      parts.push(painted(g.translate((a + b) / 2, (y0 + y1) / 2, -0.02), 0x5a5650))
    }
  return fuse(...parts)
}
export function hood() {
  const wood = 0x56524d
  const parts = [
    slab(0, 2.62, 0.3, 2.3, 0.06, 0.78, wood),
    slab(0, 2.5, 0.66, 2.3, 0.12, 0.05, 0x6a655f),
  ]
  for (const x of [-1, 1]) {
    parts.push(slab(x, 2.1, 0.03, 0.09, 0.52, 0.08, wood))
    const g = new T.BoxGeometry(0.07, 0.07, 0.72).rotateX(-0.66)
    parts.push(painted(g.translate(x, 2.36, 0.3), wood))
  }
  parts.push(slab(0, 0, 0.02, 1.7, 2.5, 0.03, 0x1f1d1b))
  return fuse(...parts)
}

// Bare stems at the foot of the clipped hedge in the long planter.
export function stems(length: number) {
  const parts: T.BufferGeometry[] = []
  const n = Math.round(length / 0.62)
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * length
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4 + i,
        lean = 0.1 + 0.035 * k
      const g = new T.CylinderGeometry(0.006, 0.012, 0.62, 5, 1, true)
        .translate(0, 0.31, 0)
        .rotateZ(lean * 0.9)
        .rotateY(a)
      parts.push(painted(g.translate(x, 0, 0), mix(0x4a4034, 0x6e604c, (k % 4) / 3)))
    }
  }
  return fuse(...parts)
}

// Small dull leaves set thick on fine twigs, with daylight between them.
function foliage(
  count: number,
  size: number,
  dark: number,
  light: number,
  spot: (r: () => number) => V3,
) {
  const r = dice(count)
  const p = new Float32Array(count * 12),
    n = new Float32Array(count * 12),
    c = new Uint8Array(count * 16),
    index: number[] = []
  const tone = new T.Color(),
    out = new T.Vector3(),
    along = new T.Vector3(),
    side = new T.Vector3()
  for (let i = 0; i < count; i++) {
    const [x, y, z] = spot(r)
    along.set(r() - 0.5, r() * 0.9 - 0.15, r() - 0.5).normalize()
    out.set(r() - 0.5, r() * 0.8, r() - 0.5).normalize()
    side.crossVectors(along, out).normalize()
    out.crossVectors(side, along)
    const l = size * (0.7 + 0.6 * r()),
      w = l * 0.27
    const corner = [
      [0, 0],
      [l * 0.55, w],
      [l, 0],
      [l * 0.55, -w],
    ]
    tone.set(mix(dark, light, r() ** 1.6))
    corner.forEach(([a, b], k) => {
      const j = i * 4 + k
      p.set(
        [x + along.x * a + side.x * b, y + along.y * a + side.y * b, z + along.z * a + side.z * b],
        j * 3,
      )
      n.set([out.x, out.y, out.z], j * 3)
      c.set([tone.r * 255, tone.g * 255, tone.b * 255, 255], j * 4)
    })
    const j = i * 4
    index.push(j, j + 1, j + 2, j, j + 2, j + 3, j, j + 2, j + 1, j, j + 3, j + 2)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  g.setAttribute('normal', new T.BufferAttribute(n, 3))
  g.setAttribute('color', new T.BufferAttribute(c, 4, true))
  g.setIndex(index)
  return g
}
// The clipped privet: flat on top, thinning to bare stems at the foot.
export const privet = (length: number) =>
  foliage(Math.round(length * 7500), 0.042, 0x263020, 0x6c7a52, (r) => {
    const x = (r() - 0.5) * length
    const bush = Math.abs(((x / 0.62 + 200) % 1) - 0.5) * 2
    const y = 0.78 * (1 - r() ** 1.7 * (0.72 + 0.28 * bush))
    const deep = 0.33 * Math.min(1, 0.45 + y * 1.2)
    const s = r() * 2 - 1
    return [x, y + 0.02 * Math.sin(x * 9), Math.sign(s) * Math.abs(s) ** 0.6 * deep]
  })
// A close, dark clipped yew.
export const yew = () =>
  foliage(15000, 0.05, 0x141c14, 0x46543a, (r) => {
    const v = 1 - Math.sqrt(r()),
      a = r() * 6.283
    const edge =
      0.52 * (1 - v) ** 0.8 * (0.9 + 0.16 * cloud(Math.cos(a) * 3 + 9, v * 14 + Math.sin(a) * 3))
    const q = edge * (0.72 + 0.28 * Math.sqrt(r()))
    return [Math.cos(a) * q, 0.02 + v * 2.75, Math.sin(a) * q]
  })
// Little picket gate beside the shed, its posts capped in orange.
export function shedGate() {
  const parts: T.BufferGeometry[] = []
  const wood = 0xb9b3a8
  for (const x of [-0.42, 0.42])
    parts.push(slab(x, 0, 0, 0.09, 1.5, 0.09, wood), slab(x, 1.5, 0, 0.1, 0.12, 0.1, 0x9a5a34))
  for (const y of [0.18, 0.84, 1.36]) parts.push(slab(0, y, 0, 0.84, 0.06, 0.04, wood))
  for (let i = -2; i <= 2; i++) parts.push(slab(i * 0.14, 0.05, 0.02, 0.05, 0.86, 0.03, wood))
  return fuse(...parts)
}
