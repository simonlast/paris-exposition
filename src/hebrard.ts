import type { BufferGeometry } from 'three'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { goldsmith } from './hebrardPlan.ts'

// A. A. Hébrard, founder and goldsmith. The copper vase and the silver basket
// follow plate XXXI of the 1925 report, volume V. The glass follows surviving
// pieces by Maurice Marinot, which this shop showed. Everything is baked by
// tools/storefront/hebrard.mjs. The pane closes the front.
export function hebrard(put: Put, m: Finishes, plane: BufferGeometry) {
  const { half, sill, top, glass } = goldsmith
  for (const { geometry, material } of m.hebrard) put(geometry, material, 0xffffff, 0, 0, 0, 6, 6, 6)
  put(plane, m.secondaryGlass, 0xffffff, 0, (sill + top) / 2, glass, 2 * half, top - sill, 1)
}
