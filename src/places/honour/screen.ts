import { Shape } from './shape.ts'

// One fountain of the openwork, traced on the mean of all the repeats in
// A46138S. Its stem is x = 0 and the collar on the stem is y = 0. Metres.
const jets = [
  // prettier-ignore
  [[0.049,0.885],[0.054,0.953],[0.057,1.022],[0.06,1.091],[0.062,1.159],[0.064,1.228],[0.068,1.297],[0.073,1.365],[0.08,1.433],[0.09,1.502],[0.104,1.569],[0.123,1.635],[0.157,1.695],[0.216,1.732],[0.278,1.705],[0.315,1.646],[0.327,1.578],[0.331,1.507],[0.341,1.441]],
  [
    [0.054, 0.638],
    [0.064, 0.747],
    [0.078, 0.858],
    [0.095, 0.968],
    [0.116, 1.077],
    [0.142, 1.185],
    [0.176, 1.289],
    [0.233, 1.387],
    [0.326, 1.452],
    [0.427, 1.413],
    [0.482, 1.316],
    [0.498, 1.204],
    [0.507, 1.095],
  ],
  [
    [0.054, 0.366],
    [0.065, 0.453],
    [0.076, 0.541],
    [0.089, 0.63],
    [0.105, 0.719],
    [0.128, 0.806],
    [0.159, 0.889],
    [0.201, 0.969],
    [0.255, 1.04],
    [0.324, 1.098],
    [0.407, 1.132],
    [0.498, 1.132],
    [0.58, 1.095],
    [0.636, 1.026],
    [0.67, 0.942],
    [0.691, 0.855],
    [0.701, 0.767],
    [0.706, 0.678],
    [0.707, 0.588],
  ],
  [
    [0.148, 0.502],
    [0.162, 0.576],
    [0.181, 0.653],
    [0.21, 0.726],
    [0.255, 0.79],
    [0.32, 0.836],
    [0.397, 0.846],
    [0.468, 0.811],
    [0.515, 0.749],
    [0.535, 0.673],
    [0.541, 0.59],
    [0.544, 0.51],
    [0.554, 0.44],
  ],
  [
    [0.069, 0.44],
    [0.124, 0.437],
    [0.139, 0.461],
    [0.136, 0.499],
    [0.136, 0.54],
    [0.158, 0.573],
    [0.196, 0.588],
    [0.236, 0.58],
    [0.267, 0.553],
    [0.279, 0.515],
    [0.273, 0.475],
    [0.248, 0.445],
    [0.208, 0.435],
  ],
  [
    [0.069, 0.336],
    [0.109, 0.362],
    [0.153, 0.381],
    [0.2, 0.391],
    [0.248, 0.391],
    [0.296, 0.38],
    [0.337, 0.355],
    [0.364, 0.315],
    [0.371, 0.267],
    [0.354, 0.222],
    [0.32, 0.187],
    [0.275, 0.165],
    [0.227, 0.163],
  ],
  [
    [0.129, 0.069],
    [0.122, 0.11],
    [0.144, 0.145],
    [0.18, 0.163],
    [0.219, 0.152],
    [0.246, 0.122],
    [0.253, 0.085],
    [0.247, 0.043],
    [0.235, -0.001],
    [0.225, -0.044],
    [0.223, -0.085],
    [0.238, -0.123],
    [0.277, -0.153],
  ],
  [
    [0.0, -0.63],
    [0.028, -0.63],
    [0.054, -0.635],
    [0.077, -0.645],
    [0.099, -0.659],
    [0.118, -0.676],
    [0.135, -0.696],
    [0.149, -0.718],
    [0.16, -0.743],
    [0.168, -0.768],
    [0.173, -0.794],
    [0.175, -0.82],
    [0.173, -0.845],
  ],
]
export const opening = { half: 4.24, foot: 1.74, head: 6.94 }
const pitch = 0.834,
  tier = 2.6
// One thick casting that tapers towards the avenue. Outwards it is flat, and ribs 8 cm
// across run together into broad stems (A47920). Towards the avenue each rib is a narrow
// rounded rod, and one looks far in along its sides (A46137S). The coping stands about
// 20 cm before either face, by its shadow line in both.
const deep = 0.1
const rib = [
  [-0.038, deep],
  [0.038, deep],
  [0.021, 0.025 - deep],
  [0, -deep],
  [-0.021, 0.025 - deep],
].reverse()
// A curve through the traced points, with a new corner only where it has
// turned by twelve degrees, so that arches are round and straight runs cheap.
function curve(points: number[][]) {
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))]
  const fine: number[][] = []
  for (let i = 1; i < points.length; i++) {
    const [a, b, c, d] = [at(i - 2), at(i - 1), at(i), at(i + 1)]
    for (let k = 0; k < 6; k++) {
      const t = k / 6
      fine.push(
        [0, 1].map(
          (j) =>
            0.5 *
            (2 * b[j] +
              (c[j] - a[j]) * t +
              (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
              (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3),
        ),
      )
    }
  }
  fine.push(points[points.length - 1])
  const way = (i: number) => Math.atan2(fine[i][1] - fine[i - 1][1], fine[i][0] - fine[i - 1][0])
  const kept = [fine[0]]
  let last = way(1)
  for (let i = 1; i < fine.length - 1; i++) {
    const turn = Math.abs(Math.atan2(Math.sin(way(i + 1) - last), Math.cos(way(i + 1) - last)))
    if (turn < 0.21) continue
    kept.push(fine[i])
    last = way(i + 1)
  }
  kept.push(fine[fine.length - 1])
  return kept
}
const sprays = jets.map(curve)

// The sides between two ribs see little of the sky. A trace of this openwork
// gives them .6 of the light of the fronts, with the light that white plaster
// passes to and fro counted in. The gaps in A47920 look a little darker still.
// The light grid is far too coarse for such gaps, so honour.ts draws the sides
// on their own, in a darker tone.
export const sidesLight = 0.5
export function fountains(sides: boolean) {
  const g = new Shape()
  const keep = (z0: number, z1: number) => Math.abs(z0 - z1) > 0.05 === sides
  const { half, foot, head } = opening
  const inside = ([x, y]: number[]) => Math.abs(x) <= half && y >= foot && y <= head
  // Cut each path where it leaves the opening.
  function draw(points: number[][], section = rib) {
    let run: number[][] = []
    const end = () => {
      if (run.length > 1) g.sweep(run, section, !sides, keep)
      run = []
    }
    points.forEach((q, i) => {
      const p = points[i - 1]
      if (p && inside(p) !== inside(q)) {
        let [a, b] = [0, 1]
        for (let k = 0; k < 12; k++) {
          const m = (a + b) / 2
          const at = [p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m]
          if (inside(at) === inside(p)) a = m
          else b = m
        }
        run.push([p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a])
        if (inside(p)) end()
      }
      if (inside(q)) run.push(q)
    })
    end()
  }
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * pitch
    for (let k = -2; k < 3; k++) {
      const y = 4.93 + k * tier + (i % 2 ? 0 : -tier / 2)
      if (y > head + 1 || y + 2 < foot) continue
      for (const path of sprays)
        for (const s of [-1, 1])
          draw(s > 0 ? path.map(([u, v]) => [x + u, y + v]) : path.map(([u, v]) => [x - u, y + v]))
      if (Math.abs(x) > half - 0.03) continue
      // A thin stem above the collar, a stouter one below it, ridged towards the avenue.
      const stem = (y0: number, y1: number, r: number) => {
        const a = Math.max(foot, y0),
          b = Math.min(head, y1)
        if (b > a)
          g.sweep(
            [
              [x, a],
              [x, b],
            ],
            [
              [-r - 0.01, deep],
              [r + 0.01, deep],
              [r, 0.04 - deep],
              [0, -deep - 0.015],
              [-r, 0.04 - deep],
            ].reverse(),
            !sides,
            keep,
          )
      }
      stem(y, y + 1.32, 0.028)
      stem(y - 0.63, y, 0.038)
      if (!sides && y > foot && y < head - 0.05)
        g.at(x, y - 0.018, -0.045, 0, () => g.block(0, 0, 0, 0.17, 0.045, 0.17))
    }
  }
  return g.geometry()
}

// Reeded plinth, sloping sill, coping and the ornamented uprights.
// Both faces are the same. The length runs between two shafts.
export const length = 9.5
export function frame(floors = false) {
  const g = new Shape(floors)
  const l = length,
    { half, foot, head } = opening
  g.block(0, 0, 0, l, 1.36, 0.7)
  for (const turn of [0, 180])
    g.at(0, 0, 0, turn, () => {
      g.at(0, 0, 0.35, 0, () => g.reeds(-l / 2, l / 2, 0, 1.36, 76, 0.045, 0.22))
      // The sill leans back, and carries slanting leaves.
      const n = 40,
        w = (2 * half) / n
      for (let i = 0; i < n; i++) {
        const x = -half + i * w
        const at = (u: number, t: number, o = 0) => [x + u, 1.47 + 0.24 * t, 0.37 - 0.2 * t + o]
        const lean = w * 0.55
        g.quad(at(0, 0), at(w * 0.5, 0, 0.022), at(w * 0.5 + lean, 1, 0.022), at(lean, 1))
        g.quad(at(w * 0.5, 0, 0.022), at(w, 0), at(w + lean, 1), at(w * 0.5 + lean, 1, 0.022))
      }
      for (const s of [-1, 1]) {
        g.at(0, 0, 0.3, 0, () => {
          const a = s > 0 ? half + 0.1 : -l / 2 + 0.02,
            b = s > 0 ? l / 2 - 0.02 : -half - 0.1
          g.stack(a, b, 1.5, head, 15, 0.035)
        })
      }
      g.at(0, 0, 0.38, 0, () => g.slots(-l / 2, l / 2, head + 0.05, head + 0.14, 118, 0.34, 0.03))
    })
  // Solid behind the sill, then the two ends.
  g.prism(
    [
      [-l / 2, 0.4],
      [l / 2, 0.4],
      [l / 2, -0.4],
      [-l / 2, -0.4],
    ],
    1.36,
    1.47,
    true,
  )
  g.block(0, 1.46, 0, 2 * half + 0.1, foot - 1.46, 0.32)
  for (const s of [-1, 1]) g.block((s * (half + l / 2)) / 2, 1.46, 0, l / 2 - half, head - 1.46, 0.6)
  g.prism(
    [
      [-l / 2, 0.33],
      [l / 2, 0.33],
      [l / 2, -0.33],
      [-l / 2, -0.33],
    ],
    head - 0.02,
    head + 0.05,
    true,
  )
  g.block(0, head + 0.05, 0, l, 0.1, 0.7)
  g.prism(
    [
      [-l / 2, 0.42],
      [l / 2, 0.42],
      [l / 2, -0.42],
      [-l / 2, -0.42],
    ],
    head + 0.14,
    head + 0.31,
    true,
    1,
  )
  return g.geometry()
}
