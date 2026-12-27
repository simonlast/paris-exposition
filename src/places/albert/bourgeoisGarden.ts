import { globe, ledge, mound, sow } from '../../plants/gardens.ts'
import { group } from '../../kit/kit.ts'
import { bay, bench, box, fountain, heights } from './bourgeoisPlan.ts'
import { trough } from './fontaine.ts'

// Flowers of the square as the colour plates have them: white daisies with a little orange over
// the bench and beside the gable, scarlet geraniums round the fountain, leaves by the window.
const band = (long: number, y: number, z: number, deep: number, thick: number) => {
  const n = Math.round(long * thick)
  sow(
    'daisy',
    Array.from({ length: n }, (_, i) => {
      const r = (k: number) => Math.abs(Math.sin(i * 12.9898 + k * 78.233 + long) * 43758.5) % 1
      const u = (i + 0.7 * r(1)) / n - 0.5
      const lump = 0.88 + 0.12 * Math.sin(u * 7 + 1) + 0.3 * (0.25 - u * u)
      return [u * long, y - 0.03, z + (r(2) - 0.5) * deep, (0.85 + 0.35 * r(3)) * lump]
    }),
  )
}
// A few orange heads show between the white ones.
const sparks = (long: number, y: number, z: number, count: number) =>
  sow(
    'geranium',
    Array.from({ length: count }, (_, i) => {
      const r = (k: number) => Math.abs(Math.sin(i * 7.31 + k * 41.7 + long) * 9731.7) % 1
      return [((i + r(1)) / count - 0.5) * long, y, z + 0.1 * (r(2) - 0.5), 0.45 + 0.2 * r(3), 0xb8622e]
    }),
  )
export function bourgeoisGarden() {
  const long = bench.from - bench.to - 0.35
  group((bench.from + bench.to) / 2, 0, 8.1, 180, () => {
    band(long, 0.88, 0, 0.26, 95)
    sparks(long, 0.9, 0, 14)
    ledge(0, 0.88, 0, long, { depth: 0.2, rise: 0.05, drop: 0.1, flowers: 'white', bloom: 0.2 })
  })
  // On the shoulder of the bay, square to the street wall.
  const y = heights.band + 0.26
  group((bay[0][0] + bay[1][0]) / 2 - 0.02, 0, (bay[0][1] + bay[1][1]) / 2 - 0.1, 255.2, () => {
    band(1.84, y, -0.03, 0.17, 95)
    sparks(1.8, y, -0.03, 11)
    ledge(0, y, -0.02, 1.86, { depth: 0.14, rise: 0.05, drop: 0.3, flowers: 'white', bloom: 0.2 })
  })
  group(box.west - 1.85, 0, 9.92, 180, () =>
    ledge(0, 3.86, 0, 1.9, { depth: 0.14, rise: 0.3, drop: 0.16, flowers: 'scarlet', bloom: 0.25 }),
  )
  group(trough.x, 0, trough.z, trough.bearing, () =>
    ledge(0, 0.2, 0, trough.long - 0.1, {
      depth: 0.34,
      rise: 0.5,
      drop: 0.1,
      flowers: 'white',
      bloom: 0.2,
      both: true,
    }),
  )
  globe(-21.35, 9.2, 0.62, 0.62, 0.3)
  for (let i = 1; i < 8; i += 2) {
    const a = ((90 - i * 45) * Math.PI) / 180
    const [x, z] = [fountain.x + 0.92 * Math.cos(a), fountain.z + 0.92 * Math.sin(a)]
    mound(x, z, 0.24, { y: 0.33, rim: 0.42, rise: 0.12, drop: 0.12, flowers: 'scarlet' })
  }
}
