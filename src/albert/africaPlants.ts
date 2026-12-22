import { grow, type Seedling } from '../bedding.ts'
import { lawn, soil } from '../gardens.ts'
import { within } from '../kit.ts'
import { africaFrame } from './africa.ts'
import { beds } from './africaPlan.ts'

// Grass of the west terrace with its patches of dark leaves (A45405, plate XI).
const turf: [number, number, number, number][] = [
  // x0, x1, z0, z1
  [8.2, 13.5, -9.9, -7.8],
  [11.4, 13.5, -11, -9.9],
  [13.5, 14.5, -11, -10],
  [14.5, 18, -11.7, -10],
  [12, 13.5, -7.8, -3.9],
  [10.4, 12, -7.8, -6.2],
  [6.9, 13.5, 8.3, 9.9],
  [11.9, 13.5, 3.6, 8.3],
  [10, 11.9, 6.4, 8.3],
]
const dice = (i: number) => {
  const v = Math.sin(i * 91.7 + 1.3) * 43758.5453
  return v - Math.floor(v)
}
export function africaPlants() {
  within(africaFrame(), () => {
    for (const [a, b, c, d] of turf) lawn((a + b) / 2, (c + d) / 2, b - a, d - c, 0.24)
    const dark: Seedling[] = []
    let n = 0
    for (const [x, z] of [
      [9.5, -8.35],
      [11.6, -6.4],
      [11.2, 7.1],
    ])
      for (let i = 0; i < 16; i++) {
        const a = i * 2.39996,
          r = 0.62 * Math.sqrt((i + 0.4) / 16)
        dark.push({ x: x + r * Math.sin(a), y: 0.24, z: z + 0.8 * r * Math.cos(a), size: 0.75 + 0.4 * dice(++n), height: 0.7 + 0.5 * dice(n + 40), turn: 6.28 * dice(n + 80) })
      }
    grow('bloodleaf', dark)
    soil(dark, 0.4)
    const [x, z] = beds[0].piers[0]
    grow('leggy', Array.from({ length: 7 }, (_, i) => ({ x: x + 0.11 * Math.sin(i * 2.4), y: 1.2, z: z + 0.11 * Math.cos(i * 2.4), size: 0.7, height: 0.8 + 0.4 * dice(i), turn: i })))
    const round: Seedling[] = []
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996,
        r = Math.sqrt((i + 0.5) / 26)
      round.push({ x: 53.3 + 1.75 * r * Math.sin(a), y: 0.02, z: 4.95 + 1.5 * r * Math.cos(a), size: 1, height: 0.9 + 0.3 * dice(i), turn: a })
    }
    grow('sward', round.filter(({ x, z }) => Math.abs(x - 53.3) > 0.8 || Math.abs(z - 4.95) > 0.8))
  })
}
