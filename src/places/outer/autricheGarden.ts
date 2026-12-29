import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import {
  bed,
  floor,
  glass,
  mast,
  onTerrace,
  organStep,
  plinths,
  tables,
  trees,
  tubs,
} from './autrichePlan.ts'
import { shrub } from './shrub.ts'

// Evergreens, cane chairs, white tables and parasols of the Austrian court and café, after plate
// II-69 and the photographs of the café terrace and of the glass house.
const laurel = [0x26391f, 0x31482a, 0x3d5733, 0x4b663e, 0x5f7a4d]
const cane = 0xb0966c
const wood = 0x54442f
const linen = 0xf0ebdf
const earth = 0x3d2f24

const level = (x: number, z: number) => (onTerrace(x, z) ? floor : 0)
function tub(f: Form, x: number, y: number, z: number, r = 0.25, h = 0.42) {
  f.use('wood', wood)
  const sides = 14
  for (let i = 0; i < sides; i++) {
    const [a, b] = [(i / sides) * 2 * Math.PI + 0.004, ((i + 1) / sides) * 2 * Math.PI - 0.004]
    const at = (e: number, k: number, u: number): XYZ => [
      x + Math.sin(e) * r * k,
      y + u,
      z + Math.cos(e) * r * k,
    ]
    f.use('wood', wood, f.vary(0.14))
    f.quad(at(a, 0.86, 0), at(b, 0.86, 0), at(b, 1, h), at(a, 1, h))
    f.quad(at(a, 1, h), at(b, 1, h), at(b, 0.88, h), at(a, 0.88, h))
    f.quad(at(b, 0.88, h - 0.06), at(a, 0.88, h - 0.06), at(a, 0.88, h), at(b, 0.88, h))
  }
  f.use('metal', 0x3a3733)
  for (const t of [0.18, 0.78])
    f.lathe(
      x,
      z,
      [
        [y + h * t, r * (0.87 + 0.14 * t)],
        [y + h * t + 0.025, r * (0.875 + 0.14 * t)],
      ],
      18,
    )
  f.use('wood', earth)
  f.lathe(
    x,
    z,
    [
      [y + h - 0.05, r * 0.88],
      [y + h - 0.04, 0],
    ],
    14,
  )
}
function greens(f: Form) {
  for (const { x, z, kind, h, r } of tubs) {
    const raised = x > organStep.l && x < organStep.r && z > organStep.n && z < 23.7
    const y = level(x, z) + (raised ? organStep.h : 0)
    if (kind === 'bush') {
      shrub(f, {
        x,
        z,
        y,
        rx: r,
        rz: r * 0.8,
        h,
        square: 2.2,
        crown: 0.6,
        foot: 0.8,
        leaf: 0.075,
        density: 520,
        colours: laurel,
      })
      continue
    }
    tub(f, x, y, z)
    if (kind === 'cone') {
      // A tall bay clipped to a point, a little ragged.
      const n = 7
      for (let i = 0; i < n; i++) {
        const t = i / n
        const w = r * (1 - 0.82 * t)
        shrub(f, {
          x: x + 0.03 * Math.sin(i * 2.3),
          z: z + 0.03 * Math.cos(i * 1.9),
          y: y + 0.36 + (h - 0.4) * t * 0.96,
          rx: w,
          rz: w,
          h: ((h - 0.4) / n) * 1.5,
          square: 2.2,
          crown: 0.55,
          foot: 0.85,
          leaf: 0.055,
          density: 620,
          colours: laurel,
        })
      }
    } else {
      f.use('wood', 0x5a4a38)
      f.tube(
        [
          [x, y + 0.3, z],
          [x + 0.015, y + 0.9, z],
          [x, y + h - r, z],
        ],
        0.028,
        7,
      )
      shrub(f, {
        x,
        z,
        y: y + h - 1.55 * r,
        rx: r,
        rz: r,
        h: 1.55 * r,
        square: 2.1,
        crown: 0.6,
        foot: 0.55,
        leaf: 0.085,
        density: 560,
        colours: laurel,
      })
    }
  }
  // Bowls of rough cast stone with leaves and faces, on the blocks by the covered way.
  for (const [a, b] of plinths) {
    const [x, z] = [(a + b) / 2, 14.66]
    f.use('stone', 0xb3a994)
    f.lathe(
      x,
      z,
      [
        [0.54, 0.2],
        [0.57, 0.22],
        [0.68, 0.33],
        [0.84, 0.39],
        [0.95, 0.385],
        [0.97, 0.41],
        [1.0, 0.41],
        [1.0, 0.35],
        [0.93, 0.34],
      ],
      28,
      0.02,
      9,
    )
    for (let i = 0; i < 150; i++) {
      // Knots of the relief, which no picture shows sharply.
      const e = f.random() * 2 * Math.PI
      const y = 0.62 + 0.3 * f.random()
      const r = 0.29 + 0.11 * Math.sqrt((y - 0.58) / 0.36)
      f.at(x + Math.sin(e) * r, y, z + Math.cos(e) * r, (-e * 180) / Math.PI, () => {
        const s = 0.022 + 0.022 * f.random()
        const c: XYZ = [0, 0, 0.016]
        for (let k = 0; k < 5; k++) {
          const p = (q: number): XYZ => [
            s * Math.cos(q * 1.2566),
            s * 1.3 * Math.sin(q * 1.2566),
            -0.004,
          ]
          f.tri(c, p(k), p(k + 1))
        }
      })
    }
    shrub(f, {
      x,
      z,
      y: 0.92,
      rx: 0.6,
      rz: 0.5,
      h: 0.6,
      square: 2,
      crown: 0.7,
      foot: 0.8,
      leaf: 0.07,
      density: 900,
      colours: laurel,
    })
  }
}
// The bed inside the west parapet: hydrangeas over a low kerb, with shrubs behind.
function border(f: Form) {
  const { l, r, n, s } = bed
  f.use('stone', 0xcbc2b2)
  f.box(r - 0.06, floor, (n + s) / 2, 0.12, 0.22, s - n, 0.012)
  f.box((l + r) / 2, floor, s - 0.06, r - l, 0.22, 0.12, 0.012)
  f.use('wood', earth)
  f.box((l + r) / 2, floor, (n + s) / 2, r - l - 0.1, 0.17, s - n - 0.1)
  const leaves = [0x3a5a2c, 0x476b36, 0x567c43, 0x6b9152]
  for (let z = n + 0.4; z < s - 0.3; z += 0.62) {
    const x = r - 0.42 + 0.12 * Math.sin(z * 5)
    const h = 0.42 + 0.14 * f.random()
    shrub(f, {
      x,
      z,
      y: floor + 0.12,
      rx: 0.34,
      rz: 0.36,
      h,
      square: 2,
      crown: 0.7,
      foot: 0.8,
      leaf: 0.1,
      density: 330,
      colours: leaves,
    })
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + z
      const d = 0.27 * Math.sqrt((i + 0.5) / 7)
      f.ball(
        x + d * Math.cos(a),
        floor + 0.14 + h * (1.02 - 0.6 * d),
        z + d * Math.sin(a),
        0.075 + 0.02 * f.random(),
        90,
        [0xe8dfe6, 0xdcc3d2, 0xd3a9c0, 0xefe9e2],
        0.026,
        0.8,
      )
    }
    if (Math.floor(z * 1.7) % 2)
      shrub(f, {
        x: l + 0.55,
        z,
        y: floor + 0.1,
        rx: 0.42,
        rz: 0.44,
        h: 0.5 + 0.25 * f.random(),
        square: 2.1,
        crown: 0.6,
        foot: 0.75,
        leaf: 0.07,
        density: 420,
        colours: laurel,
      })
  }
}
// Inside the glass house stood exotic plants and cane chairs. The photograph shows only their
// outline, up to the roof, so which plants these were is a guess: palms, ferns and climbers.
function winterGarden(f: Form) {
  const { l, r, n, s } = glass
  f.use('wood', earth)
  for (const [z, d] of [
    [n + 0.75, 1.1],
    [s - 0.7, 1],
  ])
    f.box((l + r) / 2, floor, z, r - l - 0.6, 0.26, d)
  const greens = [0x2f5527, 0x3f6a33, 0x528043, 0x6b9a55]
  for (let x = l + 0.8, i = 0; x < r - 0.6; x += 1.05, i++)
    for (const z of [n + 0.75, s - 0.72]) {
      const tall = 0.7 + 1.1 * f.random()
      if ((i + (z > n + 2 ? 1 : 0)) % 3)
        shrub(f, {
          x: x + 0.3 * f.random(),
          z,
          y: floor + 0.2,
          rx: 0.5,
          rz: 0.42,
          h: tall,
          square: 2,
          crown: 0.65,
          foot: 0.7,
          leaf: 0.13,
          density: 260,
          colours: greens,
        })
      else palm(f, x, floor + 0.2, z, 1.9 + 1.7 * f.random())
    }
  for (const [x, z, turn] of [
    [1.2, 37.3, 40],
    [2.4, 37.9, -150],
    [5.4, 37.2, 100],
    [6.5, 37.8, -60],
  ])
    chair(f, x, floor, z, turn)
  table(f, 1.9, floor, 37.1, 12)
}
// A palm with a rough stem and long arching fronds of narrow leaflets.
function palm(f: Form, x: number, y: number, z: number, h: number) {
  f.use('wood', 0x6b5238)
  f.tube(
    [
      [x, y, z],
      [x + 0.05, y + h * 0.4, z],
      [x + 0.02, y + h * 0.72, z],
    ],
    (t) => 0.075 - 0.02 * t,
    9,
  )
  const top: XYZ = [x + 0.02, y + h * 0.72, z]
  const fronds = 13
  for (let i = 0; i < fronds; i++) {
    const a = i * 2.4
    const long = 1.05 + 0.35 * f.random()
    const up = 0.75 - 0.5 * (i / fronds)
    const at = (t: number): XYZ => {
      const d = long * t * Math.cos(up * 0.9)
      return [
        top[0] + d * Math.cos(a),
        top[1] + long * (up * 1.25 * t - 0.95 * t * t),
        top[2] + d * Math.sin(a),
      ]
    }
    f.use('leaf', 0x5c7a3f)
    f.tube([at(0), at(0.3), at(0.6), at(1)], (t) => 0.011 - 0.008 * t, 5)
    for (let k = 2; k <= 22; k++) {
      const t = k / 22
      const p = at(t)
      const size = 0.34 * Math.sin(Math.PI * (0.15 + 0.8 * t))
      for (const side of [-1, 1]) {
        const [dx, dz] = [-Math.sin(a) * side, Math.cos(a) * side]
        const tip: XYZ = [
          p[0] + size * (0.75 * dx + 0.5 * Math.cos(a)),
          p[1] - size * 0.35,
          p[2] + size * (0.75 * dz + 0.5 * Math.sin(a)),
        ]
        const w = 0.016
        f.use('leaf', [0x3f6b2f, 0x4f7d3a, 0x628e48][k % 3], f.vary(0.1))
        f.tri(
          [p[0] + w * Math.cos(a), p[1], p[2] + w * Math.sin(a)],
          [p[0] - w * Math.cos(a), p[1], p[2] - w * Math.sin(a)],
          tip,
        )
      }
    }
  }
}
// The round iron grid about the foot of a tree, an open pattern of bars and rings.
function treeGrid(f: Form, x: number, z: number, y: number) {
  f.use('metal', 0x8f8d86)
  const bars = 36
  for (let i = 0; i < bars; i++) {
    const a = (i / bars) * 2 * Math.PI
    f.bar(
      [x + 0.42 * Math.cos(a), y + 0.012, z + 0.42 * Math.sin(a)],
      [x + 1.02 * Math.cos(a), y + 0.012, z + 1.02 * Math.sin(a)],
      0.024,
      0.02,
    )
  }
  for (const r of [0.42, 0.62, 0.82, 1.02])
    for (let i = 0; i < 36; i++) {
      const [a, b] = [(i / 36) * 2 * Math.PI, ((i + 1) / 36) * 2 * Math.PI]
      f.bar(
        [x + r * Math.cos(a), y + 0.013, z + r * Math.sin(a)],
        [x + r * Math.cos(b), y + 0.013, z + r * Math.sin(b)],
        0.026,
        0.02,
      )
    }
}
// A tub chair of open canework: hoops, a lattice of split cane, bound legs.
export function chair(f: Form, x: number, y: number, z: number, bearing: number) {
  f.at(x, y, z, bearing, () => {
    const seat = 0.43
    // The back runs round from arm to arm, higher behind.
    const rim = (t: number): XYZ => {
      const a = Math.PI * (t * 1.16 - 0.08)
      return [
        -0.29 * Math.cos(a),
        0.66 + 0.2 * Math.sin(Math.min(Math.PI, Math.max(0, a))) ** 1.5,
        0.12 - 0.36 * Math.sin(a),
      ]
    }
    const base = (t: number): XYZ => {
      const p = rim(t)
      return [p[0] * 0.86, seat, p[2] * 0.86 + 0.01]
    }
    const n = 18
    f.use('wood', cane)
    f.tube(
      Array.from({ length: n + 1 }, (_, i) => rim(i / n)),
      0.017,
      6,
    )
    f.tube(
      Array.from({ length: n + 1 }, (_, i) => {
        const [a, b, c] = rim(i / n)
        return [a * 0.97, b - 0.05, c * 0.97] as XYZ
      }),
      0.009,
      5,
    )
    f.tube(
      Array.from({ length: n + 1 }, (_, i) => base(i / n)),
      0.012,
      5,
    )
    f.use('wood', cane, 1.12)
    const mix = (p: XYZ, q: XYZ, k: number): XYZ => [
      p[0] + (q[0] - p[0]) * k,
      p[1] + (q[1] - p[1]) * k,
      p[2] + (q[2] - p[2]) * k,
    ]
    for (let i = -3; i < 16; i++)
      for (const d of [3, -3]) {
        const at = (k: number) => {
          const t = (i + (d > 0 ? 0 : 3) + d * k) / 16
          return t < 0 || t > 1 ? undefined : mix(base(t), rim(t), k * 0.94)
        }
        let last = at(0)
        for (let k = 1; k <= 3; k++) {
          const next = at(k / 3)
          if (last && next) f.bar(last, next, 0.007, 0.006)
          last = next
        }
      }
    f.use('weave', 0xbda67f)
    f.lathe(
      0,
      -0.03,
      [
        [seat - 0.05, 0.25],
        [seat - 0.03, 0.272],
        [seat, 0.268],
        [seat + 0.008, 0.24],
        [seat + 0.012, 0],
      ],
      18,
    )
    f.use('wood', cane, 0.92)
    for (const [a, b] of [
      [-0.21, 0.15],
      [0.21, 0.15],
      [-0.18, -0.2],
      [0.18, -0.2],
    ]) {
      f.tube(
        [
          [a, seat - 0.02, b],
          [a * 1.1, 0, b * 1.12],
        ],
        0.016,
        6,
      )
      f.tube(
        [
          [a * 1.04, 0.16, b * 1.05],
          [0, 0.3, 0],
          [-a * 1.04, 0.16, -b * 1.05],
        ],
        0.009,
        5,
      )
    }
    for (const s of [-1, 1])
      f.tube(
        [
          [s * 0.28, 0.63, 0.13],
          [s * 0.21, seat, 0.15],
        ],
        0.014,
        6,
      )
  })
}
export function table(f: Form, x: number, y: number, z: number, turn: number) {
  f.at(x, y, z, turn, () => {
    const [w, top] = [0.4, 0.74]
    f.use('wood', wood)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) f.box(a * 0.32, 0, b * 0.32, 0.04, top - 0.02, 0.04)
    // The cloth falls in soft folds and hangs lowest at the corners.
    f.use('leaf', linen)
    f.quad([-w, top, w], [w, top, w], [w, top, -w], [-w, top, -w])
    for (let k = 0; k < 4; k++)
      f.at(0, 0, 0, k * 90, () => {
        const n = 14
        const at = (i: number, low: boolean): XYZ => {
          const t = (i / n) * 2 - 1
          const drop = 0.24 + 0.15 * Math.abs(t) ** 3
          const fold = 0.018 * Math.sin(i * 1.9 + k * 2) + 0.03 + 0.03 * Math.abs(t) ** 4
          return low
            ? [t * (w + 0.03 + 0.025 * Math.abs(t) ** 6), top - drop, w + fold]
            : [t * w, top, w]
        }
        for (let i = 0; i < n; i++) {
          f.use('leaf', linen, 0.93 + 0.07 * Math.sin(i * 1.9 + k * 2))
          f.quad(at(i, true), at(i + 1, true), at(i + 1, false), at(i, false))
          f.quad(at(i + 1, true), at(i, true), at(i, false), at(i + 1, false))
        }
      })
    // A jug with a few flowers.
    f.use('glaze', 0x5c6f75)
    f.lathe(
      0.08,
      -0.05,
      [
        [top, 0.035],
        [top + 0.05, 0.055],
        [top + 0.1, 0.045],
        [top + 0.14, 0.03],
        [top + 0.16, 0.036],
      ],
      14,
    )
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      const p: XYZ = [0.08 + 0.06 * Math.cos(a), top + 0.24 + 0.03 * (i % 3), -0.05 + 0.06 * Math.sin(a)]
      f.use('leaf', 0x55703f)
      f.bar([0.08, top + 0.15, -0.05], p, 0.004)
      f.ball(p[0], p[1], p[2], 0.017, 10, [0xd9b13e, 0xe6c766, 0xd98a3b], 0.022)
    }
  })
}
// A big parasol of twelve ribs in bands of white, with a scalloped edge.
export function parasol(f: Form, x: number, y: number, z: number, turn: number, second = 0xd9cfb9) {
  f.at(x, y, z, turn, () => {
    f.use('wood', 0x8c7654)
    f.tube(
      [
        [0, 0, 0],
        [0, 2.62, 0],
      ],
      0.022,
      8,
    )
    f.use('metal', 0x55514a)
    f.lathe(
      0,
      0,
      [
        [0, 0.22],
        [0.05, 0.22],
        [0.07, 0.05],
        [0.3, 0.035],
      ],
      18,
    )
    const ribs = 12
    const [r, crown, rim] = [1.22, 2.58, 2.08]
    const at = (e: number, t: number): XYZ => {
      // The cloth sinks a little between the ribs.
      const between = Math.abs((((e * ribs) / (2 * Math.PI)) % 1) - 0.5) * 2
      const q = r * t * (0.955 + 0.045 * between)
      return [q * Math.sin(e), rim + (crown - rim) * (1 - t ** 1.7), q * Math.cos(e)]
    }
    const parts = 6
    for (let i = 0; i < ribs * parts; i++) {
      const [a, b] = [(i / (ribs * parts)) * 2 * Math.PI, ((i + 1) / (ribs * parts)) * 2 * Math.PI]
      f.use('leaf', i % 2 ? 0xf3efe4 : second)
      for (let k = 0; k < 6; k++) {
        const [t, u] = [Math.max(k, 0.001) / 6, (k + 1) / 6]
        const [p, q, v, w] = [at(a, u), at(b, u), at(b, t), at(a, t)]
        // Rounded like taut cloth, so that no facet shows. The finish is seen from both sides.
        const n = (e: number, k: number) => {
          const fall = ((crown - rim) * 1.7 * k ** 0.7) / r
          return new Vector3(fall * Math.sin(e), 1, fall * Math.cos(e)).normalize()
        }
        f.tri(p, q, v, [n(a, u), n(b, u), n(b, t)])
        f.tri(p, v, w, [n(a, u), n(b, t), n(a, t)])
      }
      const hang = (e: number): XYZ => {
        const s = ((e * ribs) / (2 * Math.PI)) % 1
        const p = at(e, 1)
        return [p[0] * 1.01, p[1] - 0.08 - 0.07 * Math.sin(Math.PI * s), p[2] * 1.01]
      }
      const [h, g] = [hang(a + 1e-6), hang(b - 1e-6)]
      const [m, o] = [a, b].map((e) => new Vector3(Math.sin(e), 0.12, Math.cos(e)))
      f.tri(h, g, at(b, 1), [m, o, o])
      f.tri(h, at(b, 1), at(a, 1), [m, o, m])
    }
    f.use('wood', 0x8c7654)
    for (let i = 0; i < ribs; i++) {
      const e = (i / ribs) * 2 * Math.PI
      const [p, q] = [at(e, 0.55), at(e, 0.99)]
      f.bar([0, 1.95, 0], [p[0], p[1] - 0.012, p[2]], 0.01)
      f.bar([p[0], p[1] - 0.012, p[2]], [q[0], q[1] - 0.012, q[2]], 0.01)
    }
    f.lathe(
      0,
      0,
      [
        [2.58, 0.05],
        [2.62, 0.045],
        [2.68, 0.02],
        [2.74, 0.028],
        [2.77, 0],
      ],
      12,
    )
  })
}
export function autricheGarden(f: Form) {
  greens(f)
  border(f)
  winterGarden(f)
  for (const [x, z] of trees.slice(5)) treeGrid(f, x, z, level(x, z))
  flagMast(f)
  tables.forEach(([x, z, shade], i) => {
    const turn = 17 * i + 8
    const y = level(x, z)
    table(f, x, y, z, turn)
    if (shade) parasol(f, x + 0.62, y, z - 0.5, 23 * i)
    const count = i % 3 ? 2 : 3
    for (let k = 0; k < count; k++) {
      const a = ((turn + 20 + (k * 360) / count + 24 * f.random()) * Math.PI) / 180
      const d = 0.66 + 0.12 * f.random()
      chair(
        f,
        x + d * Math.sin(a),
        y,
        z + d * Math.cos(a),
        -(a * 180) / Math.PI + (f.random() - 0.5) * 30,
      )
    }
  })
}
// Dark and pale bands of about 0.8 m, as the photograph from the air shows them. The black and
// white plate does not tell the dark colour, so the red of the Austrian flag is inferred.
function flagMast(f: Form) {
  const { x, z, top } = mast
  const bands = 8
  const high = (top - floor) / bands
  const r = (i: number) => 0.075 - 0.004 * i
  for (let i = 0; i < bands; i++) {
    f.use('wood', i % 2 ? 0xd8d2c4 : 0x8e3a30)
    f.lathe(
      x,
      z,
      [
        [floor + i * high, r(i)],
        [floor + (i + 1) * high, r(i + 1)],
      ],
      16,
    )
  }
  f.use('wood', 0xd8d2c4)
  f.lathe(
    x,
    z,
    [
      [top, 0.045],
      [top + 0.03, 0.08],
      [top + 0.09, 0.09],
      [top + 0.15, 0.06],
      [top + 0.17, 0],
    ],
    16,
  )
}
