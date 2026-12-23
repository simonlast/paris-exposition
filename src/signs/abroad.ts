import { block, setLine } from './block.ts'
import { arc, poly, rect, type Form } from './pen.ts'
import type { Sign } from './relief.ts'
import { roman, type Stress } from './roman.ts'

type Edge = [letter: string, left: number, right: number]
const row = (edges: Edge[], low: number, high: number, s: Stress): Form[] =>
  edges.flatMap(([c, l, r]) => roman(c, l, r, low, high, s))

// REPVBLIQVE POLONAISE. Each letter keeps the place it has on the plate.
// Over the front the inscription is dark, A45677.
export const polandFront = (): Sign => {
  const s = { broad: 0.05, thin: 0.021, foot: 0.014 }
  return {
    forms: [
      ...row(
        [
          ['R', -2.66, -2.4],
          ['E', -2.09, -1.87],
          ['P', -1.56, -1.34],
          ['V', -1.04, -0.75],
          ['B', -0.42, -0.22],
          ['L', 0.16, 0.38],
          ['I', 0.735, 0.81],
          ['Q', 1.16, 1.44],
          ['V', 1.79, 2.08],
          ['E', 2.4, 2.62],
        ],
        0.012,
        0.253,
        s,
      ),
      ...row(
        [
          ['P', -2.66, -2.44],
          ['O', -2.08, -1.81],
          ['L', -1.39, -1.18],
          ['O', -0.8, -0.53],
          ['N', -0.12, 0.16],
          ['A', 0.56, 0.85],
          ['I', 1.3, 1.375],
          ['S', 1.84, 1.99],
          ['E', 2.4, 2.63],
        ],
        -0.365,
        -0.12,
        s,
      ),
    ],
    depth: -0.012,
    paint: 0x3f382e,
    cover: 0.9,
    fine: 380,
  }
}
// Over the court gate it is cut and gilded, A45411S.
export const polandGate = (): Sign => {
  const s = { broad: 0.038, thin: 0.017, foot: 0.014 }
  return {
    forms: [
      ...row(
        [
          ['R', -1.72, -1.49],
          ['E', -1.35, -1.135],
          ['P', -0.99, -0.8],
          ['V', -0.685, -0.425],
          ['B', -0.24, -0.025],
          ['L', 0.175, 0.385],
          ['I', 0.505, 0.565],
          ['Q', 0.71, 1.0],
          ['V', 1.16, 1.425],
          ['E', 1.53, 1.74],
        ],
        0.01,
        0.3,
        s,
      ),
      ...row(
        [
          ['P', -1.72, -1.53],
          ['O', -1.375, -1.09],
          ['L', -0.925, -0.715],
          ['O', -0.6, -0.31],
          ['N', -0.13, 0.16],
          ['A', 0.31, 0.64],
          ['I', 0.835, 0.895],
          ['S', 1.14, 1.29],
          ['E', 1.535, 1.74],
        ],
        -0.385,
        -0.125,
        s,
      ),
    ],
    depth: -0.016,
    paint: 0xa98444,
    cover: 0.75,
  }
}

// Czechoslovakia, A45401S. Square pale letters stand off the cement beams and
// catch the sun on their upper edges.
export const czechName = (): Sign => ({
  forms: setLine(
    'REPUBLIQUE TCHECOSLOVAQUE',
    -1.67,
    1.67,
    -0.06,
    0.205,
    { s: 0.04, t: 0.036, corner: 0.05 },
    0.2,
    {
      ' ': 0.7,
    },
  ),
  depth: 0.035,
})

// The kiosk beside it, A46201. Small dark capitals painted along the canopy.
// The mast hides the U, and the last two letters are only just visible.
export const czechKiosk = (): Sign => ({
  forms: setLine('TCHECOSLOVAQUIE', -1.13, 1.37, -0.075, 0.15, { s: 0.022, t: 0.02 }, 0.45),
  depth: 0,
  paint: 0x4d443e,
})

// Goldscheider, A47970. White letters down three faces of a black box. Broad
// uprights and hairline arms.
const down = (edges: [string, number, number, number?][]): Sign => ({
  forms: edges.flatMap(([c, high, low, half = 0.079]) =>
    c === '·'
      ? [[arc(0, (high + low) / 2, 0.036, 0.036, 0, 360, 20).slice(1)]]
      : roman(c, -half, half, low, high, { broad: 0.044, thin: 0.018 }),
  ),
  depth: 0,
  paint: 0xc9c9c6,
  cover: 0.92,
  fine: 600,
})
export const evolution = () =>
  down([
    ['E', 1.52, 1.39, 0.06],
    ['V', 1.36, 1.225],
    ['O', 1.2, 1.045],
    ['L', 1.01, 0.885, 0.065],
    ['U', 0.858, 0.735],
    ['T', 0.715, 0.595],
    ['I', 0.557, 0.405],
    ['O', 0.37, 0.19],
    ['N', 0.165, 0.014],
  ])
export const laStele = () =>
  down([
    ['L', 1.5, 1.35],
    ['A', 1.305, 1.17],
    ['·', 1.08, 1.0],
    ['S', 0.905, 0.73, 0.068],
    ['T', 0.7, 0.54],
    ['E', 0.51, 0.36],
    ['L', 0.335, 0.18],
    ['E', 0.157, 0.005],
  ])

// A diagonal thin enough to leave the N open.
const narrowN = (w: number, h: number, s: number) => [
  rect(0, 0, s, h),
  rect(w - s, 0, w, h),
  poly([s * 0.3, h], [s, h], [w - s * 0.3, 0], [w - s, 0]),
]
// The board on the dark hut beside Italy. A47918S shows all but the O, which a tree hides. Blue
// black painter's capitals. Pixels of an enlarged crop, from the middle of the board.
export const souvenirs = (): Sign => {
  const edges: [string, number, number][] = [
    ['S', 255, 365],
    ['O', 395, 505],
    ['U', 540, 652],
    ['V', 672, 792],
    ['E', 806, 890],
    ['N', 926, 1032],
    ['I', 1066, 1109],
    ['R', 1144, 1236],
    ['S', 1275, 1388],
  ]
  const at = (x: number) => (x - 822) * 0.00162
  return {
    forms: edges.flatMap(([c, l, r]) =>
      block(c, at(l), at(r), -0.148, 0.324, { s: 0.053, t: 0.045, own: { N: narrowN } }),
    ),
    depth: 0,
    paint: 0x2c3140,
    cover: 0.95,
  }
}
