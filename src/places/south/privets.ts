// The privet hedges along the walk before the French gallery. A45557S, A45594S
// and A45595S show them chest high, never clipped: upright shoots stand close
// together, dark between them and a little bare at the foot, with single ones
// rising over the top.
import * as T from 'three'
import { grow } from '../../plants/bedding.ts'
import { hedge } from '../../plants/gardens.ts'
import { dice } from '../../kit/southKit.ts'

export function privets(x: number, from: number, to: number, h: number) {
  const roll = dice(Math.round(x * 31 + from * 17))
  hedge(x, (from + to) / 2, 0.42, to - from - 0.3, 0.68 * h, 0.04)
  const n = Math.max(3, Math.round((to - from) / 0.2))
  grow(
    'quickset',
    [-1, 0, 1].flatMap((side) =>
      Array.from({ length: n }, (_, i) => {
        const high = roll()
        return {
          x: x + side * 0.2 + 0.12 * (roll() - 0.5),
          y: 0.04,
          z: from + ((i + 0.5 + 0.7 * (roll() - 0.5)) / n) * (to - from),
          size: 0.95 + 0.3 * roll(),
          height: (h / 1.2) * (0.74 + 0.2 * high + 0.16 * high ** 8) * (side ? 0.94 : 1),
          turn: Math.PI / 2 + (roll() > 0.5 ? Math.PI : 0) + 0.8 * (roll() - 0.5),
          shade: 0.28,
          tilt: new T.Vector3(0.14 * side + 0.12 * (roll() - 0.5), 1, 0.14 * (roll() - 0.5)).normalize(),
        }
      }),
    ),
  )
}
