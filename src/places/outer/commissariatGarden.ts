import { Form } from '../cours/form.ts'
import { bush, cone, conifer, grassPlot, hedge, sow } from '../../plants/gardens.ts'
import type { P } from './alsace.ts'
import { flat } from './commissariat.ts'

// The garden before the porch, by Surrugue, G 76 bis on plate VII: a round basin in a ring of low
// flowers, and grass plots with pale kerbs and a clipped cone near the tip of each. Notice 00159175
// agrees with the plan within 30 cm. The tall plaster group by the Martel brothers that rose from
// the basin, and Burkalter's fountain to the south-west, wait for a statue maker.
const basin = { x: 0.16, z: 23.28, water: 2.4, rim: 2.95, bed: 3.86 }
const plots: { line: readonly P[]; cone: P }[] = [
  {
    line: [
      [7.43, 17.24],
      [5.83, 18.82],
      [5.97, 19.73],
      [8.8, 22.55],
      [9.65, 19.5],
    ],
    cone: [6.82, 19.36],
  },
  {
    line: [
      [9.5, 23.97],
      [8.89, 23.59],
      [6.06, 26.42],
      [6.06, 27.37],
      [7.52, 28.85],
      [9.89, 26.51],
    ],
    cone: [7.12, 26.9],
  },
  {
    line: [
      [3.42, 29.2],
      [2.11, 30.48],
      [2.13, 32.52],
      [3.72, 32.59],
      [5.74, 30.6],
      [4.28, 29.12],
    ],
    cone: [3.3, 30.3],
  },
  {
    line: [
      [-3.03, 29.3],
      [-3.92, 29.35],
      [-5.58, 31.23],
      [-3.77, 33.07],
      [-1.53, 32.85],
      [-1.63, 30.73],
    ],
    cone: [-3.4, 30.3],
  },
  {
    line: [
      [-8.36, 24.14],
      [-5.66, 26.75],
      [-5.67, 27.69],
      [-7.45, 29.33],
      [-9.21, 27.66],
      [-9.0, 24.19],
    ],
    cone: [-6.73, 27.21],
  },
  {
    line: [
      [-7.13, 17.78],
      [-5.79, 19.15],
      [-5.76, 20.24],
      [-8.35, 22.96],
      [-9.47, 22.77],
      [-9.57, 20.3],
    ],
    cone: [-6.67, 19.67],
  },
]
const flower: P[] = [
  [-7.31, 17.72],
  [-9.62, 20.24],
  [-12.39, 20.39],
  [-12.49, 17.8],
  [-11.31, 16.63],
  [-7.28, 16.68],
]
// Tall slim evergreens by the porch, and low shrubs along the walls, as the plan hatches them.
const slim: P[] = [
  [5.35, 10.75],
  [-5.35, 10.75],
]
const poles: P[] = [
  [7.35, 17.35],
  [-7.9, 15.8],
]
const middle = (line: readonly P[]): P => [
  line.reduce((s, p) => s + p[0], 0) / line.length,
  line.reduce((s, p) => s + p[1], 0) / line.length,
]
const inward = (line: readonly P[], by: number): P[] => {
  const [x, z] = middle(line)
  return line.map(([a, b]) => {
    const l = Math.hypot(a - x, b - z)
    return [a + ((x - a) * by) / l, b + ((z - b) * by) / l]
  })
}
export function commissariatKerbs() {
  const f = new Form(761)
  for (const line of [...plots.map((p) => p.line), flower]) kerb(f, line)
  pond(f)
  for (const [x, z] of poles) {
    f.use('wood', 0xb9b4a6)
    f.tube(
      [
        [x, 0, z],
        [x, 3.4, z],
        [x, 6.65, z],
      ],
      (t) => 0.055 - 0.025 * t,
      12,
    )
    f.lathe(
      x,
      z,
      [
        [6.62, 0],
        [6.64, 0.05],
        [6.7, 0.06],
        [6.76, 0.04],
        [6.79, 0],
      ],
      14,
    )
  }
  return f
}
function kerb(f: Form, line: readonly P[]) {
  const inner = inward(line, 0.13)
  f.use('stone', 0xb0a996)
  line.forEach((a, i) => {
    const j = (i + 1) % line.length
    const strip: P[] = [a, line[j], inner[j], inner[i]]
    flat(f, strip, -0.02, 0.09 + 0.008 * f.random())
  })
  f.use('mud', 0x4a3b2a)
  flat(f, inner, 0, 0.025)
}
function pond(f: Form) {
  const { x, z, water, rim, bed } = basin
  f.use('plaster', 0xb7ae9b)
  // Two broad steps of cement hold the water.
  f.lathe(
    x,
    z,
    [
      [0, rim],
      [0.36, rim],
      [0.36, rim],
      [0.385, rim - 0.025],
      [0.385, rim - 0.025],
      [0.385, rim - 0.25],
      [0.385, rim - 0.25],
      [0.31, rim - 0.25],
      [0.31, rim - 0.25],
      [0.31, water],
      [0.31, water],
      [0.08, water],
    ],
    72,
  )
  f.use('glaze', 0x20302b)
  const ring = Array.from({ length: 64 }, (_, i): P => {
    const a = (2 * Math.PI * i) / 64
    return [x + water * Math.cos(a), z + water * Math.sin(a)]
  })
  flat(f, ring, 0.2, 0.012)
  // The square base in the middle stands on one corner.
  f.use('plaster', 0xb7ae9b)
  f.at(x, 0, z, 45, () => f.box(0, 0.1, 0, 1.06, 0.2, 1.06, 0.02))
  f.use('mud', 0x43352a)
  f.lathe(
    x,
    z,
    [
      [0.05, bed - 0.09],
      [0.12, (bed + rim) / 2],
      [0.1, rim],
    ],
    64,
  )
  f.use('stone', 0xb0a996)
  f.lathe(
    x,
    z,
    [
      [0, bed + 0.09],
      [0.08, bed + 0.09],
      [0.08, bed + 0.09],
      [0.08, bed],
      [0.08, bed],
      [0.02, bed],
    ],
    72,
  )
}
export function commissariatGarden() {
  plots.forEach(({ line, cone: [x, z] }, i) => {
    grassPlot(
      `commissariat-${i}`,
      inward(line, 0.13).map(([a, b]): [number, number] => [a, b]),
      () => 0.05,
    )
    cone(x, z, 0.43, 1.33, 0.05)
  })
  const { x, z, rim, bed } = basin
  // The ring of low plants, one mass of dark leaves with small pale flowers.
  const plants: [number, number, number, number, number?][] = []
  // Few of them are in flower: the photograph shows a dark band of leaves.
  const leaf = 0x3d5a2a
  const pale = [0xefe9dc, leaf, leaf, leaf, 0xdcc3c4, leaf, leaf]
  for (let k = 0; k < 4; k++) {
    const r = rim + 0.1 + ((bed - rim - 0.2) * k) / 3
    const n = Math.round((2 * Math.PI * r) / 0.2)
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * (i + 0.5 * (k % 2) + 0.3 * Math.sin(i * 7.3 + k))) / n
      const q = r + 0.05 * Math.sin(i * 12.9 + 5 * k)
      plants.push([
        x + q * Math.cos(a),
        0.08,
        z + q * Math.sin(a),
        0.62 + 0.14 * Math.sin(i * 3.7 + k),
        pale[(i * 7 + k * 3) % 7],
      ])
    }
  }
  sow('geranium', plants)
  const bedPlants: [number, number, number, number, number?][] = []
  const inner = inward(flower, 0.3)
  for (let i = 0; i < 26; i++)
    for (let j = 0; j < 20; j++) {
      const [u, v] = [-12.4 + 5.2 * ((i + 0.5 * (j % 2)) / 26), 16.7 + 3.7 * (j / 20)]
      if (inside(inner, u, v))
        bedPlants.push([u, 0.05, v, 0.62 + 0.12 * Math.sin(i * 5.1 + j), pale[(i + 2 * j) % 7]])
    }
  sow('geranium', bedPlants)
  for (const [a, b] of slim) conifer(a, b, 0.42, 3.7)
  // Clipped hedges against the foot of the wings, with looser shrubs in the corners between them.
  hedge(12.25, 0, 0.6, 8.6, 0.8)
  hedge(-11.85, 0.3, 0.6, 8.6, 0.8)
  hedge(10.2, 4.85, 3, 0.55, 0.75)
  hedge(-10, 5.25, 2.6, 0.55, 0.75)
  hedge(4.6, -11.85, 2.9, 0.55, 0.8)
  hedge(-4.7, -11.85, 2.9, 0.55, 0.8)
  for (const [a, b, r, h] of [
    [6.8, 7.4, 0.6, 1.1],
    [7.9, 6.6, 0.7, 1.4],
    [-6.9, 7.5, 0.6, 1.2],
    [-8.0, 6.7, 0.7, 1.3],
    [7.3, -7.6, 0.9, 1.9],
    [8.9, -6.5, 1, 2.2],
    [8.2, -9.2, 1, 2.4],
    [10.4, -6.6, 0.9, 1.8],
    [9.6, -8.4, 1.1, 2.3],
    [-7.6, -7.6, 0.7, 1.5],
    [-9.1, -6.2, 0.7, 1.4],
  ])
    bush(a, b, r, h)
  // The belt of shrubs along the south side, on either hand of the way in. Plate VII draws their
  // outlines. No photograph shows them, so kinds and heights are inferred.
  belt.forEach(([a, b], i) =>
    bush(a, b, 0.68 + (0.16 * ((i * 5) % 4)) / 3, 1.15 + (0.6 * ((i * 7) % 5)) / 4),
  )
}
const belt: readonly P[] = [
  [-11.98, 27.77],
  [-11.21, 28.82],
  [-10.04, 29.48],
  [-9.06, 30.08],
  [-10.67, 26.21],
  [-10.02, 27.13],
  [-9.7, 28.51],
  [-11.84, 26.34],
  [-9.87, 24.92],
  [-10.63, 21.78],
  [-10.4, 23.3],
  [-11.93, 21.24],
  [-11.6, 22.7],
  [-5.88, 32.65],
  [-4.98, 33.57],
  [-3.74, 34.03],
  [-2.51, 35.28],
  [-2.24, 33.98],
  [-0.94, 35.56],
  [0.3, 35.5],
]
const inside = (line: readonly P[], x: number, z: number) => {
  let odd = false
  line.forEach(([a, b], i) => {
    const [c, d] = line[(i + 1) % line.length]
    if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) odd = !odd
  })
  return odd
}
