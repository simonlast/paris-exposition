import { stripSign, type Line, type Placed } from './stripSign.ts'
import { boardPiece, type Board } from './signShadow.ts'

// Plot 16. Every letter of the quay front is placed from the Cooper Hewitt plate,
// straightened with its fitted camera (error 0.3 pixel, about 3 mm). Metres from
// the middle of the stall and from the deck.
export const signDepth = 0.065
const cap = 0.156
const row = (foot: number, text: string, ...edges: number[]): Line => ({
  foot,
  cap,
  letters: [...text].map((c, i): Placed => [c, edges[2 * i], edges[2 * i + 1]]),
})
const stack = (x: number, first: number, pitch: number, text: string): Line[] =>
  [...text].map((c, i) => {
    const w =
      { I: 0.013, L: 0.062, E: 0.068, T: 0.098, M: 0.098, A: 0.1, O: 0.1, Q: 0.1, U: 0.1 }[c] ?? 0.084
    const left = c === 'I' ? x + 0.036 : 'LBERN'.includes(c) ? x + 0.01 : x
    return row(first - pitch * i, c, left, left + w)
  })

export const river = stripSign(
  'Simultané · river sign',
  [
    row(3.382, 'GIRAU', 0.767, 0.871, 0.905, 0.918, 0.953, 1.036, 1.054, 1.155, 1.169, 1.276),
    row(3.112, 'SONIA', 0.985, 1.065, 1.102, 1.204, 1.237, 1.325, 1.367, 1.38, 1.411, 1.51),
    row(2.91, 'DELAU', 0.952, 1.052, 1.095, 1.166, 1.212, 1.284, 1.309, 1.412, 1.437, 1.545),
    row(2.708, 'NAY', 1.065, 1.158, 1.206, 1.308, 1.345, 1.435),
    row(
      2.511,
      'SIMULTANE',
      ...[0.888, 0.971, 0.982, 0.995, 1.012, 1.118, 1.13, 1.234, 1.244, 1.3],
      ...[1.281, 1.346, 1.329, 1.431, 1.443, 1.529, 1.544, 1.6],
    ),
    row(2.253, 'HEIM', 1.01, 1.097, 1.154, 1.226, 1.288, 1.301, 1.36, 1.465),
    row(2.06, 'FURS', 1.01, 1.084, 1.112, 1.217, 1.255, 1.337, 1.385, 1.463),
    // GILBERT turns the corner after its I, which GIRAU shares.
    ...stack(0.767, 3.171, 0.177, 'LBERT'),
    ...stack(0.767, 2.12, 0.1536, 'MAROQUINERIE'),
  ],
  [
    [1.31, 1.517, 3.46],
    [0.781, 0.824, 2.362],
  ],
  signDepth,
)

// The avenue plaque, measured on image 4 of the MAD album page, 712 × 890.
// No camera is fitted, so its letters keep the plate's own scale.
export const plaque = {
  x: (u: number) => (((u - 353) * 3.569) / 666) * (5.08 / 5.75),
  y: (v: number) => 0.23 + ((871 - v) * 3.31) / 649,
}
const spread: Record<string, number> = { I: 0.16, L: 0.62, E: 0.68, F: 0.68, M: 1.12, T: 0.8, S: 0.84 }
function plate(text: string, u: number, r: number, v: number, b: number): Line {
  const [left, right, foot] = [plaque.x(u), plaque.x(r), plaque.y(b)],
    gap = text.length > 7 ? 0.009 : 0.02
  const widths = [...text].map((c) => spread[c] ?? 1)
  const scale = (right - left - gap * (text.length - 1)) / widths.reduce((a, w) => a + w)
  let x = left
  return {
    foot,
    cap: plaque.y(v) - foot,
    letters: [...text].map((c, i) => {
      const at: Placed = [c, x, x + Math.max(0.0131, widths[i] * scale)]
      x += widths[i] * scale + gap
      return at
    }),
  }
}
export const avenue = stripSign(
  'Simultané · avenue sign',
  [
    plate('HEIM', 56, 145, 224.5, 256),
    plate('FURS', 57, 146, 264, 295),
    plate('N', 46, 63, 317, 347),
    plate('O', 65.5, 75, 317.5, 332),
    plate('SONIA', 52, 155, 365.5, 397.5),
    plate('DELAUNAY', 29, 176, 404, 436),
    plate('SIMULTANE', 30.5, 177, 442.5, 474.5),
    plate('GIRAU', 52.5, 156, 547, 575),
    plate('GILBERT', 47.5, 166, 584.5, 615),
    plate('MARO', 59, 152.5, 624, 652.5),
    plate('QUINERIE', 32, 181, 661, 690),
  ],
  [],
  signDepth,
)
export const signs = { river, avenue }

export const boards: Record<'river' | 'avenue', Board> = {
  river: { left: 0.6, right: 1.62, low: 0.32, high: 3.6, letters: [river], column: 0 },
  avenue: { left: -1.6, right: -0.75, low: 0.32, high: 3.6, letters: [avenue], column: 1.08 },
}

const slab = (b: Board, x0: number, x1: number, y0: number, y1: number, tone: number) => ({
  geometry: boardPiece(b, x0, x1, y0, y1, 'Simultané · board'),
  tone,
})
const inlay = (u: number, r: number, v: number, b: number, tone: number) =>
  slab(boards.avenue, plaque.x(u), plaque.x(r), plaque.y(b), plaque.y(v), tone)
// Tones follow the two plates. Their hues are not recorded.
const pearl = 0x7d8081,
  ivory = 0xe9e0c8,
  slate = 0x37333a
export const pieces = {
  river: [
    // Clearly darker than the wall beside it in the plate.
    slab(boards.river, 0.848, 1.577, 2.05, 3.58, 0x565a5d),
    slab(boards.river, 0.719, 0.848, 0.4, 3.58, 0x4c494c),
  ],
  avenue: [
    inlay(24, 184, 222, 227, slate),
    inlay(24, 30, 227, 297, slate),
    inlay(176, 184, 227, 297, slate),
    inlay(30, 176, 227, 297, pearl),
    inlay(24, 184, 297, 366, slate),
    inlay(24, 30.5, 366, 443, slate),
    inlay(177, 184, 366, 443, slate),
    inlay(30.5, 177, 366, 443, pearl),
    inlay(24, 184, 443, 496, slate),
    inlay(24, 132, 496, 543.5, slate),
    inlay(132, 179, 496, 543.5, 0xd6cdb8),
    inlay(179, 184, 496, 543.5, slate),
    inlay(24, 33, 543.5, 690, slate),
    inlay(180, 184, 543.5, 690, slate),
    inlay(33, 180, 543.5, 690, ivory),
    inlay(24, 184, 690, 838, slate),
  ],
}
