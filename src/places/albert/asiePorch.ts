import type { Form, XYZ } from '../cours/form.ts'

// The carving on the four posts and three beams of the porch of Indochina. A45449, A45446S,
// A45445S and A45447S were laid flat on the front (tools/asie.py) and the four posts, which
// carry the same work, averaged. The mean shows each panel sunk behind a plain margin, and in
// it a chain of emblems tied with ribbon: a staff with a flag, a lobed knot, a coin with five
// holes, a scroll on its rod, tassels and a long pendant. The outlines below are drawn over it.
// How far the work stands out was judged from the shadows under the margins.
type P = readonly [number, number]
const sunk = 0.028 // depth of a panel
const proud = 0.02 // height of the carving on its ground

// Points of the mean picture: 1560 to a metre, x from the middle of the post.
const drawn = (list: P[], row: number): P[] => list.map(([x, y]) => [x / 1560, 5 - (row + y) / 1560])
const mirrored = (half: P[], middle = 0): P[] => [
  ...half,
  ...half.map(([x, y]): P => [2 * middle - x, y]).reverse(),
]
const oval = (x: number, y: number, a: number, b = a, n = 20): P[] =>
  Array.from({ length: n }, (_, i) => [
    x + a * Math.cos((i / n) * 2 * Math.PI),
    y + b * Math.sin((i / n) * 2 * Math.PI),
  ])
// Soft corners, for ribbon and leaf.
function soft(line: P[], turns = 2): P[] {
  let out = line
  for (let k = 0; k < turns; k++)
    out = out.flatMap((p, i) => {
      const q = out[(i + 1) % out.length]
      return [
        [0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]],
        [0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1]],
      ] as P[]
    })
  return out
}
// A band of even width along a line.
function band(path: P[], width: number): P[] {
  const side = (s: number) =>
    path.map((p, i): P => {
      const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return [p[0] - (s * width * (b[1] - a[1])) / (2 * l), p[1] + (s * width * (b[0] - a[0])) / (2 * l)]
    })
  return [...side(1), ...side(-1).reverse()]
}
type Piece = { line: P[]; holes?: P[][]; high?: number }

const chain: Piece[] = [
  // In the short upper panel a bat-winged knot of ribbon.
  {
    line: soft(
      drawn(
        mirrored([
          [0, 150],
          [-60, 165],
          [-95, 230],
          [-175, 285],
          [-185, 400],
          [-165, 540],
          [-95, 590],
          [-35, 625],
        ]),
        0,
      ),
    ),
    holes: [
      soft(
        drawn(
          [
            [-35, 262],
            [60, 190],
            [98, 198],
            [30, 262],
          ],
          0,
        ),
      ),
      soft(
        drawn(
          [
            [-160, 372],
            [-105, 368],
            [-100, 396],
            [-155, 402],
          ],
          0,
        ),
      ),
      drawn(oval(-140, 478, 26, 30, 12), 0),
      soft(
        drawn(
          [
            [2, 345],
            [38, 345],
            [46, 480],
            [20, 480],
          ],
          0,
        ),
      ),
      soft(
        drawn(
          [
            [110, 376],
            [170, 372],
            [175, 402],
            [118, 404],
          ],
          0,
        ),
      ),
      drawn(oval(140, 494, 30, 16, 12), 0),
    ],
  },
  // Staff and flag.
  {
    line: drawn(
      [
        [-34, 690],
        [50, 690],
        [44, 790],
        [46, 1165],
        [-24, 1165],
        [-22, 790],
      ],
      0,
    ),
  },
  {
    line: soft(
      drawn(
        [
          [40, 826],
          [96, 850],
          [140, 910],
          [166, 992],
          [120, 1000],
          [40, 985],
        ],
        0,
      ),
    ),
    high: 0.8,
  },
  // A lozenge with lobed corners.
  {
    line: soft(
      drawn(
        mirrored(
          [
            [10, 1120],
            [-35, 1180],
            [-85, 1240],
            [-150, 1240],
            [-160, 1285],
            [-125, 1335],
            [-160, 1385],
            [-160, 1440],
            [-100, 1452],
            [-60, 1470],
            [-25, 1530],
          ],
          10,
        ),
        0,
      ),
    ),
    holes: [
      drawn(oval(10, 1226, 26, 24, 12), 0),
      soft(
        drawn(
          [
            [10, 1290],
            [52, 1335],
            [10, 1382],
            [-32, 1335],
          ],
          0,
        ),
        1,
      ),
      drawn(oval(10, 1440, 20, 16, 10), 0),
    ],
  },
  {
    line: drawn(
      [
        [-26, 1510],
        [42, 1510],
        [42, 1760],
        [-26, 1760],
      ],
      0,
    ),
  },
  // The coin.
  {
    line: drawn(oval(11, 315, 148, 148, 40), 1582),
    holes: [
      [11, 228, 34, 26],
      [11, 312, 29, 28],
      [-75, 318, 27, 38],
      [98, 318, 25, 38],
      [11, 400, 33, 24],
    ].map(([x, y, a, b]) => drawn(oval(x, y, a, b, 16), 1582)),
    high: 1.15,
  },
  {
    line: drawn(
      [
        [-22, 450],
        [44, 450],
        [44, 690],
        [-22, 690],
      ],
      1582,
    ),
  },
  // Bow and its two ends.
  {
    line: soft(
      drawn(
        [
          [-20, 700],
          [-70, 660],
          [-130, 690],
          [-122, 742],
          [-70, 762],
          [-15, 745],
          [20, 790],
          [-40, 850],
          [-140, 880],
          [-128, 930],
          [-40, 925],
          [60, 850],
          [105, 800],
          [60, 745],
          [115, 725],
          [118, 672],
          [60, 655],
        ],
        1582,
      ),
    ),
  },
  // The scroll: a sheet between two rods, the right one the bolder.
  {
    line: drawn(
      [
        [-118, 985],
        [82, 985],
        [82, 1395],
        [-118, 1395],
      ],
      1582,
    ),
    holes: [
      drawn(
        [
          [-40, 1008],
          [62, 1008],
          [62, 1040],
          [-40, 1040],
        ],
        1582,
      ),
      soft(
        drawn(
          [
            [-60, 1290],
            [-10, 1200],
            [58, 1190],
            [58, 1225],
            [5, 1250],
            [-25, 1305],
          ],
          1582,
        ),
      ),
    ],
    high: 0.55,
  },
  {
    line: soft(
      drawn(
        [
          [80, 925],
          [145, 925],
          [148, 1410],
          [82, 1410],
        ],
        1582,
      ),
      1,
    ),
  },
  {
    line: soft(
      drawn(
        [
          [-146, 975],
          [-92, 975],
          [-96, 1400],
          [-150, 1400],
        ],
        1582,
      ),
      1,
    ),
    high: 0.85,
  },
  // Two wings, the cap and the arch of the tassel under it.
  {
    line: soft(
      drawn(
        [
          [-165, 1432],
          [-90, 1440],
          [-52, 1490],
          [-110, 1500],
          [-160, 1480],
        ],
        1582,
      ),
    ),
  },
  {
    line: soft(
      drawn(
        [
          [88, 1440],
          [165, 1436],
          [182, 1470],
          [130, 1496],
          [80, 1482],
        ],
        1582,
      ),
    ),
  },
  {
    line: soft(
      drawn(
        [
          [0, -20],
          [-80, 5],
          [-150, 10],
          [-140, 50],
          [-70, 42],
          [0, 26],
          [70, 42],
          [140, 50],
          [150, 10],
          [80, 5],
        ],
        3164,
      ),
    ),
  },
  {
    line: soft(
      drawn(
        [
          [-122, 268],
          [-95, 215],
          [0, 198],
          [95, 216],
          [135, 264],
          [90, 266],
          [0, 238],
          [-80, 264],
        ],
        3164,
      ),
    ),
    high: 1.1,
  },
  {
    line: drawn(
      [
        [-26, 322],
        [34, 322],
        [28, 510],
        [-26, 510],
      ],
      3164,
    ),
  },
  {
    line: soft(
      drawn(
        [
          [34, 326],
          [110, 355],
          [152, 385],
          [138, 425],
          [92, 396],
          [34, 378],
        ],
        3164,
      ),
    ),
  },
  {
    line: soft(
      drawn(
        [
          [-26, 330],
          [-100, 380],
          [-140, 430],
          [-128, 480],
          [-86, 470],
          [-80, 420],
          [-26, 384],
        ],
        3164,
      ),
    ),
  },
  {
    line: soft(
      drawn(
        [
          [-138, 602],
          [-118, 556],
          [-56, 516],
          [0, 494],
          [82, 520],
          [124, 520],
          [92, 592],
          [44, 566],
          [0, 540],
          [-52, 574],
          [-92, 612],
        ],
        3164,
      ),
    ),
  },
  // The pendant, a sheath with a groove, and its brush.
  {
    line: drawn(
      [
        [-40, 572],
        [55, 572],
        [55, 720],
        [30, 880],
        [58, 1012],
        [84, 1032],
        [80, 1300],
        [72, 1560],
        [40, 1600],
        [44, 1736],
        [-44, 1736],
        [-44, 1620],
        [-98, 1560],
        [-94, 1200],
        [-74, 1020],
        [-52, 880],
      ],
      3164,
    ),
    holes: [
      drawn(
        [
          [-28, 1070],
          [20, 1070],
          [22, 1480],
          [-34, 1480],
        ],
        3164,
      ),
    ],
  },
]

function raised(f: Form, { line, holes = [], high = 1 }: Piece) {
  const area = line.reduce(
    (s, [x, y], i) => s + x * line[(i + 1) % line.length][1] - line[(i + 1) % line.length][0] * y,
    0,
  )
  const path = area > 0 ? line : [...line].reverse()
  const top = proud * high
  // The edge is worked round in three steps, as a mason would ease it.
  const rings = [
    [0, 0],
    [0, 0.45],
    [0.0025, 0.8],
    [0.0075, 1],
  ].map(([w, h]) => ({
    z: top * h,
    line: path.map((p, i): P => {
      const [a, b] = [path[(i + path.length - 1) % path.length], path[(i + 1) % path.length]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return [p[0] - (w * (b[1] - a[1])) / l, p[1] + (w * (b[0] - a[0])) / l]
    }),
  }))
  f.slab(rings[3].line as unknown as number[][], top, 0, holes as unknown as number[][][])
  for (let k = 1; k < rings.length; k++)
    path.forEach((_, i) => {
      const j = (i + 1) % path.length
      const [q, r] = [rings[k - 1], rings[k]]
      f.quad([...q.line[i], q.z], [...q.line[j], q.z], [...r.line[j], r.z], [...r.line[i], r.z])
    })
  for (const hole of holes) {
    const turn = hole.reduce(
      (s, [x, y], i) => s + x * hole[(i + 1) % hole.length][1] - hole[(i + 1) % hole.length][0] * y,
      0,
    )
    const round = turn > 0 ? [...hole].reverse() : hole
    round.forEach((p, i) => {
      const q = round[(i + 1) % round.length]
      f.quad([p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], top], [p[0], p[1], top])
    })
  }
}

// The sunk panels of a post about its middle: left, right, low, high.
export const postPanels = [
  [-0.134, 0.134, 4.605, 4.925],
  [-0.134, 0.134, 1.453, 4.594],
  [-0.134, 0.134, 1.143, 1.378],
] as const
// Of a beam, from the middle of the post on its left to that of the next.
export const beamPanel = [0.281, 2.446, 4.554, 4.772] as const
const box = ([l, r, b, t]: readonly [number, number, number, number]) => [
  [l, b],
  [r, b],
  [r, t],
  [l, t],
]

// The grounds of the panels and the work on them, for a face at z 0 about x 0.
export function postCarving(f: Form, stone: number, wide = 1, limit = 9) {
  f.at(0, 0, -sunk, 0, () => {
    f.use('stone', stone, 0.86)
    for (const p of postPanels)
      if (p[2] < limit)
        f.slab(
          box([p[0] * wide - 0.004, p[1] * wide + 0.004, p[2] - 0.004, Math.min(limit, p[3]) + 0.004]),
          0,
          0,
        )
    f.use('stone', stone, 1.06)
    for (const piece of chain) {
      if (Math.max(...piece.line.map((p) => p[1])) > limit) continue
      const narrow = (l: P[]) => l.map(([x, y]): P => [x * wide, y])
      raised(f, { ...piece, line: narrow(piece.line), holes: piece.holes?.map(narrow) })
    }
  })
}
// A beam: seven turns of a meander between two flowers of four petals.
export function beamCarving(f: Form, stone: number) {
  f.at(0, 0, -sunk, 0, () => {
    const [l, r, b, t] = beamPanel
    f.use('stone', stone, 0.86)
    f.slab(box([l - 0.004, r + 0.004, b - 0.004, t + 0.004]), 0, 0)
    f.use('stone', stone, 1.06)
    // The laid out plate has 780 points to a metre and starts 0.169 m from the post.
    const at = (x: number, y: number): P => [0.198 + x / 780, 5 - y / 780]
    for (let k = -1; k < 7; k++) {
      const o = 158 * k
      const top: P[] = [
        [466, 262],
        [462, 234],
        [470, 226],
        [578, 226],
        [586, 234],
        [580, 264],
      ]
      const up = k < 0 ? top.slice(3) : k === 6 ? top.slice(0, 4) : top
      raised(f, {
        line: band(
          up.map(([x, y]) => at(x + o, y)),
          0.028,
        ),
      })
      if (k < 6) {
        const low: P[] = [
          [582, 256],
          [544, 280],
          [538, 304],
          [548, 312],
          [652, 312],
          [664, 304],
          [658, 280],
          [622, 256],
        ]
        raised(f, {
          line: band(
            low.map(([x, y]) => at(x + o, y)),
            0.028,
          ),
          high: 0.94,
        })
      }
    }
    for (const x of [140, 1675]) {
      const [cx, cy] = at(x, 268)
      const petals: P[] = Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * 2 * Math.PI
        const q = 0.018 + 0.058 * Math.abs(Math.cos(2 * a)) ** 1.6
        return [cx + q * Math.cos(a), cy + q * Math.sin(a)]
      })
      raised(f, { line: petals })
    }
  })
}
// A thin moulding round a panel, as on the beams.
export function margin(
  f: Form,
  stone: number,
  [l, r, b, t]: readonly [number, number, number, number],
  w: number,
) {
  f.use('stone', stone, 1.04)
  const [L, R, B, T] = [l - w, r + w, b - w, t + w]
  const h = 0.011
  const p = (x: number, y: number, z: number): XYZ => [x, y, z]
  f.slab(box([L, R, B, T]), 0, h, [box([l, r, b, t])])
  f.quad(p(l, b, h), p(r, b, h), p(r, b, 0), p(l, b, 0))
}
