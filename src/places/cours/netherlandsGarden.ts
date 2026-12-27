import { grow, pottedPelargoniums, type Seedling } from '../../plants/bedding.ts'
import { grassPlot } from '../../plants/gardens.ts'
import { holland } from './netherlandsPlan.ts'

// Flowers of the Dutch pavilion, in its own frame. A45631S has pink geraniums
// in blue pots along the path. The article by M.-T. van Thoor names pink
// begonias in the beds, which RP-F-2012-96-157 shows full and level.
const pinks = [0xd98a92, 0xe0a09c, 0xcf7480, 0xe6b3a8, 0xd47f7a]
export const pots = [-1, 1].flatMap((s) => [
  ...holland.piers.west.map((w, i) => ({
    x: s * (2.02 + 0.16 * Math.sin(5 * i + s)),
    y: holland.piers.top,
    z: w - 0.25,
  })),
  { x: s * 2.35, y: holland.planter.low, z: 2.48 },
  { x: s * 1.98, y: holland.pool.top, z: holland.pool.z1 + 0.19 },
])
export const pot = { foot: 0.105, mouth: 0.165, tall: 0.27 }

export function dutchGarden() {
  const { lift, planter } = holland
  pottedPelargoniums(
    pots.map(({ x, y, z }) => ({ x, y: lift + y + pot.tall - 0.03, z, radius: 0.13 })),
    pinks,
  )
  const plants: Seedling[] = []
  const bed = (x0: number, x1: number, z0: number, z1: number) => {
    const step = 0.29
    const nx = Math.round((x1 - x0) / step),
      nz = Math.round((z1 - z0) / step)
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const r = (k: number) => {
          const v = Math.sin((x0 + i) * 12.9 + (z0 + j) * 78.2 + k * 37.7) * 43758.5453
          return v - Math.floor(v)
        }
        const size = 0.92 + 0.36 * r(1)
        plants.push({
          x: x0 + ((i + 0.5 + 0.6 * (r(2) - 0.5)) * (x1 - x0)) / nx,
          y: lift + 0.84,
          z: z0 + ((j + 0.5 + 0.6 * (r(3) - 0.5)) * (z1 - z0)) / nz,
          size,
          height: size * (0.85 + 0.3 * r(4)),
          turn: 6.28 * r(5),
          shade: 0.15,
          colour: pinks[Math.floor(5 * r(6))],
        })
      }
  }
  const t = 0.33
  for (const s of [-1, 1]) {
    const m = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a])
    bed(...m(planter.x0 + t, planter.x1 - t), 0.95, planter.front - t)
    bed(...m(5.5, planter.x1 - t), planter.back + t, 0.95)
  }
  grow('begonia', plants)
}

// The strip of lawn along the rear wall, its near edge read from A45414S.
export function dutchLawn() {
  grassPlot(
    'dutch-lawn',
    [
      [-4.5, -13.6],
      [5, -13.6],
      [5, -18.4],
      [-3.9, -18.4],
      [-4.2, -15],
    ],
    () => 0.06,
  )
}
