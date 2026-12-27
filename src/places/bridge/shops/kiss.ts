import type { BufferGeometry } from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { smithy } from './kissPlan.ts'

// Ferronnerie Paul Kiss. A45530 gives the name, the frame and the pale north
// cheek; Clouzot, La ferronnerie moderne, pl. 32, gives the grille, the stands
// and the table. All ironwork is baked by tools/storefront/kiss.mjs. This file
// holds the solid shell of the room behind it.
export function kiss(put: Put, m: Finishes, cube: BufferGeometry) {
  const { left, right, top, ground, back } = smithy
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: number) =>
    put(cube, m.stone, c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0)
  const cheek = 0xe2d7bd
  box(left + 0.008, left + 0.02, ground, top, back + 0.01, 0.46, cheek)
  box(right - 0.02, right - 0.008, ground, top, back + 0.01, 0.46, cheek)
  box(left, right, ground + 0.001, ground + 0.007, back + 0.01, 0.46, 0x7c6a55)
  for (const { geometry, material } of m.kiss) put(geometry, material, 0xffffff, 0, 0, 0, 6, 6, 6)
}
