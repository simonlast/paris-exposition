import * as T from 'three'
import type { Form, XYZ } from './form.ts'

// The two-tailed lion with the Slovak cross on its breast, by Otto Gutfreund, on the foot of the
// prow. Traced limb by limb on the museum's 2,000 pixel scan of A45401S, cleaned of its grain.
// Points are [x, y, radius] on an enlargement of it, 1.43 mm to the unit, with the panel's middle at
// 785 and its top at 90.
const unit = 0.00143
const limbs: [number, number, number][][] = [
  // Back, belly and the head: skull, upper jaw, lower jaw, ear.
  [
    [830, 330, 120],
    [840, 500, 170],
    [850, 680, 170],
    [870, 840, 150],
    [930, 960, 125],
  ],
  [
    [740, 300, 95],
    [660, 292, 66],
    [570, 300, 42],
    [488, 312, 24],
  ],
  [
    [710, 395, 50],
    [600, 406, 24],
    [486, 398, 13],
  ],
  [
    [810, 240, 45],
    [832, 160, 10],
  ],
  // The crown, a band with four points.
  [
    [570, 226, 22],
    [760, 226, 24],
  ],
  [
    [575, 220, 20],
    [556, 160, 8],
  ],
  [
    [620, 220, 20],
    [612, 156, 8],
  ],
  [
    [680, 220, 20],
    [668, 156, 8],
  ],
  [
    [740, 220, 20],
    [738, 160, 8],
  ],
  // Mane in locks down the nape.
  [
    [850, 250, 60],
    [908, 254, 16],
  ],
  [
    [860, 330, 85],
    [920, 400, 38],
    [946, 462, 9],
  ],
  [
    [940, 380, 30],
    [1010, 440, 24],
    [1062, 500, 9],
  ],
  // Raised arm, then the lower one, each with its claws.
  [
    [720, 600, 110],
    [570, 590, 128],
    [450, 530, 112],
    [350, 455, 82],
  ],
  [
    [345, 405, 38],
    [216, 338, 20],
  ],
  [
    [345, 440, 38],
    [214, 402, 21],
  ],
  [
    [370, 485, 40],
    [280, 455, 24],
  ],
  [
    [355, 370, 40],
    [300, 256, 16],
  ],
  [
    [390, 390, 42],
    [384, 290, 18],
  ],
  [
    [720, 740, 130],
    [570, 740, 114],
    [440, 735, 92],
    [350, 712, 72],
  ],
  [
    [330, 660, 42],
    [182, 585, 20],
  ],
  [
    [330, 695, 42],
    [168, 676, 24],
  ],
  [
    [350, 740, 42],
    [196, 744, 31],
  ],
  [
    [410, 770, 48],
    [308, 826, 38],
  ],
  // Left hind leg, its knee a round boss.
  [
    [830, 960, 98],
    [720, 1040, 125],
    [610, 1110, 130],
    [500, 1200, 115],
    [420, 1230, 90],
  ],
  [
    [390, 1140, 55],
    [270, 1082, 18],
  ],
  [
    [380, 1210, 55],
    [232, 1238, 26],
  ],
  [
    [420, 1270, 64],
    [292, 1348, 38],
  ],
  [
    [520, 1290, 72],
    [460, 1366, 46],
  ],
  // Right hind leg on its broad foot, with the spur at the heel.
  [
    [990, 1000, 125],
    [1040, 1130, 100],
    [1040, 1240, 95],
    [970, 1290, 85],
  ],
  [
    [950, 1290, 66],
    [796, 1322, 34],
  ],
  [
    [980, 1330, 58],
    [880, 1372, 38],
  ],
  [
    [1060, 1320, 60],
    [985, 1380, 36],
  ],
  [
    [1120, 1290, 55],
    [1080, 1392, 32],
  ],
  [
    [1110, 1240, 45],
    [1225, 1272, 24],
    [1248, 1236, 6],
  ],
  // The tail, turned over at the top into a tuft of three points.
  [
    [1000, 830, 110],
    [1090, 880, 110],
    [1190, 980, 118],
    [1290, 1070, 118],
    [1350, 1000, 70],
    [1358, 920, 50],
    [1302, 790, 55],
    [1328, 680, 58],
    [1338, 600, 54],
    [1290, 530, 52],
    [1190, 505, 46],
    [1122, 545, 34],
    [1106, 596, 9],
  ],
  [
    [1150, 480, 58],
    [1060, 425, 45],
    [1032, 360, 40],
    [1078, 270, 24],
    [1110, 222, 6],
  ],
  [
    [1180, 460, 58],
    [1160, 350, 48],
    [1165, 270, 27],
    [1182, 214, 6],
  ],
  [
    [1270, 450, 55],
    [1310, 380, 50],
    [1350, 290, 35],
    [1385, 220, 18],
    [1408, 185, 5],
  ],
]
// Drilled hollows where the arms part, and in the hind paw.
const pits = [
  [525, 645, 26],
  [510, 1096, 26],
]

// The breast shield, its foot drawn in, and the double cross sunk into it.
const shield = (x: number, y: number) => {
  const half = y < 760 ? 185 : 185 * Math.sqrt(Math.max(0, 1 - ((y - 760) / 110) ** 2))
  return Math.min(half - Math.abs(x - 768), y - 385)
}
const bars = [
  [715, 800, 446, 815],
  [640, 888, 522, 592],
  [600, 905, 666, 738],
]
const cross = (x: number, y: number) => bars.some(([a, b, c, d]) => x > a && x < b && y > c && y < d)

export function czechLion(f: Form, z: number, top: number, paint: number) {
  const [x0, x1, y0, y1] = [136, 1432, 136, 1436]
  const step = 8.5
  const [nx, ny] = [Math.round((x1 - x0) / step), Math.round((y1 - y0) / step)]
  const heights = new Float32Array((nx + 1) * (ny + 1))
  const at = (i: number, j: number) => heights[j * (nx + 1) + i]
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const [x, y] = [x0 + ((x1 - x0) * i) / nx, y0 + ((y1 - y0) * j) / ny]
      let best = 0
      for (const limb of limbs)
        for (let k = 1; k < limb.length; k++) {
          const [a, b] = [limb[k - 1], limb[k]]
          const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
          const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)))
          const r = a[2] + t * (b[2] - a[2])
          const deep = r - Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy)
          if (deep <= 0) continue
          // Cut straight down at the outline, then swelling like a cushion.
          const swell = 1 - (1 - Math.min(1, deep / Math.max(1, Math.min(r, 72)))) ** 2
          best +=
            (Math.min(1, deep / 11) * (0.042 + 0.00006 * r + swell * 0.0008 * Math.min(r, 64))) ** 9
        }
      // One limb passes softly into the next.
      best = Math.min(0.108, best ** (1 / 9))
      for (const [a, b, r] of pits) best -= 0.05 * Math.max(0, 1 - Math.hypot(x - a, y - b) / r) ** 0.5
      const s = shield(x, y)
      if (s > 0)
        best = cross(x, y)
          ? 0.066
          : Math.max(best, 0.104 * Math.sin((Math.min(1, s / 55) * Math.PI) / 2))
      heights[j * (nx + 1) + i] = best
    }
  const point = (i: number, j: number): XYZ => [
    (x0 + ((x1 - x0) * i) / nx - 785) * unit,
    top - (y0 + ((y1 - y0) * j) / ny - 90) * unit,
    z + at(i, j) - 0.002,
  ]
  const base = new T.Color(paint)
  const clamp = (v: number, n: number) => Math.min(n, Math.max(0, v))
  // Rain leaves its dust where the ground lies deep beside a limb.
  const tint = (i: number, j: number): XYZ => {
    let above = 0
    for (const [a, b] of [
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
      [0, -4],
    ])
      above += Math.max(0, at(clamp(i + a, nx), clamp(j + b, ny)) - at(i, j))
    const k = Math.max(0.55, 1.04 - 2.4 * above)
    return [base.r * k, base.g * k, base.b * k]
  }
  const normal = (i: number, j: number) => {
    const slope = (a: number, b: number, c: number, d: number, run: number) =>
      (at(clamp(a, nx), clamp(b, ny)) - at(clamp(c, nx), clamp(d, ny))) / run
    return new T.Vector3(
      -slope(i + 1, j, i - 1, j, 2 * step * unit),
      slope(i, j + 1, i, j - 1, 2 * step * unit),
      1,
    ).normalize()
  }
  f.use('stone')
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      if (at(i, j) + at(i + 1, j) + at(i, j + 1) + at(i + 1, j + 1) === 0) continue
      const c = [
        [i, j + 1],
        [i + 1, j + 1],
        [i + 1, j],
        [i, j],
      ]
      for (const t of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const [p, q, r] = t.map((k) => c[k])
        f.tri(
          point(p[0], p[1]),
          point(q[0], q[1]),
          point(r[0], r[1]),
          [p, q, r].map(([a, b]) => normal(a, b)),
          undefined,
          [p, q, r].map(([a, b]) => tint(a, b)),
        )
      }
    }
}
