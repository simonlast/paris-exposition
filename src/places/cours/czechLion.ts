import * as T from 'three'
import type { Form, XYZ } from './form.ts'

// The two-tailed lion with the Slovak cross on its breast, by Otto Gutfreund, on the foot of the
// prow. Traced limb by limb on the museum's 2,000 pixel scan of A45401S. Points are [x, y, radius]
// on an enlargement of it, 2.104 mm to the unit, with the panel's middle at 1453 and its top at 80.
const unit = 0.002104
const limbs: [number, number, number][][] = [
  // Back and belly, the head with its muzzle, jaws, ears and crown.
  [
    [1450, 300, 85],
    [1470, 420, 135],
    [1520, 540, 118],
    [1600, 640, 95],
    [1620, 720, 82],
  ],
  [
    [1440, 240, 72],
    [1370, 250, 62],
    [1310, 238, 32],
    [1268, 226, 17],
  ],
  [
    [1390, 300, 48],
    [1310, 318, 30],
    [1256, 306, 16],
  ],
  [
    [1395, 190, 34],
    [1322, 150, 12],
  ],
  [
    [1400, 190, 30],
    [1376, 148, 12],
  ],
  [
    [1420, 190, 30],
    [1450, 146, 13],
  ],
  [
    [1480, 240, 50],
    [1532, 210, 14],
  ],
  // Mane in locks down the nape.
  [
    [1500, 270, 50],
    [1560, 300, 24],
    [1590, 330, 12],
  ],
  [
    [1540, 340, 56],
    [1600, 368, 28],
    [1645, 380, 10],
  ],
  // Raised arm, then the lower one, each with its claws.
  [
    [1380, 420, 100],
    [1290, 398, 82],
    [1200, 352, 64],
    [1140, 318, 46],
  ],
  [
    [1150, 290, 26],
    [1118, 214, 13],
  ],
  [
    [1180, 290, 28],
    [1180, 226, 13],
  ],
  [
    [1130, 300, 26],
    [1062, 258, 13],
  ],
  [
    [1130, 320, 24],
    [1062, 308, 13],
  ],
  [
    [1150, 345, 24],
    [1100, 346, 13],
  ],
  [
    [1430, 545, 112],
    [1320, 545, 98],
    [1225, 530, 74],
    [1140, 512, 52],
  ],
  [
    [1140, 480, 26],
    [1036, 434, 11],
  ],
  [
    [1130, 500, 26],
    [1036, 500, 15],
  ],
  [
    [1140, 520, 32],
    [1056, 552, 25],
  ],
  [
    [1190, 550, 40],
    [1130, 602, 30],
  ],
  // Left hind leg, its knee a round boss.
  [
    [1500, 700, 80],
    [1410, 740, 96],
    [1330, 800, 90],
    [1255, 855, 76],
    [1200, 872, 58],
  ],
  [
    [1220, 830, 24],
    [1100, 776, 10],
  ],
  [
    [1190, 860, 24],
    [1118, 836, 10],
  ],
  [
    [1180, 880, 24],
    [1078, 888, 13],
  ],
  [
    [1210, 900, 36],
    [1130, 962, 28],
  ],
  [
    [1290, 890, 46],
    [1244, 978, 30],
  ],
  // Right hind leg on its broad foot, with the spur at the heel.
  [
    [1620, 740, 88],
    [1645, 840, 84],
    [1645, 920, 74],
    [1610, 958, 56],
  ],
  [
    [1610, 930, 40],
    [1466, 944, 24],
  ],
  [
    [1610, 960, 36],
    [1512, 994, 24],
  ],
  [
    [1640, 980, 44],
    [1560, 1004, 27],
  ],
  [
    [1690, 950, 40],
    [1650, 996, 30],
  ],
  [
    [1690, 910, 26],
    [1764, 922, 18],
    [1776, 884, 7],
  ],
  // The tail, turned over at the top into a tuft of three points.
  [
    [1640, 620, 50],
    [1695, 650, 76],
    [1760, 735, 82],
    [1826, 782, 67],
    [1853, 730, 44],
    [1860, 660, 34],
    [1845, 580, 30],
    [1838, 500, 31],
    [1830, 440, 34],
    [1808, 398, 34],
    [1762, 374, 33],
    [1700, 372, 36],
  ],
  [
    [1690, 400, 32],
    [1664, 440, 24],
    [1690, 462, 5],
  ],
  [
    [1700, 360, 44],
    [1640, 300, 32],
    [1645, 240, 26],
    [1682, 178, 6],
  ],
  [
    [1720, 340, 46],
    [1740, 270, 36],
    [1730, 220, 22],
    [1746, 180, 6],
  ],
  [
    [1740, 350, 44],
    [1812, 310, 40],
    [1850, 240, 25],
    [1888, 158, 6],
  ],
]
// The breast shield, its foot drawn in, and the double cross sunk into it.
const shield = (x: number, y: number) => {
  const half = y < 545 ? 142 : 142 * Math.sqrt(Math.max(0, 1 - ((y - 545) / 75) ** 2))
  return Math.min(half - Math.abs(x - 1455), y - 285)
}
const bars = [
  [1406, 1468, 332, 582],
  [1352, 1566, 384, 432],
  [1328, 1590, 488, 540],
]
const cross = (x: number, y: number) => bars.some(([a, b, c, d]) => x > a && x < b && y > c && y < d)

export function czechLion(f: Form, z: number, top: number, paint: number) {
  const [x0, x1, y0, y1] = [1008, 1908, 124, 1040]
  const step = 6.4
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
          // Cut straight down at the outline, then nearly flat, as Gutfreund's planes are.
          const rim = Math.min(1, deep / 9)
          best += (rim * (0.05 + 0.034 * Math.min(1, deep / 60) + 0.00022 * Math.min(r, 70))) ** 9
        }
      // One limb passes softly into the next.
      best = Math.min(0.08, best ** (1 / 9))
      const s = shield(x, y)
      if (s > 0) best = cross(x, y) ? 0.046 : Math.max(best, Math.min(1, s / 7) * 0.081)
      heights[j * (nx + 1) + i] = best
    }
  const point = (i: number, j: number): XYZ => [
    (x0 + ((x1 - x0) * i) / nx - 1453) * unit,
    top - (y0 + ((y1 - y0) * j) / ny - 80) * unit,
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
