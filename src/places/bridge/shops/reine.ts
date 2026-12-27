import { CylinderGeometry, type BufferGeometry } from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { pair } from './reinePlan.ts'

const bead = new CylinderGeometry(1, 1, 1, 24, 1)
bead.name = 'Reine bead'

// À la Reine d'Angleterre and Florina, side by side under one double gable.
// Both fronts and all they show are baked by tools/storefront/reine.mjs. This
// file adds the piers, the lintels, the steps and the glass.
export function reinePair(
  put: Put,
  m: Finishes,
  cube: BufferGeometry,
  plane: BufferGeometry,
  wall: number,
) {
  for (const { geometry, material } of m.reine) put(geometry, material, 0xffffff, 0, 0, 0, 6, 6, 6)
  const { scale, shops, opening, bead: round, lintel, reine, florina, transom } = pair
  const block = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    d0: number,
    d1: number,
    colour = wall,
    material = m.stucco,
  ) =>
    put(
      cube,
      material,
      colour,
      (x0 + x1) / 2 / scale,
      (y0 + y1) / 2,
      (d0 + d1) / 2,
      (x1 - x0) / scale,
      y1 - y0,
      d1 - d0,
    )
  // A band over each opening, broken by the common pier.
  for (const x of shops) block(x - 2.03, x + 2.03, lintel[0], lintel[1], -0.75, 0.09)
  block(-0.236, 0.236, 0, 4.2, -0.75, 0.002)
  const edge = 5.02 * scale
  for (const s of [-1, 1]) {
    const [a, b] = [s * 4.17, s * edge].sort((p, q) => p - q)
    block(a, b, 0, 4.2, -0.75, 0.002)
  }
  for (const x of shops)
    for (const s of [-1, 1]) {
      // A round moulding on the edge of the pier, down to a low block.
      const at = x + s * round.x
      put(bead, m.stucco, 0xe9dfcb, at / scale, 2.08, -0.06, round.r / scale, 3.52, round.r)
      block(at - 0.075, at + 0.075, 0, 0.34, -0.2, 0.035, 0xd6ccb9)
      block(at - 0.075, at + 0.075, 0.34, lintel[0], -0.75, -0.085)
    }
  // Stone steps. Florina's runs back to the door.
  const stone = 0xcabfa8
  block(shops[0] - opening, shops[0] + opening, 0, 0.26, -0.5, 0.03, stone, m.stone)
  block(shops[0] - 1.62, shops[0] + 1.7, 0.26, 0.335, -0.3, 0.1, stone, m.stone)
  block(shops[0] - 1.55, shops[0] + 1.55, 0.335, 0.37, -0.3, -0.035, stone, m.stone)
  block(shops[1] - opening, shops[1] + opening, 0, 0.396, -0.5, 0.024, stone, m.stone)
  block(shops[1] - 1.39, shops[1] + 1.39, 0.396, 0.418, -0.34, 0.034, stone, m.stone)
  const pane = (shop: number, x0: number, x1: number, y0: number, y1: number, z: number) =>
    put(
      plane,
      m.secondaryGlass,
      0xffffff,
      (shop + (x0 + x1) / 2) / scale,
      (y0 + y1) / 2,
      z,
      (x1 - x0) / scale,
      y1 - y0,
      1,
    )
  for (const [[a, b], foot] of [
    [reine.left, reine.sill],
    [reine.door, reine.step],
  ] as const) {
    pane(shops[0], a, b, foot, transom[0], reine.glass)
    pane(shops[0], a, b, transom[1], 3.44, reine.glass)
  }
  // Its river front has the same two lights.
  const { river } = pair
  for (const [a, b] of [river.left, river.door]) {
    pane(shops[0], a, b, river.sill, transom[0] + river.lift, river.z)
    pane(shops[0], a, b, transom[1] + river.lift, 3.5, river.z)
  }
  const [a, b] = florina.side
  for (const [x0, x1] of [
    [-b, -a],
    [-florina.door, florina.door],
    [a, b],
  ])
    pane(shops[1], x0, x1, florina.sill, florina.top, florina.glass)
}
