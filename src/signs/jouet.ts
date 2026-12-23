import { block, setLine } from './block.ts'
import { arc, line, poly, rect, shift, smooth, type Form, type Pt } from './pen.ts'
import { roman } from './roman.ts'

// VILLAGE DU JOUET on the wall beside the way in, and the plates on its two gates. Edges from the
// large copy of A45675S laid flat on the wall. Metres along the wall, foot of JOUET at zero.
const w = 0.046
const O = { x: 7.935, y: 0.203, rx: 0.232, ry: 0.198 }
// Where the ring of the O meets the chord of its filled side.
const chord = 7.82
const cut = (rx: number) => (Math.acos((chord - O.x) / rx) * 180) / Math.PI
const ring = (rx: number, ry: number, from: number, to: number) => arc(O.x, O.y, rx, ry, from, to, 48)
const outerCut = cut(O.rx),
  innerCut = cut(O.rx - w)

const jouet: Form[] = [
  // J: a filled stem, a thin bar and a long hook that curls up at its end.
  [
    [
      [7.19, 0.4],
      [7.432, 0.4],
      ...smooth(
        [
          [7.432, 0.16],
          [7.405, 0.092],
          [7.33, 0.03],
          [7.235, 0.004],
          [7.14, 0.004],
          [7.03, 0.045],
          [6.955, 0.11],
          [6.928, 0.175],
          [6.952, 0.228],
          [7.0, 0.246],
          [7.026, 0.234],
        ],
        4,
      ),
      ...smooth(
        [
          [7.02, 0.196],
          [6.996, 0.202],
          [6.976, 0.176],
          [6.998, 0.128],
          [7.06, 0.078],
          [7.15, 0.048],
          [7.235, 0.048],
          [7.298, 0.066],
        ],
        4,
      ),
      [7.298, 0.4 - w],
      [7.19, 0.4 - w],
    ],
  ],
  // O: the ring, and its left side filled up to an upright chord.
  [[...ring(O.rx, O.ry, -outerCut, outerCut), ...ring(O.rx - w, O.ry - w, innerCut, -innerCut)]],
  [ring(O.rx, O.ry, outerCut, 360 - outerCut)],
  // U: a broad stem on the left that thins out round the foot.
  [
    [
      [8.367, 0.4],
      [8.463, 0.4],
      ...smooth(
        [
          [8.463, 0.112],
          [8.49, 0.078],
          [8.55, 0.055],
          [8.62, 0.07],
          [8.675, 0.118],
          [8.697, 0.18],
        ],
        4,
      ),
      [8.697, 0.4],
      [8.737, 0.4],
      ...smooth(
        [
          [8.737, 0.175],
          [8.705, 0.09],
          [8.635, 0.022],
          [8.555, 0.002],
          [8.47, 0.022],
          [8.4, 0.085],
          [8.367, 0.17],
        ],
        4,
      ),
    ],
  ],
  poly(
    [8.932, 0],
    [9.187, 0],
    [9.187, w],
    [9.036, w],
    [9.036, 0.19],
    [9.17, 0.19],
    [9.17, 0.234],
    [9.036, 0.234],
    [9.036, 0.4 - w],
    [9.17, 0.4 - w],
    [9.17, 0.4],
    [8.932, 0.4],
  ),
  poly(
    [9.326, 0],
    [9.38, 0],
    [9.38, 0.4 - w],
    [9.436, 0.4 - w],
    [9.436, 0.4],
    [9.25, 0.4],
    [9.25, 0.4 - w],
    [9.326, 0.4 - w],
  ),
]
const small: [string, number, number][] = [
  ['V', 7.468, 7.7],
  ['I', 7.78, 7.826],
  ['L', 7.871, 7.997],
  ['L', 8.037, 8.165],
  ['A', 8.196, 8.367],
  ['G', 8.414, 8.578],
  ['E', 8.617, 8.752],
  ['D', 8.973, 9.11],
]
const village = small.flatMap(([c, l, r]) => block(c, l, r, 0.522, 0.187, { s: 0.043, t: 0.034 }))
village.push(...block('U', 9.146, 9.26, 0.522, 0.187, { s: 0.034, t: 0.03 }))

// A closed line that starts halfway along the first edge.
function edge(c: Pt[], width: number): Form {
  const [a, b] = c
  const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  return line([mid, ...c.slice(1), a, mid], width)
}
export const villageName = () => ({
  fill: [...village, ...jouet],
  // The dark edge of JOUET, painted over the orange.
  edge: jouet.flatMap((f) => f.map((c) => edge(c, 0.013))),
})

// ENTRÉE and SORTIE, tall and close, between two dots. Middle of the word at zero.
const gates: Record<string, [string, number, number][]> = {
  ENTRÉE: [
    ['E', 0, 0.06],
    ['N', 0.079, 0.153],
    ['T', 0.167, 0.241],
    ['R', 0.26, 0.33],
    ['É', 0.357, 0.418],
    ['E', 0.438, 0.497],
  ],
  SORTIE: [
    ['S', 0, 0.088],
    ['O', 0.1, 0.176],
    ['R', 0.206, 0.279],
    ['T', 0.292, 0.362],
    ['I', 0.378, 0.401],
    ['E', 0.438, 0.5],
  ],
}
const h = 0.163,
  thick = 0.023
// The S ends in a curl.
const S = (): Form[] => [
  line(
    smooth(
      [
        [0.08, 0.128],
        [0.066, 0.147],
        [0.04, 0.152],
        [0.014, 0.134],
        [0.02, 0.106],
        [0.056, 0.078],
        [0.077, 0.048],
        [0.064, 0.018],
        [0.034, 0.011],
        [0.011, 0.028],
        [0.018, 0.051],
        [0.036, 0.047],
      ],
      4,
    ),
    thick * 0.85,
  ),
]
export function gateName(word: 'ENTRÉE' | 'SORTIE'): Form[] {
  const letters = gates[word].flatMap(([c, l, r]) => {
    const forms = block(c === 'É' ? 'E' : c, l, r, 0, h, {
      s: thick,
      t: 0.019,
      waist: 0.52,
      corner: 0.036,
      own: { S },
    })
    if (c === 'É')
      forms.push(
        poly(
          [l + 0.02, h + 0.008],
          [l + 0.036, h + 0.008],
          [l + 0.056, h + 0.03],
          [l + 0.038, h + 0.03],
        ),
      )
    return forms
  })
  const dots = [-0.05, 0.55].map((x): Form => [arc(x, h / 2, 0.012, 0.012, 0, 360, 10).slice(1)])
  return shift([...letters, ...dots], -0.25, 0)
}

// Names on the plates under the awnings, in tall narrow letters with thin bars. The first is
// measured on A47198S. Of the others only the letters can be read, so they are set evenly.
const brush = { s: 0.0095, t: 0.0055 }
const foot = 0.028,
  tall = 0.076
const spaced = (text: string, half: number) => setLine(text, -half, half, foot, tall, brush, 0.45)
// First line of the oval board under the porch of the mill's shop (A47196S). The others are too soft.
export const jouetDeParis = () =>
  setLine('LE JOUET DE PARIS', -0.25, 0.25, 0, 0.05, { s: 0.011, t: 0.008 }, 0.4)
export const shopNames: Record<string, () => Form[]> = {
  DEVERIN: () => [
    ...[-0.511, 0.129].flatMap((x) => [
      ...block('M', x, x + 0.034, foot, tall, brush),
      ...setLine('ME', x + 0.039, x + 0.068, foot + 0.045, 0.028, { s: 0.0045, t: 0.0035 }, 0.3),
      rect(x + 0.05, foot + 0.018, x + 0.057, foot + 0.025),
    ]),
    ...setLine('CONSUELO', -0.425, -0.195, foot, tall, brush, 0.35),
    ...setLine('FOULD', -0.148, 0.014, foot, tall, brush, 0.35),
    rect(0.049, foot, 0.103, foot + 0.006),
    ...setLine('DEVERIN', 0.24, 0.491, foot, tall, brush, 0.35),
  ],
  LOUXEL: () => spaced('LOUXEL', 0.18),
  VASQUEZ: () => spaced('MARGA VASQUEZ', 0.42),
  FEDERATION: () => spaced('FEDERATION', 0.25),
}

// The show case of the Société française. A47224S and A47186S, laid flat with one camera each, agree
// on every edge. Broad stems and hairlines, DES, DE and ET smaller. Metres from the middle of the
// panel, heights above the ground of the village.
type Row = readonly [string, number, number]
function row(edges: Row[], foot: number, cap: number, broad: number, small = 0): Form[] {
  const thin = broad * 0.26
  return edges.flatMap(([c, l, r]) => {
    const top = /[a-z]/.test(c) ? small : cap
    const h = top - foot,
      cut = { broad, thin }
    const at = (x: number, y: number): Pt => [l + x, foot + y]
    switch (c.toUpperCase()) {
      case '.':
        return [[arc((l + r) / 2, foot + 0.009, 0.009, 0.009, 0, 360, 10).slice(1)]]
      case '8':
        return [
          [
            arc((l + r) / 2, foot + h * 0.27, (r - l) / 2, h * 0.27, 0, 360, 24).slice(1),
            arc(
              (l + r) / 2 + thin,
              foot + h * 0.27,
              (r - l) / 2 - broad * 0.7,
              h * 0.27 - thin,
              360,
              0,
              24,
            ).slice(1),
          ],
          [
            arc((l + r) / 2, foot + h * 0.76, (r - l) * 0.42, h * 0.24, 0, 360, 24).slice(1),
            arc(
              (l + r) / 2 + thin,
              foot + h * 0.76,
              (r - l) * 0.42 - broad * 0.7,
              h * 0.24 - thin,
              360,
              0,
              24,
            ).slice(1),
          ],
        ]
      // This A leans on its left leg, the one in FRANÇAISE on its right.
      case '/':
        return roman('A', l, r, foot, top, { ...cut, left: true })
      case 'J': {
        // A straight stem whose foot runs out in a hairline hook.
        const w = r - l
        return [
          rect(r - broad, foot + h * 0.12, r, top),
          line(
            [
              at(w - broad / 2, h * 0.14),
              at(w * 0.62, h * 0.03),
              at(w * 0.3, thin / 2),
              at(0, h * 0.09),
            ],
            thin,
          ),
          poly(
            at(w - broad, h * 0.13),
            at(w, h * 0.13),
            at(w - broad * 0.55, h * 0.03),
            at(w * 0.6, thin),
          ),
        ]
      }
      case 'N':
        return [
          rect(l, foot, l + broad, top),
          rect(r - thin, foot, r, top),
          line([at(broad * 0.8, h - thin), at(r - l - thin / 2, thin)], thin),
        ]
      case 'M': {
        const dip = at((r - l + broad) / 2, h * 0.4)
        return [
          rect(l, foot, l + broad, top),
          rect(r - thin, foot, r, top),
          line([at(broad * 0.8, h - thin), dip, at(r - l - thin / 2, h - thin)], thin),
        ]
      }
      case 'É':
        return [
          ...roman('E', l, r, foot, top, cut),
          poly(
            [l + broad, top + h * 0.05],
            [l + broad * 1.6, top + h * 0.05],
            [l + broad * 2.3, top + h * 0.17],
            [l + broad * 1.5, top + h * 0.17],
          ),
        ]
      case 'Ç':
        return [
          ...roman('C', l, r, foot, top, cut),
          line(
            [
              [(l + r) / 2, foot],
              [(l + r) / 2 + thin, foot - h * 0.07],
              [(l + r) / 2 - broad * 0.5, foot - h * 0.13],
            ],
            thin,
          ),
        ]
      default:
        return roman(c.toUpperCase(), l, r, foot, top, cut)
    }
  })
}
// Pixels of the flattened plate to metres.
const read = (text: string, scale: number): Row[] =>
  text.split(' ').map((s) => {
    const [c, l, r] = s.split(',')
    return [c, (Number(l) - 990) * scale, (Number(r) - 990) * scale]
  })
export const societe = () =>
  row(
    read(
      'S,303,337 O,347,387 C,393,425 I,437,446 É,458,490 T,490,525 É,535,560 F,597,622 R,628,652 A,656,694 ' +
        'N,700,735 Ç,765,790 A,802,842 I,848,857 S,868,900 E,908,935 d,963,985 e,992,1012 s,1020,1052 ' +
        'B,1083,1110 É,1120,1145 B,1155,1180 É,1195,1220 S,1238,1275 E,1318,1348 T,1348,1385 ' +
        'J,1435,1462 O,1470,1505 U,1514,1550 E,1562,1588 T,1586,1622 S,1640,1675',
      0.002804,
    ),
    3.005,
    3.168,
    0.031,
    3.115,
  )
export const jumeau = (): Form[] => {
  const k = 0.000912
  // The small letters above the line in F[se] and F[on].
  const raisedRow = (edges: string) => row(read(edges, k), 3.146, 3.186, 0.0075)
  return [
    ...row(
      read(
        'B,447,505 É,560,620 B,668,740 É,783,840 J,960,1022 U,1048,1115 M,1150,1225 E,1272,1330 /,1352,1440 U,1470,1535',
        k,
      ),
      3.272,
      3.356,
      0.02,
    ),
    ...row(
      read(
        'S,148,185 O,198,240 C,252,290 I,313,330 É,345,383 T,384,440 É,452,490 F,547,592 .,620,630 d,693,725 e,735,765 ' +
          'F,818,862 .,892,902 d,963,998 e,1010,1040 B,1097,1142 É,1160,1203 B,1218,1262 É,1282,1325 S,1335,1390 ' +
          'e,1438,1470 t,1466,1512 J,1545,1590 O,1598,1642 U,1655,1705 E,1718,1758 T,1758,1810 S,1812,1846',
        k,
      ),
      3.083,
      3.186,
      0.0155,
      3.156,
    ),
    ...raisedRow('S,598,620 E,627,650'),
    ...raisedRow('O,868,892 N,898,922'),
    ...row(
      read(
        '8,372,415 .,447,457 R,495,552 U,563,617 E,640,687 P,752,797 /,797,872 S,895,955 T,958,1015 O,1018,1068 ' +
          'U,1093,1147 R,1165,1222 E,1240,1287 L,1308,1352 L,1372,1417 E,1435,1477 .,1512,1522 8,1560,1605',
        k,
      ),
      2.934,
      2.997,
      0.0165,
    ),
  ]
}
