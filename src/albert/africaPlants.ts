import { grow, type Seedling } from '../bedding.ts'
import { within } from '../kit.ts'
import { africaFrame } from './africa.ts'

// Round of turf at the foot of the granite base between the pavilions.
const dice = (i: number) => {
  const v = Math.sin(i * 91.7 + 1.3) * 43758.5453
  return v - Math.floor(v)
}
export function africaPlants() {
  within(africaFrame(), () => {
    const round: Seedling[] = []
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996,
        r = Math.sqrt((i + 0.5) / 26)
      round.push({ x: 53.3 + 1.75 * r * Math.sin(a), y: 0.02, z: 4.95 + 1.5 * r * Math.cos(a), size: 1, height: 0.9 + 0.3 * dice(i), turn: a })
    }
    grow('sward', round.filter(({ x, z }) => Math.abs(x - 53.3) > 0.8 || Math.abs(z - 4.95) > 0.8))
  })
}
