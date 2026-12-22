// The loose privet hedges along the walk before the French gallery. A45557S,
// A45594S and A45595S show them head high to a child, unclipped, thick to the
// ground, with single shoots standing over the top.
import { grow } from '../bedding.ts'
import { dice } from '../southKit.ts'

export function privets(x: number, from: number, to: number, h: number) {
  const roll = dice(Math.round(x * 31 + from * 17))
  const n = Math.max(3, Math.round((to - from) / 0.27))
  grow(
    'privet',
    Array.from({ length: n }, (_, i) => {
      const side = (i % 3) - 1
      const height = (h / 0.98) * (0.8 + 0.28 * roll())
      return {
        x: x + side * 0.17 + 0.12 * (roll() - 0.5),
        y: 0.04,
        z: from + ((i + 0.5 + 0.7 * (roll() - 0.5)) / n) * (to - from),
        size: 0.62 + 0.3 * roll(),
        height,
        turn: 6.28 * roll(),
        colour: [0x969d7c, 0x8b9676, 0xa0a582][Math.floor(3 * roll())],
      }
    }),
  )
}
