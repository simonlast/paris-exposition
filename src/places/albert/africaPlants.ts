import { grow } from '../../plants/bedding.ts'
import { within } from '../../kit/kit.ts'
import { africaFrame } from './africa.ts'
import { statueMound } from './africaPlan.ts'
import { turf } from './earth.ts'

// Turf on the heap at the foot of the granite base between the pavilions.
export function africaPlants() {
  within(africaFrame(), () => {
    grow('sward', turf(statueMound, statueMound.high, 0.7))
  })
}
