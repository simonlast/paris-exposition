import type { BufferGeometry } from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { potter } from './jourdainPlan.ts'

// Francis Jourdain. The iron sign, the white shelves and all the pottery are
// baked from plate XXXI by tools/storefront/jourdain.mjs. This file adds the
// panes, one for the window and one for the door.
export function jourdain(put: Put, m: Finishes, plane: BufferGeometry) {
  for (const { geometry, material } of m.jourdain) put(geometry, material, 0xffffff, 0, 0, 0, 6, 6, 6)
  const pane = (left: number, right: number, bottom: number, top: number, z: number) =>
    put(
      plane,
      m.secondaryGlass,
      0xffffff,
      (left + right) / 2,
      (bottom + top) / 2,
      z,
      right - left,
      top - bottom,
      1,
    )
  const { post, door } = potter
  pane(-potter.half, post.x - post.width / 2, potter.sill, potter.rails[1], -0.014)
  // The door light runs up behind the cut-out word.
  pane(door.left, door.right, door.bottom, potter.rails[1], -0.0175)
}
