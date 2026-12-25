import { poly, rect, type Form } from './pen.ts'
import { roman } from './roman.ts'

// The two lines over the door of class 7 (A47983). One stroke of each letter is
// broad and the rest thin, and L rises above the others. Zero is the left edge
// of the opening, at its head.
type Edge = [string, number, number]
const upper: Edge[] = [
  ['C', 0.87, 1.03],
  ['L', 1.08, 1.17],
  ['A', 1.17, 1.32],
  ['S', 1.36, 1.51],
  ['S', 1.56, 1.71],
  ['E', 1.74, 1.86],
  ['7', 1.95, 2.1],
]
// ENSEMBLES can be read. Of the second word the start, L and the last letters.
const lower: Edge[] = [
  ['E', 0, 0.12],
  ['N', 0.17, 0.31],
  ['S', 0.36, 0.5],
  ['E', 0.57, 0.69],
  ['M', 0.74, 0.92],
  ['B', 0.98, 1.11],
  ['L', 1.18, 1.26],
  ['E', 1.28, 1.39],
  ['S', 1.41, 1.54],
  ['M', 1.71, 1.88],
  ['O', 1.92, 2.05],
  ['B', 2.1, 2.21],
  ['I', 2.24, 2.28],
  ['L', 2.33, 2.41],
  ['I', 2.43, 2.47],
  ['E', 2.52, 2.62],
  ['R', 2.67, 2.79],
  ['S', 2.83, 2.94],
]

function draw(c: string, l: number, r: number, y: number, h: number): Form[] {
  const b = 0.042,
    n = 0.013
  if (c === 'S') {
    const mid = y + h * 0.52
    return [
      rect(l, y + h - n, r - n, y + h),
      rect(l, mid, l + b, y + h - n),
      rect(l, mid - n, r, mid),
      rect(r - b, y + n, r, mid - n),
      rect(l, y, r, y + n),
    ]
  }
  if (c === 'C')
    return [rect(l, y, l + b, y + h), rect(l + b, y + h - n, r, y + h), rect(l + b, y, r, y + n * 1.5)]
  if (c === 'N')
    return [
      rect(l, y, l + b, y + h),
      rect(r - n, y, r, y + h),
      poly([l + b * 0.4, y + h], [l + b, y + h], [r, y], [r - n * 1.4, y]),
    ]
  if (c === '7')
    return [
      rect(l, y + h - n, r, y + h),
      poly([l + 0.01, y], [l + 0.01 + b, y], [r, y + h - n], [r - b, y + h - n]),
    ]
  return roman(c, l, r, y, y + (c === 'L' ? h * 1.4 : h), { broad: b, thin: n, left: true })
}

export const classe = (): Form[] => [
  ...upper.flatMap(([c, l, r]) => draw(c, l, r, 0.39, 0.128)),
  ...lower.flatMap(([c, l, r]) => draw(c, l, r, 0.12, 0.125)),
]
