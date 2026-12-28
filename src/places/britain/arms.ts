import { setSmoothNormals } from '../../geometry/mold.ts'
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { relief } from '../../kit/kit.ts'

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
    const steps = width > 3 ? 4 : width < 1.06 ? 2 : 3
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
    n = 6,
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
    setSmoothNormals(g)
    return g
  }
  // Loft a relief from measured transverse sections. Radii are in plate
  // pixels. The final coordinate is the ridge height of a half-ellipse.
  // Half-step samples soften changes in width at the haunches and hocks.
  function form(rings: [number, number, number, number][], sides = 5, base = -0.12) {
    const sections = rings.flatMap((r, i) => {
      const n = rings[i + 1]
      if (!n || Math.hypot(n[0] - r[0], n[1] - r[1]) < 5.34) return [r]
      const p = rings[i - 1] ?? r
      const q = rings[i + 2] ?? n
      return [r, r.map((x, j) => (9 * (x + n[j]) - p[j] - q[j]) / 16)]
    })
    for (let i = 0; i < sections.length; i++) {
      const [x, y, r, h] = sections[i]
      const [u, v] = sections[Math.max(0, i - 1)]
      const [a, b] = sections[Math.min(i + 1, sections.length - 1)]
      const w = r / Math.max(0.001, Math.hypot(a - u, b - v))
      for (let j = 0; j <= sides; j++) {
        const t = (j / sides - 0.5) * Math.PI
        const offset = w * Math.sin(t)
        vertex(x + (b - v) * offset, y - (a - u) * offset, base + (h - base) * Math.cos(t))
        if (i && j) strip(xyz.length / 3 - 1, sides + 1)
      }
    }
  }
  return { boss, band, form, finish }
}
type Surface = ReturnType<typeof surface>
function ellipse(x: number, y: number, w: number, h: number, n = 26): Point[] {
  return Array.from({ length: n + 1 }, (_, j) => [
    x + w * Math.sin((tau * j) / n),
    y + h * Math.cos((tau * j) / n),
  ])
}
function blue({ boss, band }: Surface) {
  // Quartered oval, raised garter and the folded blue band below the feet.
  boss(132, 104, 34, 42, -0.14, 2.1, 0, tau, 24)
  boss(132, 104, 26, 33, 1.63, 1.74, Math.PI, Math.PI * 1.5)
  band(ellipse(132, 104, 29.75, 36.9), 3.6, 0.52, 2.35)
  const scroll = (x: number) => 151.2 + 0.00257 * (x - 132) ** 2
  // The ribbon lies in folds: a long middle piece, a shorter one tucked behind it on either side,
  // and then one in front again.
  for (const [from, to, low, z] of [
    [-38, 38, 0, 0.5],
    [-59, -37, 2.5, -0.9],
    [37, 59, 2.5, -0.9],
    [-97, -61, 0, 0.4],
    [61, 97, 0, 0.4],
  ])
    band(
      Array.from({ length: 11 }, (_, i): Point => {
        const x = 132 + from + ((to - from) * i) / 10
        return [x, scroll(x) + low]
      }),
      5.6,
      z,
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
    for (const k of [37.6, 61.4, 84]) {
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
function red({ boss, band }: Surface) {
  for (const t of [Math.PI / 2, 1.5 * Math.PI]) boss(132, 104, 26, 33, 1.63, 1.74, t, t + Math.PI / 2)
  boss(132, 42, 30, 14.67, -0.12, 2.6, 0, tau, 18)
  // Central mass and separated limbs of the upright figure in the gold quarter.
  boss(142.7, 84.3, 2.71, 3.58, 2.71, 2.07, 0, tau, 6)
  band(
    [
      [140, 84],
      [138.4, 83.7, 0.91],
    ],
    1.26,
    2.61,
    1.92,
  )
  band(
    [
      [142, 86, 1.7],
      [144.3, 90, 2.71],
      [145.9, 93.8, 2.68],
      [148.7, 96.4, 1.24],
      [152, 99, 0.78],
      [149, 99.5, 0.74],
    ],
    1.3,
    2.55,
    2.19,
  )
  band(
    [
      [145, 94],
      [142, 95.2, 1.93],
      [139.6, 99.1, 0.97],
      [137.2, 98.9, 0.71],
    ],
    1.22,
    2.64,
    2.05,
  )
  band(
    [
      [142, 88],
      [139.6, 88.9],
      [137.2, 86.9, 0.74],
      [136.6, 85, 0.4],
    ],
    1.13,
    2.72,
    1.95,
  )
  band(
    [
      [143, 89.3],
      [141, 91],
      [138.7, 90.7, 0.76],
      [136.7, 91.2, 0.69],
    ],
    1.11,
    2.68,
    1.84,
  )
  band(
    [
      [147, 93],
      [150.3, 93.7],
      [150.8, 91.8],
      [148.3, 88.8],
      [147.7, 86.4, 1.08],
      [148.2, 85.7, 0.31],
    ],
    0.69,
    2.52,
    1.84,
  )
}
function gold({ boss, band, form }: Surface) {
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
    [112.2, 97, 1.18],
    [114, 90, 0.92],
    [119, 83, 0.68],
    [135, 110, 1.28],
    [135, 117, 1.01],
    [135, 125, 0.69],
  ]) {
    // Each miniature figure has its own head, back, paws and curled tail.
    const stroke = (pts: number[][], w: number) =>
      band(
        pts.map(([a, b]) => [x + s * a, y + b]),
        w,
        2.7,
        1.76,
      )
    stroke(
      [
        [2, 0],
        [4, 0.47],
        [7, -0.52],
        [9, 0.11],
      ],
      1.24,
    )
    boss(x + s * 1.6, y - 1.3, 1.58, 1.59, 2.89, 1.81, 0, tau, 5)
    stroke(
      [
        [0, 1.9],
        [3, 1.8],
        [3, 0.38],
      ],
      0.69,
    )
    stroke(
      [
        [5.9, 1.91],
        [8, 0.1],
        [9.7, 1.74],
      ],
      0.76,
    )
    stroke(
      [
        [9, 0.53],
        [11, -0.68],
        [10.5, -2.06],
        [7.82, -1.88],
      ],
      0.46,
    )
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
  // The lion's visible flank curves inward above a full haunch. Carry
  // the section down over the hock to the leading edge of the ribbon.
  form(
    [
      [79, 76, 2, 2],
      [80, 82, 10, 4],
      [82, 90, 12.4, 4.5],
      [84, 99, 11.6, 4.65],
      [81, 108, 9, 3.85],
      [77, 114, 7.6, 3.34],
      [69, 122, 9.25, 4.48],
      [62, 130, 8.2, 4.46],
      [58, 138, 6.37, 3.86],
      [54, 145, 4.81, 3.66],
      [49, 150, 3.27, 3.16],
      [46.8, 154, 3.05, 2.81],
      [47.6, 160, 2.13, 2.7],
      [49.7, 165, 2.8, 3.26],
      [50.5, 168, 1.51, 2.27],
    ],
    5,
  )
  form(
    [
      [70, 119, 1.1, 1],
      [76, 124, 6, 3.3],
      [84, 129, 4.37, 3.21],
      [84, 133, 3.14, 2.99],
      [80, 141, 2.44, 2.66],
      [79, 146, 2, 2.8],
      [82, 151, 3.3, 3.14],
    ],
    4,
  )
  for (const [x, y] of [
    [49, 165],
    [82, 151],
  ]) {
    form(
      [
        [x - 1.3, y - 3, 1.53, 2.3],
        [x, y - 1, 3.35, 3.79],
        [x + 3, y, 3.48, 4.23],
        [x + 6.8, y + 0.3, 2.55, 3.2],
        [x + 7.36, y + 0.2, 0.25, 1.91],
      ],
      4,
    )
    for (let i = 0; i < 3; i++)
      boss(x + 2 + i * 2.1, y + 0.45 - i * 0.33, 1.56, 1.87, 2, 2.54, 0, tau, 4)
  }
  // Rear leg and two outstretched paws. The nearer paw overlaps the rim.
  form(
    [
      [84, 92, 5.8, 2.16],
      [89, 86, 4.73, 2.56],
      [91, 79, 4.37, 3.04],
      [94, 74, 3.33, 3.18],
      [99, 73, 2.68, 2.77],
      [106, 73, 3.6, 3.61],
      [109, 74, 2.96, 4.35],
      [110, 75, 1.16, 3.4],
    ],
    4,
  )
  form([
    [79, 97, 1.2, 1.86],
    [79, 103, 6.84, 4.67],
    [81, 110, 7.06, 4.99],
    [85, 114, 5.42, 4.68],
    [90, 115, 4.49, 4.57],
    [97, 116, 3.8, 3.97],
    [102, 114, 4.31, 4.64],
    [106, 115, 3.27, 4.58],
    [108, 116, 0.7, 3.23],
  ])
  for (const [x, y] of [
    [108, 73],
    [104, 114],
  ])
    for (let i = -1; i <= 1; i++) boss(x + 0.7 * i, y + 1.9 * i, 2.5, 1.42, 3.1, 1.87, 0, tau, 4)
  // Overlapping locks cover the shoulder and curve below the muzzle.
  form(
    [
      [68.4, 62.62, 2.16, 2.4],
      [69.9, 64.2, 6.91, 3.86],
      [72, 66, 9.04, 4.26],
      [73, 71, 12.37, 4.88],
      [75, 78, 13.3, 5.08],
      [79, 85, 11.41, 5.07],
      [83, 90, 8.7, 4.37],
      [88, 94, 2.66, 3.21],
    ],
    5,
  )
  for (let i = 0; i < 5; i++) {
    const x = 62 + 3.07 * i + Math.sin(2.2 * i),
      y = 67 + 5.86 * i + 1.2 * Math.sin(1.94 * i)
    form(
      [
        [x + 7.16, y - 4, 1.82, 3.77],
        [x + 1.56, y, 4.23, 5.64],
        [x, y + 5, 4.48, 5.96],
        [x + 5, y + 8, 3.71, 5.93],
        [x + 11 + 1.3 * Math.sin(i), y + 8.4 - i * 0.46, 2.07, 5.67],
        [x + 15 + 1.75 * Math.cos(3.1 * i), y + 10 + i * 0.53, 0.14, 3.3],
      ],
      4,
      1.36,
    )
  }
  form(
    [
      [78, 79, 0.78, 3.19],
      [81, 85, 5.42, 5.56],
      [87, 91, 4.64, 5.6],
      [90, 97, 2.71, 5.48],
      [91, 101, 0.18, 4.45],
    ],
    4,
    1.79,
  )
  form(
    [
      [84, 84, 1.34, 3.12],
      [89, 87, 3.42, 5.19],
      [91, 90, 3.06, 5.68],
      [91, 94, 1.69, 5.37],
      [93.5, 97, 0.34, 3.26],
    ],
    4,
    1.1,
  )
  form(
    [
      [77, 115, 1.73, 3.36],
      [70, 122, 6.04, 5.09],
      [67, 129, 4.47, 4.67],
      [63, 135, 0.54, 2.8],
    ],
    4,
    1.29,
  )
  form(
    [
      [66, 69, 1.61, 3.35],
      [68, 65, 3.6, 4.84],
      [71, 64, 3.9, 5.22],
      [75, 65, 3.23, 5.51],
      [80, 68, 2.9, 5.92],
      [82, 70, 0.32, 5.2],
    ],
    5,
    1.12,
  )
  form(
    [
      [71, 65, 0.64, 4.21],
      [72, 69, 2.78, 5.42],
      [69, 74, 3.56, 5.88],
      [68, 77, 2.21, 6.06],
      [70, 81, 0.17, 5.3],
    ],
    4,
    1.26,
  )
  // Overhanging brow, a pronounced cheekbone, and a short low jaw.
  form(
    [
      [68, 66, 1.38, 3.82],
      [71, 69, 3.45, 5.13],
      [78, 71, 4.84, 6.28],
      [82, 73, 2.94, 6.65],
      [85.2, 74.8, 2.24, 6.33],
      [87, 76, 0.77, 4.71],
    ],
    5,
    1.43,
  )
  form(
    [
      [71, 73, 0.44, 4.1],
      [74, 76, 3.76, 5.99],
      [79, 79, 3.73, 6.1],
      [81, 83, 2.94, 5.84],
      [84, 86, 0.57, 4.63],
    ],
    4,
    2.16,
  )
  form(
    [
      [83, 74, 1.35, 4.96],
      [85, 77, 2.4, 5.93],
      [86, 80, 3.8, 6.4],
      [86, 82.8, 2.45, 6.18],
      [87, 84, 0.4, 4.42],
    ],
    4,
    2.44,
  )
  form(
    [
      [81, 82, 1.2, 4.96],
      [83, 84.7, 2.66, 6.01],
      [86, 86, 2.12, 6.17],
      [88, 85.4, 0.44, 5.27],
    ],
    4,
    2.06,
  )
  form(
    [
      [68, 127, 1.8, 2],
      [60, 132, 2.08, 2.4],
      [51, 134, 1.69, 2.34],
      [46, 131, 1.45, 2.27],
      [45, 124, 1.47, 2.28],
      [49, 115, 1.48, 2.31],
      [53, 107, 1.51, 2.25],
      [52, 97, 1.22, 2.42],
      [49, 90, 2.08, 2.49],
      [48, 84, 2.81, 2.86],
      [49, 80, 1.98, 2.37],
      [52, 76, 0.19, 1.46],
    ],
    3,
  )
  // Horn and collar
  form(
    [
      [183, 73, 2.23, 4.8],
      [179, 68, 1.63, 4.82],
      [172, 58, 0.18, 2.93],
    ],
    4,
  )
  form(
    [
      [174, 93, 0.68, 2.13],
      [179, 95, 1.57, 4.93],
      [186, 95, 1.43, 5.36],
      [192, 93, 1.36, 4.91],
      [197, 89, 0.94, 3.26],
    ],
    4,
  )
}
function pale({ boss, form }: Surface) {
  // Raised shoulder and deep breast taper into a rounded flank.
  form(
    [
      [190, 77, 2.1, 2],
      [190, 82, 7.37, 3.5],
      [186, 89, 10.89, 4.19],
      [184, 96, 11.51, 4.61],
      [184, 104, 10.54, 4.63],
      [187, 112, 9.57, 4.13],
      [193, 119, 8.51, 3.84],
      [200, 125, 8.01, 4.51],
      [204, 132, 6.91, 4.29],
      [204, 138, 4.63, 3.56],
      [209, 144, 3.62, 3.3],
      [213.6, 148, 2.77, 2.87],
      [215.4, 151, 2.58, 2.75],
      [216, 157, 2.12, 2.8],
      [215, 160, 2.36, 3.45],
      [213, 163, 2.64, 3.81],
    ],
    5,
  )
  form(
    [
      [194, 115, 1.24, 1.53],
      [191, 121, 5.26, 3.96],
      [185, 127, 4.71, 3.64],
      [185, 132, 3.24, 3.48],
      [188, 137, 2.55, 3],
      [186, 143, 1.83, 2.66],
      [184, 149, 2.17, 3.01],
      [181.2, 152, 2.47, 3.63],
    ],
    4,
  )
  // The far foreleg passes behind the nose up to the top of the oval.
  form(
    [
      [184, 98, 2.3, 2.43],
      [178, 92, 4.45, 2.69],
      [173, 84, 3.68, 2.63],
      [169, 78, 3.38, 2.86],
      [164, 76, 2.72, 2.78],
      [158, 75, 2.53, 3.45],
    ],
    4,
  )
  form([
    [189, 97, 1.09, 2.43],
    [184, 100, 6.49, 5.17],
    [178, 105, 5.62, 5.18],
    [174, 108, 4.8, 4.93],
    [168, 110, 3.84, 4.59],
    [163, 111, 3.18, 4.17],
    [159, 112, 3.36, 4.32],
  ])
  form(
    [
      [189, 102, 1.28, 2.44],
      [186, 106, 5.61, 4.89],
      [186, 111, 4.61, 4.43],
      [189, 115, 0.44, 2.94],
    ],
    4,
    1.9,
  )
  form(
    [
      [192, 99, 0.57, 3.1],
      [189, 101, 2.26, 4.46],
      [188.4, 106, 2.89, 4.97],
      [190.5, 111, 1.35, 4.16],
      [194, 114, 0.43, 2.43],
    ],
    4,
    1.66,
  )
  form(
    [
      [182, 81, 1.22, 4.81],
      [185, 82, 3.41, 5.61],
      [189, 81, 3.1, 5.8],
      [192, 78, 0.53, 4.29],
    ],
    4,
    1.7,
  )
  // Head facing the oval with a low nose and clear undercut at the jaw.
  form(
    [
      [196, 76, 1.27, 2.7],
      [192, 76, 6.5, 4.6],
      [188, 77, 8.82, 5.34],
      [183, 78, 7.75, 5.31],
      [178, 79, 5.24, 5.29],
      [173, 81, 4.03, 5.46],
      [169, 83, 4.3, 5.47],
      [166, 84, 3.05, 4.86],
      [165, 84, 1, 2.54],
    ],
    5,
  )
  form(
    [
      [193, 76, 2.97, 3.04],
      [195, 72, 2.23, 4.62],
      [198, 67, 0.48, 3.25],
    ],
    4,
  )
  form(
    [
      [178, 78, 0.31, 3.28],
      [181, 76, 2.29, 5.65],
      [185, 75, 2.73, 5.73],
      [189, 76, 0.53, 4.49],
    ],
    4,
  )
  for (let i = 0; i < 3; i++) {
    const x = 193 + 2.41 * i,
      y = 76 + 7 * i
    form(
      [
        [x - 2, y - 3, 1.15, 2.2],
        [x + 2, y, 3.44, 4.12],
        [x + 5, y + 4, 3.31, 4.64],
        [x + 5, y + 8, 2.54, 3.71],
        [x + 2, y + 13, 1.44, 3.6],
        [x + 4, y + 17, 0.21, 1.89],
      ],
      4,
    )
  }
  form(
    [
      [201, 125, 1.61, 2.19],
      [208, 124, 1.89, 2.44],
      [214, 125, 1.69, 2.2],
      [217, 131, 1.48, 2.16],
      [221, 139, 1.77, 2.25],
      [231, 144, 2.1, 2.81],
      [236, 150, 1.82, 2.35],
      [237, 159, 2.47, 2.7],
      [234, 164, 2.07, 2.56],
      [228, 165, 1.57, 2.19],
      [222, 162, 0.18, 1.3],
    ],
    3,
  )
}
function shadow({ boss, band, form }: Surface) {
  form(
    [
      [81, 81.57, 0.28, 4.9],
      [84, 82.54, 0.74, 6.26],
      [87.3, 84.3, 0.77, 6.35],
      [88, 84.9, 0.23, 5.4],
    ],
    3,
    2.9,
  )
  form(
    [
      [166, 86, 0.17, 4],
      [170, 85.6, 0.63, 5.14],
      [174, 83.6, 0.31, 4.12],
    ],
    3,
    1.74,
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
  for (const [x, y, w, h, z] of [
    [81.8, 75.7, 1.83, 1.31, 6.79],
    [88.1, 81, 1.64, 1.19, 6.72],
    [182.1, 77.6, 1.35, 0.88, 6.42],
    [167.8, 84.1, 1.09, 0.76, 5.91],
  ])
    boss(x, y, w, h, z - 1.73, 1.73, 0, tau, 7)
  // Small hoof tips over the dark rim of the oval and footband.
  for (const [x, y, w, h, z] of [
    [158.9, 111.8, 2.58, 3.05, 4.83],
    [157.6, 75.1, 2.1, 2.73, 4.19],
    [180.8, 152.4, 2.36, 1.35, 4.42],
    [213.6, 162.1, 2.58, 1.75, 4.56],
  ])
    boss(x, y, w, h, z - 2.84, 2.84, 0, tau, 6)
  for (const x of [119, 132, 145])
    boss(x, 52 + 0.012 * (x - 132) ** 2, 1.31, 1.13, 3.51, 0.78, 0, tau, 6)
}
export function britishArms() {
  for (const [name, colour, draw] of [
    ['blue', 0x6f7d92, blue],
    ['red', 0xa37468, red],
    ['gold', 0xcbb084, gold],
    ['pale', 0xe6e2d4, pale],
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
