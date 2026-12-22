import { block } from './block.ts'
import { arc, line, poly, smooth, type Form, type Pt } from './pen.ts'

// EDITIONS ALBERT LEVY, heavy letters on the dark board over the balcony. Left and right edge of
// every face from A45420S laid flat on the wall, in metres from the left of the word.
const edges = [
  ['E', 0, 0.425],
  ['D', 0.5, 0.945],
  ['I', 1.03, 1.18],
  ['T', 1.24, 1.695],
  ['I', 1.75, 1.9],
  ['O', 1.975, 2.53],
  ['N', 2.605, 3.12],
  ['S', 3.185, 3.61],
  ['A', 3.75, 4.44],
  ['L', 4.53, 4.96],
  ['B', 5.005, 5.48],
  ['E', 5.525, 5.94],
  ['R', 6.01, 6.48],
  ['T', 6.54, 6.99],
  ['L', 7.285, 7.72],
  ['E', 7.755, 8.13],
  ['V', 8.135, 8.73],
  ['Y', 8.77, 9.28],
] as const
// The far end of the word is a little longer than the camera makes it.
const reach = 1.0216
const [s, t] = [0.165, 0.135]
const own = {
  S: (w: number, h: number): Form[] => [
    line(
      smooth(
        [
          [w - 0.05, h - 0.175],
          [w - 0.13, h - 0.085],
          [w * 0.46, h - 0.072],
          [0.105, h - 0.125],
          [0.105, h - 0.215],
          [w / 2, h / 2],
          [w - 0.09, 0.225],
          [w - 0.085, 0.125],
          [w * 0.53, 0.07],
          [0.12, 0.085],
          [0.03, 0.17],
        ],
        5,
      ),
      0.148,
    ),
  ],
  // A flat head and a very small eye.
  A: (w: number, h: number): Form[] => [
    [
      [
        [0, 0],
        [0.17, 0],
        [0.205, 0.095],
        [w - 0.205, 0.095],
        [w - 0.17, 0],
        [w, 0],
        [w / 2 + 0.115, h],
        [w / 2 - 0.115, h],
      ],
      [
        [w / 2 - 0.052, 0.22],
        [w / 2, 0.42],
        [w / 2 + 0.052, 0.22],
      ],
    ],
  ],
  V: (w: number, h: number): Form[] => [
    poly(
      [0, h],
      [0.175, h],
      [w / 2, 0.22],
      [w - 0.175, h],
      [w, h],
      [w / 2 + 0.105, 0],
      [w / 2 - 0.105, 0],
    ),
  ],
  Y: (w: number, h: number): Form[] => [
    poly(
      [0, h],
      [0.18, h],
      [w / 2, 0.4],
      [w - 0.18, h],
      [w, h],
      [w / 2 + 0.085, 0.265],
      [w / 2 + 0.085, 0],
      [w / 2 - 0.085, 0],
      [w / 2 - 0.085, 0.265],
    ),
  ],
  D: (w: number, h: number): Form[] => {
    const [r, x] = [h / 2, w - 0.26]
    const bow = (k: number, up: number): Pt[] => arc(x, r, k, up, -90, 90, 18)
    return [
      [
        [[0, 0], ...bow(0.26, r), [0, h]],
        [[s, t], [s, h - t], ...bow(0.26 - s + 0.02, r - t).reverse()],
      ],
    ]
  },
}
export const albertLevy = (): Form[] =>
  edges.flatMap(([c, l, r]) => block(c, l * reach, r * reach, 0, 0.605, { s, t, waist: 0.5, own }))
