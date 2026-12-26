import { block, type Cut } from './block.ts'
import { line, poly, rect, type Form, type Pt } from './pen.ts'

// The title of the fair over the Porte Université-Fabert. Pale letters stand
// level with the wall in three sunk bands and fill them from edge to edge, so
// the ground shows only as dark slivers. Every S is a plain stroke leaning to
// the right. Edges were read off A73233X, laid flat on the wall, up to the
// second A of INTERNATIONALE. A48046S shows the rest and the bars at the ends.
const tall = 0.31
const cut: Cut = {
  s: 0.088,
  t: 0.072,
  own: {
    N: (w, h, s) => [
      rect(0, 0, s, h),
      rect(w - s, 0, w, h),
      poly([0, h], [s * 1.15, h], [w, 0], [w - s * 1.15, 0]),
    ],
    M: (w, h, s) => [
      rect(0, 0, s, h),
      rect(w - s, 0, w, h),
      poly([0, h], [s * 1.1, h], [w / 2, h * 0.52], [w - s * 1.1, h], [w, h], [w / 2, h * 0.2]),
    ],
    A: (w, h) => {
      // A broad flat top and a small hole low in the letter.
      const top = w * 0.17,
        leg = w * 0.27
      return [
        [
          [
            [0, 0],
            [w / 2 - top, h],
            [w / 2 + top, h],
            [w, 0],
            [w - leg, 0],
            [w - leg * 1.13, h * 0.13],
            [leg * 1.13, h * 0.13],
            [leg, 0],
          ],
          [
            [w * 0.415, h * 0.36],
            [w * 0.585, h * 0.36],
            [w * 0.5, h * 0.62],
          ],
        ],
      ]
    },
    X: (w, h, s) => [
      poly([0, 0], [w - s * 1.25, h], [w, h], [s * 1.25, 0]),
      poly([0, h], [s * 1.25, h], [w, 0], [w - s * 1.25, 0]),
    ],
  },
}
type Row = { foot: number; band: [number, number]; words: [string, ...Pt[]][]; bars: Pt[] }
// Left and right edge of every letter. An S gives its foot, then its head.
const rows: Row[] = [
  {
    foot: 8.74,
    band: [-3.52, 3.13],
    words: [
      ['EXPO', [-3.49, -3.28], [-3.26, -3], [-2.93, -2.68], [-2.65, -2.39]],
      ['/', [-2.4, -2.27], [-2.21, -2.08]],
      ['ITION', [-2.05, -1.96], [-1.95, -1.67], [-1.66, -1.57], [-1.55, -1.29], [-1.26, -0.99]],
      ['INTER', [-0.76, -0.67], [-0.63, -0.36], [-0.35, -0.07], [-0.05, 0.17], [0.21, 0.45]],
      ['NATION', [0.5, 0.78], [0.81, 1.18], [1.1, 1.37], [1.39, 1.48], [1.5, 1.77], [1.8, 2.06]],
      ['ALE', [2.08, 2.45], [2.48, 2.72], [2.82, 3.1]],
    ],
    bars: [],
  },
  {
    foot: 8.27,
    band: [-3.5, 3.05],
    words: [
      ['DE', [-2.62, -2.39], [-2.36, -2.14]],
      ['/', [-2.12, -1.98], [-1.88, -1.74]],
      ['ART', [-1.68, -1.32], [-1.31, -1.08], [-1.1, -0.82]],
      ['/', [-0.86, -0.72], [-0.65, -0.52]],
      ['DECO', [-0.42, -0.19], [-0.15, 0.07], [0.11, 0.39], [0.4, 0.67]],
      ['RATIF', [0.7, 0.93], [0.98, 1.36], [1.29, 1.57], [1.6, 1.69], [1.72, 1.94]],
      ['/', [1.91, 2.04], [2.11, 2.24]],
    ],
    bars: [
      [-3.47, -2.67],
      [2.33, 3.03],
    ],
  },
  {
    foot: 7.81,
    band: [-3.52, 3.05],
    words: [
      ['ET', [-3.25, -3.03], [-3.01, -2.73]],
      ['INDU', [-2.52, -2.43], [-2.39, -2.12], [-2.07, -1.83], [-1.81, -1.56]],
      ['/', [-1.53, -1.39], [-1.32, -1.18]],
      ['TRIEL', [-1.22, -0.95], [-0.95, -0.72], [-0.67, -0.58], [-0.53, -0.31], [-0.27, -0.06]],
      ['/', [-0.05, 0.09], [0.15, 0.28]],
      ['MODER', [0.42, 0.73], [0.75, 1.03], [1.07, 1.31], [1.36, 1.59], [1.64, 1.88]],
      ['NE', [1.94, 2.19], [2.23, 2.46]],
      ['/', [2.5, 2.65], [2.71, 2.86]],
    ],
    bars: [
      [-3.5, -3.3],
      [2.92, 3.03],
    ],
  },
]
// The edges of the three bands, each a hole in the face of the wall.
export const fabertBands: Pt[][] = rows.map(({ foot, band: [l, r] }) => rect(l, foot, r, foot + tall)[0])
export function fabertTitle(): Form[] {
  const forms: Form[] = []
  for (const { foot, words, bars } of rows) {
    for (const [word, ...edges] of words)
      if (word === '/') {
        const [[a, b], [c, d]] = edges
        forms.push(poly([a, foot], [b, foot], [d, foot + tall], [c, foot + tall]))
      } else edges.forEach(([l, r], i) => forms.push(...block(word[i], l, r, foot, tall, cut)))
    // Three bars with four even gaps.
    for (const [l, r] of bars)
      for (const y of [0.06, 0.155, 0.25])
        forms.push(
          line(
            [
              [l, foot + y],
              [r, foot + y],
            ],
            0.062,
          ),
        )
  }
  return forms
}
