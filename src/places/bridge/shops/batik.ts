import type { BufferGeometry } from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { atelier } from './batikPlan.ts'

// Le Batik Français of Mme Pangon, Rapport général XI pl. XV and EALP 0 223.
// Ironwork, joinery, cloths and the lady are baked by tools/storefront/batik.mjs.
// This file holds the plain shell of the shop and its panes.
export function batikFrancais(put: Put, m: Finishes, cube: BufferGeometry, plane: BufferGeometry) {
  const { half, plinth, floor, top, pane, depth, rails } = atelier
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: number) =>
    put(cube, m.stone, c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0)
  const plaster = 0xcbbfa8,
    lining = 0x5d4f42
  const back = -depth
  box(-half, half, -0.1, top + 0.02, back - 0.06, back, lining)
  box(-half, half, 0.01, floor - 0.004, back, -0.09, lining)
  box(-half, half, top, top + 0.08, back, -0.1, plaster)
  // The wall over the awning, up to the lintel of the passage.
  box(-half, half, top + 0.08, 3.96, back, -0.012, plaster)
  for (const s of [-1, 1])
    box(Math.min(s * 1.572, s * 1.63), Math.max(s * 1.572, s * 1.63), 0.01, top, back, -0.09, lining)
  const low = plinth,
    high = plinth + rails[2]
  put(plane, m.glass.batik.material, 0xffffff, 0, (low + high) / 2, pane, 2 * 1.525, high - low, 1)
  for (const { geometry, material } of m.batik) put(geometry, material, 0xffffff, 0, 0, 0, 6, 6, 6)
}
