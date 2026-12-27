import { block, setLine } from './block.ts'
import type { Form } from './pen.ts'
import { roman } from './roman.ts'

type Edge = [string, number, number]
// Over the porch of the library of Reims, every edge from A45647S.
const library: Edge[] = [
  ['B', -1.67, -1.45],
  ['I', -1.4, -1.355],
  ['B', -1.28, -1.05],
  ['L', -1.0, -0.79],
  ['I', -0.705, -0.66],
  ['O', -0.585, -0.355],
  ['T', -0.29, -0.04],
  ['H', 0.03, 0.29],
  ['E', 0.37, 0.57],
  ['Q', 0.64, 0.875],
  ['V', 0.94, 1.25],
  ['E', 1.31, 1.52],
]
export const reimsName = (): Form[] => [
  ...library.flatMap(([c, l, r]) => block(c, l, r, 6.17, 0.25, { s: 0.04, waist: 0.58 })),
  ...setLine('VILLE DE REIMS', -0.95, 0.67, 6.61, 0.1, { s: 0.013 }, 0.45),
]

// The board of the Lyon fair beside it, from A45402. Zero is its lower left
// corner. Steps hide the end of the third line; its length fits the day on which
// the fair opened. A fourth line cannot be read and is left out.
export const lyonBoard = { left: -6.32, width: 1.97, height: 1.14, foot: 0.11, z: -0.6 }
const lyon: Edge[] = [
  ['L', 0.215, 0.45],
  ['Y', 0.505, 0.81],
  ['O', 0.915, 1.29],
  ['N', 1.43, 1.755],
]
export const lyonFair = (): Form[] => [
  ...setLine('FOIRE INTERNATIONALE', 0.08, 1.89, 0.87, 0.155, { s: 0.026 }),
  ...lyon.flatMap(([c, l, r]) => roman(c, l, r, 0.48, 0.74, { broad: 0.115, thin: 0.035 })),
  ...setLine('1ER LUNDI DE MARS', 0.28, 1.69, 0.24, 0.12, { s: 0.02 }),
]
