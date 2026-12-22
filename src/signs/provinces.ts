import { block } from './block.ts'
import type { Form } from './pen.ts'
import { dot } from './sticks.ts'

// The names on the pavilions of Nancy and of Roubaix and Tourcoing, each letter
// between the edges read from A46213S and A46200, in metres from the middle.
type Edge = [string, number, number]
const east: Edge[] = [
  ['N', -2.74, -2.4],
  ['A', -2.34, -2.05],
  ['N', -1.97, -1.55],
  ['C', -1.39, -1.03],
  ['Y', -0.96, -0.5],
  ['E', -0.23, 0.03],
  ['T', 0.06, 0.4],
  ['L', 0.69, 1.0],
  ["'", 1.09, 1.14],
  ['E', 1.33, 1.69],
  ['S', 1.76, 2.19],
  ['T', 2.27, 2.68],
]
const north: Edge[] = [
  ['R', -1.45, -1.3],
  ['O', -1.248, -1.102],
  ['U', -1.039, -0.893],
  ['B', -0.851, -0.705],
  ['A', -0.653, -0.528],
  ['I', -0.476, -0.428],
  ['X', -0.371, -0.252],
  ['-', -0.194, -0.115],
  ['T', -0.027, 0.098],
  ['O', 0.15, 0.296],
  ['U', 0.344, 0.474],
  ['R', 0.519, 0.641],
  ['C', 0.693, 0.818],
  ['O', 0.88, 1.016],
  ['I', 1.056, 1.104],
  ['N', 1.152, 1.266],
  ['G', 1.329, 1.45],
]

// Thin wide letters, cut in the plaster. ET is smaller and stands on the same line.
export const nancyName = (y: number): Form[] =>
  east.flatMap(([c, l, r], i) => {
    const small = i === 5 || i === 6
    return block(c, l, r, y, small ? 0.28 : 0.4, { s: small ? 0.034 : 0.04 })
  })

// Narrow painted capitals. Both gables show a dot over each I.
export const roubaixName = (y: number, h: number): Form[] =>
  north.flatMap(([c, l, r]) => [
    ...block(c, l, r, y, h, { s: 'ANX'.includes(c) ? 0.034 : 0.046 }),
    ...(c === 'I' ? [dot([(l + r) / 2, y + h + 0.05], 0.023)] : []),
  ])
