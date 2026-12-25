import * as T from 'three'
import type { XYZ } from '../cours/form.ts'
import { arc, lobe } from '../italy/mould.ts'
import { gate, level } from './plan.ts'
import { curl, type Mason } from './parts.ts'

// The wrought gate of the porch, traced from Guérinet's plate 20, which shows
// it square on at 188 pixels to the metre. Coordinates are pixels of that plate
// in its right half; the left half mirrors it. Leaves and flowers were beaten
// copper. Their worn gilding is inferred, since every plate is grey.
const scale = 188,
  axis = 667,
  foot = 1890
const iron = 0x2b2923,
  copper = 0x75603a
const px = (x: number, y: number): [number, number] => [
  (x - axis) / scale,
  level.gate + (foot - y) / scale,
]
type Trace = [number, number][]

export function porchGate(f: Mason) {
  const z = gate.z
  for (const s of [-1, 1]) {
    const point = (x: number, y: number, d = 0): XYZ => {
      const [a, b] = px(x, y)
      return [s * a, b, z + d]
    }
    // A smooth bar through traced points, thinning towards its end if asked.
    const bar = (trace: Trace, thick: number, end = thick, d = 0, n = 10) => {
      const line = new T.CatmullRomCurve3(trace.map(([x, y]) => new T.Vector3(...point(x, y, d))))
      const count = Math.max(4, Math.round(trace.length * (n / 3)))
      f.tube(
        line.getPoints(count).map((p): XYZ => [p.x, p.y, p.z]),
        (t) => (thick + (end - thick) * t) / scale,
        5,
      )
    }
    const spiral = (
      x: number,
      y: number,
      r: number,
      start: number,
      hand: number,
      thick = 5,
      turns = 1.5,
      d = 0,
    ) => {
      const [a, b] = px(x, y)
      f.at(s * a, b, z + d, 0, () =>
        curl(f, 0, 0, r / scale, turns, s > 0 ? start : Math.PI - start, s * hand, thick / scale, 16),
      )
    }
    const leaf = (x: number, y: number, a: number, size: number, d = 0.02) => {
      const [u, v] = px(x, y)
      const [c, e] = [s * Math.cos(a), Math.sin(a)]
      const r = size / scale
      for (const q of [-1, 0, 1])
        lobe(
          f,
          s * u + c * r * 0.5 + q * e * r * 0.32,
          v + e * r * 0.5 - q * c * r * 0.32,
          z + d,
          r * 0.36,
          r * 0.36,
          r * 0.28,
          5,
          1,
        )
      lobe(f, s * u + c * r * 1.05, v + e * r * 1.05, z + d, r * 0.22, r * 0.22, r * 0.2, 5, 1)
    }
    const upright = (x: number, w: number, y0: number, y1: number, d = 0.05) => {
      const [a, b] = px(x, y0),
        [, c] = px(x, y1)
      f.box(s * a, b, z, w / scale, c - b, d, 0.004)
    }
    f.use('metal', iron)
    // Meeting stile, inner posts and wall posts, each of several ribs.
    upright(674, 13, 1890, 650, 0.08)
    for (const [x, w] of [
      [968, 9],
      [995, 26],
      [1022, 9],
      [1251, 9],
      [1272, 24],
      [1293, 9],
    ])
      upright(x, w, 1890, 560, x === 995 || x === 1272 ? 0.09 : 0.14)
    for (const x of [995, 1272])
      for (const [y, w, h] of [
        [575, 92, 26],
        [770, 84, 18],
        [800, 70, 12],
        [905, 84, 14],
        [1490, 84, 14],
        [1520, 84, 10],
        [1700, 84, 12],
        [1735, 84, 12],
        [1880, 92, 22],
      ])
        upright(x, w, y + h / 2, y - h / 2, 0.2)
    // Tall standards carry the glazing above up to the arch.
    const [sx, sy] = px(980, 560)
    const reach = gate.impost + Math.sqrt(gate.half ** 2 - sx ** 2) - sy
    f.box(s * sx, sy, z, 0.13, reach, 0.1, 0.01)
    f.box(s * (gate.half - 0.06), sy, z, 0.12, gate.impost - sy, 0.12)
    // Rails.
    for (const [y, h] of [
      [1880, 20],
      [1845, 6],
      [1742, 8],
      [1702, 8],
    ])
      for (const [a, b] of [
        [680, 966],
        [1024, 1250],
      ]) {
        const [l, v] = px(a, y + h / 2),
          [r, t] = px(b, y - h / 2)
        f.box((s * (l + r)) / 2, v, z, r - l, t - v, 0.07)
      }
    // Beams over the leaves and the sweeps at their sides.
    const lower: Trace = [
      [667, 618],
      [740, 626],
      [820, 655],
      [890, 706],
      [960, 780],
    ]
    const upper: Trace = [
      [750, 478],
      [800, 484],
      [860, 508],
      [910, 546],
      [955, 595],
    ]
    const shift = (t: Trace, d: number): Trace => t.map(([x, y]) => [x - d * 0.35, y + d])
    bar(lower, 9)
    bar(shift(lower, 32), 7)
    bar(shift(lower, 44), 4)
    bar(upper, 10)
    bar(shift(upper, 22), 6)
    for (let i = 0; i < 17; i++) {
      // Guilloche between the two arches of the beam.
      const t = (i + 0.5) / 17
      const c = new T.CatmullRomCurve3(
        shift(lower, 16).map(([x, y]) => new T.Vector3(x, y, 0)),
      ).getPoint(t)
      const [u, v] = px(c.x, c.y)
      f.at(s * u, v, z, 0, () => curl(f, 0, 0, 0.045, 0.95, i, i % 2 ? 1 : -1, 0.008, 8))
    }
    const sweepTop: Trace = [
      [1036, 625],
      [1062, 672],
      [1110, 706],
      [1165, 716],
      [1212, 700],
      [1238, 664],
    ]
    const sweepLow: Trace = [
      [1034, 760],
      [1060, 806],
      [1110, 842],
      [1170, 852],
      [1220, 838],
      [1248, 800],
    ]
    bar(sweepTop, 9)
    bar(
      sweepTop.map(([x, y]) => [x + 1, y + 16]),
      5,
    )
    bar(sweepLow, 7)
    bar(
      sweepLow.map(([x, y]) => [x, y - 16]),
      5,
    )
    spiral(1080, 604, 24, 2.4, -1, 7)
    spiral(1204, 652, 40, -0.6, 1, 9, 1.4)
    bar(
      [
        [1000, 470],
        [1040, 500],
        [1070, 545],
        [1060, 590],
        [1040, 640],
      ],
      8,
    )
    // Upright leaves standing in both bands.
    const band = (t: Trace, count: number, lean: number) => {
      const c = new T.CatmullRomCurve3(t.map(([x, y]) => new T.Vector3(x, y, 0)))
      for (let i = 0; i < count; i++) {
        const p = c.getPoint((i + 0.6) / count)
        f.use('metal', iron)
        spiral(p.x, p.y, 20, 0.4 + lean, 1, 4.5, 1.3)
        bar(
          [
            [p.x - 24, p.y + 46],
            [p.x - 20, p.y + 10],
            [p.x + 4, p.y - 22],
          ],
          4,
          3,
        )
        f.use('metal', copper)
        leaf(p.x + 6, p.y + 20, -1.2, 20)
        leaf(p.x - 14, p.y + 36, 2, 14)
      }
    }
    band(
      [
        [735, 566],
        [800, 584],
        [870, 625],
        [935, 690],
      ],
      5,
      0,
    )
    band(
      [
        [1050, 730],
        [1100, 772],
        [1165, 786],
        [1225, 766],
      ],
      5,
      0.6,
    )
    // Scrolled bosses where the beams meet the posts.
    f.use('metal', iron)
    for (const x of [985, 1268]) {
      spiral(x - 26, 838, 30, Math.PI / 2, 1, 9, 1.5, 0.07)
      spiral(x + 26, 838, 30, Math.PI / 2, -1, 9, 1.5, 0.07)
      bar(
        [
          [x - 60, 800],
          [x - 66, 850],
          [x - 30, 890],
          [x + 30, 890],
          [x + 66, 850],
          [x + 60, 800],
        ],
        7,
      )
    }
    // Door leaf: the scroll under the beam.
    bar(
      [
        [686, 688],
        [730, 676],
        [800, 696],
        [862, 744],
        [905, 800],
        [930, 860],
        [928, 905],
      ],
      6,
    )
    bar(
      [
        [925, 860],
        [890, 790],
        [840, 742],
        [780, 716],
        [722, 726],
        [692, 770],
        [700, 822],
        [740, 842],
        [782, 822],
        [790, 782],
        [762, 756],
        [736, 772],
      ],
      9,
      5,
      0,
      9,
    )
    bar(
      [
        [735, 860],
        [716, 850],
        [700, 842],
        [688, 800],
      ],
      6,
      4,
    )
    for (const [x, y, r, a, h] of [
      [858, 860, 26, 0.5, -1],
      [905, 885, 24, 2.4, 1],
      [815, 868, 20, 1, 1],
      [720, 855, 20, 2.2, -1],
    ])
      spiral(x, y, r, a, h)
    // Plain bars, each with a turned cup at both ends.
    const rods: [number, number, number][] = [
      [707, 880, 1305],
      [738, 895, 1355],
      [769, 880, 1320],
      [800, 888, 1340],
      [833, 915, 1295],
      [862, 935, 1298],
      [895, 908, 1255],
      [926, 965, 1220],
      [1044, 965, 1215],
      [1075, 1020, 1245],
      [1106, 1030, 1233],
      [1137, 1003, 1195],
      [1168, 1030, 1170],
      [1198, 1025, 1165],
    ]
    for (const [x, a, b] of rods) {
      bar(
        [
          [x, a],
          [x, b],
        ],
        3.6,
      )
      for (const y of [a, b]) {
        const [u, v] = px(x, y)
        f.lathe(
          s * u,
          z,
          [
            [v - 0.03, 0.012],
            [v - 0.02, 0.03],
            [v + 0.015, 0.034],
            [v + 0.03, 0.014],
          ],
          8,
        )
      }
      const side = x < 1000 ? 1 : -1
      spiral(x + side * 9, b + 24, 17, Math.PI / 2, side, 4, 1.2)
    }
    // The lyre of the leaf.
    bar(
      [
        [690, 1655],
        [760, 1672],
        [850, 1650],
        [922, 1580],
        [940, 1490],
        [910, 1408],
        [850, 1378],
        [796, 1400],
        [778, 1452],
        [806, 1492],
        [846, 1482],
        [852, 1446],
        [826, 1436],
      ],
      10,
      5,
      0.01,
      9,
    )
    bar(
      [
        [684, 1410],
        [720, 1432],
        [752, 1470],
        [748, 1530],
        [712, 1590],
        [690, 1650],
      ],
      7,
    )
    bar(
      [
        [926, 1255],
        [900, 1300],
        [912, 1350],
        [945, 1390],
        [958, 1450],
      ],
      7,
    )
    bar(
      [
        [745, 1610],
        [790, 1560],
        [830, 1530],
        [880, 1540],
        [905, 1510],
      ],
      6,
      3,
    )
    for (const [x, y, r, a, h] of [
      [745, 1360, 26, 2.2, 1],
      [790, 1355, 22, 0.8, -1],
      [905, 1282, 26, 0.4, 1],
      [872, 1330, 24, 2.6, -1],
      [765, 1682, 28, 2.8, -1],
      [835, 1668, 32, 0.4, 1],
      [915, 1650, 32, 2.7, -1],
      [735, 1530, 22, 0.2, 1],
    ])
      spiral(x, y, r, a, h)
    // Foot of the leaf, a running scroll.
    for (let i = 0; i < 5; i++)
      spiral(716 + i * 56, 1794 + (i % 2 ? 9 : -9), 34, i % 2 ? 2 : -2, i % 2 ? 1 : -1, 6)
    for (let i = 0; i < 11; i++) spiral(694 + i * 25, 1863, 11, i, i % 2 ? 1 : -1, 3, 1)
    for (let i = 0; i < 11; i++) spiral(694 + i * 25, 1722, 10, i, i % 2 ? 1 : -1, 3, 1)
    // Side panel: a great C with a plate behind its foot.
    bar(
      [
        [1052, 900],
        [1120, 918],
        [1190, 940],
        [1232, 1000],
        [1242, 1090],
        [1212, 1190],
        [1150, 1275],
        [1080, 1345],
        [1040, 1420],
      ],
      11,
      9,
      0.01,
    )
    bar(
      [
        [1060, 880],
        [1100, 862],
        [1170, 872],
        [1225, 905],
        [1244, 960],
      ],
      7,
    )
    bar(
      [
        [1245, 1185],
        [1200, 1250],
        [1130, 1330],
        [1070, 1400],
        [1044, 1470],
      ],
      7,
    )
    for (const [x, y, r, a, h] of [
      [1096, 965, 32, 0.4, 1],
      [1062, 1284, 27, 2.4, -1],
      [1160, 1215, 24, 0.5, 1],
      [1196, 1352, 40, 2.4, -1],
      [1215, 1285, 22, 0.6, 1],
      [1120, 1385, 26, 0.6, 1],
    ])
      spiral(x, y, r, a, h)
    const plate: Trace = [
      [1034, 1890],
      [1250, 1890],
      [1250, 1190],
      [1200, 1262],
      [1130, 1340],
      [1070, 1410],
      [1034, 1480],
    ]
    f.use('metal', 0x211f1a)
    f.slab(
      plate.map(([x, y]) => [s * px(x, y)[0], px(x, y)[1]]),
      z - 0.03,
      0.025,
      [],
      true,
    )
    f.use('metal', iron)
    const [dl, db] = px(1072, 1698),
      [dr, dt] = px(1208, 1480)
    const mid = (dl + dr) / 2,
      w = (dr - dl) / 2
    const door = [
      [mid - w, db],
      [mid + w, db],
      [mid + w, dt],
      ...arc(mid, dt, w, 0, Math.PI, 10).map(([x, y]) => [x, dt + (y - dt) * 0.35]),
      [mid - w, dt],
    ]
    f.tube(
      door.map(([x, y]): XYZ => [s * x, y, z + 0.01]),
      0.028,
      5,
    )
    f.tube(
      door.map(([x, y]): XYZ => [s * (mid + (x - mid) * 1.18), db + (y - db) * 1.06, z + 0.01]),
      0.022,
      5,
    )
    for (const [x, y, r, a, h] of [
      [1106, 1520, 26, 2.4, -1],
      [1174, 1520, 26, 0.7, 1],
      [1110, 1590, 24, -2.4, 1],
      [1170, 1590, 24, -0.7, -1],
      [1104, 1655, 22, 2.4, -1],
      [1176, 1655, 22, 0.7, 1],
      [1080, 1800, 34, 2.4, -1],
      [1200, 1800, 34, 0.7, 1],
      [1110, 1845, 20, -2, 1],
      [1170, 1845, 20, -1, -1],
    ])
      spiral(x, y, r, a, h)
    f.use('metal', copper)
    // Rosettes, vases of flowers and leaves lapped over the bars.
    for (const [x, y, r] of [
      [1140, 1527, 16],
      [1140, 1640, 20],
      [1140, 1800, 22],
      [995, 612, 18],
      [1272, 612, 16],
      [762, 772, 20],
      [828, 1444, 22],
      [752, 1772, 24],
    ]) {
      const [u, v] = px(x, y)
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3
        lobe(
          f,
          s * u + (r / scale) * 0.75 * Math.cos(a),
          v + (r / scale) * 0.75 * Math.sin(a),
          z + 0.05,
          (r / scale) * 0.5,
          (r / scale) * 0.5,
          0.03,
          6,
          1,
        )
      }
      lobe(f, s * u, v, z + 0.06, (r / scale) * 0.4, (r / scale) * 0.4, 0.04, 6, 2)
    }
    for (const x of [995, 1272]) {
      // Figures and drops on the posts, simplified to their outline.
      for (let i = 0; i < 6; i++) leaf(x, 700 - i * 14, i % 2 ? 0.6 : 2.5, 26, 0.08)
      for (let i = 0; i < 6; i++) leaf(x, 1560 + i * 20, i % 2 ? 1 : 2.1, 22, 0.08)
      for (let i = 0; i < 5; i++) leaf(x, 1860 - i * 22, i % 2 ? 0.9 : 2.2, 34, 0.09)
      leaf(x, 1380, 1.57, 26, 0.07)
      leaf(x, 930, -1.57, 24, 0.07)
      for (let i = 0; i < 7; i++) leaf(x - 42 + i * 14, 556, 1.57, 24, 0.1)
    }
    for (const [x, y, a, r] of [
      [820, 712, 2.8, 26],
      [880, 772, 2.3, 26],
      [900, 740, 1, 22],
      [745, 706, 2.9, 26],
      [700, 800, -1.4, 22],
      [936, 1500, 1.4, 28],
      [900, 1600, 0.8, 30],
      [830, 1662, 0.3, 30],
      [765, 1676, 0.1, 28],
      [900, 1402, 2.5, 26],
      [790, 1408, 3.6, 24],
      [815, 1372, 2.4, 24],
      [930, 1330, 2, 24],
      [950, 1395, 1.8, 24],
      [735, 1590, 2, 26],
      [705, 1660, 1.2, 30],
      [1240, 1040, 1.4, 24],
      [1215, 975, 2.2, 24],
      [1170, 940, 2.8, 24],
      [1235, 1140, 1.2, 28],
      [1200, 1210, 1, 30],
      [1160, 1262, 0.9, 30],
      [1110, 1312, 0.8, 30],
      [1066, 1368, 1, 30],
      [1225, 1240, 1.2, 24],
      [1180, 1320, 0.4, 24],
      [1060, 545, 1.6, 22],
      [1050, 500, 2.4, 22],
      [1130, 712, 0.1, 18],
      [1225, 620, 1.7, 30],
      [1246, 1620, 2, 30],
      [1246, 1560, 2, 26],
      [1040, 1620, 1, 30],
      [1040, 1560, 1, 26],
      [950, 1620, 2, 30],
      [950, 1560, 2, 26],
      [1050, 1870, 0.6, 32],
      [1230, 1870, 2.5, 32],
    ])
      leaf(x, y, a, r)
    // Acanthus along the foot, and the crest over the upper beam.
    for (let i = 0; i < 12; i++) leaf(700 + i * 22, 1838, 0.7 + (i % 3) * 0.6, 24)
    for (const [x, y, r, a, h] of [
      [920, 462, 20, 0.5, 1],
      [866, 430, 25, 2.5, -1],
      [842, 462, 17, 0.5, 1],
      [800, 384, 24, 0.6, 1],
      [775, 420, 22, 2.5, -1],
      [745, 440, 22, 0.6, 1],
      [1020, 440, 20, 0.6, 1],
      [950, 440, 20, 2.5, -1],
    ]) {
      f.use('metal', iron)
      spiral(x, y, r, a, h, 6)
      f.use('metal', copper)
      leaf(x + 10, y - r, 1.2, 20)
      leaf(x - 14, y + 8, 2.5, 18)
    }
    for (const [x, y] of [
      [950, 398],
      [1012, 392],
      [980, 340],
      [910, 440],
    ])
      for (const q of [-0.8, -0.4, 0, 0.4, 0.8]) leaf(x, y + 12, Math.PI / 2 + q, 22)
    for (let i = 0; i < 12; i++) {
      const c = new T.CatmullRomCurve3(upper.map(([x, y]) => new T.Vector3(x, y, 0))).getPoint(
        (i + 0.5) / 12,
      )
      leaf(c.x, c.y - 4, 1.2 + 0.5 * (i % 2), 20)
    }
  }
  // Middle: a basket of flowers at the lock, and the ship of Paris above.
  const [, by] = px(667, 1700)
  f.use('metal', copper)
  for (let i = 0; i < 46; i++) {
    const t = f.random(),
      a = (f.random() - 0.5) * 2
    const wide = 0.12 + 0.3 * t * (1.4 - t)
    lobe(f, a * wide, by + 1.05 * t, z + 0.06 + 0.05 * f.random(), 0.06, 0.075, 0.05, 6, 1)
  }
  const [, sy] = px(667, 465)
  f.use('metal', iron)
  const oval = (w: number, h: number, n = 26): XYZ[] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * 2 * Math.PI
      return [w * Math.cos(a), sy + h * Math.sin(a), z + 0.06]
    })
  f.slab(
    oval(0.3, 0.44)
      .slice(0, -1)
      .map(([x, y]) => [x, y]),
    z - 0.01,
    0.04,
    [],
    true,
  )
  f.use('metal', copper)
  f.tube(oval(0.34, 0.48), 0.035, 6)
  f.tube(oval(0.45, 0.56).slice(4, 23), 0.028, 6)
  // Hull, mast and two bellied sails.
  f.slab(
    [
      [-0.25, sy - 0.14],
      [-0.18, sy - 0.3],
      [0.17, sy - 0.3],
      [0.26, sy - 0.1],
      [0.14, sy - 0.17],
      [-0.12, sy - 0.18],
    ],
    z + 0.03,
    0.06,
  )
  f.box(0, sy - 0.18, z + 0.05, 0.02, 0.56, 0.03)
  lobe(f, -0.07, sy + 0.06, z + 0.04, 0.13, 0.17, 0.08, 10, 3)
  lobe(f, 0.12, sy + 0.05, z + 0.04, 0.1, 0.14, 0.07, 10, 3)
  for (let i = -3; i <= 3; i++) lobe(f, i * 0.07, sy - 0.34, z + 0.04, 0.05, 0.035, 0.03, 6, 1)
  // Mural crown under its fan.
  const [, cy] = px(667, 372)
  f.box(0, cy, z + 0.02, 0.44, 0.1, 0.12, 0.01)
  for (let i = -2; i <= 2; i++) f.box(i * 0.095, cy + 0.1, z + 0.02, 0.055, 0.09, 0.12, 0.006)
  const [, fy] = px(667, 370)
  f.use('metal', iron)
  for (const r of [0.38, 0.47, 0.55])
    f.tube(
      arc(0, fy, r, 0.28, Math.PI - 0.28, 16).map(([x, y]): XYZ => [x, y, z + 0.02]),
      0.018,
      5,
    )
  for (let i = 0; i <= 12; i++) {
    const a = 0.28 + ((Math.PI - 0.56) * i) / 12
    f.bar(
      [0.38 * Math.cos(a), fy + 0.38 * Math.sin(a), z + 0.02],
      [0.55 * Math.cos(a), fy + 0.55 * Math.sin(a), z + 0.02],
      0.022,
    )
  }
}
