import type { Form, XYZ } from '../cours/form.ts'
import { letters } from '../cours/form.ts'
import { climber, grassPlot, ledge, mound } from '../gardens.ts'
import { group } from '../kit.ts'
import { chair, ellipse } from './alsace.ts'

// The ground round Ti Breiz: kerb and turf of A45689S, the row of chairs of A47993, and
// the tea terrace of A45610S, A45611S and A45612S, whose camera was solved on the house.
// Same frame as the house.
const white = [0xd9d5ca, 0xe2ded4, 0xd2cdc0, 0xdcd8cc, 0xe6e2d9]
const rust = 0x5c2d25
const clay = 0x986349
const line = 16.88
const piers = [-23.62, -25.55, -27.3, -29.05, -30.85]
const pots: [number, number, number, number][] = [
  // Along the beam, then on the steps of the low wall.
  [line, 2.32, -23.3, 0.17],
  [line, 2.32, -24.75, 0.18],
  [line, 2.33, -26.35, 0.18],
  [line, 2.34, -28.4, 0.2],
  [line, 2.36, -30.1, 0.2],
  [17.25, 0.6, -21.05, 0.2],
  [17.2, 0.6, -21.7, 0.2],
  [17.3, 0.33, -22.05, 0.11],
  [17.25, 0.33, -22.9, 0.12],
]

// Whitewashed brick: every course laid stone by stone, none quite true.
function brick(f: Form, x: number, z: number, w: number, d: number, from: number, to: number) {
  const rows = Math.round((to - from) / 0.072),
    h = (to - from) / rows
  f.use('stone', 0xb5afa2)
  f.box(x, from, z, w - 0.03, to - from, d - 0.03)
  if (Math.abs(w - d) < 0.01) {
    // A pier: four corners laid pinwheel fashion, turned about in the next course.
    const t = 0.11
    for (let j = 0; j < rows; j++)
      for (let k = 0; k < 4; k++)
        f.at(x, from + j * h, z, k * 90, () => {
          const s = j % 2 ? 1 : -1
          for (const e of [0, 1]) {
            const l = (w - t) / 2
            f.use('stone', white[Math.floor(f.random() * white.length)], f.vary(0.05))
            f.box(
              s * (-w / 2 + l * (e + 0.5)),
              0,
              w / 2 - t / 2 + 0.008 * (f.random() - 0.4),
              l - 0.007,
              h - 0.007 - 0.004 * f.random(),
              t,
              0.009,
            )
          }
        })
    return
  }
  for (let j = 0; j < rows; j++) {
    const long = Math.max(w, d),
      n = Math.max(1, Math.round(long / 0.23))
    const shift = j % 2 ? 0.5 : 0
    for (let i = 0; i < n + (shift ? 1 : 0); i++) {
      const [a, b] = [Math.max(0, i - shift) / n, Math.min(n, i + 1 - shift) / n]
      if (b - a < 0.02) continue
      const [m, l] = [(-0.5 + (a + b) / 2) * long, (b - a) * long - 0.007]
      f.use('stone', white[Math.floor(f.random() * white.length)], f.vary(0.05))
      const out = 0.012 * (f.random() - 0.3)
      if (w >= d) f.box(x + m, from + j * h, z, l, h - 0.008, d + out, 0.008)
      else f.box(x, from + j * h, z + m, w + out, h - 0.008, l, 0.008)
    }
  }
}
function pot(f: Form, x: number, y: number, z: number, r: number) {
  f.use('tile', clay, f.vary(0.08))
  const h = r * 1.75
  f.lathe(
    x,
    z,
    [
      [y, 0],
      [y, r * 0.66],
      [y + h * 0.76, r * 0.93],
      [y + h * 0.76, r * 0.93],
      [y + h * 0.77, r * 1.04],
      [y + h, r * 1.06],
      [y + h, r * 0.95],
      [y + h * 0.88, r * 0.9],
    ],
    22,
  )
  f.use('stone', 0x3d3024)
  f.lathe(
    x,
    z,
    [
      [y + h * 0.89, r * 0.91],
      [y + h * 0.9, 0],
    ],
    14,
  )
}
// Round tea table on three thin legs, painted like the chairs.
function table(f: Form, x: number, z: number) {
  f.use('metal', 0x7d3b31)
  f.lathe(
    x,
    z,
    [
      [0.7, 0],
      [0.7, 0.3],
      [0.722, 0.305],
      [0.728, 0.29],
      [0.728, 0],
    ],
    28,
  )
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 + x
    f.tube(
      [
        [x + 0.1 * Math.cos(a), 0.7, z + 0.1 * Math.sin(a)],
        [x + 0.05 * Math.cos(a), 0.4, z + 0.05 * Math.sin(a)],
        [x + 0.25 * Math.cos(a), 0, z + 0.25 * Math.sin(a)],
      ],
      0.01,
      6,
    )
  }
}

export function teaTerrace(f: Form) {
  // Low stepped wall from the grass to the first pier, on a tarred foot.
  const low: [number, number, number][] = [
    [-20.76, -21.4, 0.6],
    [-21.4, -21.9, 0.6],
    [-21.9, -23.38, 0.33],
  ]
  for (const [a, b, h] of low) brick(f, 17.2, (a + b) / 2, 0.3, a - b, 0.02, h)
  brick(f, 17.2, -21.12, 0.3, 0.26, 0.6, 0.67)
  f.use('stone', 0x3a3a3a)
  f.box(17.2, 0, -22.07, 0.38, 0.1, 2.6, 0.01)
  piers.forEach((z) => {
    brick(f, line, z, 0.44, 0.44, 0.42, 2.14)
    brick(f, line, z, 0.56, 0.56, 0, 0.42)
  })
  for (const [i, j] of [
    [1, 2],
    [2, 3],
  ]) {
    const [a, b] = [piers[i] - 0.28, piers[j] + 0.28]
    brick(f, line, (a + b) / 2, 0.34, a - b, 0, 0.3)
    // Painted trough between the piers, full of earth.
    f.use('plaster', rust)
    f.box(line + 0.12, 0.3, (a + b) / 2, 0.03, 0.25, a - b - 0.02, 0.006)
    f.box(line - 0.16, 0.3, (a + b) / 2, 0.03, 0.25, a - b - 0.02, 0.006)
    f.use('stone', 0x3d3024)
    f.box(line - 0.02, 0.3, (a + b) / 2, 0.25, 0.2, a - b - 0.02)
    // Wires for the climbers.
    f.use('metal', 0x8d8c86)
    for (let k = 1; k < 4; k++) {
      const z = a + ((b - a) * k) / 4
      f.tube(
        [
          [line, 0.5, z],
          [line, 2.14, z],
        ],
        0.003,
        4,
      )
    }
  }
  f.use('stone', 0x343434)
  f.box(line + 0.03, 0, -28.3, 0.74, 0.08, 5.9, 0.01)
  // Beam of painted boards with a row of round tile ends.
  f.use('plaster', rust)
  f.box(line, 2.14, -26.95, 0.34, 0.14, 8, 0.008)
  f.box(line + 0.18, 2.12, -26.95, 0.025, 0.18, 8, 0.005)
  for (let z = -23.08; z > -30.9; z -= 0.2)
    f.at(line + 0.193, 2.2, z, -90, () => {
      f.use('tile', 0x4d2620)
      f.slab(
        ellipse(0, 0, 0.055, 0.055, 12).map((p) => [...p]),
        0,
        0.016,
      )
    })
  for (const [x, y, z, r] of pots) pot(f, x, y - 0.03, z, r)
  // Card on the first pier.
  f.at(line + 0.232, 0, piers[0], -90, () => {
    f.use('plaster', 0xe9e5d8)
    f.box(0, 1.38, 0, 0.42, 0.3, 0.012, 0.003)
    f.use('plaster', 0x2a2826)
    letters(f, 'SALON', 0, 1.555, 0.008, 0.28, 0.065, 0.012, 0.003)
    letters(f, 'THE', 0, 1.44, 0.008, 0.19, 0.065, 0.012, 0.003)
    f.tube(
      [
        [-0.1, 1.68, 0.004],
        [0, 1.78, 0.004],
        [0.1, 1.68, 0.004],
      ],
      0.003,
      4,
    )
  })
  // Granite kerb of the little lawn, with an upright stone at its end.
  for (const [x, w] of [
    [17.62, 0.5],
    [18.12, 0.5],
  ]) {
    f.use('stone', 0xa7a298, f.vary(0.06))
    f.box(x, 0, -21.3, w - 0.01, 0.37, 0.2, 0.015)
  }
  f.box(18.58, 0, -21.4, 0.4, 0.68, 0.42, 0.02)

  // Chairs and tables of the tea room, turned about as the guests left them.
  const seats: [number, number, number][] = [
    [14.6, -23.6, 20],
    [15.6, -24.1, 260],
    [14.3, -24.9, 170],
    [12.9, -24.4, 95],
    [15.2, -26.3, 15],
    [15.9, -27, 285],
    [14.3, -27.3, 120],
    [12.2, -26.2, 40],
    [11.4, -27.4, 160],
    [13, -28.7, 30],
    [15.5, -29.1, 340],
    [14.5, -30.1, 200],
    [11.2, -24.6, 310],
  ]
  for (const [x, z, turn] of seats) chair(f, x, z, turn, 0x7e3a30)
  for (const [x, z] of [
    [14.8, -24.3],
    [15.1, -26.95],
    [12, -26.9],
    [14.2, -29.3],
    [12.1, -24.5],
  ])
    table(f, x, z)
  // The ladder against the east wall.
  f.use('wood', 0x5b4a39)
  const rail = (s: number, t: number): XYZ => [10.1 + s, 0.02 + 4.3 * t, -22.75 + 0.98 * t]
  for (const s of [-0.2, 0.2]) f.bar(rail(s, 0), rail(s, 1), 0.05, 0.07)
  for (let k = 1; k < 14; k++) f.bar(rail(-0.2, k / 14.2), rail(0.2, k / 14.2), 0.03, 0.03)

  // Before the house: a kerb of long granite stones along the road, and the chairs.
  for (let x = -8; x < 18.4;) {
    const w = 0.7 + 0.7 * f.random()
    f.use('stone', [0xaaa598, 0xb3aea1, 0xa09b8f][Math.floor(3 * f.random())], f.vary(0.06))
    f.box(x + w / 2, -0.06, 4.24 + 0.025 * f.random(), w - 0.015, 0.16 + 0.012 * f.random(), 0.26, 0.022)
    x += w
  }
  ;[
    [10.55, 3.05, 60],
    [11.3, 3.15, 25],
    [12.0, 3.1, 8],
    [13.2, 3.05, 5],
    [14.5, 2.97, 354],
    [15.2, 2.97, 8],
    [15.75, 2.95, 2],
    [16.95, 3.2, 350],
    [17.5, 3.0, 340],
    [18.0, 2.6, 330],
    [18.4, 2.1, 322],
    [18.7, 1.5, 310],
    [-1.4, 1.95, 200],
    [-0.7, 1.75, 150],
  ].forEach(([x, z, turn]) => chair(f, x, z, turn))
}

export function bretonGarden() {
  const turf = () => 0.06
  grassPlot(
    'breiz-south',
    [
      [8.5, 0.12],
      [11.86, 0.12],
      [14.2, -2.25],
      [16.62, -4.75],
      [16.62, -7.4],
      [19.1, -7.4],
      [19.15, -2],
      [18.2, 0.9],
      [16.4, 2.5],
      [13.8, 2.6],
      [10.8, 2.6],
      [8.5, 2.4],
    ],
    turf,
  )
  grassPlot(
    'breiz-road',
    [
      [16.62, -13.9],
      [16.62, -17.5],
      [14.5, -19.5],
      [17, -20.7],
      [18.6, -21.1],
      [19, -18],
      [18.8, -14.2],
    ],
    turf,
  )
  grassPlot(
    'breiz-north',
    [
      [-0.12, -0.5],
      [-0.7, 0.9],
      [-1.7, 1.55],
      [-2.7, 1.2],
      [-2.75, -9],
      [-2.7, -16.2],
      [-1.2, -17.4],
      [-0.12, -17.6],
    ],
    turf,
  )
  // Scarlet pelargoniums in the clay pots.
  for (const [x, y, z, r] of pots)
    mound(x, z, r * 0.95, {
      y: y + r * 1.5,
      rim: y + r * 1.7,
      rise: r * 1.5,
      drop: 0.08,
      flowers: 'scarlet',
    })
  // Climbers on the wires, still thin in July, and the plants at their feet.
  for (const [i, j] of [
    [1, 2],
    [2, 3],
  ])
    group(line, 0, (piers[i] + piers[j]) / 2, -90, () => {
      for (const u of [-0.3, 0.24]) climber(u, 0.52, 0, 0.26, 1.75 - 0.9 * Math.abs(u), 0.1)
      ledge(0, 0.52, -0.02, 0.95, { depth: 0.16, rise: 0.3, drop: 0.06, flowers: 'mixed', bloom: 0.12 })
    })
}
