import * as T from 'three'
import { portal as shell, support } from '../../../src/places/quays/quayPortal.ts'

// Keep the survey bench isolated from the rest of the city.
export function portal(scene: T.Scene, scan: T.MeshStandardMaterial) {
  return shell(scene, scan, (g) => {
    g.block(0, -6.26, 0, 17, 0.31, 35, 0.03, 0.57)
    support(g)
  })
}
