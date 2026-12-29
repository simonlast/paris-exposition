import { arc, line, poly, rect, type Form, type Pt } from './pen.ts'
import { block } from './block.ts'

// Signs measured on plates XXXIII, XL and XLVIII of the 1925 official report.
// Each plate was squared up on its wall, and every letter has its own left and
// right edge from there. Positions are in metres from the middle of the wall.

// The review's sign writer used one brush: round O and C, a low bar on A and R,
// a high one on E and F, and small letters for the second lines.
export function brush(c: string, w: number, h: number, t: number): Form[] {
  const e = t / 2,
    r = w - e,
    top = h - e
  const pull = (...p: Pt[]) => line(p, t)
  const stem = (x: number, low = 0, high = h) => rect(x - e, low, x + e, high)
  const ring = (cx: number, cy: number, rx: number, ry: number): Form => [
    arc(cx, cy, rx + e, ry + e, 0, 360, 44).slice(1),
    arc(cx, cy, rx - e, ry - e, 360, 0, 44).slice(1),
  ]
  // Bowl on a stem, between two heights.
  const bowl = (low: number, high: number, out = r) => {
    const v = (high - low) / 2
    const k = Math.min(v, out - e)
    return pull([e, high], ...arc(out - k, low + v, k, v, 90, -90, 18), [e, low])
  }
  const half = w / 2
  switch (c) {
    case 'A': {
      const at = (y: number) => e + ((half - e) * y) / h
      const bar = h * 0.31
      return [
        poly(
          [0, 0],
          [half - e, h],
          [half + e, h],
          [w, 0],
          [w - t * 1.05, 0],
          [half, h - t * 1.9],
          [t * 1.05, 0],
        ),
        rect(at(bar) + e * 0.6, bar - e, w - at(bar) - e * 0.6, bar + e),
      ]
    }
    case 'C':
    case 'Ç': {
      const forms = [pull(...arc(half, h / 2, half - e, h / 2 - e, 42, 318, 30))]
      if (c === 'Ç')
        forms.push(pull([half + e, e], [half + t * 0.9, -h * 0.09], [half - t * 0.5, -h * 0.2]))
      return forms
    }
    case 'D':
      return [stem(e), bowl(e, top)]
    case 'E':
    case 'F': {
      const forms = [stem(e), rect(0, h - t, w, h), rect(0, h * 0.57 - e, w * 0.82, h * 0.57 + e)]
      if (c === 'E') forms.push(rect(0, 0, w, t))
      return forms
    }
    case 'I':
      return [stem(half)]
    case 'L':
      return [stem(e), rect(0, 0, w, t)]
    case 'M':
      return [stem(e), stem(r), pull([e, h], [half, h * 0.12], [r, h])]
    case 'N':
      return [stem(e), stem(r), poly([0, h], [t * 1.1, h], [w, 0], [w - t * 1.1, 0])]
    case 'O':
      return [ring(half, h / 2, half - e, h / 2 - e)]
    case 'P':
      return [stem(e), bowl(h * 0.42, top)]
    case 'R':
      return [stem(e), bowl(h * 0.3, top, r - w * 0.02), pull([w * 0.55, h * 0.3], [r - e * 0.1, 0])]
    case 'S': {
      const a = h * 0.25 - e * 0.5
      return [
        pull(
          ...arc(half, top - a, half - e - w * 0.04, a, 28, 236, 18),
          ...arc(half, e + a * 1.03, half - e, a * 1.03, 62, -150, 18),
        ),
      ]
    }
    case 'T':
      return [stem(half), rect(0, h - t, w, h)]
    case 'U':
      return [
        pull(
          [e, h],
          [e, h * 0.36],
          ...arc(half, h * 0.36, half - e, h * 0.36 - e, 187, 353, 20),
          [r, h * 0.36],
          [r, h],
        ),
      ]
    case 'Z':
      return [rect(0, 0, w, t), rect(0, h - t, w, h), pull([e, e], [r, h - e])]
    case 'V':
      return [
        poly(
          [0, h],
          [t * 1.05, h],
          [half, t * 1.9],
          [w - t * 1.05, h],
          [w, h],
          [half + e, 0],
          [half - e, 0],
        ),
      ]
  }
  // Small letters: h is the height of the x.
  const mid = h / 2,
    v = mid - e
  switch (c) {
    case 'a':
      return [
        ring(half - e * 0.3, h * 0.29, half - e, h * 0.29 - e),
        pull([r, 0], [r, h * 0.66], ...arc(half, h * 0.66, half - e, h * 0.34 - e, 8, 150, 12)),
      ]
    case 'c':
      return [pull(...arc(half, mid, half - e, v, 45, 315, 24))]
    case 'd':
      return [ring(half - e * 0.4, mid, half - e * 1.4, v), stem(r, 0, h * 1.36)]
    case 'e':
    case 'è': {
      const forms = [
        pull(...arc(half, mid, half - e, v, 4, 318, 26)),
        rect(t * 0.8, mid - e * 0.8, w - t * 0.2, mid + e * 0.8),
      ]
      if (c === 'è') forms.push(pull([half - w * 0.2, h * 1.42], [half + w * 0.12, h * 1.18]))
      return forms
    }
    case 'f':
      return [
        pull(
          [half, 0],
          [half, h * 1.1],
          ...arc(half + w * 0.34, h * 1.1, w * 0.34, h * 0.24, 172, 70, 8),
        ),
        rect(0, h - t, w * 0.95, h),
      ]
    case 'g':
      return [
        ring(half - e * 0.4, mid, half - e * 1.4, v),
        pull([r, h], [r, -h * 0.08], ...arc(half, -h * 0.08, half - e, h * 0.32, -8, -150, 12)),
      ]
    case 'i':
      return [stem(half), rect(half - e * 1.1, h * 1.18, half + e * 1.1, h * 1.18 + t * 1.1)]
    case 'l':
      return [stem(half, 0, h * 1.36)]
    case 'm': {
      const q = (r - e) / 4
      return [
        stem(e),
        ...[e + q, e + 3 * q].map((x) => pull(...arc(x, h - e - q, q, q, 180, 0, 12), [x + q, 0])),
      ]
    }
    case 'b':
      return [ring(half + e * 0.4, mid, half - e * 1.4, v), stem(e, 0, h * 1.36)]
    case 'n':
      return [stem(e), pull(...arc(half, h * 0.58, half - e, h * 0.42 - e, 172, 0, 14), [r, 0])]
    case 'o':
      return [ring(half, mid, half - e, v)]
    case 'p':
      return [ring(half + e * 0.4, mid, half - e * 1.4, v), stem(e, -h * 0.38, h)]
    case 'r':
      return [stem(e), pull(...arc(w * 0.72, h * 0.5, w * 0.72 - e, h * 0.5 - e, 172, 62, 10))]
    case 's': {
      const a = v / 2
      return [
        pull(
          ...arc(half, h - e - a, half - e * 1.4, a, 30, 236, 14),
          ...arc(half, e + a, half - e, a, 62, -150, 14),
        ),
      ]
    }
    case 't':
      return [
        pull(
          [w * 0.4, h * 1.28],
          [w * 0.4, h * 0.24],
          ...arc(w * 0.4 + h * 0.2, h * 0.24, h * 0.2, h * 0.24 - e, 190, 300, 8),
        ),
        rect(0, h - t, w * 0.95, h),
      ]
    case 'u':
      return [
        pull([e, h], [e, h * 0.42], ...arc(half, h * 0.42, half - e, h * 0.42 - e, 188, 350, 14)),
        stem(r),
      ]
    case 'v':
      return [pull([e, h], [half, e * 0.5], [r, h])]
  }
  throw Error('No brush letter ' + c)
}

// Edges are pairs of left and right, read in the units of the squared plate.
function place(
  text: string,
  edges: number[],
  at: (x: number) => number,
  draw: (c: string, x0: number, x1: number) => Form[],
): Form[] {
  const letters = [...text].filter((c) => c !== ' ')
  if (letters.length * 2 !== edges.length) throw Error('Edges do not fit ' + text)
  return letters.flatMap((c, i) => draw(c, at(edges[2 * i]), at(edges[2 * i + 1])))
}
const brushed = (
  text: string,
  edges: number[],
  at: (x: number) => number,
  y: number,
  h: number,
  t: number,
) =>
  place(text, edges, at, (c, x0, x1) =>
    brush(c, x1 - x0, h, t).map((f) => f.map((k) => k.map(([x, v]): Pt => [x + x0, y + v]))),
  )

// Plate XL. The four lines over the review's door.
export function review(): Form[] {
  const first = (x: number) => (90 + x / 2.2247) / 200 - 4.4,
    second = (x: number) => (860 + x / 2.2247) / 200 - 4.4,
    lower = (x: number) => (380 + x / 1.98) / 200 - 4.4
  // The quotation marks are two short slanted strokes, level with the caps.
  const mark = (x: number, lean: number): Form =>
    poly([x, 7.187], [x + 0.045, 7.187], [x + 0.03 + lean, 7.105], [x + lean, 7.105])
  return [
    ...brushed(
      'LA REVUE ART ET',
      [
        78, 200, 205, 330, 412, 540, 565, 675, 690, 830, 848, 965, 985, 1095, 1198, 1318, 1345, 1480,
        1490, 1605, 1685, 1800, 1805, 1930,
      ],
      first,
      6.817,
      0.37,
      0.046,
    ),
    ...brushed(
      'DECORATION',
      [
        305, 432, 443, 552, 558, 695, 705, 878, 905, 1040, 1045, 1180, 1184, 1306, 1318, 1355, 1370,
        1540, 1562, 1692,
      ],
      second,
      6.817,
      0.37,
      0.046,
    ),
    mark(first(1165), 0.02),
    mark(first(1165) + 0.07, 0.02),
    mark(second(1712), 0.01),
    mark(second(1712) + 0.085, 0.01),
    ...brushed(
      'et le groupe des',
      [
        498, 556, 566, 603, 668, 684, 700, 763, 813, 870, 886, 922, 928, 1002, 1013, 1066, 1083, 1142,
        1150, 1211, 1264, 1326, 1338, 1400, 1412, 1456,
      ],
      lower,
      6.535,
      0.152,
      0.029,
    ),
    ...brushed(
      'ARTISANS FRANÇAIS',
      [
        35, 150, 156, 266, 278, 386, 402, 425, 440, 552, 560, 676, 690, 800, 815, 922, 1020, 1112, 1134,
        1246, 1262, 1378, 1388, 1500, 1518, 1642, 1645, 1758, 1778, 1800, 1820, 1930,
      ],
      lower,
      6.03,
      0.366,
      0.045,
    ),
    ...brushed(
      'CONTEMPORAINS',
      [
        28, 142, 164, 292, 345, 456, 490, 595, 634, 722, 775, 895, 948, 1056, 1092, 1228, 1274, 1390,
        1435, 1546, 1588, 1612, 1676, 1786, 1814, 1926,
      ],
      lower,
      5.545,
      0.368,
      0.045,
    ),
  ]
}
// The same hand on the side walls. Puiforcat's wall is turned away in the plate:
// its letters follow Rouard's, and the small word is inferred from the trade.
export function maker(name: 'ROUARD' | 'PUIFORCAT'): Form[] {
  const at = (x: number) => x / 600 - 1.4
  if (name === 'ROUARD')
    return [
      ...brushed(
        name,
        [178, 350, 390, 605, 660, 820, 858, 1030, 1088, 1260, 1325, 1490],
        at,
        4.15,
        0.375,
        0.046,
      ),
      ...brushed(
        'ceramiste verrier',
        [
          112, 185, 203, 285, 307, 368, 385, 460, 488, 625, 645, 665, 688, 750, 772, 834, 846, 926, 966,
          1040, 1046, 1124, 1150, 1212, 1240, 1302, 1318, 1338, 1362, 1442, 1466, 1528,
        ],
        at,
        3.875,
        0.158,
        0.028,
      ),
    ]
  const centre = (x: number) => (x - 960) / 600
  return [
    ...brushed(
      name,
      [
        60, 215, 265, 425, 480, 508, 565, 695, 735, 950, 1005, 1177, 1215, 1405, 1435, 1610, 1640, 1800,
      ].map((x) => x + 30),
      centre,
      4.15,
      0.375,
      0.046,
    ),
  ]
}

// Plate XLVIII. Narrow heavy capitals between the two carved panels.
export function museum(): Form[] {
  const at = (x: number) => (150 + x / 1.7838) / 200 - 3.58
  const set = (text: string, edges: number[], y: number, h: number, s: number, t: number) =>
    place(text, edges, at, (c, x0, x1) => block(c, x0, x1, y, h, { s, t }))
  return [
    ...set(
      'SUE MARE',
      [335, 458, 475, 606, 627, 752, 1018, 1182, 1210, 1355, 1383, 1518, 1550, 1685],
      2.376,
      0.476,
      0.072,
      0.062,
    ),
    ...set('ET', [805, 886, 912, 996], 2.376, 0.25, 0.04, 0.036),
    ...set(
      "MUSEE D'ART",
      [
        465, 572, 594, 676, 700, 770, 800, 872, 890, 966, 1060, 1138, 1158, 1174, 1200, 1292, 1314, 1390,
        1408, 1492,
      ],
      2.08,
      0.2,
      0.042,
      0.037,
    ),
    ...set(
      'CONTEMPORAIN',
      [
        303, 388, 412, 502, 533, 626, 656, 742, 784, 868, 922, 1034, 1066, 1146, 1162, 1262, 1288, 1376,
        1398, 1484, 1512, 1534, 1584, 1690,
      ],
      1.787,
      0.2,
      0.042,
      0.037,
    ),
  ]
}

// Plate XXXIII. Tall narrow letters in the iron head of the entrance.
export function lalique(): Form[] {
  const at = (x: number) => (x / 15 - 58.6) * 0.02206
  return place(
    'R LALIQUE',
    [405, 502, 592, 662, 708, 806, 838, 906, 952, 984, 1012, 1106, 1128, 1226, 1254, 1346],
    at,
    (c, x0, x1) => block(c, x0, x1, 0, 0.26, { s: 0.036, t: 0.033, corner: 0.045, waist: 0.54 }),
  )
}
