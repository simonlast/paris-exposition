import { trace, type Form } from './pen.ts'

// Marbres de Saint-Pons, painted over both doors of the portico: broad stems, hairline bars and an S
// that leans back. Traced from the museum's larger scan of A45606S, laid flat on the wall. Numbers
// are half millimetres on that sheet, y down; x comes out from the middle of the door.
const cut = (...rings: number[][]): Form => trace(-0.48, 3.805, 1 / 2000, -1 / 2000, ...rings)
const bar = (l: number, r: number, top: number, foot: number) => cut([l, top, r, top, r, foot, l, foot])
// The round of an R or a P from its stem: along the outer edge, back along the inner one.
const round = (stem: number, r: number, top: number, foot: number) =>
  cut([
    ...[stem, top, r - 45, top, r, top + 50, r, foot - 70, r - 48, foot, stem, foot],
    ...[
      stem,
      foot - 15,
      r - 73,
      foot - 15,
      r - 46,
      foot - 77,
      r - 46,
      top + 60,
      r - 56,
      top + 15,
      stem,
      top + 15,
    ],
  ])
const lean = (x: number, y: number, deep: number) =>
  cut(
    [
      ...[195, 65, 169, 65, 162, 25, 107, 22, 92, 60, 140, 205, 107, deep, 19, deep, -3, 225, 19, 225],
      ...[31, deep - 15, 84, deep - 15, 93, 210, 49, 70, 52, 45, 77, 8, 172, 8],
    ].map((v, i) => v + (i % 2 ? y : x)),
  )

export const marbres = (): Form[] => [
  // M A R
  bar(44, 62, 40, 301),
  cut([44, 30, 80, 30, 160, 135, 150, 190, 58, 82]),
  cut([150, 190, 158, 134, 242, 34, 246, 62]),
  bar(240, 292, 30, 302),
  cut([414, 30, 434, 30, 434, 60, 341, 302, 318, 302]),
  cut([414, 30, 458, 30, 568, 302, 512, 302]),
  bar(352, 500, 225, 241),
  bar(592, 641, 30, 302),
  round(641, 828, 30, 243),
  cut([755, 236, 782, 236, 816, 302, 780, 302]),
  // B R E S
  bar(885, 936, 30, 305),
  cut([
    936, 30, 1055, 30, 1085, 72, 1085, 102, 1046, 140, 936, 140, 936, 126, 1022, 126, 1042, 104, 1042,
    70, 1035, 45, 936, 45,
  ]),
  cut([
    1022, 136, 1062, 136, 1115, 172, 1115, 236, 1055, 305, 936, 305, 936, 290, 1040, 290, 1068, 236,
    1068, 180,
  ]),
  bar(1172, 1222, 32, 304),
  round(1222, 1405, 32, 248),
  cut([1325, 242, 1352, 242, 1389, 308, 1354, 308]),
  bar(1462, 1511, 38, 307),
  ...[38, 131, 292].map((y) => bar(1511, 1660, y, y + 15)),
  lean(1693, 30, 280),
  // D E and a dot
  bar(42, 93, 418, 698),
  cut([
    93, 418, 190, 418, 242, 475, 242, 640, 180, 698, 93, 698, 93, 684, 165, 684, 195, 635, 195, 480, 180,
    433, 93, 433,
  ]),
  bar(288, 337, 420, 698),
  ...[420, 513, 683].map((y) => bar(337, 436, y, y + 15)),
  bar(503, 549, 518, 565),
  // S with a raised T over a dot
  lean(590, 420, 278),
  bar(790, 885, 418, 432),
  bar(826, 856, 432, 540),
  bar(820, 855, 626, 658),
  // P O N S
  bar(945, 996, 425, 698),
  round(996, 1172, 425, 637),
  cut(
    [1270, 425, 1375, 425, 1440, 500, 1440, 620, 1375, 698, 1270, 698, 1208, 620, 1208, 500],
    [1287, 440, 1256, 505, 1256, 618, 1292, 684, 1355, 684, 1393, 618, 1393, 505, 1360, 440],
  ),
  bar(1488, 1506, 450, 698),
  cut([1485, 425, 1528, 425, 1685, 698, 1640, 698]),
  bar(1660, 1676, 428, 680),
  lean(1703, 417, 285),
]
