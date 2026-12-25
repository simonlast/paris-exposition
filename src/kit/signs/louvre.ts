import { block, setLine } from './block.ts'
import { arc, line, poly, rect, type Form } from './pen.ts'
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
export const louvreBanner = (): Sign => ({
  forms: [
    ...setLine('GRANDS MAGASINS', -1.43, 1.17, -0.29, 0.155, { s: 0.028, t: 0.024 }, 0.42),
    ...setLine('DU', 1.265, 1.44, -0.285, 0.075, { s: 0.018, t: 0.016 }, 0.3),
    rect(1.265, -0.175, 1.44, -0.16),
  ],
  depth: 0,
  paint: 0xc6baa0,
  cover: 1,
})
export const louvreBannerName = (): Sign => {
  const h = 0.245,
    y = -0.575
  const at: [string, number, number][] = [
    ['L', -0.64, -0.49],
    ['O', -0.46, -0.24],
    ['U', -0.19, 0.0],
    ['V', 0.03, 0.235],
    ['R', 0.275, 0.44],
    ['E', 0.49, 0.63],
  ]
  return {
    forms: at.flatMap(([c, l, r]) => block(c, l, r, y, h, { s: 0.051, t: 0.045 })),
    depth: 0,
    paint: 0xe4dcc6,
    cover: 1,
  }
}
