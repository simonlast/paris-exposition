// Plumet's four wine towers and the galleries that join them.
import type { Place } from '../../world/model.ts'
import { group } from '../../kit/kit.ts'
import { lateral, longGallery } from './longGallery.ts'
import { solids as gates } from '../gates/plan.ts'
import { wineTower } from './wineTower.ts'

export function towers(p: Place): boolean {
  if (p.ref === '6') {
    // Bearings of the avenue front and of the face joined to a gallery.
    wineTower(p.x < 0 ? 270 : 90, p.z < 391 ? 0 : 180)
    return true
  }
  if (p.ref === '7' || p.ref === '8') {
    // One continuous porch crosses the three plots, so the first builds it all.
    if (p.z < 330) group(-p.x, 0, -p.z, 0, () => longGallery(p.x < 0 ? 'west' : 'east'))
    return true
  }
  // The street gates draw the halls behind them, see src/places/gates.
  if (!(p.ref in gates)) lateral(p.w, p.d)
  return true
}
