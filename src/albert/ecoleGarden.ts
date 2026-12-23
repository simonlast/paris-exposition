import { grow } from '../bedding.ts'
import { conifer, sow } from '../gardens.ts'
import { chair } from '../life/index.ts'
import { boxes, flank, front, rise, shrubs, terrace, wall } from './ecolePlan.ts'

// Plants and chairs of the school, from A47054S and A47053S: geraniums in boxes on the parapets
// and in the niche of the west side, two clipped cones in pots, folding chairs along the walk.
export function ecoleGarden() {
  const top = rise + terrace.top + 0.22
  for (const [i, [x, z]] of boxes.entries()) {
    grow(
      'leggy',
      Array.from({ length: 5 }, (_, k) => {
        const a = (k * 2 * Math.PI) / 5 + i
        const size = 0.3 + 0.09 * Math.abs(Math.sin(k * 2.7 + i))
        return {
          x: x + 0.1 * Math.cos(a),
          y: top - 0.03,
          z: z + 0.1 * Math.sin(a),
          w: size,
          h: size,
          turn: a,
        }
      }),
    )
    sow('geranium', [
      [x - 0.12, top - 0.04, z - 0.09, 0.24, 0xb4452e],
      [x + 0.1, top - 0.04, z - 0.12, 0.2, 0xb4452e],
    ])
  }
  for (const [x, z] of shrubs) conifer(x, z, 0.35, 1.46, rise + terrace.floor + 0.27)
  const [z0, z1] = flank.niche
  sow(
    'geranium',
    Array.from({ length: 9 }, (_, k): [number, number, number, number, number] => [
      wall.west - 0.02 - 0.14 * Math.abs(Math.sin(k * 1.9)),
      rise + 1.46,
      z0 + 0.14 + ((z1 - z0 - 0.28) * k) / 8,
      0.32 + 0.12 * Math.abs(Math.sin(k * 2.3)),
      0xa94a38,
    ]),
  )
  for (const [x, z, turn] of [
    [-8.32, 25.0, 172],
    [-8.95, 24.95, 186],
    [-9.99, 24.9, 178],
  ])
    chair('slat', x, z, turn, 0)
  chair('slat', -4.95, front + 2.3, 160, rise)
}
