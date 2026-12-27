import type { Form } from '../cours/form.ts'
import { globe, ledge } from '../../plants/gardens.ts'
import { group } from '../../kit/kit.ts'
import { chair } from '../../kit/furniture/index.ts'
import {
  alongCut,
  alongStreet,
  cut,
  cutLine,
  mirrored,
  street,
  streetLine,
  riverLine,
  tooth,
  toothLines,
} from './bazarPlan.ts'

// Plants and chairs of the bazaar, where notice 00159188 has them: two bays in square tubs beside
// the door, boxes breaking over every ledge, and folding chairs by the wall. The flowers are dark
// spots on dark leaves there, which on such a plate suits red.
export const bays = [alongCut(0.26, 0.42), alongCut(cut.wide - 0.24, 0.42)] as const
const [low, high] = [1.2, 0.86]

export function bayTubs(f: Form) {
  for (const [i, [x, z]] of bays.entries())
    f.at(x, 0, z, cutLine.bearing + (i ? 4 : -3), () => {
      f.use('oak', 0x3b4038)
      for (const turn of [0, 90, 180, 270])
        f.at(0, 0, 0, turn, () => {
          f.board([1, 0, 0], () => {
            for (let k = 0; k < 3; k++) f.box(0, 0.035 + 0.097 * k, 0.166, 0.33, 0.094, 0.018, 0.003)
          })
          f.board([0, 1, 0], () => f.box(0.165, 0, 0.165, 0.045, 0.35, 0.045, 0.005))
        })
      f.use('mud', 0x3b3128)
      f.box(0, 0.05, 0, 0.32, 0.25, 0.32)
      f.use('wood', 0x5a4a3a)
      f.tube(
        [
          [0, 0.28, 0],
          [0.008, 0.6, 0.004],
          [-0.004, 0.95, 0],
          [0, low + 0.3, 0],
        ],
        (t) => 0.021 - 0.004 * t,
        9,
      )
    })
}
export function bazarGarden() {
  for (const [x, z] of bays) globe(x, z, 0.84, high, low)
  const box = { depth: 0.24, rise: 0.4, drop: 0.26, flowers: 'scarlet' as const, bloom: 0.3 }
  for (const line of [...toothLines, mirrored])
    group(line.from[0], 0, line.from[1], line.bearing, () =>
      ledge(tooth.long / 2, 4.88, 0.03, tooth.long - 0.35, box),
    )
  // Along the balcony, over the middle rail and down both sides.
  group(cutLine.from[0], 0, cutLine.from[1], cutLine.bearing, () =>
    ledge(1.23, 4.2, -0.06, 1.18, { ...box, drop: 0.32 }),
  )
  group(streetLine.from[0], 0, streetLine.from[1], street.bearing, () => {
    ledge(6.05, 4.2, -0.1, 1.05, { ...box, drop: 0.4 })
  })
  group(riverLine.from[0], 0, riverLine.from[1], riverLine.bearing, () =>
    ledge(0.64, 4.2, -0.1, 1.05, { ...box, drop: 0.45 }),
  )
  for (const [s, out, facing] of [
    [5.6, 0.5, 40],
    [6.2, 0.55, 48],
  ])
    chair('slat', ...alongStreet(s, out), facing, 0)
}
