// The patterned wall inside Goldscheider's porches. A47970 shows one motif about
// four times, 0.68 m apart, beside the door: a spiral in a five-pointed ground,
// petals round it, slanting bars and a small grid. The next column starts half a
// repeat lower. Laid over each other the four views give every shape below. It
// is drawn in the plate's pixels, y down, 1.79 mm each, with the spiral at 0.
import * as T from 'three'
import { both } from '../../kit/kit.ts'
import { fuse, painted, slab } from '../../kit/southKit.ts'
import { facet } from './diamantaires.ts'
import { cloud, mix, shade } from './plumet.ts'

type P = [number, number]
const px = 0.00179,
  pitch = 0.528,
  drop = 0.68,
  thick = 0.009
const ground = 0xc2b3a9,
  chalk = 0xf4eee4

const line = (a: P, b: P, w: number, W = w): P[] => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  const n: P = [-(b[1] - a[1]) / l / 2, (b[0] - a[0]) / l / 2]
  return [
    [a[0] + n[0] * w, a[1] + n[1] * w],
    [a[0] - n[0] * w, a[1] - n[1] * w],
    [b[0] - n[0] * W, b[1] - n[1] * W],
    [b[0] + n[0] * W, b[1] + n[1] * W],
  ]
}
// A leaf with rounded sides, blunt at both ends.
const petal = (x: number, y: number, long: number, broad: number, lean: number): P[] =>
  Array.from({ length: 14 }, (_, k) => {
    const a = (k / 14) * Math.PI * 2
    const u = (Math.cos(a) * long) / 2,
      v = (Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 1.25 * broad) / 2
    return [x + u * Math.cos(lean) - v * Math.sin(lean), y + u * Math.sin(lean) + v * Math.cos(lean)]
  })

function motif() {
  const out: P[][] = []
  // The spiral winds in from the right, a little over two turns.
  const at = (t: number): P => {
    const a = -0.5 - t * Math.PI * 4.3,
      r = 47 - 41 * t
    return [Math.cos(a) * r, Math.sin(a) * r]
  }
  for (let k = 0; k < 44; k++) out.push(line(at(k / 44), at((k + 1.08) / 44), 12))
  // Petals above, left and lower right.
  out.push(petal(-6, -84, 76, 38, 0.02), petal(-76, -36, 86, 48, -1.15), petal(-78, 46, 92, 50, 0.95))
  out.push(petal(88, 46, 112, 50, -1.22))
  // Low gable under the spiral, which runs into the first bar.
  out.push(line([-104, 152], [-8, 88], 17), line([-8, 88], [58, 112], 17, 13))
  // A thick angle to the right.
  out.push(
    [
      [142, -152],
      [152, -112],
      [92, -66],
      [56, -72],
      [50, -92],
    ],
    [
      [50, -92],
      [78, -82],
      [112, -30],
      [98, -18],
      [82, -26],
    ],
  )
  // Slanting bars.
  out.push(line([-100, -236], [-46, -108], 17), line([-84, -222], [-14, -104], 12))
  out.push(line([-52, -212], [36, -94], 10), line([-36, -190], [44, -84], 7))
  // The grid, 4 by 4, with a few squares filled.
  for (let k = 0; k < 5; k++) {
    out.push(line([-14 + k * 38, -298 + (k ? 0 : 38)], [-14 + k * 38, k < 1 ? -196 : -158], 10))
    out.push(line([k > 3 ? 14 : -18, -296 + k * 34], [142, -296 + k * 34], 10))
  }
  for (const [x, y] of [
    [81, -177],
    [119, -279],
    [5, -245],
  ] as P[])
    out.push([
      [x - 17, y - 15],
      [x + 17, y - 15],
      [x + 17, y + 15],
      [x - 17, y + 15],
    ])
  return out
}

// Keeps the part of a convex outline inside a box.
function clip(q: P[], [l, b, r, t]: [number, number, number, number]) {
  for (const [axis, edge, way] of [
    [0, l, 1],
    [0, r, -1],
    [1, b, 1],
    [1, t, -1],
  ] as const) {
    const out: P[] = []
    q.forEach((p, i) => {
      const n = q[(i + 1) % q.length]
      const d = (p[axis] - edge) * way,
        e = (n[axis] - edge) * way
      if (d >= 0) out.push(p)
      if (d >= 0 !== e >= 0) {
        const f = d / (d - e)
        out.push([p[0] + (n[0] - p[0]) * f, p[1] + (n[1] - p[1]) * f])
      }
    })
    q = out
    if (q.length < 3) return []
  }
  return q
}

// Raised plaster: a flat face with a chamfer down to the ground.
function raised(q: P[], z: number) {
  const area = q.reduce(
    (s, p, i) => s + p[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * p[1],
    0,
  )
  if (Math.abs(area) < 4e-5) return []
  if (area < 0) q = [...q].reverse()
  const m = q.reduce((s, p) => [s[0] + p[0] / q.length, s[1] + p[1] / q.length], [0, 0])
  const tone = shade(chalk, 0.95 + 0.07 * cloud(m[0] * 9, m[1] * 9))
  const top = q.map(([x, y]): P => {
    const l = Math.hypot(x - m[0], y - m[1]) || 1,
      f = Math.max(0.75, 1 - 0.0025 / l)
    return [m[0] + (x - m[0]) * f, m[1] + (y - m[1]) * f]
  })
  const parts = [
    facet(
      top.map(([x, y]) => [x, y, z + thick]),
      tone,
    ),
  ]
  q.forEach((p, i) => {
    const j = (i + 1) % q.length
    parts.push(
      facet(
        [
          [...p, z],
          [...q[j], z],
          [...top[j], z + thick],
          [...top[i], z + thick],
        ],
        shade(tone, 0.93),
      ),
    )
  })
  return parts
}

const [side, head, jamb, lintel, dado] = [1.36, 3.02, 0.775, 2.41, 0.43]

export function porchWall() {
  const mottled = (x: number, y: number) =>
    mix(shade(ground, 0.93), shade(ground, 1.06), cloud(x * 3.1 + 4, y * 2.7))
  const parts: T.BufferGeometry[] = [
    // Plain foot below the pattern.
    slab(-1.06, 0.1, 0.004, 0.6, dado - 0.1, 0.008, 0xd9d1c5),
    slab(1.06, 0.1, 0.004, 0.6, dado - 0.1, 0.008, 0xd9d1c5),
  ]
  // The ground in small squares so its tone can vary.
  const n = 14
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const [w, h] = [(2 * side) / n, (head - dado) / n]
      parts.push(slab(-side + (i + 0.5) * w, dado + j * h, 0, w, h, 0.006, (x, y) => mottled(x, y)))
    }
  const shapes = motif()
  const fields: [number, number, number, number][] = [
    [-side, dado, -jamb, lintel],
    [jamb, dado, side, lintel],
    [-side, lintel, side, head],
  ]
  for (let c = -5; c <= 1; c++)
    for (let r = -1; r < 6; r++) {
      const x = 0.94 + c * pitch,
        y = 0.62 + r * drop + (c % 2 ? drop / 2 : 0)
      for (const q of shapes) {
        const placed = q.map(([u, v]): P => [x + u * px, y - v * px])
        for (const f of fields) {
          // The name stands on a clear patch above the door.
          const cut = clip(placed, f)
          if (!cut.length) continue
          const mx = cut.reduce((s, p) => s + p[0], 0) / cut.length,
            my = cut.reduce((s, p) => s + p[1], 0) / cut.length
          if (Math.abs(mx) < 0.27 && my < 2.56 && f[1] === lintel) continue
          parts.push(...raised(cut, 0.003))
        }
      }
    }
  return fuse(...parts)
}

// Square letters 93 mm high, the ends of the E turned in. A47970.
const letters: Record<string, [number, number, number, number][]> = {
  E: [
    [0, 0, 0, 1],
    [0, 0, 1, 0],
    [0, 0.5, 0.8, 0.5],
    [0, 1, 1, 1],
    [1, 0, 1, 0.24],
    [1, 0.76, 1, 1],
  ],
  N: [
    [0, 0, 0, 1],
    [1, 0, 1, 1],
    [0, 1, 1, 0],
  ],
  T: [
    [0, 1, 1, 1],
    [0.5, 0, 0.5, 1],
  ],
  R: [
    [0, 0, 0, 1],
    [0, 1, 1, 1],
    [1, 0.45, 1, 1],
    [0, 0.45, 1, 0.45],
    [0.45, 0.45, 1, 0],
  ],
}

// A glazed door in dark metal. A47970 and A45591S both show a narrow light and
// a heavy stile on the side toward the avenue.
export function porchDoor(i: number) {
  const parts: T.BufferGeometry[] = []
  const dark = 0x4a4b4b
  const add = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) =>
    parts.push(slab(-i * x, y, z, w, h, d, c))
  for (const k of both) add(k * 0.765, 0.02, 0.035, 0.045, 2.27, 0.07, dark)
  add(0, 2.245, 0.035, 1.53, 0.045, 0.07, dark)
  add(0, 0.02, 0.035, 1.5, 0.13, 0.05, dark)
  // Fixed light, post, and the hanging stile of the leaf with a gap between.
  add(0.555, 0.15, 0.035, 0.035, 2.1, 0.06, dark)
  add(0.507, 0.15, 0.037, 0.045, 2.1, 0.045, shade(dark, 1.15))
  add(-0.715, 0.15, 0.037, 0.05, 2.1, 0.045, shade(dark, 1.15))
  add(-0.1, 2.19, 0.037, 1.2, 0.05, 0.045, shade(dark, 1.15))
  // Pull bar and hinges.
  add(-0.63, 0.85, 0.1, 0.022, 0.5, 0.022, 0xb9b4a6)
  for (const y of [0.9, 1.3]) add(-0.65, y, 0.075, 0.06, 0.022, 0.05, 0xb9b4a6)
  for (const y of [0.35, 1.1, 1.95]) add(0.532, y, 0.07, 0.022, 0.12, 0.022, 0x77766e)
  parts.push(slab(0, 0, 0.02, 2.7, 0.03, 0.16, 0xb9b1a2))
  ;[...'ENTREE'].forEach((c, k) => {
    for (const [a, b, A, B] of letters[c]) {
      const x = -0.2275 + k * 0.081,
        w = 0.05
      const q = line([x + a * w, 2.335 + b * 0.08], [x + A * w, 2.335 + B * 0.08], 0.0115)
      const l = Math.hypot(A - a, B - b)
      const [ux, uy] = [((A - a) / l) * 0.0065, ((B - b) / l) * 0.0065]
      q[0] = [q[0][0] - ux, q[0][1] - uy]
      q[1] = [q[1][0] - ux, q[1][1] - uy]
      q[2] = [q[2][0] + ux, q[2][1] + uy]
      q[3] = [q[3][0] + ux, q[3][1] + uy]
      const s = new T.Shape(q.map((p) => new T.Vector2(...p)))
      const g = new T.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }).translate(0, 0, 0.004)
      parts.push(painted(g, 0x2b2a29))
    }
  })
  return fuse(...parts)
}

// Dark room behind the pane, which district.ts hangs with the other shop glass.
export function porchGlass() {
  const g = slab(0, 0.15, 0.012, 1.5, 2.1, 0.01, 0x232527)
  return g
}
