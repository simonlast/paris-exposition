import { BufferGeometry, Float32BufferAttribute } from 'three'
import { relief } from './kit.ts'

// The royal arms above the east arch. Measured in the A45534 crop beginning
// at (1020, 535). A45535 confirms the open spaces around the supporters.
// Shallow relief and metal palettes are estimates. A45536 constrains the
// width of the return but cannot resolve fine depth or the motto lettering.
type Point = [u: number, v: number, r?: number]
const tau = Math.PI * 2
function surface() {
  const xyz: number[] = [],
    index: number[] = []
  function vertex(x: number, y: number, z: number) {
    xyz.push((x - 135) / 94, 9.78 + (158 - y) / 94, z / 94)
  }
  function strip(k: number, stride: number) {
    index.push(k - stride - 1, k - 1, k, k - stride - 1, k, k - stride)
  }
  // Roll a convex section along a centreline. The side rails enter the
  // underlying surface. Taper the profile around narrow joints and tips.
  function band(path: Point[], width: number, z: number, rise: number) {
    const steps = width > 3 ? 5 : 3
    path.forEach(([x, y, r], i) => {
      const [a, b] = path[Math.max(i - 1, 0)]
      const [c, d] = path[Math.min(i + 1, path.length - 1)]
      const scale = (r ?? width) / Math.max(0.001, Math.hypot(c - a, d - b))
      for (let j = 0; j <= steps; j++) {
        const t = (j / steps - 0.5) * Math.PI
        const w = scale * Math.sin(t)
        vertex(x + (d - b) * w, y - (c - a) * w, z + rise * Math.cos(t))
        if (i && j) strip(xyz.length / 3 - 1, steps + 1)
      }
    })
  }
  // Slightly domed escutcheon sectors and raised bosses.
  function boss(
    x: number,
    y: number,
    w: number,
    h: number,
    z: number,
    rise: number,
    a = 0,
    b = tau,
    n = 10,
  ) {
    const k = xyz.length / 3
    vertex(x, y, z + rise)
    for (let j = 1; j <= 2; j++) {
      for (let i = 0; i <= n; i++) {
        const t = a + ((b - a) * i) / n
        const radius = j === 1 ? 0.68 : 1
        vertex(
          x + w * radius * Math.cos(t),
          y - h * radius * Math.sin(t),
          z + (j === 1 ? 0.72 : 0) * rise,
        )
        if (i) {
          const m = xyz.length / 3 - 1
          if (j === 1) index.push(k, m - 1, m)
          else strip(m, n + 1)
        }
      }
    }
  }
  function finish() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(xyz, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }
  return { boss, band, finish }
}
type Surface = ReturnType<typeof surface>
function ellipse(x: number, y: number, w: number, h: number, n = 32): Point[] {
  return Array.from({ length: n + 1 }, (_, j) => [
    x + w * Math.sin((tau * j) / n),
    y + h * Math.cos((tau * j) / n),
  ])
}
function blue({ boss, band }: Surface) {
  // Quartered oval, raised garter and the folded blue band below the feet.
  boss(132, 104, 34, 42, -0.14, 2.1, 0, tau, 28)
  boss(132, 104, 26, 33, 1.63, 1.74, Math.PI, Math.PI * 1.5)
  band(ellipse(132, 104, 29.75, 36.9), 3.6, 0.52, 2.35)
  const scroll = (x: number) => 151.2 + 0.00257 * (x - 132) ** 2
  band(
    Array.from({ length: 31 }, (_, i) => [36 + 6.4 * i, scroll(36 + 6.4 * i)]),
    5.41,
    -0.18,
    2.51,
  )
  for (const s of [-1, 1]) {
    band(
      [
        [132 + 95 * s, 174, 5.2],
        [132 + 99 * s, 177],
        [132 + 98 * s, 179],
        [132 + 99 * s, 182],
        [132 + 103 * s, 183],
        [132 + 105 * s, 186],
        [132 + 105 * s, 187.3, 3.5],
      ],
      4,
      -0.08,
      2.54,
    )
    for (const k of [29, 48, 84]) {
      const x = 132 + k * s
      band(
        [
          [x, scroll(x) - 6.1],
          [x + 0.27, scroll(x) + 6.05],
        ],
        1.78,
        -0.1,
        3.47,
      )
    }
  }
}
function red({ boss }: Surface) {
  for (const t of [Math.PI / 2, 1.5 * Math.PI]) boss(132, 104, 26, 33, 1.63, 1.74, t, t + Math.PI / 2)
  boss(132, 43, 30, 17, -0.12, 2.6, 0, tau, 18)
}
function gold({ boss, band }: Surface) {
  // Garter rim, inner piping, quarters and the larger device outlines only.
  for (const [w, h] of [
    [33, 41],
    [26, 33],
  ])
    band(ellipse(132, 104, w, h), 1.202, 0.54, 2.37)
  band(
    [
      [106, 104],
      [132, 104],
      [158, 104],
    ],
    0.74,
    2.37,
    1.64,
  )
  band(
    [
      [132, 71],
      [132, 104],
      [132, 137],
    ],
    0.73,
    2.38,
    1.65,
  )
  boss(132, 104, 26, 33, 1.63, 1.74, 0, Math.PI / 2)
  // Sloping harp frame in the blue quarter.
  band(
    [
      [110, 108],
      [117, 110],
      [125, 109],
      [121, 121],
      [122, 131],
      [115, 123],
      [110, 108],
    ],
    1.32,
    2.77,
    1.68,
  )
  for (let i = 0; i < 3; i++)
    band(
      [
        [115 + 2.35 * i, 111],
        [117 + 1.88 * i, 119 + i * 2],
      ],
      0.36,
      2.96,
      1.26,
    )
  for (const [x, y, s] of [
    [112, 97, 1],
    [114, 90, 0.92],
    [119, 83, 0.68],
    [135, 110, 1.22],
    [135, 117, 1.01],
    [135, 125, 0.69],
  ]) {
    band(
      [
        [x, y - 1],
        [x + 3 * s, y + 1],
        [x + 9 * s, y - 1],
        [x + 13 * s, y - 1.2],
        [x + 11 * s, y + 1],
        [x + 7 * s, y + 2],
      ],
      1.2,
      2.81,
      1.63,
    )
    boss(x + 1.7, y - 1.3, 1.72, 1.33, 2.91, 1.74, 0, tau, 5)
  }
  // Arches, broad lower circlet and central raised band of the crown.
  band(
    [
      [104, 42],
      [104, 34],
      [112, 26],
      [124, 22],
      [132, 20],
      [140, 22],
      [152, 26],
      [160, 34],
      [160, 42],
    ],
    1.66,
    0.02,
    2.74,
  )
  band(
    [
      [108, 39],
      [119, 31],
      [132, 27],
      [145, 31],
      [156, 39],
    ],
    1.35,
    1.69,
    1.86,
  )
  band(
    [
      [106, 55],
      [118, 53],
      [132, 52],
      [146, 53],
      [158, 55],
    ],
    4.59,
    -0.05,
    3.56,
  )
  band(
    [
      [132, 20],
      [132, 29],
      [132, 39],
    ],
    3.28,
    1.16,
    2.84,
  )
  for (const x of [104, 116, 132, 148, 160]) {
    const y = 41 + 0.007 * (x - 132) ** 2
    band(
      [
        [132 + (x - 132) * 0.88, 53],
        [x, y - 4.19],
      ],
      1.28,
      -0.02,
      3.75,
    )
    band(
      [
        [x - 2.7, y],
        [x, y - 1],
        [x + 2.7, y],
      ],
      1.37,
      0.42,
      3.69,
    )
    boss(x, y - 0.94, 1.9, 2.14, 2.9, 1.18)
  }
  boss(132, 19, 3.17, 3.01, -0.12, 3.54)
  band(
    [
      [132, 20],
      [132, 12],
    ],
    0.87,
    0.02,
    2.66,
  )
  band(
    [
      [129, 15],
      [135, 15],
    ],
    0.87,
    0.02,
    2.66,
  )
  // Lion. Two forelegs cross the rim at different heights.
  band(
    [
      [82, 76, 8],
      [80, 88, 13],
      [84, 100, 11],
      [80, 111, 9],
      [73, 119, 8],
      [62, 131, 9],
      [57, 137, 5],
    ],
    7,
    -0.08,
    3.5,
  )
  band(
    [
      [86, 87, 4],
      [94, 79, 3],
      [100, 74, 2],
      [108, 74, 3],
    ],
    3,
    0.01,
    3.48,
  )
  band(
    [
      [82, 107, 6],
      [84, 116, 4],
      [96, 116, 3],
      [106, 114, 4],
    ],
    4,
    0.31,
    4.15,
  )
  band(
    [
      [71, 121, 7],
      [67, 138, 5],
      [60, 148, 3],
      [49, 153, 3],
      [49, 165, 2],
      [54, 166, 2],
    ],
    4,
    -0.05,
    3.41,
  )
  band(
    [
      [79, 123, 4],
      [86, 131],
      [79, 145, 2],
      [82, 152, 2],
      [88, 150, 2],
    ],
    3.38,
    -0.1,
    2.65,
  )
  boss(76, 75, 15, 12, -0.23, 4.63)
  for (const [x, y] of [
    [67, 69],
    [64, 75],
    [69, 80],
    [72, 85],
    [77, 90],
    [82, 93],
    [88, 93],
    [91, 89],
  ])
    band(
      [
        [x + 3, y - 4, 2],
        [x + 0.4, y - 2, 4.4],
        [x - 2, y + 1.2, 3.4],
        [x - 4.7, y + 3, 0.55],
      ],
      3.2,
      0.23,
      4.55,
    )
  band(
    [
      [81, 72],
      [88, 75],
      [91, 82, 2],
      [87, 86, 3],
      [81, 82],
    ],
    3.64,
    2.9,
    2.62,
  )
  band(
    [
      [67, 126],
      [57, 132],
      [52, 134],
      [46, 133],
      [43, 129],
      [43, 122],
      [45, 116],
      [51, 111],
      [54, 107],
      [55, 102],
      [53, 94],
      [49, 89, 2.1],
      [47, 84, 2.85],
      [48, 79, 2.13],
      [51, 75, 0.54],
    ],
    1.8,
    -0.18,
    2.27,
  )
  band(
    [
      [64, 79],
      [69, 87],
      [80, 87],
      [85, 85],
    ],
    1.38,
    2.93,
    1.98,
  )
  // Long diagonal horn and collar on the second supporter.
  band(
    [
      [185, 75, 2.6],
      [180, 70, 1.64],
      [172, 58, 0.42],
    ],
    1.06,
    -0.16,
    4.61,
  )
  band(
    [
      [174, 94],
      [182, 98],
      [191, 97],
      [196, 93],
    ],
    1.27,
    0.9,
    3.24,
  )
}
function pale({ boss, band }: Surface) {
  // The pale supporter is difficult to separate from the limewash.
  // Follow the dark lower outlines visible in both frontal exposures.
  band(
    [
      [193, 84, 7],
      [184, 91, 8],
      [185, 102, 10],
      [189, 113, 8],
      [198, 123, 7],
      [206, 132, 6],
    ],
    7,
    -0.18,
    3.68,
  )
  boss(188, 80, 10.8, 8.8, -0.07, 4.03)
  band(
    [
      [189, 76, 7],
      [182, 73, 5],
      [172, 78, 4],
      [166, 82, 3],
    ],
    4,
    0.09,
    3.77,
  )
  band(
    [
      [188.3, 78, 3.22],
      [197, 67, 0.37],
    ],
    2.43,
    -0.11,
    4.45,
  )
  band(
    [
      [182, 99, 5],
      [170, 87, 3],
      [164, 76, 2.49],
      [157, 75, 3],
    ],
    3.24,
    0.38,
    3.54,
  )
  band(
    [
      [186, 107, 5],
      [171, 113, 3],
      [163, 115],
      [158, 115, 2.67],
    ],
    3,
    0.51,
    4.28,
  )
  band(
    [
      [194, 119, 5],
      [186, 126],
      [190, 137, 2.94],
      [184, 150, 1.68],
      [181, 151, 2.31],
    ],
    3,
    -0.08,
    3.13,
  )
  band(
    [
      [204, 128, 7],
      [203, 138, 5],
      [212, 147, 2.7],
      [216, 160, 2.1],
      [213, 163, 2.2],
    ],
    3.69,
    -0.1,
    3.64,
  )
  band(
    [
      [198, 125],
      [208, 126],
      [213, 126],
      [216, 128],
      [218, 135],
      [222, 138],
      [229, 141, 2.65],
      [233, 146, 2.5],
      [232, 152],
      [229, 155],
      [221, 155, 1.4],
      [217, 153, 0.62],
    ],
    1.81,
    -0.06,
    2.77,
  )
  band(
    [
      [194, 77, 2.14],
      [199, 83, 4.39],
      [196, 88],
      [201, 96],
      [199, 105],
      [206, 112, 0.89],
    ],
    3.5,
    -0.17,
    2.92,
  )
}
function shadow({ boss, band }: Surface) {
  band(
    [
      [79, 81, 0.4],
      [84, 83, 1.2],
      [89, 83, 1.6],
      [91, 81, 0.52],
    ],
    1.5,
    3.3,
    2.56,
  )
  // Darker joints and enamel around the large shield, cross and hoof edges.
  band(ellipse(132, 104, 34.1, 41.9), 0.72, -0.29, 1.53)
  band(
    [
      [106, 60],
      [116, 58],
      [132, 57],
      [148, 58],
      [158, 60],
    ],
    0.95,
    0.02,
    2.84,
  )
  band(
    [
      [136, 98],
      [143, 94],
      [148, 94],
      [144, 89],
      [141, 83],
      [137, 84],
    ],
    1.53,
    2.95,
    1.14,
  )
  band(
    [
      [144, 95],
      [150, 98],
      [153, 95],
    ],
    0.76,
    2.91,
    1.08,
  )
  for (const [x, y, w] of [
    [83, 74, 1.9],
    [90, 78, 1.95],
    [87, 85, 1.93],
    [181, 80, 1.48],
    [166, 82, 1.55],
    [212, 163, 2.29],
    [181, 151, 2.1],
    [158, 114, 1.86],
    [157, 75, 1.59],
  ])
    boss(x, y, w, w * 0.8, 3, 3.63, 0, tau, 6)
  for (const x of [119, 132, 145])
    boss(x, 52 + 0.012 * (x - 132) ** 2, 1.31, 1.13, 3.51, 0.78, 0, tau, 6)
}
export function britishArms() {
  for (const [name, colour, draw] of [
    ['blue', 0x858198, blue],
    ['red', 0x995f53, red],
    ['gold', 0xc4a67a, gold],
    ['pale', 0xd7d4ce, pale],
    ['shadow', 0x544435, shadow],
  ] as const)
    relief(
      'british-arms-' + name,
      () => {
        const s = surface()
        draw(s)
        return s.finish()
      },
      0,
      0,
      0,
      1,
      1,
      1,
      colour,
    )
}
