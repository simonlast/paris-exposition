import type { BufferGeometry } from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { becker } from './beckerPlan.ts'

// Becker fils, avenue side. Everything but the glass is baked by
// tools/storefront/becker.mjs. The two panes stand aslant, one behind the other.
export function beckerFils(put: Put, m: Finishes, plane: BufferGeometry) {
  for (const { geometry, material } of m.becker) put(geometry, material, 0xffffff, 0, 0, 0, 6, 6, 6)
  const { scale, floor, head, near, post, turn, jamb, end, ground } = becker
  type Spot = readonly [number, number]
  // The bay is squeezed along x only, so a slanted pane is placed by its ends.
  const pane = ([x0, d0]: Spot, [x1, d1]: Spot, bottom: number, top: number) => {
    const [a, b] = [x0 / scale, x1 / scale]
    put(
      plane,
      m.secondaryGlass,
      0xffffff,
      (a + b) / 2,
      (bottom + top) / 2,
      -(d0 + d1) / 2,
      Math.hypot(b - a, d1 - d0),
      top - bottom,
      1,
      0,
      0,
      Math.atan2(d1 - d0, b - a),
    )
  }
  pane(near, post, floor, head)
  pane(post, turn, floor, head)
  pane(turn, jamb, floor, head)
  const at = (t: number): Spot => [jamb[0] + (end[0] - jamb[0]) * t, jamb[1] + (end[1] - jamb[1]) * t]
  pane(at(0.13), at(0.87), 0.42, 2.26)
}
