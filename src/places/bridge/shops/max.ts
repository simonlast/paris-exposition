import type { BufferGeometry } from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { salon } from './maxPlan.ts'

// Fourrures MAX, Rapport général XI pl. XXIII. One room, glazed on the avenue
// and on the river. The bars that spell M A X, the wrought panel, the furs and
// the velvet are baked from the plate by tools/storefront/max.mjs. This file
// holds the solid shell of the room and its two panes.
export function fourruresMax(
  put: Put,
  m: Finishes,
  cube: BufferGeometry,
  plane: BufferGeometry,
  river: boolean,
) {
  const { half, sill, top, ground, depth, pane } = salon
  const glass = river ? m.secondaryGlass : m.glass.max.material
  put(plane, glass, 0xffffff, 0, (sill + top) / 2, pane, 2 * half, top - sill, 1)
  if (river) return
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: number) =>
    put(cube, m.stone, c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0)
  // The plate shows only what the fanlight mirrors, so the ceiling is dark.
  const lining = 0x2c1c18
  box(-1.9, 1.9, top, top + 0.09, 0.02 - depth, -0.02, lining)
  box(-1.9, 1.9, 0.12, ground - 0.004, 0.02 - depth, -0.02, lining)
  for (const s of [-1, 1])
    box(
      Math.min(s * 1.766, s * 1.87),
      Math.max(s * 1.766, s * 1.87),
      ground,
      top,
      0.05 - depth,
      -0.05,
      lining,
    )
  for (const { geometry, material } of m.max) put(geometry, material, 0xffffff, 0, 0, 0, 6, 6, 6)
}
