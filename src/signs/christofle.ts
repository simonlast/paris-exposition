import { setLine } from './block.ts'
import type { Sign } from './relief.ts'

// Christofle and Baccarat, postcard NGV 80193. The two names stand high and
// narrow with a low waist over a broader line for the trade.
const names = (
  [a, b, c, d]: [number, number, number, number],
  [foot, h]: [number, number],
  [low, small]: [number, number],
  s: number,
  t: number,
) => [
  ...setLine('BACCARAT', a, b, foot, h, { s, waist: 0.34 }, 0.3),
  ...setLine('CRISTALLERIES', a, b, low, small, { s: t }, 0.3),
  ...setLine('CHRISTOFLE', c, d, foot, h, { s, waist: 0.34 }, 0.3),
  ...setLine('ORFEVRERIE', c, d, low, small, { s: t }, 0.3),
]
// Over the porch: cut into the stucco.
export const christofleFront = (): Sign => ({
  forms: names([-3.27, -1.43, 1.76, 3.63], [3.76, 0.3], [3.53, 0.115], 0.026, 0.024),
  depth: -0.03,
  paint: 0xb7a78c,
})
// On the end wall: raised, in dark bronze.
export const christofleEnd = (): Sign => ({
  forms: names([-2.48, -0.4, 0.29, 2.43], [3.79, 0.38], [3.61, 0.125], 0.046, 0.026),
  depth: 0.035,
  paint: 0x6d5a41,
})
// The two lists of craftsmen beside the porch. Only the lines that can be read
// on the postcard are given.
export const christofleCraft = (): Sign => {
  const line = (text: string, y: number, h: number, half = 0.35) =>
    setLine(text, -half, half, y, h, { s: h * 0.16 }, 0.32)
  return {
    forms: [
      ...line('GEORGES CHEVALIER', 2.64, 0.072),
      ...line('ARCHT DECORATEUR', 2.565, 0.05),
      ...line('SCULPTURES', 2.43, 0.055),
      ...line('CHASSAING', 2.355, 0.055),
      ...line('COLLABORATEURS', 2.235, 0.04, 0.29),
      ...line('VITRAUX', 1.9, 0.055),
      ...line('BARILLET', 1.825, 0.055),
      ...line('MIROITERIE', 1.725, 0.055),
      // A bush hides the end of this name.
      ...line('BAUDEMAN', 1.65, 0.055, 0.31),
      ...line('MARTIN ET', 1.455, 0.055),
      ...line('GRAVURES', 1.245, 0.055),
      ...line('MENUISERIE', 1.025, 0.055),
    ],
    depth: 0,
    paint: 0x75634a,
    cover: 1,
    fine: 700,
  }
}
