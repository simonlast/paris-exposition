import * as T from 'three'
import { Mold } from '../../../geometry/mold.ts'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { bow, head, stage } from './weilPlan.ts'

// ENEnd2, plot 5. Rapport XI pl. X: a varnished wood front by Dulong &
// Crémier. The joinery, carvings, signs and furs are baked from that plate by
// tools/storefront/weil.mjs. This file holds the shell of the room, the solid
// bases under the woodwork and the two curved panes.

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
function cases(solid: boolean) {
  const f = new Mold()
  for (const s of [-1, 1]) {
    const arc = (i: number, y: number) => {
      const [x, z] = bow(s, s < 0 ? 1 - i / 24 : i / 24)
      return V(x, y, z)
    }
    f.span(24, (i) => [arc(i, 0), arc(i, 1)])
    if (!solid) continue
    // Capped quadrant from the toe back to the square rear linings.
    const outer = arc(s < 0 ? 0 : 24, 0),
      inner = arc(s < 0 ? 24 : 0, 0)
    for (const y of [0, 1]) {
      const centre = f.vertex(V(outer.x, y, inner.z))
      for (let i = 0; i <= 24; i++) {
        const j = f.vertex(arc(i, y))
        if (i) f.indices.push(centre, y ? j - 1 : j, y ? j : j - 1)
      }
    }
    f.span(
      1,
      (i) =>
        [0, 1].map((y) => V(outer.x, y, inner.z + i * (outer.z - inner.z))) as [T.Vector3, T.Vector3],
      s > 0,
    )
    f.span(
      1,
      (i) =>
        [0, 1].map((y) => V(inner.x + i * (outer.x - inner.x), y, inner.z)) as [T.Vector3, T.Vector3],
      s > 0,
    )
  }
  const g = f.geometry()
  g.name = solid ? 'Weil · bowed pedestal' : 'Weil · curved glass'
  return g
}
const glazing = cases(false),
  ledge = cases(true)

export function weil(put: Put, m: Finishes, cube: T.BufferGeometry) {
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) =>
    put(cube, m.stone, c, x, y, z, w, h, d)
  const lining = 0x3a2620,
    plaster = 0xcbbfa8
  box(0, 2.045, -1.45, 3.18, 4.128, 0.056, lining)
  box(0, 0.051, -0.713, 3.18, 0.142, 1.47, 0xa3917e)
  // Plaster closes the front above the name, behind a deep shadow gap.
  box(0, 3.62, -0.66, 3.18, 0.96, 1.58, plaster)
  box(0, 2.79, -0.76, 3.18, 0.72, 1.36, lining)
  for (const s of [-1, 1]) {
    box(s * 1.548, 2.045, -0.76, 0.084, 4.128, 1.4, plaster)
    box(s * 1.42, 1.3, -0.81, 0.17, 2.36, 1.26, lining)
    box(s * 0.482, 1.3, -1.16, 0.106, 2.36, 0.56, lining)
    // Floor of each case behind the curve.
    box(s * 0.936, 0.29, -1.11, 0.8, 0.36, 0.63, lining)
  }
  box(0, 1.3, -1.02, 0.86, 2.36, 0.07, lining)
  put(ledge, m.stone, lining, 0, 0.122, 0, 1, stage - 0.122, 1)
  put(ledge, m.stone, lining, 0, head, 0, 1, 0.12, 1)
  put(glazing, m.glass.weil.material, 0xffffff, 0, stage, 0, 1, head - stage, 1)
  for (const { geometry, material } of m.weil) put(geometry, material, 0xffffff, 0, 0, 0, 6, 6, 6)
}
