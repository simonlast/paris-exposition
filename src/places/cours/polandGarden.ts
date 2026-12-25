import { grow, thicket } from '../../plants/bedding.ts'
import { globe, lawn } from '../../plants/gardens.ts'
import { group, groundSheet } from '../../kit/kit.ts'
import { polishWalk } from './plan.ts'
import { poland } from './poland.ts'

// Low planting round the Polish pavilion, in the pavilion's own frame.
// A45411S: geraniums in the two stone boxes and mown grass behind them.
// A45678S: loose laurels in tubs in the court. A45677: a large box ball on
// each side of the avenue front, behind the tubs of the pool garden.
export const polandBeds = {
  boxes: [-3.41, 2.89],
  bays: polishWalk.tubs,
  balls: [
    [-6.1, -0.7],
    [6.1, -0.6],
  ],
}
const reds = [0xb4442c, 0x9c2b22, 0xc4603a, 0xa83426, 0xb8705a]

export function polandGarden() {
  // Raked gravel, a hand's breadth higher than the street (A45678S).
  const { inner, gravel, across } = polishWalk
  const [near, far] = [poland.court - 0.1, across + 0.1]
  groundSheet(0, gravel, (near + far) / 2, 2 * inner + 0.1, near - far, 0xcdc8c1)
  for (const x of polandBeds.boxes) {
    const z = poland.gate - 0.95
    // Heaped along the middle and flopping over the lip.
    thicket('foliage', [x, z - 0.6], [x, z + 0.6], 9, {
      y: 0.5,
      size: 0.9,
      depth: 0.6,
      uneven: 0.2,
      shade: 0.2,
    })
    thicket('pelargonium', [x, z - 0.62], [x, z + 0.62], 17, {
      y: 0.5,
      size: 1.0,
      depth: 0.7,
      uneven: 0.24,
      colours: reds,
    })
    for (const s of [-1, 1])
      thicket('pelargonium', [x + s * 0.36, z - 0.62], [x + s * 0.36, z + 0.62], 6, {
        y: 0.53,
        size: 0.72,
        depth: 0.12,
        colours: reds,
      })
  }
  for (const [x, z] of polandBeds.bays)
    group(x, polishWalk.gravel, z, 40 * x, () => {
      // A round head on short stems, shaggy where it was last left alone.
      const n = 15
      grow(
        'privet',
        Array.from({ length: n }, (_, i) => {
          const t = (i + 0.5) / n,
            a = i * 2.39996,
            r = Math.sqrt(1 - (1 - 1.35 * t) ** 2)
          return {
            x: 0.2 * r * Math.cos(a),
            y: 0.5 + 0.36 * t,
            z: 0.2 * r * Math.sin(a),
            size: 0.36 + 0.06 * Math.sin(5 * i),
            height: 0.56 + 0.09 * Math.sin(3 * i + x),
            turn: a,
            shade: 0.45,
          }
        }),
      )
    })
  for (const [x, z] of polandBeds.balls) globe(x, z, 1.28, 1.24, 0)
  // Grass against the garden wall, on both sides of the steps.
  lawn(-4.55, poland.gate - 1.05, 1.15, 0.85, 0.03)
  lawn(4.35, poland.gate - 1.05, 1.5, 0.85, 0.03)
}
