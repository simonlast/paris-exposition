import { block } from './block.ts'
import { arc, line, poly, rect, type Form, type Pt } from './pen.ts'

// The Halte-relais. A45626S shows every letter at full size, and Cnum plate
// II-51 the word CAFE, which hides behind the canopy there.

// One letter to a tile, from its centre in metres: one broad stroke, and the rest
// of the letter as thin as a cord. S is a single broad slash with thin ends.
const thin = 0.017
const [foot, head] = [-0.123, 0.1]
const stem = (x0: number, x1: number) => rect(x0, foot, x1, head)
const level = (x0: number, x1: number, y: number) => rect(x0, y - thin / 2, x1, y + thin / 2)
const low = foot + thin / 2,
  high = head - thin / 2
// Round off the turns of a drawn edge, but keep its ends.
const soft = (...points: Pt[]): Pt[] => {
  for (let k = 0; k < 2; k++)
    points = points.flatMap(([x, y], i): Pt[] => {
      if (!i) return [[x, y]]
      const [a, b] = points[i - 1]
      const cut = [0.25, 0.75].map((t): Pt => [a + (x - a) * t, b + (y - b) * t])
      return i === points.length - 1 ? [...cut, [x, y]] : cut
    })
  return points
}
const letter: Record<string, () => Form[]> = {
  R: () => [
    stem(-0.183, -0.038),
    line(
      [[-0.045, high], ...arc(0.09, 0.042, 0.062, high - 0.042, 90, -90, 14), [-0.045, 0.084 - high]],
      thin,
    ),
    line(
      [
        [0.07, 0.084 - high],
        [0.118, -0.03],
        [0.146, -0.062],
        [0.152, foot],
      ],
      thin,
    ),
  ],
  E: () => [stem(-0.173, -0.03), ...[low, -0.008, high].map((y) => level(-0.035, 0.143, y))],
  F: () => [stem(-0.173, -0.03), ...[-0.008, high].map((y) => level(-0.035, 0.143, y))],
  C: () => [
    stem(-0.14, 0),
    line([[-0.005, high], [0.07, high], ...arc(0.07, 0.045, 0.065, high - 0.045, 80, 25, 6)], thin),
    line([[-0.005, low], [0.07, low], ...arc(0.07, -0.068, 0.065, -0.068 - low, -80, -30, 6)], thin),
  ],
  S: () => [
    poly(
      ...soft(
        [-0.152, foot + 0.012],
        [-0.1, foot + 0.02],
        [-0.065, -0.085],
        [-0.025, -0.01],
        [0.02, 0.055],
        [0.07, 0.09],
        [0.155, head],
      ),
      ...soft(
        [0.155, head - 0.014],
        [0.115, head - 0.022],
        [0.085, 0.045],
        [0.045, -0.025],
        [0, -0.085],
        [-0.05, -0.115],
        [-0.152, foot],
      ),
    ),
  ],
  T: () => [stem(-0.058, 0.06), level(-0.183, 0.155, high)],
  A: () => [
    poly([-0.056, head], [0.058, head], [0.165, foot], [0.03, foot]),
    line(
      [
        [-0.172, foot],
        [-0.035, head - 0.006],
      ],
      thin,
    ),
    level(-0.125, 0.02, -0.046),
  ],
  U: () => [
    poly([0.038, head], [0.165, head], ...arc(0.105, foot + 0.06, 0.06, 0.06, 0, -90, 8), [0.038, foot]),
    line([[-0.16, head], ...arc(-0.085, -0.04, 0.075, -0.04 - low, 180, 270, 9), [0.045, low]], thin),
  ],
  N: () => [
    poly([-0.165, head], [-0.062, head], [0.148, foot], [0.05, foot]),
    line(
      [
        [-0.157, foot + 0.004],
        [-0.157, head - 0.01],
      ],
      thin,
    ),
    line(
      [
        [0.14, foot + 0.01],
        [0.14, head],
      ],
      thin,
    ),
  ],
}
export const onTile = (c: string) => letter[c]()

// The tower. Edges of each letter in metres from the middle of the long board,
// heights from its foot.
type Edges = [c: string, x0: number, x1: number][]
const row = (edges: Edges, y: number, h: number, s: number, t: number) =>
  edges.flatMap(([c, x0, x1]) => block(c, x0, x1, y, h, { s, t }))
export const towerBoard = (): Form[] => [
  ...row(
    [
      ['R', -1.24, -0.835],
      ['E', -0.79, -0.37],
      ['L', -0.335, 0.095],
      ['A', 0.105, 0.585],
      ['I', 0.615, 0.785],
      ['S', 0.8, 1.215],
    ],
    0.585,
    0.62,
    0.15,
    0.132,
  ),
  ...row(
    [
      ['E', -0.73, -0.565],
      ['S', -0.55, -0.365],
      ['S', -0.355, -0.185],
      ['E', -0.165, 0.025],
      ['N', 0.045, 0.24],
      ['C', 0.265, 0.45],
      ['E', 0.475, 0.665],
    ],
    0.305,
    0.222,
    0.064,
    0.048,
  ),
  ...row(
    [
      ['H', -1.235, -1.065],
      ['U', -1.05, -0.87],
      ['I', -0.85, -0.78],
      ['L', -0.76, -0.59],
      ['E', -0.57, -0.375],
      ['P', 0.175, 0.35],
      ['N', 0.375, 0.57],
      ['E', 0.595, 0.76],
      ['U', 0.78, 0.99],
      ['S', 1.005, 1.2],
    ],
    0.045,
    0.205,
    0.064,
    0.046,
  ),
]

// The price board, from its middle. Three lines of thick, uneven capitals.
export const prices = (): Form[] => [
  ...row(
    [
      ['T', -0.37, -0.265],
      ['H', -0.25, -0.14],
      ['E', -0.125, -0.03],
      ['I', 0.055, 0.085],
      ['O', 0.11, 0.215],
      ['O', 0.23, 0.335],
    ],
    0.075,
    0.095,
    0.03,
    0.024,
  ),
  ...row(
    [
      ['G', -0.36, -0.265],
      ['A', -0.255, -0.15],
      ['T', -0.145, -0.05],
      ['E', -0.035, 0.05],
      ['A', 0.06, 0.165],
      ['U', 0.175, 0.265],
      ['X', 0.27, 0.365],
    ],
    -0.05,
    0.095,
    0.03,
    0.024,
  ),
  ...row(
    [
      ['I', -0.09, -0.06],
      ['S', -0.035, 0.055],
      ['O', 0.075, 0.185],
    ],
    -0.175,
    0.095,
    0.03,
    0.024,
  ),
]
