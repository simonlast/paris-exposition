import { setLine, type Cut } from './block.ts'
import { line, type Form } from './pen.ts'
import type { Sign } from './relief.ts'

// White lettering on the glass of the Taillerie de diamants, A47092S. The S
// is a long slope between two short bars. The faint upper lines give the name
// of the trade body. Letters lost in the glare there are inferred.
const S = (w: number, h: number, s: number, t: number): Form[] => [
  line(
    [
      [w, h - t / 2],
      [w * 0.62, h - t / 2],
      [w * 0.36, t / 2],
      [0, t / 2],
    ],
    (s + t) / 2,
  ),
]
const glass = (text: string, l: number, r: number, foot: number, h: number, gap = 0.22) => {
  const cut: Cut = { s: h * 0.2, t: h * 0.17, corner: h * 0.22, own: { S } }
  return setLine(text, l / 400 - 1.3, r / 400 - 1.3, 1.3 - foot / 400, h, cut, gap, { ' ': 0.45 })
}
export const diamonds = (): Sign => ({
  forms: [
    ...glass('CHAMBRE SYNDICALE', 385, 650, 80, 0.045),
    ...glass('DES NÉGOCIANTS', 400, 640, 115, 0.05),
    ...glass('EN DIAMANTS', 425, 612, 149, 0.05),
    ...glass('PERLES', 456, 582, 176, 0.05),
    ...glass('PIERRES PRÉCIEUSES', 388, 650, 212, 0.05),
    ...glass('ET DES LAPIDAIRES', 398, 646, 244, 0.062),
    ...glass('TAILLERIE DE DIAMANTS', 358, 676, 335, 0.052),
    ...glass('DIAMANTAIRES', 88, 266, 200, 0.042),
    ...glass('A.EKNAYAN', 122, 233, 236, 0.034),
    ...glass('J.HILLESUM', 122, 241, 261, 0.034),
    ...glass('P.ROUX', 122, 199, 285, 0.034),
    ...glass('SERTISSAGE', 112, 246, 511, 0.04),
    ...glass('CLIVAGE', 356, 447, 511, 0.04),
    ...glass('DÉBRUTAGE', 580, 699, 511, 0.04),
    ...glass('SCIAGE', 813, 908, 511, 0.04),
  ],
  depth: 0,
  paint: 0xf3f0e6,
  cover: 1,
  fine: 700,
})
