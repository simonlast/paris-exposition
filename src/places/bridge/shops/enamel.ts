import { ShapeGeometry, Shape, Vector2, type BufferGeometry } from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { front } from './enamelPlan.ts'

// Manuel frères, Rapport général XI pl. XVII. Plan V names the joint
// concession at 13 without saying which side had the enamel display. The iron
// front, the pierced name and the pots are baked by tools/storefront/enamel.mjs.
// This file holds the shell of the room, the solid backs and the pane.
export function enamel(put: Put, m: Finishes, cube: BufferGeometry, plane: BufferGeometry) {
  const { half, top, stage, head, ceiling, stile, lintel, glass } = front
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: number) =>
    put(cube, m.stone, c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0)
  const lining = 0x6d5f4e,
    pale = 0xd9d5c5,
    shade = 0x2f2a26
  box(-half, half, 0.23, top, -1.56, -1.516, lining)
  box(-half, half, ceiling, top, -1.516, -0.03, shade)
  box(stile[1], half, 0.21, stage - 0.004, -1.516, -0.03, pale)
  box(-half, half, 0.19, 0.212, -0.75, 0.03, shade)
  // Back of the enamel sheets over the window.
  box(stile[1] - 0.03, half, lintel[1] - 0.05, ceiling, -0.05, -0.03, shade)
  // Closed box behind the door, then the two cheeks of the window.
  box(-half, stile[1] - 0.03, 0.21, ceiling, -1.516, -0.03, shade)
  box(half - 0.05, half, stage, ceiling, -1.516, -0.03, lining)
  put(
    plane,
    m.glass.emailles.material,
    0xffffff,
    (stile[1] + 1.715) / 2,
    (stage + head) / 2 - 0.01,
    glass,
    1.715 - stile[1],
    head - stage + 0.02,
    1,
  )
  // The clipped lozenge of the door is dark glass.
  const light = new Shape(
    [
      [0.396, 0.094],
      [0.066, 0.866],
      [-0.066, 0.866],
      [-0.396, 0.094],
      [-0.396, -0.094],
      [-0.066, -0.866],
      [0.066, -0.866],
      [0.396, -0.094],
    ].map(([x, y]) => new Vector2(x, y)),
  )
  put(new ShapeGeometry(light), m.secondaryGlass, 0xffffff, -1.187, 1.568, 0.004, 1, 1, 1)
  for (const { geometry, material } of m.emailles) put(geometry, material, 0xffffff, 0, 0, 0, 6, 6, 6)
}
