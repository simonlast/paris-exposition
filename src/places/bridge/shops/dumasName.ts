import * as T from 'three'
import { Mold } from '../../../geometry/mold.ts'

type Point = [number, number]

// Maciet 309-20-34. Follow the strips on the face, in metres, removing
// the convergence of the photographed baselines. Each strip returns into
// the textured support, with a continuous arris around each corner.
export type Stroke = { width: number; points: Point[]; closed: boolean }
export function dumasStrokes() {
  const strokes: Stroke[] = []
  // Each stroke slid to where it is brightest in the squared plate, across and up,
  // in millimetres.
  const slide = [
    [-12, 6], [-9, 8], [-14, 6], [-10, 4], [-9, 5], [-14, 4], [-14, 2], [-11, 5], [-11, 5],
    [-12, 4], [-10, 2], [-10, 2], [-12, 2], [-8, -2], [2, -6], [2, -4], [6, -6], [6, -2],
    [10, -4], [10, 0], [-6, -2], [2, 0], [-2, 4], [8, 4], [4, -4], [10, 2],
  ] // prettier-ignore
  function strip(width: number, points: Point[], closed = false) {
    const [across, up] = slide[strokes.length]
    points = points.map(([x, y]) => [x + across / 1000, y + up / 1000])
    strokes.push({ width, points, closed })
  }
  const tall = 0.284
  function line(x: number, w: number, pts: Point[], h = tall, gauge = 0.014) {
    strip(
      gauge,
      pts.map(([u, v]) => [x + w * u, h * v]),
    )
  }
  function bowl(x: number, w: number, foot: number, closed = false) {
    const pts: Point[] = []
    for (const [u, v, start] of [
      [w - 0.035, foot + 0.035, -1],
      [w - 0.035, tall - 0.035, 0],
      [0.035, tall - 0.035, 1],
      [0.035, foot + 0.035, 2],
    ]) {
      for (let i = 0; i <= 8; i++) {
        const a = (Math.PI / 2) * (start + i / 8)
        pts.push([x + u + 0.035 * Math.cos(a), v + 0.035 * Math.sin(a)])
      }
    }
    if (closed) strip(0.014, pts, true)
    else if (!foot) strip(0.014, [[x, 0], ...pts.slice(0, 18), [x, tall]], true)
    else strip(0.014, [[x, foot], ...pts.slice(0, 18), [x, tall], [x, 0]])
  }
  // Four narrow, sloping S strokes with a return at each end.
  function sweep(x: number, w: number) {
    const p: Point[] = []
    for (let i = 0; i <= 14; i++) {
      const t = Math.PI * (1 - (0.895 * i) / 14)
      p.push([x + 0.025 + 0.025 * Math.cos(t), 0.024 - 0.024 * Math.sin(t)])
    }
    strip(0.014, [
      ...p,
      ...p
        .slice()
        .reverse()
        .map(([u, v]): Point => [2 * x + w - u, tall - v]),
    ])
  }
  line(-1.5, 0, [
    [0, 0],
    [0, 1],
  ])
  line(-1.437, 0.113, [
    [0, 0],
    [0, 0.966],
    [0.5, 0.65],
    [1, 0.966],
    [1, 0],
  ])
  bowl(-1.263, 0.102, 0.179)
  bowl(-1.103, 0.097, 0.166)
  line(-1.042, 0.039, [
    [0, 0.59],
    [1, 0],
  ])
  line(-0.953, 0.084, [
    [1, 1],
    [0, 1],
    [0, 0],
    [1, 0],
  ])
  line(-0.953, 0.05, [
    [0, 0.62],
    [1, 0.62],
  ])
  sweep(-0.853, 0.17)
  sweep(-0.781, 0.17)
  line(-0.557, 0, [
    [0, 0],
    [0, 1],
  ])
  bowl(-0.511, 0.109, 0, true)
  line(-0.351, 0.096, [
    [0, 0],
    [0, 0.97],
    [0.17, 0.97],
    [0.83, 0.03],
    [1, 0.03],
    [1, 1],
  ])
  sweep(-0.223, 0.175)
  for (const x of [-0.066, 0.445])
    strip(0.022, [
      [x, 0.003],
      [x, 0.026],
    ])
  bowl(0.004, 0.143, 0.094)
  line(
    0.145,
    0.074,
    [
      [0, 0],
      [0.5, 0.87],
      [1, 0],
    ],
    0.099,
    0.011,
  )
  line(
    0.157,
    0.048,
    [
      [0, 0.24],
      [1, 0.24],
    ],
    0.099,
    0.011,
  )
  line(
    0.242,
    0.045,
    [
      [0, 1],
      [0, 0.27],
      [0.12, 0.1],
      [0.3, 0.03],
      [0.7, 0.03],
      [0.88, 0.1],
      [1, 0.27],
      [1, 1],
    ],
    0.092,
    0.012,
  )
  line(
    0.332,
    0.058,
    [
      [0, 1],
      [0, 0],
      [1, 0],
    ],
    0.092,
    0.012,
  )
  // D has a square spine, unlike the O in IMPRESSIONS.
  bowl(0.49, 0.143, 0)
  line(0.681, 0.217, [
    [0, 1],
    [0.5, 0.055],
    [1, 1],
  ])
  line(0.939, 0.174, [
    [0, 0],
    [0, 0.965],
    [0.5, 0.334],
    [1, 0.965],
    [1, 0],
  ])
  line(1.156, 0.219, [
    [0, 0],
    [0.5, 0.96],
    [1, 0],
  ])
  line(1.19, 0.152, [
    [0, 0.327],
    [1, 0.327],
  ])
  sweep(1.39, 0.184)
  return strokes
}

// Maciet x930–1122. The small type is part of a fine seven-line
// grille. Fit the letters between its actual soldering rails.
export const rails = [1.229, 1.31, 1.36, 1.424, 1.48, 1.546, 1.595, 1.656]
const strokes: Record<string, Point[][]> = {
  A: [
    [
      [0, 0],
      [0.5, 1],
      [1, 0],
    ],
    [
      [0.2, 0.36],
      [0.8, 0.36],
    ],
  ],
  C: [
    [
      [1, 0.79],
      [0.83, 0.96],
      [0.47, 1],
      [0.14, 0.87],
      [0, 0.5],
      [0.14, 0.13],
      [0.47, 0],
      [0.83, 0.04],
      [1, 0.2],
    ],
  ],
  D: [
    [
      [0, 0],
      [0, 1],
      [0.39, 1],
      [0.8, 0.85],
      [1, 0.5],
      [0.8, 0.15],
      [0.39, 0],
      [0, 0],
    ],
  ],
  E: [
    [
      [0.95, 1],
      [0.08, 1],
      [0.08, 0],
      [1, 0],
    ],
    [
      [0.08, 0.51],
      [0.68, 0.51],
    ],
  ],
  G: [
    [
      [0.93, 0.82],
      [0.78, 0.96],
      [0.48, 1],
      [0.2, 0.89],
      [0.04, 0.68],
      [0, 0.38],
      [0.14, 0.15],
      [0.39, 0.01],
      [0.66, 0.02],
      [0.91, 0.18],
      [1, 0.48],
      [0.55, 0.48],
    ],
  ],
  V: [
    [
      [0, 1],
      [0.5, 0],
      [1, 1],
    ],
  ],
  '·': [
    [
      [0.48, 0.01],
      [0.48, 0.1],
    ],
  ],
  I: [
    [
      [0.5, 0],
      [0.5, 1],
    ],
  ],
  L: [
    [
      [0, 1],
      [0, 0],
      [1, 0],
    ],
  ],
  N: [
    [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  ],
  O: [
    [
      [0, 0.5],
      [0.06, 0.77],
      [0.25, 0.94],
      [0.5, 1],
      [0.75, 0.94],
      [0.94, 0.77],
      [1, 0.5],
      [0.94, 0.23],
      [0.75, 0.06],
      [0.5, 0],
      [0.25, 0.06],
      [0.06, 0.23],
      [0, 0.5],
    ],
  ],
  P: [
    [
      [0, 0],
      [0, 1],
      [0.57, 1],
      [0.87, 0.934],
      [1, 0.75],
      [0.87, 0.56],
      [0.57, 0.5],
      [0, 0.5],
    ],
  ],
  S: [
    [
      [0, 0.18],
      [0.04, 0.07],
      [0.13, 0.02],
      [0.24, 0.04],
      [0.76, 0.96],
      [0.87, 0.98],
      [0.96, 0.93],
      [1, 0.82],
    ],
  ],
  T: [
    [
      [0, 1],
      [1, 1],
    ],
    [
      [0.5, 1],
      [0.5, 0],
    ],
  ],
  X: [
    [
      [0, 0],
      [1, 1],
    ],
    [
      [0, 1],
      [1, 0],
    ],
  ],
}
strokes.R = [
  ...strokes.P,
  [
    [0.58, 0.5],
    [1, 0],
  ],
]
export function grille(mold: Mold) {
  function row(index: number, words: string, width: number) {
    const pitch = width / words.length
    const h = rails[index + 1] - rails[index] - 0.004
    for (let i = 0; i < words.length; i++) {
      const x = (i - words.length / 2) * pitch
      for (const line of strokes[words[i]] ?? []) {
        mold.cord(
          line.map(
            ([u, v]) =>
              new T.Vector3(x + pitch * (0.14 + 0.72 * u), rails[index] + 0.002 + h * v, -0.604),
          ),
          0.0027,
          4,
        )
      }
    }
  }
  row(6, 'LES', 0.157)
  row(5, 'ARTICLES', 0.4)
  row(4, 'EXPOSES', 0.411)
  row(3, 'SONT LA', 0.346)
  row(2, 'PROPRIETE', 0.43)
  row(1, 'DE', 0.077)
  // Trace visible bends only. The owner's identity remains uncertain.
  row(0, 'G·VERNET', 0.435)
}
