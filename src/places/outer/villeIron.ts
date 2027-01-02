import { CatmullRomCurve3, Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'

// Ironwork by Baguès on the Ville de Paris, blue-black. The grille before every opening follows
// A45409S: two leaves, each with a flared band of two rods over an oval boss and the same upside
// down under it, and a narrow ladder at either side. The door of the portal follows A47657S and 00159085.
export const iron = 0x2b3344
const bend = (n: number, at: (t: number) => readonly [number, number], z = 0): XYZ[] =>
  Array.from({ length: n + 1 }, (_, i) => [...at(i / n), z] as unknown as XYZ)

// Outer and inner rod of the flared band on one side of a leaf, from its collar to the rail: metres
// from the middle of the leaf, and up from the collar. The band over the boss hangs from the top
// rail, its twin under the boss stands on the plate. Read from A45409S with its shadows lifted.
const flare = {
  outer: [
    [0.012, 0],
    [0.1, 0.08],
    [0.165, 0.27],
    [0.187, 0.56],
    [0.215, 0.67],
    [0.275, 0.735],
  ],
  inner: [
    [0.004, 0.045],
    [0.055, 0.1],
    [0.107, 0.27],
    [0.127, 0.54],
    [0.165, 0.665],
    [0.24, 0.74],
  ],
} as const
const smooth = (points: number[][]): XYZ[] =>
  new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0)))
    .getPoints(16)
    .map(({ x, y }): XYZ => [x, y, 0])
const rail = { foot: 0.02, top: 2.4, leaf: 0.6 }
// One leaf from its hinge at 0 to its free edge.
function leaf(f: Form) {
  const { foot, top, leaf: wide } = rail
  const c = wide / 2
  const boss = 1.42
  for (const x of [0.018, wide - 0.018]) f.box(x, foot, 0, 0.036, top - foot, 0.036, 0.004)
  f.box(c, top - 0.04, 0, wide, 0.04, 0.036, 0.004)
  // The plate along the foot, with a raised border.
  f.box(c, foot, 0, wide, 0.17, 0.014, 0.003)
  for (const y of [foot, foot + 0.15]) f.box(c, y, 0.004, wide, 0.026, 0.03, 0.004)
  const collar = 0.245
  for (const up of [1, -1]) {
    for (const rods of [flare.outer, flare.inner])
      for (const s of [-1, 1])
        f.tube(smooth(rods.map(([x, y]) => [c + s * x, boss + up * (collar + y)])), 0.0125, 7)
    f.box(c, boss + up * 0.225 - 0.025, 0, 0.07, 0.05, 0.034, 0.008)
  }
  for (const [rx, ry, r] of [
    [0.132, 0.195, 0.0125],
    [0.1, 0.158, 0.01],
  ])
    f.tube(
      bend(26, (t) => [c + rx * Math.cos(t * 2 * Math.PI), boss + ry * Math.sin(t * 2 * Math.PI)]),
      r,
      7,
    )
  // Two thin bars hold the boss between the rails.
  for (const y of [boss + 0.06, boss - 0.08])
    for (const s of [-1, 1]) f.box(c + s * 0.206, y, 0, 0.152, 0.014, 0.014)
  // A low basket on a bar, with blossom over its rim.
  f.box(c, boss + 0.012, 0, 0.2, 0.018, 0.022, 0.004)
  for (const [x, y] of [
    [-0.055, 0],
    [-0.02, 0],
    [0.02, 0],
    [0.055, 0],
  ])
    f.tube(
      [
        [c + x, boss + y, 0],
        [c + 0.8 * x, boss - 0.06, 0.008],
        [c + 0.25 * x, boss - 0.115, 0],
      ],
      0.009,
      6,
    )
  for (const [x, y, r] of [
    [-0.05, 0.05, 0.024],
    [0, 0.065, 0.03],
    [0.05, 0.05, 0.024],
    [-0.026, 0.095, 0.02],
    [0.026, 0.095, 0.02],
  ])
    f.at(c + x, boss + y, 0, 0, () =>
      f.lathe(
        0,
        0,
        [
          [-r, 0],
          [0, r],
          [r, 0],
        ],
        8,
      ),
    )
}
// `swing` turns the left and the right leaf outwards, in degrees.
export function grille(f: Form, half: number, swing: readonly [number, number] = [0, 0]) {
  f.use('metal', iron)
  const { foot, top, leaf: wide } = rail
  f.box(0, top, 0, 2 * half, 0.075, 0.05, 0.005)
  for (const e of [-1, 1]) {
    f.box(e * (half - 0.018), foot, 0, 0.036, top - foot, 0.036, 0.004)
    const side = half - wide
    const middle = e * (wide + side / 2)
    f.box(middle, foot, 0, side, 0.17, 0.014, 0.003)
    for (const y of [foot, foot + 0.15]) f.box(middle, y, 0.004, side, 0.026, 0.03, 0.004)
    // A ladder of two uprights with three pairs of rungs.
    const [a, b] = [wide + 0.135, half - 0.06]
    for (const x of [a, b]) f.box(e * x, foot + 0.17, 0, 0.024, top - foot - 0.17, 0.024, 0.003)
    for (const y of [2.235, 1.89, 0.57])
      for (const k of [0, 0.042]) f.box((e * (a + b)) / 2, y + k, 0, b - a, 0.015, 0.018, 0.003)
    f.at(e * wide, 0, 0.006, e > 0 ? 180 : 0, () =>
      f.at(0, 0, 0, (e > 0 ? -1 : 1) * swing[e > 0 ? 1 : 0], () => leaf(f)),
    )
  }
  // Over the leaves a low gable of sheet iron with a rim, and an egg at its point.
  const [l, m] = [top + 0.07, top + 0.165]
  f.slab(
    [
      [-wide, l],
      [wide, l],
      [wide, l + 0.025],
      [0, m],
      [-wide, l + 0.025],
    ],
    -0.008,
    0.016,
  )
  for (const e of [-1, 1]) f.bar([e * (wide + 0.01), l + 0.03, 0], [0, m + 0.004, 0], 0.036, 0.022)
  f.at(0, l + 0.035, 0.012, 0, () =>
    f.lathe(
      0,
      0,
      [
        [-0.055, 0],
        [-0.035, 0.045],
        [0, 0.062],
        [0.035, 0.045],
        [0.055, 0],
      ],
      12,
    ),
  )
}

// The door: a broad border of small scrolls round dark glass, clouds and blossom over the
// transom, two plain leaves below. The foot is a metre and more under the vase in both
// colour plates; 00159085 shows it.
export function portalDoor(f: Form, half: number, high: number, cut: number) {
  f.use('metal', 0x33383f)
  const eight = (o: number, low: number) => [
    [-half - o, low],
    [half + o, low],
    [half + o, high - cut + o * 0.41],
    [half - cut + o * 0.41, high + o],
    [-half + cut - o * 0.41, high + o],
    [-half - o, high - cut + o * 0.41],
  ]
  const wide = 0.3
  f.slab(eight(0.02, 0), -0.04, 0.02)
  f.slab(eight(0.02, 0), -0.02, 0.05, [eight(-0.05, 0.05)])
  f.slab(eight(-wide + 0.04, 0.02), -0.02, 0.06, [eight(-wide, 0.06)])
  // Scrolls in the border, two and two.
  const pair = (x: number, y: number, turn: number) => {
    for (const s of [-1, 1]) {
      const curl = Array.from({ length: 11 }, (_, i): XYZ => {
        const a = (i / 10) * 4.6
        const r = 0.052 * (1 - 0.13 * a)
        const [u, v] = [s * (0.055 - r * Math.cos(a)), r * Math.sin(a)]
        return [
          x + u * Math.cos(turn) - v * Math.sin(turn),
          y + u * Math.sin(turn) + v * Math.cos(turn),
          0.01,
        ]
      })
      f.tube(curl, 0.0105, 6)
    }
  }
  for (const e of [-1, 1])
    for (let y = 0.14; y < high - cut - 0.02; y += 0.128) pair(e * (half - wide / 2 - 0.01), y, 0)
  for (let x = -half + cut + 0.05; x < half - cut; x += 0.128)
    pair(x, high - wide / 2 - 0.02, Math.PI / 2)
  for (const e of [-1, 1])
    for (const t of [0.2, 0.5, 0.8])
      pair(
        e * (half - wide / 2 - (cut - 0.05) * t),
        high - cut - 0.08 + (cut - 0.02) * t,
        (-e * Math.PI) / 4,
      )
  const inner = half - wide
  const bar = 3.62
  f.box(0, bar, 0.01, 2 * inner, 0.12, 0.08, 0.008)
  f.box(0, 0.02, 0.01, 0.09, bar, 0.07, 0.008)
  f.use('pane', 0x8d9699)
  f.slab(
    [
      [-inner, 0.06],
      [inner, 0.06],
      [inner, high - wide - 0.1],
      [-inner, high - wide - 0.1],
    ],
    0.0,
    0,
  )
  // Clouds of wire and flowers with round hearts.
  f.use('metal', 0x59605f)
  const mid = (bar + high - wide) / 2 + 0.05
  for (const e of [-1, 1])
    for (const [x, y, r] of [
      [0.28, 0.32, 0.3],
      [0.78, 0.2, 0.27],
      [0.45, -0.25, 0.33],
      [0.98, -0.35, 0.22],
      [0.12, -0.55, 0.2],
    ])
      for (const q of [1, 0.72])
        f.tube(
          bend(
            16,
            (t) => {
              const a = e * (0.6 + 4.9 * t)
              return [
                e * x + r * q * (1 - 0.35 * t) * Math.cos(a),
                mid + y + r * q * (1 - 0.35 * t) * Math.sin(a),
              ]
            },
            0.02,
          ),
          0.011,
          6,
        )
  for (const [x, y] of [
    [0, 0.62],
    [-0.62, 0.52],
    [0.62, 0.52],
    [-0.88, -0.02],
    [0.88, -0.02],
    [0, -0.1],
    [-0.55, -0.62],
    [0.55, -0.62],
  ]) {
    f.at(x, mid + y, 0.02, 0, () => {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * 2 * Math.PI
        f.tube(
          [
            [0.02 * Math.cos(a), 0.02 * Math.sin(a), 0],
            [0.07 * Math.cos(a), 0.07 * Math.sin(a), 0.02],
            [0.115 * Math.cos(a), 0.115 * Math.sin(a), 0],
          ],
          (t) => 0.012 + 0.016 * Math.sin(Math.PI * t),
          6,
        )
      }
    })
  }
  // Handles.
  f.use('metal', 0x9a8a66)
  for (const e of [-1, 1]) f.box(e * 0.11, 1.15, 0.07, 0.04, 0.5, 0.04, 0.01)
}
