import { spread } from './block.ts'
import { rect, type Form } from './pen.ts'
import type { Sign } from './relief.ts'
import { roman } from './roman.ts'

// SOCIÉTÉ DES ARCHITECTES DIPLÔMÉS PAR LE GOUVERNEMENT, cut in the wall over the court door.
// Edges of the tall letters are read from page 106 of cm-club, which may only be linked. The
// two small lines are barely legible there. They give the full name of the society.
const cut = { broad: 0.034, thin: 0.02, foot: 0.012 }
const tall: [string, number, number][] = [
  ['A', 475, 520],
  ['R', 528, 570],
  ['C', 585, 640],
  ['H', 655, 702],
  ['I', 714, 722],
  ['T', 735, 777],
  ['E', 826, 864],
  ['C', 880, 938],
  ['T', 946, 1000],
  ['E', 1018, 1052],
  ['S', 1075, 1120],
]
export const clubName = (): Sign => {
  const at = (u: number) => ((u - 797) * 2.65) / 645
  const [low, high] = [0.28, 0.56]
  const letters = tall.flatMap(([c, a, b]): Form[] => {
    const [l, r] = [at(a), at(b)]
    if (c !== 'H') return roman(c, l, r, low, high, cut)
    return [
      ...roman('I', l, l + cut.broad, low, high, cut),
      ...roman('I', r - cut.broad, r, low, high, cut),
      rect(l + cut.broad * 0.5, (low + high) / 2 - 0.004, r - cut.broad * 0.5, (low + high) / 2 + 0.016),
    ]
  })
  return {
    forms: [
      ...spread('SOCIETE DES', 0.12, 0.69, 1.08, 0.12, 0.016),
      ...letters,
      ...spread('DIPLOMES PAR LE GOUVERNEMENT', 0, 0.095, 2.68, 0.11, 0.015),
    ],
    depth: -0.012,
    fine: 500,
  }
}
