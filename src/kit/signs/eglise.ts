import { setLine } from './block.ts'
import { line, poly, rect, type Form, type Pt } from './pen.ts'
import type { Sign } from './relief.ts'
import { brush } from './report.ts'
import { roman } from './roman.ts'

// Letters of the village church (A47901SX). Edges are pixels of the plate, counted from
// column 750, on a panel 0.83 m behind the front.
type Edge = [letter: string, from: number, to: number]
const at = (p: number) => (750 + p - 995.3) / 305.4
const rows: { y: [number, number]; blue: Edge[]; red: Edge[] }[] = [
  {
    y: [2.896, 2.982],
    blue: [
      ['N', 26, 47],
      ['T', 52, 70],
      ['R', 74, 90],
      ['O', 93, 115],
      ['I', 119, 124],
      ['B', 130, 146],
      ['O', 150, 171],
      ['.', 175, 178],
      ['N', 201, 223],
      ['O', 261, 283],
      ['M', 290, 318],
      ['V', 320, 340],
      ['M', 342, 370],
      ['.', 377, 381],
      ['V', 408, 426],
      ['A', 424, 443],
      ['M', 447, 476],
    ],
    red: [
      ['I', 14, 19],
      ['I', 189, 194],
      ['.', 229, 233],
      ['D', 239, 256],
      ['T', 388, 405],
    ],
  },
  {
    y: [2.796, 2.882],
    blue: [
      ['A', 23, 43],
      ['D', 48, 65],
      ['O', 67, 91],
      ['R', 96, 113],
      ['A', 117, 138],
      ['B', 144, 161],
      ['O', 165, 187],
      ['.', 192, 195],
      ['A', 205, 224],
      ['D', 230, 248],
      ['E', 297, 312],
      ['M', 317, 345],
      ['P', 352, 366],
      ['L', 372, 390],
      ['V', 391, 411],
      ['M', 414, 443],
    ],
    red: [
      ['.', 258, 262],
      ['T', 270, 290],
      ['.', 453, 457],
    ],
  },
  {
    y: [2.694, 2.782],
    blue: [
      ['A', 34, 51],
      ['N', 56, 78],
      ['C', 83, 106],
      ['T', 108, 126],
      ['V', 130, 151],
      ['M', 153, 182],
      ['N', 216, 238],
      ['.', 244, 247],
      ['I', 274, 279],
      ['M', 284, 310],
      ['O', 311, 334],
      ['R', 340, 357],
      ['E', 361, 378],
      ['V', 414, 434],
      ['O', 438, 460],
    ],
    red: [
      ['S', 15, 31],
      ['I', 202, 207],
      ['T', 252, 270],
      ['T', 392, 411],
    ],
  },
]
const [broad, thin] = [0.0165, 0.012]
function letter([c, a, b]: Edge, [low, high]: [number, number]): Form[] {
  const [l, r] = [at(a), at(b)],
    w = r - l
  if (c === '.') return [rect(l, low + 0.004, r, low + 0.018)]
  // The M stands on spread feet and its middle comes down to the line.
  if (c === 'M') {
    const [p, q] = [l + 0.2 * w, r - 0.2 * w]
    return [
      line(
        [
          [l + thin / 2, low],
          [p + thin / 2, high - 0.002],
        ],
        thin,
      ),
      poly(
        [p - 0.002, high],
        [p + broad, high],
        [l + w / 2 + broad / 2, low + 0.012],
        [l + w / 2 - broad / 2, low + 0.012],
      ),
      line(
        [
          [l + w / 2, low + 0.014],
          [q, high - 0.002],
        ],
        thin,
      ),
      poly([q - broad / 2, high], [q + broad / 2, high], [r, low], [r - broad, low]),
    ]
  }
  return roman(c, l, r, low, high, { broad, thin })
}
const verse = (ink: 'blue' | 'red') => (): Sign => ({
  forms: rows.flatMap((row) => row[ink].flatMap((e) => letter(e, row.y))),
  depth: 0.004,
  fine: 900,
})
export const verseBlue = verse('blue')
export const verseRed = verse('red')

// The two smooth panels beside the door: who built the church, and for whom. Each line runs
// between its own edges, in pixels of an enlargement at 991 to the metre. Double rules fill
// the short lines. Seen in A47901SX, with A47902S for the first letters.
type Row = [text: string, foot: number, tall: number, from: number, to: number]
const [scale, full] = [991.2, 660]
const cut = (h: number) => ({
  s: Math.min(0.0062, h * 0.2),
  own: {
    ':': (_w: number, k: number, s: number) => [
      rect(0, k * 0.1, s, k * 0.1 + s),
      rect(0, k * 0.6, s, k * 0.6 + s),
    ],
  },
})
const panel =
  (rows: Row[], short: number[], ends: number, bars = true) =>
  (): Sign => {
    const forms: Form[] = []
    for (const [text, foot, tall, a, b] of rows) {
      const [x0, x1, y, h] = [a / scale, b / scale, -foot / scale, tall / scale]
      forms.push(...setLine(text, x0, x1, y, h, cut(h), 0.24, { ':': 0.25 }))
      const more = rows.some((o) => o[3] > b && Math.abs(o[1] - foot) < 6)
      if (bars && !more && b < ends - 40 && a < 120)
        for (const k of [0.2, 0.72])
          forms.push([...rect((b + 14) / scale, y + h * k - 0.0014, ends / scale, y + h * k + 0.0014)])
    }
    for (const v of short)
      forms.push([
        ...rect(
          ((ends + 92) / 2 - 104) / scale,
          -v / scale - 0.0014,
          ((ends + 92) / 2 + 104) / scale,
          -v / scale + 0.0014,
        ),
      ])
    return { forms, depth: 0, cover: 0.82, paint: 0x86655a, fine: 900 }
  }
export const makers = panel(
  [
    ['EGLISE COMPOSEE  PAR', 248, 23, 92, full],
    ['JACQUES DROZ', 303, 34, 92, 655],
    ['ARCHITECTE  S.A.D.G', 350, 23, 98, 585],
    ['EXECUTANT', 416, 23, 92, 340],
    ['AUGUSTE FABRE', 470, 34, 98, 655],
    ['ENTREPRENEUR GENERAL', 518, 23, 92, 653],
    ["CONSTRUCTEUR D'EGLISES", 560, 23, 92, full],
    ['COLLABORATEURS', 623, 23, 92, 490],
    ['GENAIRON', 678, 33, 98, 430],
    ['COUVERTURE', 722, 23, 92, 400],
    ['BLANCHET', 789, 33, 92, 443],
    ['CLOCHES', 832, 23, 92, 320],
    ['MULLIEZ FRERES', 884, 33, 95, full],
    ['CARRELAGE', 928, 23, 92, 357],
    ['DECORATION EXTERIEURE', 992, 23, 92, full],
    ['DHOMME', 1046, 33, 95, 348],
    ['CERAMISTE', 1088, 23, 95, 345],
    ['CHARLIER', 1147, 34, 100, 413],
    ['ET', 1145, 22, 458, 510],
    ['PY', 1147, 34, 563, 655],
    ['SCULPTEURS', 1194, 24, 98, 423],
    ['POLISSADIW', 1262, 36, 98, 548],
    ['PEINTRE', 1310, 26, 98, 342],
  ].map((r) => r as Row),
  [370, 582, 947],
  full,
)
const right = 613
export const givers = panel(
  [
    ['CETTE EGLISE A ETE', 247, 23, 92, right],
    ['CONSTRUITE POUR LA', 286, 21, 92, right],
    ['S', 338, 34, 92, 126],
    ['TE', 322, 16, 142, 186],
    ['DE', 338, 21, 215, 265],
    ['SAINT JEAN', 338, 34, 286, 618],
    ['LA DECORATION INTE', 405, 23, 92, right],
    ['RIEURE A ETE EXECU', 445, 23, 92, right],
    ['TEE PAR LES MEMBRES', 480, 23, 92, right],
    ['DE LA SOCIETE  ET  SES', 518, 23, 92, right],
    ['DIVERS GROUPEMENTS', 557, 23, 92, right],
    ["ATELIERS D'ART", 620, 34, 96, right],
    ["SACRE - L'ARCHE", 684, 34, 96, right],
    ["ARTISANS DE L'AU", 747, 34, 96, right],
    ['TEL - CATHOLIQUES', 810, 34, 98, right],
    ['DES BEAUX-ARTS', 874, 34, 92, right],
    ['COLLABORATEURS', 941, 22, 92, 485],
    ['SYNDICAT CATHO', 998, 34, 92, right],
    ['LIQUE LYON', 1062, 36, 90, 420],
    ['MENUI', 1062, 29, 460, right],
    ['SERIE ET FERRONNERIE', 1115, 25, 92, right],
    ['REDON :', 1172, 35, 90, 345],
    ['BRONZIER', 1171, 28, 372, right],
    ['AMIOT :', 1230, 34, 92, 318],
    ['ELECTRICIEN', 1229, 28, 337, right],
    ['STELLA', 1290, 34, 96, 312],
    ['CHAISIER', 1288, 28, 370, right],
    ['S', 1343, 35, 90, 116],
    ['TE', 1322, 14, 120, 140],
    ['A', 1343, 35, 150, 176],
    ['ME', 1322, 14, 180, 204],
    ['VERRERIES ESCAUT-LOIRE', 1343, 35, 214, right],
  ].map((r) => r as Row),
  [358, 893],
  right,
  false,
)
// Its one double rule, after COLLABORATEURS.
export const giversRule = (): Sign => ({
  forms: [0.2, 0.72].map((k) => rect(0, k * 0.022, 0.118, k * 0.022 + 0.0028)),
  depth: 0,
  cover: 0.82,
  paint: 0x86655a,
  fine: 900,
})
// Where the two panels hang in the frame of the church: the corner their pixels count from.
export const panels = { makers: { x: -2.831, y: 2.531 }, givers: { x: 2.103, y: 2.591 }, z: 0.0135 }

// The notice on a post behind the last pews, 39 by 30 cm, brushed in dark blue. Edges are
// shares of its width, read from A47901SX.
const noticeRow = (text: string, l: number, r: number, y: number, h: number, t: number): Form[] => {
  const wide = (c: string) =>
    c === ' '
      ? 0.45
      : c === 'L' || c === 'F' || c === 'f'
        ? 0.75
        : c === 'm'
          ? 1.4
          : c === 'l' || c === 'I'
            ? 0.35
            : 1
  const all = [...text].reduce((n, c) => n + wide(c) + 0.22, -0.22)
  const k = (r - l) / all
  let x = l
  return [...text].flatMap((c) => {
    const at = x
    x += (wide(c) + 0.22) * k
    if (c === ' ') return []
    return brush(c === 'é' ? 'e' : c, wide(c) * k, h, t)
      .concat(
        c === 'é'
          ? [
              line(
                [
                  [0.4 * k, 1.2 * h],
                  [0.75 * k, 1.5 * h],
                ],
                t,
              ),
            ]
          : [],
      )
      .map((f) => f.map((q) => q.map(([p, v]): Pt => [p + at, v + y])))
  })
}
export const notice = (): Sign => ({
  forms: [
    ...noticeRow('P', 0.02, 0.045, 0.222, 0.05, 0.0075),
    ...noticeRow('RENEZ', 0.052, 0.185, 0.222, 0.042, 0.007),
    ...noticeRow('LA', 0.195, 0.23, 0.222, 0.026, 0.0045),
    ...noticeRow('D', 0.24, 0.266, 0.222, 0.05, 0.0075),
    ...noticeRow('ROITE', 0.273, 0.37, 0.222, 0.042, 0.007),
    rect(0.055, 0.174, 0.32, 0.181),
    poly([0.315, 0.163], [0.35, 0.1775], [0.315, 0.192]),
    ...noticeRow('D', 0.022, 0.048, 0.106, 0.044, 0.0055),
    ...noticeRow('éfense', 0.054, 0.172, 0.106, 0.03, 0.0055),
    ...noticeRow('A', 0.19, 0.216, 0.106, 0.044, 0.0055),
    ...noticeRow('bsolue', 0.222, 0.37, 0.106, 0.03, 0.0055),
    ...noticeRow('de', 0.05, 0.098, 0.038, 0.03, 0.0055),
    ...noticeRow('F', 0.118, 0.142, 0.038, 0.048, 0.008),
    ...noticeRow('umer', 0.152, 0.31, 0.038, 0.032, 0.008),
  ],
  depth: 0,
  cover: 0.9,
  paint: 0x1d2947,
  fine: 1100,
})
// Black on the pale lower rail of the last pew: the maker's name, as on the panel beside the door.
export const pewName = (): Sign => ({
  forms: setLine('STELLA', 0, 0.26, 0, 0.036, { s: 0.007 }, 0.35),
  depth: 0,
  cover: 0.85,
  paint: 0x2a2420,
  fine: 900,
})
