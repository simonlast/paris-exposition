import { grow } from '../../plants/bedding.ts'
import { shorn } from '../../plants/gardens.ts'
import { chair } from '../../kit/furniture/index.ts'
import { boxes, flank, front, rise, shrubs, terrace, wall } from './ecolePlan.ts'

// Plants and chairs of the school, from A47054S and A47053S: geraniums in boxes on the parapets
// and in the niche of the west side, two loosely cut cones in pots, folding chairs along the walk.
export function ecoleGarden() {
  const top = rise + terrace.top + 0.22
  for (const [i, [x, z]] of boxes.entries()) {
    grow(
      'leggy',
      Array.from({ length: 4 }, (_, k) => {
        const a = (k * 2 * Math.PI) / 4 + i
        const size = 0.42 + 0.12 * Math.abs(Math.sin(k * 2.7 + i))
        return {
          x: x + 0.1 * Math.cos(a),
          y: top - 0.03,
          z: z + 0.1 * Math.sin(a),
          size,
          turn: a,
          colour: 0xc4553a,
        }
      }),
    )
  }
  // Bay or laurel, cut to a slim, loose cone.
  for (const [x, z] of shrubs)
    shorn(
      x,
      rise + terrace.floor + 0.25,
      z,
      [
        [0.1, 0],
        [0.21, 0.14],
        [0.225, 0.4],
        [0.14, 0.95],
        [0.045, 1.33],
        [0, 1.4],
      ],
      0.3,
      true,
    )
  const [z0, z1] = flank.niche
  // They hang well over the edge.
  grow(
    'ivyGeranium',
    Array.from({ length: 7 }, (_, k) => ({
      x: wall.west - 0.04 - 0.16 * Math.abs(Math.sin(k * 1.9)),
      y: rise + 1.44,
      z: z0 + 0.12 + ((z1 - z0 - 0.24) * k) / 6,
      size: 0.75 + 0.25 * Math.abs(Math.sin(k * 2.3)),
      turn: Math.PI + 0.9 * Math.sin(k * 2.1),
      colour: 0xb5523c,
    })),
  )
  for (const [x, z, turn] of [
    [-8.32, 25.0, 172],
    [-8.95, 24.95, 186],
    [-9.99, 24.9, 178],
  ])
    chair('slat', x, z, turn, 0)
  chair('slat', -4.95, front + 2.3, 160, rise)
}
