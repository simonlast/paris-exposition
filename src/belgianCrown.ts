import { backedPane, both, box, drum, group } from './kit.ts'

// Upper part of the Belgian hall: the frieze openings, the name panel and the
// stepped crown. Heights and widths come from plate 85 of La Construction
// moderne, 28 February 1926, a front view at about 50 pixels to the metre.
// Depths and the long sides come from the full scan of A47136S.
const face = 0xe9e0d1,
  cap = 0xf6efe0,
  bed = 0xc6b9a7,
  shade = 0x6b6257,
  ink = 0x433e38
export const upperHall = {
  half: 5.55,
  front: -1.37,
  back: -15.65,
  // Figures stand in a recess this deep.
  recess: 0.8,
  opening: { half: 3.85, sill: 11, head: 12.42 },
  // The rocks of the middle group come down to the name panel.
  notch: { left: -2.4, right: 2.4, sill: 10.75 },
  sideOpenings: [
    [-2.6, -4.3],
    [-5.3, -11.72],
    [-12.72, -14.42],
  ],
}
const { half, front, back, recess, opening, notch, sideOpenings } = upperHall
const deep = front - back,
  middle = (front + back) / 2

// Block between two corners, so that edges read directly from the plates.
function block(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: number) {
  box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, Math.abs(z0 - z1), c)
}
function dentils(
  from: number,
  to: number,
  n: number,
  w: number,
  y: number,
  h: number,
  z: number,
  d: number,
) {
  for (let i = 0; i < n; i++) box(from + ((to - from) * i) / (n - 1), y, z, w, h, d, cap)
}

// Heavy square letters, drawn as strokes on a grid of four by six units.
const letters: [string, number, [number, number, number, number][]][] = [
  [
    'B',
    4,
    [
      [0, 0, 1, 6],
      [1, 5, 2.6, 1],
      [1, 2.6, 2.7, 0.95],
      [1, 0, 2.7, 1],
      [2.9, 3.4, 0.95, 1.7],
      [3, 0.8, 1, 2],
    ],
  ],
  [
    'E',
    3.6,
    [
      [0, 0, 1, 6],
      [1.25, 5, 2.3, 1],
      [1.25, 2.6, 2, 0.95],
      [1.25, 0, 2.3, 1],
    ],
  ],
  [
    'L',
    3.4,
    [
      [0, 0, 1, 6],
      [1.25, 0, 2.1, 1],
    ],
  ],
  [
    'G',
    4,
    [
      [0, 0.4, 1, 5.2],
      [0.7, 5, 3.2, 1],
      [0.7, 0, 3.2, 1],
      [3, 0.8, 1, 1.9],
      [2.1, 2.6, 1.9, 0.9],
    ],
  ],
  [
    'i',
    1,
    [
      [0, 0, 1, 4.4],
      [0, 5, 1, 1],
    ],
  ],
  [
    'Q',
    4,
    [
      [0, 0.4, 1, 5.2],
      [0.7, 5, 2.6, 1],
      [0.7, 0, 2.6, 1],
      [3, 0.4, 1, 5.2],
      [2.2, -0.9, 0.95, 1.9],
    ],
  ],
  [
    'U',
    4,
    [
      [0, 0.4, 1, 5.6],
      [0.7, 0, 2.6, 1],
      [3, 0.4, 1, 5.6],
    ],
  ],
  [
    'E',
    3.6,
    [
      [0, 0, 1, 6],
      [1.25, 5, 2.3, 1],
      [1.25, 2.6, 2, 0.95],
      [1.25, 0, 2.3, 1],
    ],
  ],
]
function title(x: number, y: number, z: number) {
  const unit = 0.078
  for (const [, width, strokes] of letters) {
    for (const [u, v, w, h] of strokes)
      box(x + (u + w / 2) * unit, y + v * unit, z, w * unit, h * unit, 0.05, ink)
    x += (width + 1.4) * unit
  }
}

function frontWall() {
  const { half: o, sill, head } = opening
  const z = front,
    in_ = front - recess
  // Corner pilasters in two steps, then the narrow strip beside the figures.
  for (const s of both) {
    const span = (a: number, b: number, y0: number, y1: number, z0: number, c = face) =>
      block(Math.min(s * a, s * b), Math.max(s * a, s * b), y0, y1, z0, in_, c)
    span(4.4, half, 9.6, 13.2, z)
    span(4.62, 5.28, 9.6, 13.42, z + 0.09)
    span(o, 4.4, 9.6, 12.92, z - 0.05)
    // Hung block and stepped crown of the corner.
    span(4.62, 5.03, 12.52, 13.02, z + 0.27, cap)
    span(4.62, 5.03, 13.06, 13.97, z + 0.24)
    span(5.03, 5.3, 13.06, 13.76, z + 0.14)
    span(5.3, half + 0.05, 13.06, 13.62, z + 0.05)
    span(4.28, 4.62, 13.06, 13.72, z + 0.05)
    // Slit windows under the figures, half hidden by the name panel.
    block(
      Math.min(s * 2.3, s * 3.53),
      Math.max(s * 2.3, s * 3.53),
      9.72,
      10.3,
      z - 0.32,
      z - 0.42,
      shade,
    )
    backedPane(s * 2.94, 9.82, z - 0.3, 1.18, 0.38, 0.03, 0x2b2a28)
    span(2.3, o, 9.6, 9.8, z - 0.05)
    span(3.53, o, 9.8, 10.22, z - 0.05)
    span(2.3, o, 10.22, sill, z - 0.05)
    span(2.3, o, 10.34, sill, z - 0.015)
  }
  block(notch.left, notch.right, 9.6, notch.sill, z - 0.06, in_, face)
  // Name panel, its letters and the two emblems.
  block(-2.35, 2.37, 9.88, 10.75, z + 0.07, z - 0.1, cap)
  title(-1.5, 10.09, z + 0.095)
  for (const s of [-1.93, 1.96]) {
    const mark = (x: number, y: number, w: number, h: number) =>
      box(s + x, y, z + 0.085, w, h, 0.05, ink)
    mark(0, 10.32, 0.085, 0.22)
    mark(0, 10.22, 0.2, 0.06)
    for (const k of both) {
      mark(k * 0.17, 10.12, 0.085, 0.27)
      mark(k * 0.13, 10.41, 0.09, 0.025)
    }
  }
  // Dark back of the recess, the beam over it and the main cornice.
  block(-o, o, notch.sill, head + 0.4, in_ + 0.03, in_ - 0.05, shade)
  block(-4.4, 4.4, head, 12.95, z - 0.42, in_ - 0.02, bed)
  dentils(-3.7, 3.68, 11, 0.35, 12.58, 0.21, z - 0.2, 0.5)
  block(-4.4, 4.4, 12.92, 13.17, z + 0.62, in_, face)
  block(-4.46, 4.46, 13.12, 13.2, z + 0.68, z - 0.1, cap)
}

// One long side, x running from one corner to the other.
function sideWall() {
  const { sill, head } = opening
  const at = (z: number) => front - z
  let last = 0
  for (const [a, b] of [...sideOpenings, [back, back]]) {
    block(last, at(a), 9.6, 12.92, 0, -recess, face)
    if (a === back) break
    block(at(a), at(b), 10.72, sill, 0, -recess, face)
    // A lower row of small openings holds ornament that no plate shows clearly.
    block(at(a), at(b), 9.6, 9.98, 0, -recess, face)
    block(at(a), at(b), 9.98, 10.72, -0.28, -recess, bed)
    block(at(a), at(b), sill, head + 0.4, -recess + 0.03, -recess - 0.05, shade)
    block(at(a), at(b), head, 12.95, -0.42, -recess - 0.02, bed)
    const long = at(b) - at(a),
      n = Math.max(2, Math.round(long / 0.72))
    dentils(at(a) + 0.3, at(b) - 0.3, n, 0.34, 12.58, 0.21, -0.2, 0.5)
    last = at(b)
  }
  // This cornice runs on past both corners.
  block(-0.02, deep + 0.02, 12.9, 13.17, 0.62, -recess, face)
  block(-0.06, deep + 0.06, 13.12, 13.2, 0.68, -0.1, cap)
}

// Recessed upper stages, each with its own slab, and the low oval dome.
function crown() {
  const z = middle
  box(0, 13.18, z, 7.6, 0.62, 10.6, face)
  box(0, 13.8, z, 6.78, 1.17, 9.4, face)
  for (const a of [0, 180, 90, -90]) {
    const side = a % 180 !== 0
    group(0, 0, z, a, () =>
      group(0, 0, side ? 3.8 : 5.3, 0, () => {
        const w = side ? 8.4 : 5.9
        dentils(-w / 2 + 0.3, w / 2 - 0.3, side ? 14 : 10, 0.3, 13.52, 0.19, 0.12, 0.34)
        box(0, 13.74, 0.05, w, 0.16, 0.72, cap)
        const y = 14.2,
          p = side ? -0.4 : -0.6
        // Dark slots in threes under the last slab.
        for (const [x, wide] of [
          [-1.3, 0.8],
          [0, 1.04],
          [1.3, 0.8],
        ]) {
          backedPane(x, y, p + 0.02, wide, 0.27, 0.05, 0x2f2c29)
          for (const k of both)
            box(x + k * (wide / 2 + 0.045), y - 0.04, p + 0.05, 0.09, 0.35, 0.12, cap)
        }
        box(0, 14.68, p + 0.1, side ? 6.4 : 4.6, 0.3, 0.9, face)
        box(0, 14.95, p + 0.12, side ? 6.5 : 4.7, 0.08, 0.98, cap)
      }),
    )
    // Stepped blocks climb the four corners.
    group(0, 0, z, a, () => {
      const [u, v] = side ? [5.0, 3.55] : [3.55, 5.0]
      for (const [dx, dz, top, w] of [
        [0, 0, 15.1, 0.62],
        [-0.5, 0.05, 14.8, 0.42],
        [0.3, 0.22, 14.45, 0.34],
      ])
        box(-u + dx * -1, 13.18, v + dz, w, top - 13.18, 0.6, dx ? face : cap)
      box(-u, 14.55, v + 0.34, 0.5, 0.09, 0.2, bed)
    })
  }
  box(0, 14.97, z, 7.0, 0.16, 9.6, cap)
  box(0, 15.13, z, 5.6, 0.22, 7.2, face)
  drum(0, 15.35, z, 2.32, 0.18, cap, 40)
  drum(0, 15.53, z, 2.2, 0.42, 0x7d776a, 40, 0.94)
  drum(0, 15.95, z, 2.07, 0.24, 0x5c5b55, 40, 0.6)
}

export function belgianCrown() {
  // Solid hall below the openings, then a core set back behind them.
  block(-half, half, 0, 9.6, front, back, face)
  block(-half + recess, half - recess, 9.6, 13.18, front - recess, back + recess, face)
  block(-half, half, 9.6, 13.18, back + recess, back, face)
  frontWall()
  for (const s of both)
    group(s * half, 0, front, s * -90, () => {
      // The bays repeat in reverse, so the wall can start from either end.
      group(s < 0 ? -deep : 0, 0, 0, 0, sideWall)
    })
  block(-half, half, 13.12, 13.2, front - 0.1, back, cap)
  crown()
}
