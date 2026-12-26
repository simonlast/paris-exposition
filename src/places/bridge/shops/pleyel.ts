import { CylinderGeometry, type BufferGeometry } from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { piano } from './pleyelPlan.ts'

const bead = new CylinderGeometry(1, 1, 1, 24, 1)
bead.name = 'Pleyel bead'

// Pleyel, by René Herbst, avenue side. The sign, the door, the wallpaper and
// the piano are baked by tools/storefront/pleyel.mjs. This file adds the two
// panes and closes the wall above the sign, which stands back between the piers.
export function pleyel(
  put: Put,
  m: Finishes,
  plane: BufferGeometry,
  cube: BufferGeometry,
  wall: number,
) {
  for (const { geometry, material } of m.pleyel) put(geometry, material, 0xffffff, 0, 0, 0, 6, 6, 6)
  const { scale, recess, lintel, window: light, door } = piano
  const pane = (q: { left: number; right: number; bottom: number; top: number }, z: number) =>
    put(
      plane,
      m.secondaryGlass,
      0xffffff,
      (q.left + q.right) / 2 / scale,
      (q.bottom + q.top) / 2,
      z - recess,
      (q.right - q.left) / scale,
      q.top - q.bottom,
      1,
    )
  pane(light, -0.018)
  pane(door, -0.024)
  // A round bead stands in each angle between pier and front, on a low block.
  for (const side of [-1, 1]) {
    const x = (side * 1.688) / scale
    put(bead, m.stucco, 0xd5cab8, x, 1.94, -0.158, 0.05 / scale, 2.82, 0.05)
    put(cube, m.stucco, wall, x, 1.94, -0.262, 0.13 / scale, 2.82, 0.12)
    put(cube, m.stucco, 0xd6ccb9, x, 0.34, -0.15, 0.13 / scale, 0.38, 0.2)
  }
  const deep = recess + 0.12
  put(cube, m.stucco, wall, 0, (lintel + 3.72) / 2, -0.009 - deep / 2, 3.93, 3.72 - lintel, deep)
}
