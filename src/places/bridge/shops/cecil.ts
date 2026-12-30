import { Shape, ShapeGeometry, Vector2, type BufferGeometry } from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { silver } from '../../../renderer/glass.ts'
import { depthAt, shoes, type Side } from './cecilPlan.ts'

const { fold, slope, recess, box: niche } = shoes
// A pane cut to the glass of one window, lying flat along its half of the wall.
function pane(side: Side) {
  const stretch = Math.hypot(1, slope[side])
  const shape = new Shape(
    shoes[side].glass.map(([x, y]) => new Vector2((x - fold) * stretch, y)).reverse(),
  )
  const g = new ShapeGeometry(shape)
  // The letters are silvered: they show the sky and the trees opposite. On the plate the sky in them is a
  // little paler than the frosted ground round them, and houses are half as bright. In full they went
  // from black to white with every step.
  silver(g, { middle: 0.65, grey: 0.75, gentle: 0.4, blur: 0.004 })
  g.name = 'Cécil · ' + side + ' window'
  return g
}
const panes = { left: pane('left'), right: pane('right') }

// Chaussures Cécil, Rapport général XI pl. XXI. The folded wall, both signs, the
// wing, Loupot's silhouettes and the lit case are baked from the plate by
// tools/storefront/cecil.mjs. This file holds the plain shell and the panes.
export function cecil(put: Put, m: Finishes, cube: BufferGeometry, plane: BufferGeometry) {
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) =>
    put(cube, m.stone, c, x, y, z, w, h, d)
  const hide = 0x2d2625
  for (const k of [-1, 1]) box(1.778 * k, 1.956, -0.842, 0.072, 3.494, 1.535, hide)
  box(0, 3.667, -0.815, 3.57, 0.078, 1.56, 0x544638)
  box(0, 0.219, -0.811, 3.56, 0.023, 1.042, 0xae9d85)
  // A board behind the wall, so that no light leaks round the case.
  box(0, 1.94, -0.72, 3.5, 3.42, 0.05, 0x1b1614)
  for (const { geometry, material } of m.cecil) put(geometry, material, 0xffffff, 0, 0, 0, 6, 6, 6)
  for (const side of ['left', 'right'] as const) {
    const turn = (side === 'left' ? -1 : 1) * Math.atan(slope[side])
    const d = recess + 0.0002
    put(
      panes[side],
      m.secondaryGlass,
      0xffffff,
      fold - d * Math.sin(turn),
      0,
      shoes.face - d * Math.cos(turn),
      1,
      1,
      1,
      0,
      0,
      turn,
    )
  }
  const [a, b] = [niche.left + niche.lip, niche.right - niche.lip]
  put(
    plane,
    m.secondaryGlass,
    0xffffff,
    (a + b) / 2,
    (niche.bottom + niche.top) / 2,
    depthAt('right', b) - 0.012,
    b - a,
    niche.top - niche.bottom - 2 * niche.lip,
    1,
  )
}
