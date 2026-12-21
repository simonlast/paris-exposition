import { ShapeUtils, Vector2 } from 'three'
import { Mold } from './geometry/mold.ts'

// Plot 16. The long D is nearly semicircular, the R has a diagonal
// kick below the bowl and the bars of the M stop well above the foot.
// Clockwise and counterclockwise contours, in hundredths of a cap.
const oval = [
  [0, 51, 4, 77, 23, 94, 49, 100, 76, 94, 95, 76, 100, 49, 95, 25, 76, 6, 49, 0, 22, 6, 5, 24],
  [17, 51, 22, 28, 34, 17, 51, 14, 68, 18, 79, 30, 83, 51, 78, 72, 66, 83, 48, 86, 32, 82, 21, 71],
]
const outlines: Record<string, number[][]> = {
  A: [
    [0, 0, 44, 100, 56, 100, 100, 0, 81, 0, 71, 23, 29, 23, 19, 0],
    [35, 38, 65, 38, 50, 75],
  ],
  B: [
    [0, 0, 0, 100, 59, 100, 84, 94, 94, 82, 93, 65, 83, 54, 96, 43, 100, 26, 94, 12, 76, 2, 60, 0],
    [18, 57, 57, 57, 71, 62, 76, 73, 70, 82, 58, 86, 18, 86],
    [18, 14, 60, 14, 76, 19, 81, 29, 76, 39, 61, 43, 18, 43],
  ],
  D: [
    [0, 0, 0, 100, 28, 100, 61, 94, 85, 80, 98, 60, 98, 40, 85, 20, 61, 6, 28, 0],
    [18, 14, 29, 14, 54, 19, 72, 31, 81, 49, 74, 67, 54, 80, 29, 86, 18, 86],
  ],
  E: [
    [0, 0, 0, 100, 100, 100, 100, 86, 21, 86, 21, 59, 87, 59, 87, 45, 21, 45, 21, 14, 100, 14, 100, 0],
  ],
  F: [[0, 0, 0, 100, 100, 100, 100, 86, 21, 86, 21, 57, 89, 57, 89, 43, 21, 43, 21, 0]],
  G: [
    [
      100, 52, 100, 33, 85, 10, 60, 0, 34, 2, 11, 16, 0, 44, 4, 70, 20, 91, 49, 100, 78, 94, 96, 81, 83,
      71, 68, 82, 47, 86, 26, 76, 17, 54, 22, 30, 37, 17, 58, 14, 75, 22, 84, 39, 58, 39, 58, 52,
    ],
  ],
  H: [[0, 0, 0, 100, 17, 100, 17, 57, 83, 57, 83, 100, 100, 100, 100, 0, 83, 0, 83, 43, 17, 43, 17, 0]],
  I: [[0, 0, 0, 100, 100, 100, 100, 0]],
  L: [[0, 0, 0, 100, 23, 100, 23, 14, 100, 14, 100, 0]],
  M: [[0, 0, 0, 100, 13, 100, 50, 43, 88, 100, 100, 100, 100, 0, 84, 0, 84, 66, 50, 16, 16, 66, 16, 0]],
  N: [[0, 0, 0, 100, 12, 100, 83, 30, 83, 100, 100, 100, 100, 0, 88, 0, 17, 70, 17, 0]],
  O: oval,
  Q: [
    [
      101, 50, 96, 26, 89, 17, 100, 7, 90, 0, 80, 8, 51, 0, 22, 5, 5, 25, 0, 49, 5, 75, 24, 93, 49, 100,
      75, 94, 95, 75,
    ],
    [
      17, 50, 22, 28, 34, 17, 51, 14, 67, 19, 58, 29, 69, 38, 78, 29, 84, 50, 78, 72, 66, 83, 50, 86, 33,
      82, 21, 71,
    ],
  ],
  R: [
    [
      0, 0, 0, 100, 52, 100, 80, 94, 93, 79, 93, 61, 82, 46, 59, 39, 100, 0, 76, 0, 34, 37, 19, 37, 19,
      0,
    ],
    [19, 51, 50, 51, 67, 55, 75, 66, 72, 79, 55, 86, 19, 86],
  ],
  S: [
    [
      96, 84, 82, 94, 57, 100, 29, 97, 11, 87, 7, 71, 16, 58, 67, 38, 79, 29, 75, 19, 53, 14, 29, 18, 14,
      29, 0, 20, 15, 7, 40, 0, 68, 2, 90, 11, 97, 26, 93, 39, 80, 48, 34, 66, 25, 75, 34, 84, 53, 86, 69,
      82, 81, 75,
    ],
  ],
  T: [[0, 100, 100, 100, 100, 86, 60, 86, 60, 0, 40, 0, 40, 86, 0, 86]],
  U: [
    [
      0, 100, 17, 100, 17, 41, 20, 27, 32, 17, 49, 14, 66, 17, 79, 27, 83, 41, 83, 100, 100, 100, 100,
      40, 95, 22, 78, 6, 50, 0, 21, 6, 5, 22, 0, 40,
    ],
  ],
  Y: [[0, 100, 19, 100, 50, 59, 81, 100, 100, 100, 59, 44, 59, 0, 41, 0, 41, 44]],
  '1': [[0, 83, 58, 100, 100, 100, 100, 0, 48, 0, 48, 81, 0, 70]],
  '6': [
    [
      91, 94, 58, 100, 28, 90, 6, 65, 0, 37, 9, 13, 33, 0, 65, 0, 90, 12, 100, 33, 94, 51, 73, 64, 48,
      66, 24, 59, 36, 77, 57, 86, 82, 82,
    ],
    [19, 32, 27, 19, 46, 13, 70, 18, 80, 31, 73, 46, 49, 52, 29, 47],
  ],
}
function letters(word: string) {
  const f = new Mold()
  function glyph(c: string, x: number, y: number, w: number, h: number) {
    const contours = outlines[c].map((xy) => {
      const p = []
      for (let i = 0; i < xy.length; i += 2)
        p.push(new Vector2(x + w * 0.01 * xy[i], y + h * 0.01 * xy[i + 1]))
      return p
    })
    const start = f.p.length / 3,
      n = contours.reduce((a, p) => a + p.length, 0)
    for (const z of [0, 0.003]) for (const p of contours) for (const v of p) f.p.push(v.x, v.y, z)
    for (const [i, j, k] of ShapeUtils.triangulateShape(contours[0], contours.slice(1))) {
      const a = start + i,
        b = start + j,
        c = start + k
      f.indices.push(a, c, b, a + n, b + n, c + n)
    }
    let offset = start
    for (const [j, p] of contours.entries()) {
      const rev = ShapeUtils.isClockWise(p) === (j === 0)
      for (let i = 0; i < p.length; i++) {
        const a = offset + i,
          b = offset + ((i + 1) % p.length)
        if (rev) f.indices.push(b, a, a + n, b, a + n, b + n)
        else f.indices.push(a, b, b + n, a, b + n, a + n)
      }
      offset += p.length
    }
  }
  // Width and bearing are fitted to each line. The quay G serves both
  // GIRAU, across the top, and GILBERT running down the left stile.
  function line(word: string, x: number, y: number, width: number, h: number, space: number) {
    const widths = [...word].map(
      (c) => ({ I: 0.185, L: 0.65, E: 0.76, F: 0.76, M: 1.1, T: 0.83, S: 0.92 })[c] ?? 1,
    )
    const scale = (width - (word.length - 1) * space) / widths.reduce((a, b) => a + b)
    for (const [i, c] of [...word].entries()) {
      glyph(c, x, y, widths[i] * scale, h)
      x += widths[i] * scale + space
    }
  }
  if (word === 'column') {
    for (const [i, c] of [...'ILBERTMAROQUINERIE'].entries()) {
      const w = c === 'I' ? 0.021 : c === 'L' ? 0.079 : 0.123
      glyph(
        c,
        0.889 - w / 2,
        (i < 6 ? 3.136 : 1.902) - (i < 6 ? i : i - 6) * (i < 6 ? 0.167 : 0.151),
        w,
        i < 6 ? 0.151 : 0.14,
      )
    }
  } else if (word === 'avenue') {
    // Left-hand plaque measured against MAD image 4, 712 × 890.
    const x = (u: number) => ((u - 353) * 3.569) / 666
    const y = (v: number) => 0.23 + ((871 - v) * 3.31) / 649
    for (const [text, u, w, b, h] of [
      ['GILBERT', 47, 114, 612, 30],
      ['MARO', 60, 89, 650, 31],
      ['QUINERIE', 30, 149, 688, 31],
    ] as const)
      line(text, x(u), y(b), x(u + w) - x(u), y(b - h) - y(b), 0.014)
    const dx = x(46),
      dy = y(346) - 0.421

    glyph('N', dx, dy + 0.421, 0.097, 0.148)
    glyph('O', dx + 0.107, dy + 0.487, 0.054, 0.087)
    glyph('1', dx + 0.47, dy - 0.525, 0.038, 0.163)
    glyph('6', dx + 0.518, dy - 0.525, 0.112, 0.163)
  } else line(word, 0, 0, word.length * 0.111, 0.17, 0.014)
  const g = f.geometry()
  // Normals are taken from a shallow casting before scaling the depth.
  g.name = 'Simultané · ' + word
  return g
}

export const signs = Object.fromEntries(
  ['SONIA', 'DELAU', 'NAY', 'HEIM', 'FURS', 'SIMULTANE', 'GIRAU', 'column', 'avenue'].map((w) => [
    w,
    letters(w),
  ]),
)
