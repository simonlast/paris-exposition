import { grow } from '../../plants/bedding.ts'
import type { Form } from '../cours/form.ts'
import { chair } from '../../kit/furniture/index.ts'
import { folding } from './aubergeGarden.ts'
import { hall, pillar, pillars, tables } from './boulangeriePlan.ts'

// Tables, chairs, price cards and pots before the bakery, from A47999.
const level = (z: number) => (z > hall.kerb ? hall.floor : 0)
export const pots: readonly (readonly [x: number, y: number, z: number, r: number])[] = [
  [-32.38, 1.74, 2.5, 0.09],
  [-41.4, 1.76, 1.31, 0.1],
]
export function furniture(f: Form) {
  for (const [x, z, turn, kind] of tables)
    f.at(x, level(z), z, turn, () => (kind === 'round' ? round(f) : folding(f)))
  for (const [x, z, turn, kind] of tables)
    if (kind === 'cloth') f.at(x, level(z), z, turn, () => cloth(f))
  stand(f)
  // A little bench for the pot, on the coping of the parapet of Ti Breiz.
  f.use('oak', 0x4b3d30)
  f.board([1, 0, 0], () => f.box(-41.4, 1.69, 1.31, 0.92, 0.07, 0.22, 0.008))
  f.board([0, 1, 0], () => {
    for (const s of [-0.34, 0.08]) f.box(-41.4 + s, 1.575, 1.31, 0.055, 0.12, 0.18, 0.005)
  })
  for (const [x, z, y] of [
    [-36.52, 0.9, 0.748],
    [-35.5, 2.42, 0.748],
  ] as const)
    f.at(x, y + level(z), z, 0, () => glass(f))
  // Cards with prices on the pillars. A47999 is too small to read more than the figures.
  const pin = (i: number, bearing: number, y: number, w: number, h: number, figure = '') => {
    const [x, z] = pillars[i]
    const a = (bearing * Math.PI) / 180
    const r = pillar.r + 0.008 + (w * w) / (8 * pillar.r)
    f.at(x + r * Math.sin(a), 0, z + r * Math.cos(a), -bearing, () => price(f, y, w, h, figure))
  }
  pin(1, 196, 1.66, 0.2, 0.56)
  pin(1, 218, 1.6, 0.3, 0.2, '4')
  pin(1, 246, 1.8, 0.36, 0.22, '4')
  // It hangs past the edge of its pillar, a little askew.
  pin(0, 182, 1.93, 0.36, 0.36, '10')
  // One leans on the third step of the stand.
  f.at(-32.08, 1.155, 2.44, -236, () => price(f, 0, 0.21, 0.31, '1'), -0.16)
}
// A wine glass on its stem.
function glass(f: Form) {
  f.use('glass', 0xb9bfbd)
  f.lathe(
    0,
    0,
    [
      [0.001, 0.034],
      [0.006, 0.03],
      [0.011, 0.005],
      [0.075, 0.004],
      [0.085, 0.018],
      [0.105, 0.032],
      [0.13, 0.036],
      [0.16, 0.031],
      [0.16, 0.028],
      [0.115, 0.001],
    ],
    20,
  )
}
// A price card tacked to the plaster. Lines of print too small to read are thin bars.
function price(f: Form, y: number, w: number, h: number, figure: string) {
  f.use('stucco', 0xe2d9c4)
  f.box(0, y, 0.01, w, h, 0.012, 0.002)
  f.use('oak', 0x54382c)
  const lines = figure ? (h > 0.3 ? 3 : 1) : 9
  const top = y + h - 0.045
  const step = figure ? 0.055 : (h - 0.08) / lines
  for (let i = 0; i < lines; i++) {
    const long = w * (0.62 + 0.2 * f.random())
    f.box(0, top - i * step - 0.008, 0.0165, long, figure ? 0.022 : 0.013, 0.002)
  }
  // The figures 1, 0 and 4 as brush strokes.
  const tall = h > 0.3 ? 0.13 : 0.09
  const strokes: Record<string, number[][]> = {
    '1': [[0.5, 0, 0.5, 1]],
    '4': [
      [0.62, 0, 0.62, 1],
      [0.62, 1, 0.08, 0.32],
      [0.08, 0.32, 0.95, 0.32],
    ],
    '0': Array.from({ length: 12 }, (_, i) => {
      const at = (k: number) => [
        0.5 + 0.36 * Math.cos((k * Math.PI) / 6),
        0.5 + 0.44 * Math.sin((k * Math.PI) / 6),
      ]
      return [...at(i), ...at(i + 1)]
    }),
  }
  const wide = tall * 0.62
  ;[...figure].forEach((c, i) => {
    const x = (i - figure.length / 2) * wide
    for (const [a, b, u, v] of strokes[c])
      f.bar(
        [x + a * wide, y + 0.03 + b * tall, 0.017],
        [x + u * wide, y + 0.03 + v * tall, 0.017],
        0.014,
        0.003,
      )
  })
}
// A stepped stand of boards.
function stand(f: Form) {
  const [x, z] = [-32.38, 2.5]
  const tiers = [
    [0.44, 1.3],
    [0.8, 1.05],
    [1.12, 0.84],
    [1.44, 0.7],
    [1.7, 0.5],
  ]
  f.use('oak', 0x54483a)
  for (const [i, [y, w]] of tiers.entries()) {
    f.board([1, 0, 0], () => f.box(x, y, z - 0.18 + i * 0.08, w, 0.035, 0.22, 0.005))
  }
  f.board([0, 1, 0], () => {
    for (const s of [-1, 1])
      for (const [i, [y, w]] of tiers.entries())
        f.box(x + s * (w / 2 - 0.05), 0.02, z - 0.18 + i * 0.08, 0.035, y - 0.02, 0.035, 0.004)
  })
}
function round(f: Form) {
  f.use('zinc', 0xa9aaa6)
  f.lathe(
    0,
    0,
    [
      [0.715, 0],
      [0.715, 0.37],
      [0.72, 0.38],
      [0.735, 0.38],
      [0.74, 0.37],
      [0.741, 0],
    ],
    36,
  )
  f.use('metal', 0x3c3f3e)
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 + 0.4
    f.tube(
      [
        [0.26 * Math.cos(a), 0.71, 0.26 * Math.sin(a)],
        [0.05 * Math.cos(a), 0.42, 0.05 * Math.sin(a)],
        [0.32 * Math.cos(a), 0.01, 0.32 * Math.sin(a)],
      ],
      0.011,
      8,
    )
  }
}
// A white cloth over a folding table. It hangs lower and wider at the corners.
function cloth(f: Form) {
  const [w, d, y] = [0.42, 0.34, 0.745]
  const n = 14
  const line: (readonly [number, number, number])[] = []
  const sides: readonly (readonly [number, number, number, number])[] = [
    [-w, d, w, d],
    [w, d, w, -d],
    [w, -d, -w, -d],
    [-w, -d, -w, d],
  ]
  for (const [a, b, c, e] of sides)
    for (let i = 0; i < n; i++) {
      const t = i / n
      line.push([a + (c - a) * t, b + (e - b) * t, Math.abs(2 * t - 1)])
    }
  f.use('stucco', 0xd8d6cf)
  const at = (i: number, k: number) => {
    const [x, z, end] = line[i % line.length]
    const long = 0.2 + 0.09 * end ** 3
    const fold = 1 + k * (0.05 + 0.055 * Math.sin(i * 1.9) * (1 - 0.4 * end) + 0.05 * end ** 4)
    return [x * fold, y - long * k, z * fold] as const
  }
  for (let i = 0; i < line.length; i++) {
    f.tri([0, y, 0], at(i, 0), at(i + 1, 0))
    for (let k = 0; k < 3; k++) {
      const [a, b, c, e] = [at(i, (k + 1) / 3), at(i + 1, (k + 1) / 3), at(i + 1, k / 3), at(i, k / 3)]
      f.quad(a, b, c, e)
      f.quad(e, c, b, a)
    }
  }
}
export function boulangerieGarden() {
  const roll = (k: number) => Math.abs(Math.sin(k * 41.33) * 9631.7) % 1
  tables.forEach(([x, z, turn], i) => {
    for (let k = 0; k < 4; k++) {
      if (roll(i * 5 + k) < 0.12) continue
      const a = ((turn + 90 * k + 24 * (roll(i + 3 * k) - 0.5)) * Math.PI) / 180
      const out = 0.62 + 0.16 * roll(i * 3 + k)
      const [px, pz] = [x - out * Math.sin(a), z + out * Math.cos(a)]
      if (pillars.some(([p, q]) => Math.hypot(px - p, pz - q) < pillar.r + 0.3)) continue
      // None stands in the parapet of Ti Breiz.
      if (px < -40 && pz > 0.75) continue
      chair('slat', px, pz, (a * 180) / Math.PI + 26 * (roll(7 * i + k) - 0.5), level(pz))
    }
  })
  // Chairs left about on the gravel by the washrooms, where their feet stand in A47999.
  for (const [x, z, facing] of [
    [-30.83, -3.5, 96],
    [-30.7, -4.55, 158],
    [-31.4, -4.1, 20],
    [-17.9, -3.85, 78],
    [-16.8, -4.6, 118],
    [-17.4, -3.0, 95],
  ] as const)
    chair('slat', x, z, facing, 0)
  for (const [i, [x, y, z, r]] of pots.entries())
    grow('pelargonium', [{ x, y: y + r * 1.55, z, size: r * 7, turn: 1.7 + i, colour: 0xc2553a }])
}
