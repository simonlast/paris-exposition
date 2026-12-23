import { setLine, type Cut } from './block.ts'
import { line, rect, type Form } from './pen.ts'

// White paint on the workshop glass of the Diamantaires, read on the museum's 2,000 pixel copies of
// A47092S and A47093S and measured on the first, laid flat. One brush width throughout, square
// bowls, and an S that is one long slanting stroke. Inferred: the letters of SERTISSAGE behind the
// cutters, the first two of DIAMANTAIRES, which the glare hides, and the spelling WAFFELMAN. The
// line above DES NÉGOCIANTS cannot be read and is left out.
const own: Cut['own'] = {
  S: (w, h, s) => [
    line(
      [
        [-w * 0.12, s / 2],
        [w * 0.3, s / 2],
        [w * 0.74, h - s / 2],
        [w * 1.16, h - s / 2],
      ],
      s,
    ),
  ],
  C: (w, h, s) => [box(w, h, s)],
  G: (w, h, s) => [
    box(w, h, s),
    rect(w - s, 0, w, h * 0.52),
    rect(w * 0.55, h * 0.52 - s * 0.9, w, h * 0.52),
  ],
}
// Three sides of a square with its corners cut.
function box(w: number, h: number, s: number): Form {
  const e = s / 2,
    k = s * 0.8
  return line(
    [
      [w, h - e],
      [e + k, h - e],
      [e, h - e - k],
      [e, e + k],
      [e + k, e],
      [w, e],
    ],
    s,
  )
}
// Left and right edge, top and foot, brush: pixels of the flat picture, 800 to a metre.
type Row = readonly [text: string, left: number, right: number, top: number, foot: number, brush: number]
const rows: Row[] = [
  ['DES NÉGOCIANTS', 668, 1160, 192, 236, 7.6],
  ['EN DIAMANTS', 716, 1110, 256, 298, 7.6],
  ['PERLES', 776, 1040, 312, 356, 7.6],
  ['PIERRES PRÉCIEUSES', 640, 1164, 376, 420, 7.6],
  ['ET DES LAPIDAIRES', 665, 1158, 434, 486, 8.6],
  ['TAILLERIE DE DIAMANTS', 584, 1212, 631, 671, 8.6],
  ['SERTISSAGE', 92, 350, 991, 1019, 6.5],
  ['CLIVAGE', 578, 758, 990, 1020, 6.5],
  ['DÉBRUTAGE', 1027, 1264, 990, 1020, 6.5],
  ['SCIAGE', 1500, 1684, 987, 1016, 6.5],
  ['DIAMANTAIRES', 46, 396, 366, 402, 7.5],
  ['A.EKNAYAN', 112, 330, 442, 471, 6],
  ['J.HILLESUM', 108, 348, 491, 519, 6],
  ['P.ROUX', 108, 262, 539, 567, 6],
  ['LES FILS DE', 108, 224, 592, 614, 3.6],
  ['WAFFELMAN', 231, 394, 586, 614, 5],
]
export const taillerie = (): Form[] =>
  rows.flatMap(([text, left, right, top, foot, brush]) => {
    const s = brush / 800
    return setLine(
      text,
      (left - 912) / 800,
      (right - 912) / 800,
      (1400 - foot) / 800,
      (foot - top) / 800,
      { s, t: s, corner: s * 1.2, own },
      0.22,
      { S: 0.95, ' ': 0.36 },
    )
  })
