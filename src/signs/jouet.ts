import { block, setLine } from './block.ts'
import { arc, line, poly, rect, shift, smooth, type Form, type Pt } from './pen.ts'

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
