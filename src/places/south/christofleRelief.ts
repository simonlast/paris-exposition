// Chassaing's three stucco panels on the end of the Christofle and Baccarat
// pavilion, read shape by shape from postcard NGV 80193 after squaring it up
// through its camera: a crystal star and vessels at the left, a glass furnace
// with its beams, grating and rods in the middle, and a silversmith bent over a
// vase at the right. Shapes under 3 cm cannot be read there and are left out.
// Points are pixels of the squared picture, 260 to the metre.
import * as T from 'three'
import { both } from '../../kit/kit.ts'
import { blend, fuse, limb, model, painted, slab, type Field, type V3 } from '../../kit/southKit.ts'
import { cloud, shade } from './plumet.ts'

type P = [number, number]
const plaster = 0xf4f1ec
const at = (x: number, y: number): P => [x / 260 - 2.7, 4.45 - y / 260]
const tone = (x: number, y: number, z: number) =>
  shade(plaster, 0.93 + 0.05 * cloud(x * 5, y * 5) + 0.05 * Math.min(1, Math.max(0, z / 0.12)))

export function christofleRelief() {
  const parts: T.BufferGeometry[] = []
  // A block with a tilted face. Heights in centimetres, one for each corner or
  // one for all. The edges are cut back a little so that they catch the light.
  const block = (points: P[], high: number | number[], low = 0) => {
    let q = points.map(([x, y]) => at(x, y))
    let h = points.map((_, i) => (typeof high === 'number' ? high : high[i]) / 100)
    const area = q.reduce((s, [x, y], i) => {
      const [X, Y] = q[(i + 1) % q.length]
      return s + x * Y - X * y
    }, 0)
    if (area < 0) [q, h] = [q.reverse(), h.reverse()]
    const c = q.reduce((s, p): P => [s[0] + p[0] / q.length, s[1] + p[1] / q.length], [0, 0] as P)
    const bevel = 0.006
    const inner = q.map(([x, y]): P => {
      const d = Math.hypot(x - c[0], y - c[1]) || 1
      return [x - ((x - c[0]) / d) * bevel, y - ((y - c[1]) / d) * bevel]
    })
    const xyz: number[] = []
    const tri = (...v: V3[]) => v.forEach((p) => xyz.push(...p))
    q.forEach((p, i) => {
      const j = (i + 1) % q.length
      const a: V3 = [...p, low / 100],
        b: V3 = [...q[j], low / 100],
        A: V3 = [...p, h[i] - bevel],
        B: V3 = [...q[j], h[j] - bevel],
        C: V3 = [...inner[i], h[i]],
        D: V3 = [...inner[j], h[j]]
      tri(a, b, B, a, B, A, A, B, D, A, D, C)
    })
    const flat = T.ShapeUtils.triangulateShape(
      inner.map((p) => new T.Vector2(...p)),
      [],
    )
    for (const t of flat) tri(...t.map((i): V3 => [...inner[i], h[i]]))
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.computeVertexNormals()
    parts.push(painted(g, tone))
  }
  // A plank from one point to another, `w` pixels wide.
  const plank = ([x, y]: P, [X, Y]: P, w: number, a: number, b = a, W = w) => {
    const l = Math.hypot(X - x, Y - y),
      u = (-(Y - y) / l) * 0.5,
      v = ((X - x) / l) * 0.5
    block(
      [
        [x + u * w, y + v * w],
        [X + u * W, Y + v * W],
        [X - u * W, Y - v * W],
        [x - u * w, y - v * w],
      ],
      [a, b, b, a],
    )
  }
  // Folds or flutes side by side between two lines, each tilted like a slate.
  const folds = (a: P, b: P, A: P, B: P, n: number, low: number, high: number) => {
    const on = (p: P, q: P, t: number): P => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
    for (let i = 0; i < n; i++)
      block(
        [on(a, b, i / n), on(a, b, (i + 0.94) / n), on(A, B, (i + 0.94) / n), on(A, B, i / n)],
        [low, high, high, low],
      )
  }
  const rounded = (field: Field, lo: V3, hi: V3, cells: number) =>
    parts.push(model(field, lo, hi, cells, tone))
  const p3 = (x: number, y: number, z: number): V3 => [...at(x, y), z / 100]

  // Ground of each panel. Its edges throw a thin shadow on the wall.
  for (const [x0, y0, x1, y1] of [
    [85, 262, 322, 815],
    [385, 262, 988, 875],
    [1058, 262, 1337, 880],
  ]) {
    const [a, b] = [at(x0, y1), at(x1, y0)]
    parts.push(slab((a[0] + b[0]) / 2, a[1], -0.006, b[0] - a[0], b[1] - a[1], 0.05, tone))
  }

  // Middle: the furnace.
  folds([398, 268], [560, 268], [470, 368], [640, 368], 6, 2.5, 5)
  for (let i = 0; i < 9; i++) {
    const x = 540 + i * 48
    block(
      [
        [x, 268],
        [x + 38, 266],
        [x + 30, 284],
        [x - 6, 286],
      ],
      [7, 7, 4.5, 4.5],
    )
  }
  block(
    [
      [610, 296],
      [690, 296],
      [708, 446],
      [534, 446],
    ],
    3.4,
  )
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 6; i++) {
      const y = 300 + j * 24.5,
        k = (y - 296) / 150,
        l = 610 - 76 * k,
        r = 690 + 18 * k
      const x = l + ((r - l) * i) / 6
      block(
        [
          [x + 3, y],
          [x + (r - l) / 6 - 3, y],
          [x + (r - l) / 6 - 3, y + 20],
          [x + 1, y + 20],
        ],
        [6, 5, 6.5, 7.5],
      )
    }
  block(
    [
      [720, 300],
      [960, 292],
      [962, 398],
      [800, 398],
      [742, 440],
      [716, 380],
    ],
    [3, 4, 5, 3, 6, 4.5],
  )
  block(
    [
      [800, 402],
      [930, 402],
      [884, 462],
      [866, 552],
      [756, 556],
      [736, 478],
    ],
    [9.5, 9, 4, 3.5, 6, 7],
  )
  block(
    [
      [890, 470],
      [980, 420],
      [984, 548],
      [872, 552],
    ],
    [3, 4.5, 4.5, 3],
  )
  for (const [x, y, X, Y] of [
    [768, 296, 832, 284],
    [704, 342, 738, 330],
    [708, 438, 736, 424],
    [764, 462, 808, 434],
  ] as const)
    plank([x, y], [X, Y], 13, 9)
  // Great beam, in four boards that step down toward the lower edge.
  plank([392, 388], [800, 596], 26, 10.5, 11.5)
  plank([392, 418], [786, 612], 24, 8.5, 9.5)
  plank([392, 446], [772, 622], 22, 6.8, 7.5)
  plank([392, 474], [600, 556], 20, 5, 6)
  folds([396, 500], [596, 552], [398, 640], [590, 646], 7, 2.6, 5)
  // Second beam from the other side of the hearth.
  plank([452, 612], [984, 806], 34, 11, 8)
  plank([452, 640], [984, 838], 26, 9, 6.5)
  plank([560, 690], [850, 800], 22, 9, 10)
  for (let i = 0; i < 5; i++) plank([706 + i * 30, 752 + i * 11], [742 + i * 30, 734 + i * 11], 11, 12.5)
  block(
    [
      [415, 668],
      [540, 684],
      [536, 784],
      [415, 792],
    ],
    [4.5, 5.5, 3.4, 3],
  )
  block(
    [
      [418, 740],
      [470, 742],
      [470, 790],
      [418, 790],
    ],
    6,
  )
  block(
    [
      [604, 690],
      [846, 806],
      [770, 866],
      [604, 790],
    ],
    [4, 6, 3.5, 3],
  )
  block(
    [
      [868, 690],
      [984, 680],
      [984, 790],
      [900, 752],
    ],
    [3, 5, 4, 5.5],
  )
  block(
    [
      [560, 866],
      [700, 806],
      [980, 868],
      [980, 872],
      [560, 873],
    ],
    [3, 6, 4.5, 5, 4],
  )
  block(
    [
      [415, 802],
      [548, 800],
      [556, 872],
      [415, 872],
    ],
    [4.5, 3.2, 3.2, 5.5],
  )
  for (const [x, y] of [
    [408, 815],
    [470, 815],
    [422, 850],
    [484, 786],
  ] as P[])
    block(
      [
        [x - 11, y - 8],
        [x + 12, y - 10],
        [x + 14, y + 8],
        [x - 9, y + 10],
      ],
      8,
    )
  for (const x of [632, 664]) plank([x, 862], [x + 44, 802], 9, 9)
  // Bottle at the mouth of the furnace, a chimney, and two rods.
  rounded(
    blend(
      0.02,
      limb(p3(626, 580, 6), p3(618, 624, 6), 0.075, 0.066),
      limb(p3(628, 556, 6), p3(626, 580, 6), 0.035, 0.05),
    ),
    p3(588, 650, 0),
    p3(664, 536, 15),
    34,
  )
  rounded(limb(p3(576, 700, 4), p3(570, 812, 4), 0.082, 0.07), p3(546, 838, 0), p3(604, 672, 14), 34)
  for (const [x, y, X, Y, r] of [
    [896, 606, 796, 706, 0.055],
    [908, 622, 826, 716, 0.045],
  ] as const)
    rounded(limb(p3(x, y, 9), p3(X, Y, 7), r), p3(772, 742, 0), p3(934, 576, 18), 52)

  // Shards of light and smoke between the beams.
  for (const [line, h] of [
    [
      [
        [604, 566],
        [772, 640],
        [700, 662],
        [622, 648],
      ],
      [2.8, 5.5, 3, 4.6],
    ],
    [
      [
        [792, 556],
        [884, 560],
        [806, 690],
        [786, 640],
      ],
      [5.5, 3, 3, 5],
    ],
    [
      [
        [650, 668],
        [800, 716],
        [812, 650],
        [704, 652],
      ],
      [3, 4.8, 3, 5],
    ],
    [
      [
        [916, 612],
        [984, 556],
        [984, 668],
        [866, 690],
      ],
      [5.5, 3.4, 5, 3],
    ],
    [
      [
        [590, 370],
        [534, 446],
        [470, 390],
        [474, 372],
      ],
      [3, 3.2, 5, 4],
    ],
    [
      [
        [708, 446],
        [760, 478],
        [770, 560],
        [720, 540],
      ],
      [4.5, 3, 5, 3],
    ],
    [
      [
        [606, 696],
        [650, 716],
        [640, 790],
        [604, 786],
      ],
      [6.5, 4, 5.8, 4],
    ],
    [
      [
        [848, 812],
        [980, 846],
        [980, 866],
        [776, 868],
      ],
      [6, 3.4, 4.5, 3],
    ],
  ] as [P[], number[]][])
    block(line, h)

  // Left: cut crystal.
  plank([116, 326], [322, 402], 26, 9.5, 8)
  plank([110, 350], [310, 420], 16, 6.5, 5.5)
  plank([112, 340], [100, 452], 16, 7, 4)
  plank([242, 302], [306, 284], 13, 8)
  plank([276, 352], [312, 340], 11, 7)
  folds([150, 440], [250, 440], [140, 494], [262, 494], 6, 3, 5)
  for (let i = 0; i < 10; i++) {
    // Each ray is a ridge between two sloping facets.
    const a = (i * Math.PI) / 5 + 0.05,
      c: P = [176, 548]
    const on = (r: number, b: number): P => [c[0] + r * Math.sin(b), c[1] - r * Math.cos(b)]
    for (const s of both) block([on(9, a), on(i % 2 ? 60 : 78, a), on(27, a + s * 0.3)], [7.5, 4.2, 3.4])
  }
  block(
    [
      [266, 590],
      [318, 590],
      [312, 654],
      [272, 654],
    ],
    [6, 4, 4, 6],
  )
  for (const [line, h] of [
    [
      [
        [122, 372],
        [308, 426],
        [252, 440],
        [138, 438],
      ],
      [5, 3.2, 4.4, 3],
    ],
    [
      [
        [262, 446],
        [318, 430],
        [318, 584],
        [264, 560],
      ],
      [3, 5.5, 3.4, 4.6],
    ],
    [
      [
        [90, 462],
        [134, 474],
        [104, 606],
        [88, 606],
      ],
      [5.4, 3, 4.6, 3.4],
    ],
    [
      [
        [108, 270],
        [230, 268],
        [150, 314],
        [96, 320],
      ],
      [3, 4.8, 3, 4],
    ],
    [
      [
        [250, 330],
        [320, 300],
        [320, 384],
        [276, 368],
      ],
      [3, 4, 5, 3.4],
    ],
    [
      [
        [92, 760],
        [150, 802],
        [232, 806],
        [232, 812],
        [90, 812],
      ],
      [6, 3.2, 5, 5, 4],
    ],
  ] as [P[], number[]][])
    block(line, h)
  plank([86, 616], [236, 604], 15, 7.5, 6)
  block(
    [
      [92, 632],
      [262, 620],
      [226, 686],
      [176, 712],
      [108, 716],
    ],
    [5, 7, 7.5, 6, 3.4],
  )
  plank([110, 716], [236, 682], 13, 9)
  const bowl: Field = (x, y, z) => {
    const [cx, cy] = at(170, 742)
    const d = (Math.hypot((x - cx) / 1.35, (y - cy) / 0.72, z / 0.5) - 0.2) * 0.5
    return Math.max(d, y - cy - 0.02 - 0.12 * (x - cx))
  }
  rounded(bowl, p3(86, 800, 0), p3(256, 716, 13), 60)
  folds([240, 700], [318, 690], [236, 806], [318, 806], 4, 3, 6)

  // Right: the silversmith.
  folds([1062, 268], [1190, 268], [1062, 402], [1090, 392], 5, 2.8, 5)
  plank([1056, 434], [1234, 272], 17, 11)
  folds([1110, 420], [1240, 300], [1070, 520], [1212, 500], 7, 2.8, 5)
  folds([1246, 288], [1332, 284], [1262, 500], [1332, 516], 4, 3, 5.6)
  block(
    [
      [1222, 478],
      [1250, 470],
      [1252, 492],
      [1216, 494],
    ],
    8,
  )
  block(
    [
      [1262, 540],
      [1306, 522],
      [1332, 524],
      [1332, 664],
      [1284, 660],
    ],
    [4, 6, 4, 3.5, 5],
  )
  // The body is cut in planes that meet on ridges, like the rest.
  const limbs = ([x, y]: P, [X, Y]: P, w: number, W: number, h: number, H: number, rim = 4.5) => {
    const l = Math.hypot(X - x, Y - y),
      u = -(Y - y) / l / 2,
      v = (X - x) / l / 2
    for (const s of both)
      block(
        [
          [x, y],
          [X, Y],
          [X + s * u * W, Y + s * v * W],
          [x + s * u * w, y + s * v * w],
        ],
        [h, H, rim, rim],
      )
  }
  limbs([1196, 600], [1098, 694], 58, 92, 12.5, 12)
  block(
    [
      [1130, 612],
      [1168, 586],
      [1206, 600],
      [1196, 634],
      [1158, 646],
    ],
    [8, 12, 11, 15, 14],
  )
  limbs([1196, 606], [1252, 642], 24, 15, 9.5, 8.5, 4)
  limbs([1148, 616], [1184, 668], 38, 28, 17, 17.5, 10)
  limbs([1180, 666], [1244, 664], 28, 17, 17.5, 14, 9)
  block(
    [
      [1236, 650],
      [1256, 646],
      [1266, 658],
      [1262, 674],
      [1238, 676],
    ],
    [12, 14, 13, 10, 11],
  )
  limbs([1092, 706], [1220, 734], 64, 46, 13.5, 15.5, 5)
  limbs([1214, 730], [1190, 832], 44, 27, 14, 10, 4)
  block(
    [
      [1172, 826],
      [1206, 826],
      [1230, 842],
      [1230, 850],
      [1168, 850],
    ],
    [10, 11, 7, 7, 10],
  )
  // Head in profile over the work: skull, cheek and brow, then the cap.
  block(
    [
      [1188, 550],
      [1212, 546],
      [1214, 594],
      [1196, 598],
      [1184, 576],
    ],
    [8, 13.5, 12.5, 8, 7],
  )
  block(
    [
      [1212, 546],
      [1236, 548],
      [1233, 560],
      [1243, 570],
      [1234, 575],
      [1231, 588],
      [1214, 594],
    ],
    [13.5, 11, 9.5, 11.5, 9, 9, 12.5],
  )
  block(
    [
      [1180, 552],
      [1190, 526],
      [1214, 516],
      [1240, 528],
      [1252, 544],
      [1238, 548],
    ],
    [9, 11, 14, 12.5, 11, 13],
  )
  // Folds of the shirt and the apron.
  for (const [x, y, X, Y] of [
    [1118, 652, 1150, 700],
    [1136, 640, 1164, 692],
    [1104, 672, 1128, 706],
  ] as const)
    plank([x, y], [X, Y], 5, 13.6, 13, 3)
  const cup: Field = (x, y, z) => {
    const [cx, cy] = at(1262, 668)
    const h = y - cy
    const r = 0.052 + 0.03 * Math.sin(Math.max(-1.2, Math.min(1.5, h * 24)))
    return Math.max((Math.hypot(x - cx, z - 0.11) - r) * 0.7, Math.abs(h) - 0.062)
  }
  rounded(cup, p3(1236, 690, 2), p3(1290, 644, 21), 40)
  // Anvil block on its drum, and the skirt of the apron.
  rounded(limb(p3(1104, 762, 5), p3(1104, 862, 5), 0.105), p3(1066, 878, 0), p3(1142, 730, 17), 40)
  block(
    [
      [1068, 738],
      [1150, 738],
      [1146, 754],
      [1074, 754],
    ],
    17,
  )
  block(
    [
      [1246, 742],
      [1332, 672],
      [1334, 836],
      [1222, 846],
    ],
    [9, 4, 4.5, 8],
  )
  block(
    [
      [1196, 848],
      [1334, 838],
      [1334, 878],
      [1190, 878],
    ],
    [10, 6, 6, 10],
  )
  plank([1200, 676], [1256, 728], 14, 14)
  return fuse(...parts).translate(0, 0, 0.026)
}
