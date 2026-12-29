import { flagstone } from '../../kit/kit.ts'
import { grassGround, roughGrass } from '../../plants/gardens.ts'
import { chair } from '../../kit/furniture/index.ts'
import { edging, lawns, sweden } from './sweden.ts'

// Folding chairs in a loose row before the edging, facing the avenue (A46147S).
function swedenChairs() {
  for (const [x, z, facing] of [
    [10.5, 4, 86],
    [10.46, 3.38, 92],
    [10.55, 2.8, 88],
    [10.45, 2.12, 94],
    [10.25, 1.3, 97],
    [10.0, 0.5, 101],
    [10.35, 7.2, 90],
    [10.7, 6.15, 84],
    [10.3, 8.9, 95],
  ])
    chair('slat', x, z, facing, -sweden.landing)
}

// Lawns and paving round the basin, in the frame of the pavilion. A45691: the
// grass was let grow a hand high, leans in tufts and hangs over the stone.
// Broad slabs laid so close that A45526 hardly shows a joint at 2000 pixels. Grey and trodden, about
// two fifths as bright as the sunlit walls beside them (A45691).
const stones = [0x74726d, 0x7f7c76, 0x696763, 0x787570]
export function swedenGrounds() {
  const { pool, paving, landing } = sweden
  const ground = -landing
  for (const [x0, x1, z0, z1] of lawns) {
    grassGround(
      `sweden-${x0}-${z0}`,
      x1 === 8.5
        ? // The corner by the avenue door follows its edging.
          [...edging.slice(2), [x0, edging[edging.length - 1][1]], [x0, z1]]
        : [
            [x0, z0],
            [x1, z0],
            [x1, z1],
            [x0, z1],
          ],
      () => ground + 0.085,
      true,
    )
    // Grass spills only where it meets the stone, not into a wall or hedge.
    roughGrass([x0, x1, z0, z1], ground + 0.09, {
      west: x0 > 0,
      east: x1 < 0 || z1 > 21,
      north: z0 > paving.far && z0 < 21,
      south: z1 > 21,
    })
  }
  swedenChairs()
  let n = 0
  const lay = (x0: number, x1: number, z0: number, z1: number, across: number, along: number) => {
    const w = (x1 - x0) / across,
      d = (z1 - z0) / along
    for (let i = 0; i < across; i++)
      for (let j = 0; j < along; j++) {
        const sway = 0.001 * Math.sin(++n * 2.7)
        flagstone(
          x0 + (i + 0.5) * w,
          ground,
          z0 + (j + 0.5) * d,
          w - 0.004,
          0.1 + sway,
          d - 0.004,
          stones[(n * 7) % 4],
        )
      }
  }
  const { half, far } = paving
  lay(-half, pool.left, 1, pool.far, 1, 5)
  lay(pool.right, half, 1, pool.far, 1, 5)
  lay(pool.left, pool.right, 1.6, pool.near, 2, 1)
  lay(-half, half, pool.far, far, 3, 1)
}
