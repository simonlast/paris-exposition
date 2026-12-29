import { CatmullRomCurve3, Color, Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'

// The two narrow panels beside the door of the mausoleum. The stone is nearly flush and one grey
// all over: what draws the leaves on A47891 are the grooves between them, so those were traced on
// the large scan and are cut here into a rounded surface.
type P = readonly [number, number]
type Site = (x: number, y: number) => P
type Grooves = readonly (readonly number[])[]

// Left: half width of each groove, a little wide so that it shows from the walk, then its course, in pixels of the plate enlarged 6.14 times.
const left: readonly (readonly number[])[] = [
  [8.14, 201, 54, 270, 52, 349, 58, 394, 59],
  [9.16, 354, 80, 376, 120, 389, 157, 391, 216, 386, 269, 377, 316],
  [14.6, 389, 279, 382, 306],
  [6.44, 222, 75, 270, 83, 312, 104, 336, 141, 341, 171],
  [5.59, 304, 242, 293, 306, 270, 359, 240, 401],
  [6.44, 346, 231, 344, 249],
  [5.59, 352, 362, 312, 391, 275, 428, 248, 449, 238, 464],
  [15, 325, 383, 344, 393],
  [5.59, 354, 349, 345, 367, 349, 391, 368, 397],
  [8.14, 198, 526, 222, 515, 248, 510, 291, 519, 339, 517, 370, 503, 391, 476],
  [15, 209, 523, 238, 515],
  [15, 362, 521, 386, 507],
  [3.72, 323, 538, 360, 547, 377, 576, 379, 640, 378, 720],
  [4.57, 256, 566, 291, 565],
  [3.72, 235, 588, 275, 580, 312, 583, 321, 606],
  [3.72, 234, 698, 238, 651, 259, 627, 296, 616, 323, 620],
  [3.72, 373, 677, 368, 736, 368, 826],
  [6.44, 391, 688, 385, 736, 389, 773, 386, 836],
  [7.29, 344, 888, 370, 922, 386, 965, 392, 1013],
  [6.44, 248, 930, 240, 944, 240, 964],
  [8.14, 296, 930, 303, 949, 309, 971],
  [6.44, 334, 994, 337, 1044],
  [4.57, 251, 978, 280, 1007, 296, 1050, 296, 1103, 280, 1140, 254, 1182, 227, 1210],
  [7.29, 345, 1103, 329, 1129, 316, 1177, 291, 1206, 264, 1221, 214, 1231],
  [13.58, 299, 1206, 270, 1226],
  [9.16, 389, 1156, 384, 1188, 376, 1225, 368, 1273],
  [12.73, 382, 1204, 370, 1257],
  [7.29, 361, 1283, 345, 1320, 349, 1371],
  [5.59, 370, 1291, 387, 1342, 391, 1384, 386, 1495],
  [8.14, 206, 1265, 243, 1259, 278, 1259],
  [4.57, 217, 1287, 243, 1275, 276, 1277],
  [4.57, 217, 1306, 243, 1296, 276, 1298],
  [4.57, 217, 1325, 248, 1318, 276, 1319],
  [4.57, 217, 1343, 278, 1339],
  [8.14, 206, 1369, 243, 1365, 279, 1372],
  [5.59, 281, 1267, 281, 1369],
  [
    15, 219, 1469, 232, 1429, 259, 1421, 285, 1453, 306, 1501, 318, 1548, 318, 1601, 302, 1655, 270,
    1697, 217, 1726,
  ],
  [4.57, 222, 1498, 243, 1522, 267, 1559, 275, 1591, 267, 1623, 248, 1655, 219, 1678],
  [3.72, 284, 1482, 264, 1487],
  [3.72, 302, 1519, 279, 1525],
  [3.72, 311, 1564, 290, 1569],
  [3.72, 309, 1607, 287, 1608],
  [3.72, 296, 1644, 274, 1640],
  [3.72, 270, 1682, 255, 1669],
]

const right: readonly (readonly number[])[] = [
  [4.8, 701, 80, 796, 82, 894, 86],
  [3.7, 702, 80, 705, 216, 703, 370, 705, 507, 703, 693, 705, 879],
  [5.3, 705, 125, 723, 120, 748, 104, 778, 95],
  [5.3, 705, 184, 738, 169, 765, 156],
  [5.3, 705, 252, 738, 245, 758, 237],
  [2.1, 709, 291, 743, 290, 775, 285],
  [2.7, 717, 324, 754, 330, 796, 332],
  [6.4, 709, 351, 754, 375, 796, 389, 825, 392],
  [3.7, 849, 160, 812, 160, 792, 189, 791, 232, 799, 285, 818, 333],
  [2.7, 820, 249, 856, 242],
  [2.1, 903, 189, 900, 232, 870, 255],
  [2.7, 827, 314, 866, 289],
  [4.8, 940, 324, 918, 359, 896, 396, 882, 428],
  [4.2, 876, 454, 873, 497, 879, 547],
  [3.2, 908, 438, 918, 486, 915, 550, 902, 603],
  [6.4, 923, 592, 930, 643],
  [2.7, 735, 428, 754, 476, 791, 507, 827, 537],
  [2.7, 709, 518, 738, 566, 785, 598, 834, 611],
  [2.7, 714, 598, 748, 640, 796, 661, 834, 667],
  [2.7, 709, 635, 748, 704, 799, 731],
  [3.2, 717, 730, 759, 783],
  [2.1, 845, 550, 869, 592, 859, 640, 823, 704, 796, 765],
  [3.7, 898, 608, 886, 667, 861, 714, 829, 767, 807, 815, 804, 879],
  [2.1, 863, 714, 877, 736, 888, 770],
  [3.7, 831, 768, 847, 806],
  [8.0, 938, 767, 905, 815, 876, 879],
  [2.7, 722, 799, 719, 874],
  [1.6, 749, 815, 754, 876],
  [5.8, 704, 880, 707, 1039, 703, 1251, 702, 1411, 698, 1623],
  [4.2, 876, 880, 839, 912, 812, 944, 785, 977],
  [4.8, 930, 912, 897, 944, 853, 982],
  [3.2, 829, 1001, 785, 1034, 760, 1082],
  [3.2, 852, 1054, 807, 1087, 784, 1114],
  [3.2, 866, 1113, 823, 1145, 800, 1172],
  [8.5, 856, 1190, 833, 1220, 817, 1265],
  [5.3, 933, 1273, 886, 1315, 844, 1331, 804, 1360],
  [3.7, 923, 1364, 865, 1389, 796, 1427],
  [4.2, 920, 1442, 865, 1464, 801, 1479, 772, 1493],
  [4.2, 920, 1535, 865, 1523, 812, 1533, 776, 1558],
  [5.8, 891, 1554, 898, 1596, 876, 1639, 829, 1644],
  [
    2.1, 841, 1596, 852, 1586, 839, 1574, 822, 1583, 818, 1604, 836, 1623, 862, 1615, 873, 1588, 862,
    1562, 841, 1549,
  ],
  [3.2, 878, 1031, 885, 1066, 899, 1093],
  [3.2, 902, 1003, 930, 989],
  [3.7, 929, 1105, 902, 1141],
  [3.2, 915, 1220, 886, 1265, 854, 1307],
  [1.6, 732, 1177, 740, 1251, 743, 1357, 732, 1437],
]

const scale = 1 / 780
// How far a place lies from the nearest groove, in metres, less the groove's own half width there.
function carver(grooves: Grooves) {
  const parts = grooves.flatMap(([w, ...p]) => {
    const count = p.length / 2
    const course = new CatmullRomCurve3(
      Array.from({ length: count }, (_, i) => new Vector3(p[2 * i], p[2 * i + 1], 0)),
      false,
      'centripetal',
    ).getPoints(4 * (count - 1))
    const n = course.length - 1
    // A groove runs out in a point at both ends.
    const wide = (i: number) => w * (0.25 + 0.75 * Math.sin((Math.PI * i) / n) ** 0.5)
    return course
      .slice(1)
      .map((b, i) => [course[i].x, course[i].y, b.x, b.y, wide(i), wide(i + 1)] as const)
  })
  return (x: number, y: number) => {
    let depth = 0
    for (const [ax, ay, bx, by, v, w] of parts) {
      const [dx, dy] = [bx - ax, by - ay]
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
      const half = v + (w - v) * t
      const away = Math.max(0, Math.hypot(x - ax - dx * t, y - ay - dy * t) - half * 0.75) * scale
      const cut = Math.min(1, 0.45 + half * 0.09)
      depth = Math.max(
        depth,
        cut * (0.52 * Math.exp(-((away / 0.0085) ** 2)) + 0.48 * Math.exp(-away / 0.03)),
      )
    }
    return depth
  }
}
// A surface of `m` by `n` pieces, cut away by `depth` from 0 to 1 behind `spot`.
function surface(
  f: Form,
  m: number,
  n: number,
  colour: number,
  deep: number,
  dark: number,
  depth: (i: number, j: number) => number,
  flat: (i: number, j: number) => XYZ,
  holds = (_i: number, _j: number) => true,
) {
  const grey = new Color(colour)
  f.use('stone', colour)
  const spot = (i: number, j: number): XYZ => {
    const [x, y, z] = flat(i, j)
    return [x, y, z - deep * depth(i, j)]
  }
  const clamp = (v: number, high: number) => Math.min(high, Math.max(0, v))
  const normal = (i: number, j: number) => {
    const [a, b] = [spot(clamp(i - 1, m), j), spot(clamp(i + 1, m), j)]
    const [c, d] = [spot(i, clamp(j + 1, n)), spot(i, clamp(j - 1, n))]
    return new Vector3(-(b[2] - a[2]) / (b[0] - a[0]), -(d[2] - c[2]) / (d[1] - c[1]), 1).normalize()
  }
  // Little light reaches the bottom of a groove, and grime stays in it.
  const shade = (i: number, j: number) => 1 - dark * depth(i, j) ** 1.3
  for (let j = 0; j < n; j++)
    for (let i = 0; i < m; i++) {
      if (!holds(i, j)) continue
      const corner = (
        [
          [i, j + 1],
          [i + 1, j + 1],
          [i + 1, j],
          [i, j],
        ] as const
      ).map(([p, q]) => ({ at: spot(p, q), n: normal(p, q), s: shade(p, q) }))
      for (const three of [
        [corner[0], corner[1], corner[2]],
        [corner[0], corner[2], corner[3]],
      ])
        f.tri(
          three[0].at,
          three[1].at,
          three[2].at,
          three.map((c) => c.n),
          undefined,
          three.map(({ s }) => [grey.r * s, grey.g * s, grey.b * s]),
        )
    }
}
// What stands up round between the grooves: stems, hoops and beads as rows of places with their half
// width, leaves and shells as a stalk, a tip and a width.
// Pits are places where the plate is black: middle, half width, half height.
type Round = { rolls: number[][][]; domes: number[][]; pits: number[][] }
const leftRound: Round = {
  rolls: [
    [
      [228, 70, 22],
      [300, 74, 24],
      [350, 108, 23],
      [376, 180, 21],
      [372, 250, 18],
      [340, 330, 16],
      [270, 420, 13],
      [224, 480, 9],
    ],
    [
      [367, 372, 22],
      [368, 373, 22],
    ],
    [
      [225, 560, 18],
      [300, 552, 21],
      [354, 585, 21],
      [374, 660, 15],
      [378, 790, 13],
    ],
    [
      [225, 896, 18],
      [300, 892, 22],
      [350, 945, 25],
      [368, 1060, 24],
      [352, 1180, 22],
      [336, 1290, 22],
      [350, 1420, 24],
      [362, 1580, 24],
    ],
    [
      [230, 1205, 12],
      [285, 1168, 15],
      [316, 1110, 14],
      [322, 1060, 9],
    ],
    ...[1272, 1294, 1316, 1338].map((y) => [
      [212, y + 4, 9],
      [246, y - 5, 9],
      [276, y, 9],
    ]),
    [
      [250, 1432, 13],
      [264, 1500, 18],
      [286, 1560, 20],
      [288, 1612, 19],
      [268, 1670, 16],
      [238, 1706, 12],
    ],
  ],
  domes: [
    [240, 440, 262, 235, 78],
    [226, 474, 338, 236, 58],
    [222, 492, 394, 430, 72],
    [284, 910, 290, 606, 122],
    [238, 1206, 240, 946, 98],
    [224, 1694, 232, 1476, 56],
  ],
  pits: [
    [268, 178, 62, 78],
    [226, 528, 34, 13],
    [378, 522, 24, 16],
    [300, 1228, 26, 26],
    [382, 1236, 12, 78],
    [356, 1390, 8, 48],
    [322, 402, 28, 11],
  ],
}
const rightRound: Round = {
  rolls: [
    [
      [838, 140, 14],
      [800, 205, 14],
      [812, 290, 15],
      [850, 365, 16],
      [884, 460, 15],
      [890, 550, 14],
      [852, 650, 14],
      [806, 750, 14],
      [788, 835, 12],
    ],
    [
      [928, 340, 12],
      [904, 430, 14],
      [900, 540, 15],
      [912, 640, 15],
      [900, 760, 16],
      [842, 850, 18],
      [762, 925, 20],
      [730, 1010, 22],
      [736, 1110, 22],
      [776, 1230, 22],
      [786, 1390, 24],
      [800, 1500, 24],
    ],
  ],
  domes: [
    [886, 560, 718, 400, 74],
    [872, 620, 712, 474, 64],
    [852, 680, 710, 552, 62],
    [838, 730, 712, 640, 54],
  ],
  pits: [],
}
function swell({ rolls, domes, pits }: Round) {
  return (x: number, y: number) => {
    let high = 0
    const place = (ax: number, ay: number, bx: number, by: number) => {
      const [dx, dy] = [bx - ax, by - ay]
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
      return [t, Math.hypot(x - ax - dx * t, y - ay - dy * t)]
    }
    for (const roll of rolls)
      for (let i = 1; i < roll.length; i++) {
        const [[ax, ay, r], [bx, by, q]] = [roll[i - 1], roll[i]]
        const [t, away] = place(ax, ay, bx, by)
        const s = away / (r + (q - r) * t)
        if (s < 1) high = Math.max(high, Math.sqrt(1 - s * s))
      }
    for (const [ax, ay, bx, by, wide] of domes) {
      const [t, away] = place(ax, ay, bx, by)
      const s = away / ((wide / 2) * Math.sin(Math.PI * Math.min(0.99, Math.max(0.01, t))) ** 0.6)
      if (s < 1) high = Math.max(high, 0.8 * Math.sqrt(1 - s * s))
    }
    // A stem over a pit stays: the pit only takes what is low.
    for (const [px, py, wide, tall] of pits) {
      const s = Math.hypot((x - px) / wide, (y - py) / tall)
      if (s < 1 && high < 0.5) high -= 2 * Math.min(1, 4 * (1 - s))
    }
    return high
  }
}
// One panel between two corners of the plate, `front` metres out where nothing is cut away.
function panel(
  f: Form,
  at: Site,
  grooves: Grooves,
  round: Round,
  [x0, x1]: P,
  [y0, y1]: P,
  front: number,
  low: number,
  deep: number,
) {
  const step = 0.006 / scale
  const [m, n] = [Math.ceil((x1 - x0) / step), Math.ceil((y1 - y0) / step)]
  const [groove, raised] = [carver(grooves), swell(round)]
  const cut = (x: number, y: number) => Math.min(1, groove(x, y) + low * (1 - raised(x, y)))
  const [x, y] = [(i: number) => x0 + ((x1 - x0) * i) / m, (j: number) => y0 + ((y1 - y0) * j) / n]
  const depth = Array.from({ length: n + 1 }, (_, j) =>
    Array.from({ length: m + 1 }, (_, i) => (i % m && j % n ? cut(x(i), y(j)) : 1)),
  )
  surface(
    f,
    m,
    n,
    0xbbb5aa,
    deep,
    0.46,
    (i, j) => depth[j][i],
    (i, j) => [...at(x(i), y(j)), front],
  )
}
export function carvedPanels(f: Form, west: Site, east: Site, front: number) {
  panel(f, west, left, leftRound, [166, 399], [44, 1690], front, 0.36, 0.075)
  panel(f, east, right, rightRound, [696, 930], [74, 1690], front, 0.42, 0.055)
}

// Laurel round a dove in the head of the gable, traced on the large scan of A47891 at a pixel to a
// millimetre. A leaf: stalk, tip, width, and how far its middle bends to the right of the way it grows.
const leaves: readonly (readonly [number, number, number, number, number, number?])[] = [
  [640, 742, 772, 290, 128, -0.08],
  [652, 748, 838, 468, 126, 0.05],
  [884, 832, 858, 500, 96, 0.04],
  [628, 874, 578, 662, 76, -0.03],
  [640, 1002, 512, 806, 98, -0.04],
  [660, 972, 786, 712, 94, 0.02],
  [872, 1052, 788, 716, 94, 0.05],
  [682, 1092, 792, 884, 70],
  [890, 1012, 986, 730, 98, 0.1],
  [888, 1084, 1090, 918, 100, 0.08],
  [832, 1124, 758, 984, 54],
  [640, 1112, 436, 1004, 112, 0.04],
  [560, 1236, 416, 1056, 92, -0.03],
  [528, 1372, 382, 1180, 100, -0.04],
  [462, 1562, 350, 1286, 104, 0.05],
  [342, 1612, 304, 1364, 86, 0.05],
  [272, 1652, 224, 1474, 70],
  [212, 1692, 178, 1590, 44],
  [950, 1190, 1112, 996, 100, 0.06],
  [1062, 1404, 1152, 1126, 104, 0.1],
  [1102, 1484, 1206, 1226, 90, 0.08],
  [1202, 1592, 1252, 1344, 86, 0.08],
  [1252, 1664, 1320, 1484, 76, 0.1],
  [342, 1652, 560, 1752, 72, 0.05],
  [380, 1620, 744, 1748, 104, -0.06],
  [1142, 1652, 958, 1752, 70, -0.05],
  [1132, 1620, 756, 1756, 108, 0.04],
  [1172, 1682, 1078, 1762, 58],
  [1222, 1682, 1230, 1766, 54],
  [1272, 1700, 1368, 1752, 50],
  [490, 1602, 704, 1488, 90, 0.04],
  [650, 1644, 792, 1528, 78, 0.03],
  [742, 1736, 852, 1536, 84, 0.04],
  [830, 1684, 926, 1536, 62, 0.04],
  [910, 1654, 986, 1556, 46],
  [1082, 1562, 960, 1500, 46],
  [1092, 1482, 978, 1438, 54],
  [1082, 1412, 958, 1348, 46],
]
// The dove: far wing, near wing, tail, as leaves without a rib.
const feathers: typeof leaves = [
  [676, 1352, 1128, 1104, 122, -0.05],
  [672, 1404, 1150, 1172, 100, 0.05],
  [690, 1410, 956, 1336, 88, 0.08],
]
// Round forms, each a row of places with the half width there: neck and head, then the stems.
const rolls: readonly (readonly (readonly [number, number, number])[])[] = [
  [
    [800, 1388, 40],
    [706, 1384, 58],
    [640, 1316, 50],
    [630, 1226, 38],
    [660, 1156, 29],
    [722, 1132, 27],
    [780, 1140, 26],
    [826, 1150, 5],
  ],
  [
    [176, 1716, 15],
    [340, 1632, 15],
    [452, 1568, 14],
    [524, 1488, 12],
    [610, 1440, 9],
  ],
  [
    [500, 1550, 10],
    [532, 1400, 11],
    [544, 1250, 10],
    [636, 1106, 10],
    [652, 900, 9],
    [640, 770, 7],
  ],
  [
    [1310, 1700, 14],
    [1172, 1602, 16],
    [1082, 1504, 13],
    [962, 1404, 10],
    [880, 1424, 9],
    [742, 1492, 8],
  ],
  [
    [880, 1120, 9],
    [890, 950, 9],
    [884, 830, 7],
  ],
  [
    [838, 1502, 13],
    [839, 1503, 13],
  ],
  [
    [882, 1486, 14],
    [883, 1487, 14],
  ],
  [
    [922, 1458, 12],
    [923, 1459, 12],
  ],
  [
    [872, 1532, 12],
    [873, 1533, 12],
  ],
  [
    [1100, 1526, 13],
    [1101, 1527, 13],
  ],
  [
    [1160, 1596, 15],
    [1161, 1597, 15],
  ],
]
// How high the carving stands at a point of the scan, from 0 for the ground to 1.
function laurelRise(x: number, y: number) {
  let high = 0
  // Edges are cut steeply, over the width of a pencil.
  const edge = (away: number) => {
    const t = Math.min(1, Math.max(0, away / 17))
    return t * (2 - t)
  }
  const lay = (list: typeof leaves, rib: number, base: number, round: number) =>
    list.forEach(([ax, ay, bx, by, wide, bend = 0], i) => {
      const [dx, dy] = [bx - ax, by - ay]
      const long = Math.hypot(dx, dy)
      const t = ((x - ax) * dx + (y - ay) * dy) / (long * long)
      if (t <= 0 || t >= 1) return
      const across = ((y - ay) * dx - (x - ax) * dy) / long - bend * long * Math.sin(Math.PI * t)
      const half = (wide / 2) * 1.2 * Math.sin(Math.PI * t ** 0.85) ** 0.62
      const s = Math.abs(across) / half
      if (s >= 1) return
      // Flat leaves that fall a little to their edges, with a fine rib, one over the other.
      const top = base + 0.07 * (i % 3) + round * (1 - s ** 2.4) - rib * Math.exp(-((across / 5) ** 2))
      high = Math.max(high, top * edge(half * (1 - s)))
    })
  lay(leaves, 0.1, 0.42, 0.26)
  lay(feathers, 0, 0.56, 0.3)
  for (const roll of rolls)
    for (let i = 1; i < roll.length; i++) {
      const [[ax, ay, r], [bx, by, q]] = [roll[i - 1], roll[i]]
      const [dx, dy] = [bx - ax, by - ay]
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
      const s = Math.hypot(x - ax - dx * t, y - ay - dy * t) / (r + (q - r) * t)
      if (s < 1) high = Math.max(high, (0.36 + 0.64 * Math.sqrt(1 - s * s)) * Math.min(1, 3 * (1 - s)))
    }
  return Math.min(1, high)
}
export function laurelRelief(f: Form, front: number, half: (y: number) => number) {
  const [left, top, foot, step] = [-0.756, 7.08, 5.46, 0.006]
  const [m, n] = [Math.round((-2 * left) / step), Math.round((top - foot) / step)]
  const [x, y] = [(i: number) => left + step * i, (j: number) => top - step * j]
  const depth = Array.from({ length: n + 1 }, (_, j) =>
    Array.from(
      { length: m + 1 },
      (_, i) => 1 - laurelRise(785 + x(i) * 997.7, 132 + (7.1553 - y(j)) * 977.8),
    ),
  )
  surface(
    f,
    m,
    n,
    0xbdb7ac,
    0.075,
    0.72,
    (i, j) => depth[j][i],
    (i, j) => [x(i), y(j), front],
    (i, j) => Math.min(Math.abs(x(i)), Math.abs(x(i + 1))) < half(y(j + 1)),
  )
}
