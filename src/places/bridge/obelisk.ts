import * as T from 'three'
import { closeCity } from '../../kit/kit.ts'
import { crossLanterns } from './bridgeCandelabrum.ts'
import { Masonry, type Profile } from '../quays/quayStone.ts'

// A stone obelisk with four lanterns stands at the outer end of each of the four street parapets
// beside the bridge. The air photograph of May 1925 shows all four, A45534 the northwestern one
// from 60 m: sizes, lanterns and colours are read there. Its foot is hidden behind tables, so the
// pedestal goes down plain. The other three are taken to be the same.
// They stand flush with the quay side of the parapet and reach half a metre into the walk.
export const obelisks = [
  { x: -52.3, z: -73.07 },
  { x: 47.6, z: -83.46 },
  { x: -47.6, z: 82.75 },
  { x: 51.9, z: 72.81 },
] as const
// The quays lie at this angle to the plan.
const bearing = Math.atan(0.1)

// Height, half the width, tone. The pedestal is painted white, the stone above has weathered grey.
const pedestal: Profile = [
  [-0.1, 0.75, 0.86],
  [0.12, 0.75, 0.93],
  [2.4, 0.75, 1],
  [2.425, 0.755, 0.72],
  [2.44, 0.8, 0.94],
  [2.51, 0.8, 1],
  [2.53, 0.765, 0.7],
  [2.6, 0.775, 0.96],
  [2.74, 0.768, 1],
  [2.88, 0.745, 1],
  [3, 0.712, 0.95],
  [3.06, 0.692, 0.76],
  [3.08, 0.7, 0.74],
  [3.13, 0.745, 0.84],
  [3.17, 0.772, 0.94],
  [3.23, 0.772, 0.97],
  [3.26, 0.735, 0.92],
  [3.36, 0.645, 0.88],
  [3.47, 0.565, 0.82],
  [3.53, 0.525, 0.72],
  [3.8, 0.515, 0.58],
]
const capital: Profile = [
  [4.06, 0.52, 0.36],
  [4.09, 0.62, 0.4],
  [4.14, 0.69, 0.46],
  [4.24, 0.742, 0.54],
  [4.37, 0.765, 0.6],
  [4.5, 0.76, 0.62],
  [4.62, 0.727, 0.6],
  [4.7, 0.68, 0.52],
  [4.725, 0.655, 0.42],
  [4.74, 0.667, 0.58],
  [4.855, 0.667, 0.64],
  [4.87, 0.65, 0.6],
  [4.885, 0.535, 0.46],
]
const shaft: Profile = [
  [4.885, 0.535, 0.46],
  [4.95, 0.51, 0.54],
  [5.08, 0.487, 0.6],
  [5.35, 0.457, 0.64],
  [5.85, 0.422, 0.66],
  [6.4, 0.385, 0.66],
  [7.1, 0.335, 0.64],
  [7.95, 0.268, 0.57],
  [7.965, 0.268, 0.42],
  [8.21, 0.1, 0.36],
  [8.225, 0.085, 0.4],
  [8.225, 0.001, 0.4],
]

// Four faces with narrow worn arrises between them, each smooth from foot to top.
function squared(s: Masonry, rows: Profile) {
  const at = (v: number) => rows[Math.round(v * (rows.length - 1))]
  for (let k = 0; k < 4; k++) {
    const [c, d] = [Math.cos((k * Math.PI) / 2), Math.sin((k * Math.PI) / 2)]
    const put = (x: number, z: number) => [x * c + z * d, z * c - x * d] as const
    const worn = (half: number) => half - Math.min(0.014, half * 0.3)
    s.patch(2, rows.length - 1, (u, v) => {
      const [y, half, tone = 1] = at(v)
      const [x, z] = put((2 * u - 1) * worn(half), half)
      return [x, y, z, tone]
    })
    s.patch(1, rows.length - 1, (u, v) => {
      const [y, half, tone = 1] = at(v)
      const [x, z] = u ? put(half, worn(half)) : put(worn(half), half)
      return [x, y, z, tone * 0.96]
    })
  }
}

export function bridgeObelisks(scene: T.Scene, stone: T.Material) {
  const s = new Masonry()
  for (const rows of [pedestal, capital, shaft]) squared(s, rows)
  const root = new T.Group()
  root.name = 'Obelisk by the bridge'
  s.finish(root, stone).name = 'Obelisk stone'
  root.add(...crossLanterns().children)
  root.traverse((o) => o.layers.set(closeCity))
  obelisks.forEach(({ x, z }, i) => {
    const one = i ? root.clone() : root
    one.position.set(x, 0, z)
    one.rotation.y = bearing
    scene.add(one)
  })
}
