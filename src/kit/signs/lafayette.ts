import { arc, line, poly, rect, shift, type Form, type Pt } from './pen.ts'
import type { Sign } from './relief.ts'

// La Maîtrise, Galeries Lafayette. The letters were cut into the marble of the
// porches and the stucco of the end walls. A45532S shows the light on the floor
// of the cuts. One heavy stroke in each letter, everything else a hairline.
// Left edges are read from A47095, straightened on the wall, with A47206S and
// A47094X to confirm. The S leans like an integral sign.
const cap = 0.19,
  stem = 0.083,
  hair = 0.017
const leaning = (x: number, foot: number, top: number, low = 0, high = cap): Form =>
  poly([foot, low], [foot + stem * 1.05, low], [top + stem * 1.05, high], [top, high]).map((c) =>
    c.map(([u, v]): Pt => [u + x, v]),
  )
const thin = (...p: Pt[]) => line(p, hair)
const across = (x0: number, x1: number, y: number) => rect(x0, y, x1, y + hair)
const upright = (x: number) => rect(x, 0, x + stem, cap)
const top = cap - hair
const glyphs: Record<string, (x: number, r: number) => Form[]> = {
  // x is the left edge, r the right edge.
  A: (x, r) => [
    leaning(x, 0, 0.142),
    thin([x + 0.21, cap], [r - hair / 2, 0]),
    across(x + 0.09, r - 0.012, 0.044),
  ],
  U: (x, r) => [upright(x), across(x, r, 0), rect(r - hair, 0, r, cap)],
  X: (x, r) => [leaning(x, 0, 0.168), thin([x + 0.012, cap], [r - 0.012, 0])],
  G: (x, r) => {
    const w = (r - x) / 2,
      y = cap / 2
    // The counter is narrower and stands to the right, so the left side swells.
    const outer = arc(x + w, y, w, y, 42, 330),
      inner = arc(x + w + 0.028, y, w - 0.045, y - hair, 330, 42)
    return [poly(...outer, ...inner), across(x + w + 0.02, r, 0.082), rect(r - hair, 0.03, r, 0.099)]
  },
  L: (x, r) => [upright(x), across(x, r, 0)],
  E: (x, r) => [upright(x), across(x, r, 0), across(x, r - 0.05, 0.088), across(x, r, top)],
  F: (x, r) => [upright(x), across(x, r - 0.05, 0.088), across(x, r, top)],
  R: (x, r) => [
    upright(x),
    poly(
      [x, cap],
      ...arc(r - 0.055, cap - 0.052, 0.05, 0.052, 90, -90),
      [x, cap - 0.104],
      [x, cap - 0.104 + hair],
      ...arc(r - 0.055, cap - 0.052, 0.05 - hair, 0.052 - hair, -90, 90),
      [x, cap - hair],
    ),
    thin([r - 0.1, cap - 0.1], [r - 0.008, 0]),
  ],
  I: (x) => [upright(x)],
  S: (x, r) => [leaning(x + 0.012, 0, 0.128), across(x - 0.012, x + 0.06, 0), across(x + 0.18, r, top)],
  Y: (x, r) => [
    poly([x, cap], [x + stem * 1.05, cap], [x + stem * 1.05 + 0.132, 0], [x + 0.132, 0]),
    thin([r - 0.008, cap], [x + 0.168, 0.07]),
  ],
  // The arm starts left of the stem.
  T: (x, r) => [rect(x + 0.08, 0, x + 0.08 + stem, cap), across(x, r, top)],
}
const row: [string, number, number][] = [
  ['A', -3.23, -2.965],
  ['U', -2.9, -2.67],
  ['X', -2.6, -2.33],
  ['G', -1.8, -1.52],
  ['A', -1.42, -1.155],
  ['L', -1.1, -0.9],
  ['E', -0.81, -0.57],
  ['R', -0.5, -0.24],
  ['I', -0.17, -0.09],
  ['E', -0.04, 0.2],
  ['S', 0.3, 0.55],
  ['L', 0.99, 1.2],
  ['A', 1.27, 1.535],
  ['F', 1.59, 1.79],
  ['A', 1.81, 2.03],
  ['Y', 2.06, 2.31],
  ['E', 2.37, 2.61],
  ['T', 2.68, 2.93],
  ['T', 2.96, 3.21],
  ['E', 3.24, 3.48],
]
const spelled = () => row.flatMap(([c, x, r]) => glyphs[c](x - 0.12, r - 0.12))

// Second line of the end walls, squarer and lighter. “LA MAITRISE” in quotes.
// ITRISE is read from A45532S. LA MA is inferred from A45572S and A45573S.
function house(): Form[] {
  const h = 0.16,
    s = 0.052,
    t = 0.015
  const up = (x: number) => rect(x, 0, x + s, h),
    bar = (x: number, r: number, y: number) => rect(x, y, r, y + t)
  const a = (x: number): Form[] => [
    poly([x, 0], [x + s, 0], [x + 0.135, h], [x + 0.083, h]),
    line(
      [
        [x + 0.127, h],
        [x + 0.185, 0],
      ],
      t,
    ),
    bar(x + 0.05, x + 0.17, 0.036),
  ]
  const quote = (x: number) => [bar(x, x + 0.026, h - 0.022), bar(x + 0.04, x + 0.066, h - 0.022)]
  return [
    ...quote(-1.13),
    up(-1.03),
    bar(-1.03, -0.88, 0),
    ...a(-0.85),
    // M: both legs heavy, a shallow hairline V between.
    up(-0.53),
    up(-0.36),
    line(
      [
        [-0.5, h],
        [-0.419, 0.05],
        [-0.34, h],
      ],
      t,
    ),
    ...a(-0.28),
    rect(-0.05, 0, 0.002, h + 0.016),
    bar(0.04, 0.24, h - t),
    poly([0.09, h], [0.18, h], [0.165, 0], [0.12, 0]),
    up(0.29),
    poly(
      [0.29, h],
      ...arc(0.44, h - 0.045, 0.045, 0.045, 90, -90),
      [0.29, h - 0.09],
      [0.29, h - 0.09 + t],
      ...arc(0.44, h - 0.045, 0.045 - t, 0.045 - t, -90, 90),
      [0.29, h - t],
    ),
    line(
      [
        [0.4, h - 0.085],
        [0.485, 0.006],
      ],
      t * 1.5,
    ),
    rect(0.54, 0, 0.592, h + 0.016),
    // The square S.
    bar(0.65, 0.86, h - t),
    rect(0.65, h - 0.07, 0.665, h),
    bar(0.65, 0.86, h - 0.075),
    rect(0.828, 0, 0.86, h - 0.062),
    bar(0.63, 0.86, 0),
    up(0.92),
    bar(0.92, 1.13, 0),
    bar(0.92, 1.05, 0.077),
    bar(0.92, 1.13, h - t),
    ...quote(1.16),
  ]
}
export const porchTitle = (): Sign => ({ forms: spelled(), depth: -0.03 })
// Both end walls start from the corner by the porch: the north one reads up to it
// (A45532S, A45572S), the south one away from it (A47095).
export const endTitle = (north: boolean): Sign => ({
  forms: north
    ? [...shift(spelled(), 0.75, 0.022, 0.966, 1.16), ...shift(house(), 2.74, -0.258, 0.85, 0.95)]
    : [...shift(spelled(), -0.205, 0.022, 1.073, 1.2), ...shift(house(), -2.62, -0.258, 0.93, 0.95)],
  depth: -0.03,
})
// The same letters, small, over the showcases by the main flight. Inferred.
export const caseTitle = (): Form[] => shift(house(), -0.03, 0, 0.6)
