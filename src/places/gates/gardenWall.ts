import { Form } from '../cours/form.ts'
import { gardenWall } from './fencePlan.ts'

// The pale wall between the last gateway of the Porte d'Honneur and the Petit Palais. Its
// line is on plan VII, and CNAM-III-5 shows 5 m of it behind the lamp: a stepped coping
// over a deep shadow, a row of narrow slots in groups, and plain panels below. Heights are
// measured there with the solved camera. The rest repeats those 5 m. Two bills that hang on
// it are left out, as they cannot be read.
const pale = 0xe6decd
const wall = { top: 2.06, thick: 0.18 }
// Foot, head and how far each step of the coping stands out.
const coping = [
  [2.06, 2.14, 0.07],
  [2.14, 2.225, 0.11],
  [2.225, 2.31, 0.15],
]
const slot = { foot: 1.655, head: 1.89, wide: 0.055, apart: 0.192, group: 10 }
const group = 2.18
const lap = 0.02
const box = (x0: number, y0: number, x1: number, y1: number) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
]

export function palaceWall() {
  const f = new Form(361)
  for (let i = 1; i < gardenWall.length; i++) {
    const [x, z] = gardenWall[i - 1],
      [X, Z] = gardenWall[i]
    const long = Math.hypot(X - x, Z - z)
    f.at(x, 0, z, (Math.atan2(Z - z, X - x) * 180) / Math.PI, () => {
      // Whole groups of slots, set in the middle of each straight length. Short lengths round
      // the bend have fewer slots, at the same distance.
      const groups = Math.max(1, Math.round(long / group))
      const wide = long / groups
      const count = Math.min(slot.group, Math.floor((wide - 0.3) / slot.apart) + 1)
      const holes = Array.from({ length: groups * count }, (_, i) => {
        const at = (Math.floor(i / count) + 0.5) * wide + ((i % count) - (count - 1) / 2) * slot.apart
        return box(at - slot.wide / 2, slot.foot, at + slot.wide / 2, slot.head)
      })
      f.use('plaster', pale)
      // A little longer than its length, so that no crack opens at a bend.
      f.slab(box(-lap, -0.2, long + lap, wall.top), -wall.thick / 2, wall.thick, holes, true)
      // The slots are shut behind.
      f.use('plaster', pale, 0.9)
      f.box(
        long / 2,
        slot.foot - 0.03,
        -wall.thick / 2 - 0.012,
        long,
        slot.head - slot.foot + 0.06,
        0.024,
      )
      f.use('plaster', pale)
      for (const [y0, y1, out] of coping)
        f.box(long / 2, y0, 0, long + 2 * lap, y1 - y0, wall.thick + 2 * out, 0.008)
    })
  }
  return f
}
