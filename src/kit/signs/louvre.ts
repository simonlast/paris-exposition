import { block } from './block.ts'
import { arc, line, poly, rect, type Form, type Pt } from './pen.ts'
import type { Sign } from './relief.ts'

// STUDIUM-LOUVRE over the door. Tall narrow letters with one broad and one thin
// stroke stand on a rail. Edges are read in metres on A45551 and
// checked on A45506, which straighten to the same drawing.
const low = 0.23,
  high = 1.04,
  tall = high - low
export function louvreName(): Sign {
  const broad = 0.084,
    thin = 0.05
  const stem = (x: number, w = broad) => rect(x, low, x + w, high)
  const u = (x: number, r: number): Form => {
    const k = r - x
    return poly(
      [x, high],
      ...arc(x + k / 2, low + 0.17, k / 2, 0.17, 180, 360, 16),
      [r, high],
      [r - thin, high],
      ...arc((x + broad + r - thin) / 2, low + 0.18, (k - broad - thin) / 2, 0.14, 360, 180, 16),
      [x + broad, high],
    )
  }
  const forms: Form[] = [
    // S leans on one long broad spine and ends in thin hooks.
    poly(
      ...arc(-2.5, 0.9, 0.125, 0.14, 40, 200, 14),
      [-2.6, 0.74],
      [-2.44, 0.6],
      ...arc(-2.5, 0.46, 0.1, 0.195, 40, -140, 14),
      [-2.625, 0.3],
      ...arc(-2.49, 0.45, 0.165, 0.22, -140, 35, 16),
      [-2.38, 0.69],
      [-2.54, 0.8],
      ...arc(-2.5, 0.9, 0.085, 0.1, 200, 40, 14),
    ),
    // The arms of the T droop from the stem.
    stem(-2.27),
    line(
      [
        [-2.4, 0.9],
        [-2.375, 0.97],
        [-2.31, 1.015],
        [-2.14, 1.015],
        [-2.085, 0.97],
        [-2.06, 0.9],
      ],
      0.045,
    ),
    u(-2.03, -1.72),
    stem(-1.7),
    [
      [[-1.7, high], ...arc(-1.6, low + tall / 2, 0.2, tall / 2, 90, -90, 24), [-1.7, low]],
      [
        [-1.63, low + 0.045],
        ...arc(-1.6, low + tall / 2, 0.117, tall / 2 - 0.045, -90, 90, 24),
        [-1.63, high - 0.045],
      ],
    ],
    stem(-1.365),
    u(-1.22, -0.91),
    stem(-0.89, thin),
    stem(-0.69),
    poly([-0.89, high], [-0.8, high], [-0.755, 0.8], [-0.68, high], [-0.63, high], [-0.77, 0.63]),
    rect(-0.607, 0.605, -0.505, 0.68),
    stem(-0.49),
    // The foot of the L turns up against the O.
    poly([-0.49, low], [-0.25, low], [-0.235, 0.37], [-0.265, 0.37], [-0.3, 0.285], [-0.49, 0.275]),
    [
      arc(-0.095, low + tall / 2, 0.187, tall / 2, 0, 360, 40).slice(1),
      arc(-0.1, low + tall / 2, 0.115, tall / 2 - 0.04, 360, 0, 40).slice(1),
    ],
    u(0.1, 0.41),
    poly(
      [0.435, high],
      [0.525, high],
      [0.632, 0.52],
      [0.735, high],
      [0.785, high],
      [0.645, low],
      [0.595, low],
    ),
    stem(0.82),
    [
      [[0.82, high], ...arc(0.95, 0.845, 0.155, 0.195, 90, -90, 18), [0.88, 0.65]],
      [[0.9, 0.69], ...arc(0.94, 0.845, 0.09, 0.155, -90, 90, 18), [0.9, high - 0.04]],
    ],
    poly([0.93, 0.66], [1.0, 0.66], [1.115, low], [1.03, low]),
    stem(1.14),
    rect(1.2, low, 1.39, low + 0.05),
    rect(1.2, high - 0.05, 1.38, high),
    rect(1.2, 0.62, 1.34, 0.67),
    // The rail that carries them.
    rect(-2.64, low - 0.03, 1.42, low + 0.012),
  ]
  // Both photo cameras put the door 0.6 m to the left of the fitted one.
  return {
    forms: forms.map((f) => f.map((c) => c.map(([x, y]) => [x + 0.61, y]))),
    depth: 0.04,
    gap: 0.01,
  }
}

// The curved boards under the eave, from A46181X. Pale sign-writer's capitals.
// Left and right edge of each letter from A45551 laid flat on the board.
const banner: [string, number, number][] = [
  ['G', -1.567, -1.422],
  ['R', -1.384, -1.248],
  ['A', -1.188, -1.023],
  ['N', -0.968, -0.806],
  ['D', -0.759, -0.615],
  ['S', -0.572, -0.436],
  ['M', -0.292, -0.105],
  ['A', -0.058, 0.101],
  ['G', 0.152, 0.309],
  ['A', 0.36, 0.53],
  ['S', 0.585, 0.717],
  ['I', 0.772, 0.819],
  ['N', 0.862, 1.027],
  ['S', 1.074, 1.206],
]
export const louvreBanner = (): Sign => ({
  forms: [
    ...banner.flatMap(([c, l, r]) => block(c, l, r, -0.226, 0.178, { s: 0.038, t: 0.032 })),
    ...block('D', 1.32, 1.427, -0.233, 0.11, { s: 0.028, t: 0.024 }),
    ...block('U', 1.448, 1.55, -0.233, 0.11, { s: 0.028, t: 0.024 }),
    rect(1.32, -0.089, 1.554, -0.06),
  ],
  depth: 0,
  paint: 0xc6baa0,
  cover: 1,
})
// The feet of LOUVRE follow the curved edge of the board, 3 cm above it, so L and E are shorter
// than U and V and their feet slant. Edges from A45551 laid flat, checked on A46181X.
export const louvreBannerName = (edge: (x: number) => number): Sign => {
  const head = -0.283,
    clear = 0.033
  const at: [string, number, number][] = [
    ['L', -0.694, -0.54],
    ['O', -0.514, -0.273],
    ['U', -0.252, -0.027],
    ['V', 0.002, 0.236],
    ['R', 0.265, 0.465],
    ['E', 0.49, 0.648],
  ]
  const h = 0.29
  const hung = ([x, y]: Pt): Pt => {
    const foot = edge(x) + clear
    return [x, foot + (y / h) * (head - foot)]
  }
  return {
    forms: at.flatMap(([c, l, r]) =>
      block(c, l, r, 0, h, { s: 0.051, t: 0.045 }).map((f) => f.map((k) => k.map(hung))),
    ),
    depth: 0,
    paint: 0xe4dcc6,
    cover: 1,
  }
}
