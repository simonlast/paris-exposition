import { CatmullRomCurve3, Color, Vector3 } from 'three'
import laurel from './reimsLaurel.json' with { type: 'json' }
import type { Form, XYZ } from '../cours/form.ts'

// The two narrow panels beside the door of the mausoleum. The stone is nearly flush and one grey
// all over: what draws the leaves on A47891 are the grooves between them, so those were traced on
// the large scan and are cut here into a rounded surface.
type P = readonly [number, number]
type Site = (x: number, y: number) => P
type Grooves = readonly (readonly number[])[]

// Left: half width of each groove, then its course, in pixels of the plate enlarged 6.14 times.
const left: readonly (readonly number[])[] = [
  [4.2, 201, 54, 270, 52, 349, 58, 394, 59],
  [4.8, 354, 80, 376, 120, 389, 157, 391, 216, 386, 269, 377, 316],
  [8.0, 389, 279, 382, 306],
  [3.2, 222, 75, 270, 83, 312, 104, 336, 141, 341, 171],
  [2.7, 304, 242, 293, 306, 270, 359, 240, 401],
  [3.2, 346, 231, 344, 249],
  [2.7, 352, 362, 312, 391, 275, 428, 248, 449, 238, 464],
  [9.5, 325, 383, 344, 393],
  [2.7, 354, 349, 345, 367, 349, 391, 368, 397],
  [4.2, 198, 526, 222, 515, 248, 510, 291, 519, 339, 517, 370, 503, 391, 476],
  [8.5, 209, 523, 238, 515],
  [9.0, 362, 521, 386, 507],
  [1.6, 323, 538, 360, 547, 377, 576, 379, 640, 378, 720],
  [2.1, 256, 566, 291, 565],
  [1.6, 235, 588, 275, 580, 312, 583, 321, 606],
  [1.6, 234, 698, 238, 651, 259, 627, 296, 616, 323, 620],
  [1.6, 373, 677, 368, 736, 368, 826],
  [3.2, 391, 688, 385, 736, 389, 773, 386, 836],
  [1.6, 243, 757, 267, 773, 248, 810, 280, 823],
  [3.7, 344, 888, 370, 922, 386, 965, 392, 1013],
  [3.2, 248, 930, 240, 944, 240, 964],
  [4.2, 296, 930, 303, 949, 309, 971],
  [3.2, 334, 994, 337, 1044],
  [2.1, 251, 978, 280, 1007, 296, 1050, 296, 1103, 280, 1140, 254, 1182, 227, 1210],
  [3.7, 345, 1103, 329, 1129, 316, 1177, 291, 1206, 264, 1221, 214, 1231],
  [7.4, 299, 1206, 270, 1226],
  [4.8, 389, 1156, 384, 1188, 376, 1225, 368, 1273],
  [6.9, 382, 1204, 370, 1257],
  [3.7, 361, 1283, 345, 1320, 349, 1371],
  [2.7, 370, 1291, 387, 1342, 391, 1384, 386, 1495],
  [4.2, 206, 1265, 243, 1259, 278, 1259],
  [2.1, 217, 1287, 243, 1275, 276, 1277],
  [2.1, 217, 1306, 243, 1296, 276, 1298],
  [2.1, 217, 1325, 248, 1318, 276, 1319],
  [2.1, 217, 1343, 278, 1339],
  [4.2, 206, 1369, 243, 1365, 279, 1372],
  [2.7, 281, 1267, 281, 1369],
  [
    5.8, 219, 1469, 232, 1429, 259, 1421, 285, 1453, 306, 1501, 318, 1548, 318, 1601, 302, 1655, 270,
    1697, 217, 1726,
  ],
  [2.1, 222, 1498, 243, 1522, 267, 1559, 275, 1591, 267, 1623, 248, 1655, 219, 1678],
  [1.6, 284, 1482, 264, 1487],
  [1.6, 302, 1519, 279, 1525],
  [1.6, 311, 1564, 290, 1569],
  [1.6, 309, 1607, 287, 1608],
  [1.6, 296, 1644, 274, 1640],
  [1.6, 270, 1682, 255, 1669],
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
      const away = Math.max(0, Math.hypot(x - ax - dx * t, y - ay - dy * t) - half * 0.6) * scale
      const cut = Math.min(1, 0.45 + half * 0.09)
      depth = Math.max(
        depth,
        cut * (0.6 * Math.exp(-((away / 0.007) ** 2)) + 0.4 * Math.exp(-away / 0.034)),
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
// One panel between two corners of the plate, `front` metres out where nothing is cut away.
function panel(f: Form, at: Site, grooves: Grooves, [x0, x1]: P, [y0, y1]: P, front: number) {
  const step = 0.006 / scale
  const [m, n] = [Math.ceil((x1 - x0) / step), Math.ceil((y1 - y0) / step)]
  const cut = carver(grooves)
  const [x, y] = [(i: number) => x0 + ((x1 - x0) * i) / m, (j: number) => y0 + ((y1 - y0) * j) / n]
  const depth = Array.from({ length: n + 1 }, (_, j) =>
    Array.from({ length: m + 1 }, (_, i) => (i % m && j % n ? cut(x(i), y(j)) : 1)),
  )
  surface(
    f,
    m,
    n,
    0xbbb5aa,
    0.05,
    0.62,
    (i, j) => depth[j][i],
    (i, j) => [...at(x(i), y(j)), front],
  )
}
export function carvedPanels(f: Form, west: Site, east: Site, front: number) {
  panel(f, west, left, [166, 399], [44, 1690], front)
  panel(f, east, right, [696, 930], [74, 1690], front)
}

// Laurel round a dove in the head of the gable. Its heights come from the large scan of A47891
// (tools/reims_laurel.py): the gaps between the leaves are black there, the leaves one pale grey.
export function laurelRelief(f: Form, front: number, half: (y: number) => number) {
  const { wide, high, left, top, step } = laurel
  const heights = Uint8Array.from(atob(laurel.height), (c) => c.charCodeAt(0))
  const y = (j: number) => top - step * j
  surface(
    f,
    wide - 1,
    high - 1,
    0xbdb7ac,
    0.085,
    0.78,
    (i, j) => 1 - heights[j * wide + i] / 255,
    (i, j) => [left + step * i, y(j), front],
    (i, j) => Math.min(Math.abs(left + step * i), Math.abs(left + step * (i + 1))) < half(y(j + 1)),
  )
}
