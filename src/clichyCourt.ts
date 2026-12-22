import { BufferGeometry, Float32BufferAttribute } from 'three'
import { box, flagstone, group, relief, drum } from './kit.ts'
import { level } from './clichySites.ts'
import { eastern, turf } from './lambertSites.ts'
import { carvedFigure } from './maitriseFigure.ts'
import { swordBearer } from './sculptureSites.ts'

// Silhouette study of the seated stone figure, from A47977S.
// Local paths use an elliptical section in the horizontal plane or
// across the limb's main axis. No portrait detail is recoverable.
type Station = [number, number, number, number, number?]
function study() {
  const pos: number[] = [],
    idx: number[] = []
  function path(...p: Station[]) {
    const [x, y, z] = p[0],
      [X, Y, Z] = p[p.length - 1]
    const dx = Math.abs(X - x),
      dy = Math.abs(Y - y),
      dz = Math.abs(Z - z)
    const axis = dy >= dx && dy >= dz ? 1 : dx >= dz ? 0 : 2
    const flip = (axis === 1 ? Y - y : axis === 0 ? X - x : Z - z) < 0 ? -1 : 1
    const n = 10
    for (const [i, [u, v, w, r, t = r]] of p.entries()) {
      const first = pos.length / 3
      for (let j = 0; j < n; j++) {
        const a = (Math.PI * 2 * j) / n,
          c = Math.cos(a) * r,
          s = Math.sin(a) * t * flip
        if (axis === 1) pos.push(u + c, v, w + s)
        else if (axis === 0) pos.push(u, v + s, w + c)
        else pos.push(u + s, v + c, w)
        const k = first + j,
          l = first + ((j + 1) % n)
        if (i) idx.push(k - n, k, l, k - n, l, l - n)
        if (j > 0 && j < n - 1) {
          if (!i) idx.push(first, k, l)
          if (i === p.length - 1) idx.push(first, l, k)
        }
      }
    }
  }
  path(
    [0, 0, 0, 0.143, 0.193],
    [0.029, 0.091, 0, 0.173, 0.18],
    [0.078, 0.184, -0.017, 0.134, 0.117],
    [0.091, 0.316, -0.019, 0.115, 0.182],
    [0.071, 0.402, -0.012, 0.092, 0.166],
    [0.05, 0.426, 0, 0.049],
  )
  path(
    [0.064, 0.377, 0, 0.063],
    [0.018, 0.494, 0, 0.112],
    [0.028, 0.585, 0, 0.094],
    [0.055, 0.634, 0, 0.042],
  )
  for (const s of [-1, 1]) {
    path(
      [0.086, 0.395, s * 0.107, 0.064],
      [-0.047, 0.252, s * 0.157, 0.055],
      [-0.1, 0.239, s * 0.135, 0.043],
    )
    path(
      [-0.097, 0.222, s * 0.135, 0.044],
      [-0.144, 0.352, s * 0.093, 0.04],
      [-0.134, 0.434, s * 0.069, 0.03],
    )
    path(
      [0.043, 0.084, s * 0.083, 0.082],
      [-0.108, 0.104, s * 0.102, 0.103],
      [-0.229, 0.192, s * 0.065, 0.079],
    )
    path(
      [-0.206, 0.22, s * 0.088, 0.064],
      [-0.149, 0.095, s * 0.046, 0.046],
      [-0.073, 0.011, s * 0.042, 0.038],
    )
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
const stone = 0xdfd9cb
export function seated(x: number, z: number) {
  box(x, level, z, 0.584, 0.576, 0.584, stone)
  drum(x, level + 0.57, z, 0.319, 0.079, stone)
  relief('clichy-seated', study, x, level + 0.645, z, 1.065, 1.065, 1.065, stone)
}
// The block under the woman with the sword, at the edge of Lambert's lawn. The figure
// and her dome are a cast, placed in sculptureSites.ts.
export const archer = swordBearer
export function court() {
  // Threshold stones cross the court from the lawn to the foot of the slope.
  // They lie a little askew. A45590.
  group(40, 0, 176.2, -9, () => {
    for (const [v, joints] of [
      [-0.6, [-1.1]],
      [0, [-1.5, 0.6]],
      [0.59, [-0.3]],
    ] as const) {
      const ends = [-1.95, ...joints, 1.98]
      for (let i = 1; i < ends.length; i++)
        flagstone(
          (ends[i - 1] + ends[i]) / 2,
          0,
          v,
          ends[i] - ends[i - 1] - 0.012,
          0.062,
          0.58,
          0xd0cec5,
        )
    }
  })
  // A smaller version of the carved figure before La Maîtrise.
  const small = { x: 37.1, z: 172.4 }
  group(small.x, turf(small.x - eastern.x, small.z - eastern.z), small.z, 0, () => carvedFigure(0.42))
  const h = turf(archer.x - eastern.x, archer.z - eastern.z) - 0.02
  group(archer.x, h, archer.z, 0, () => {
    box(0, 0, 0, 1.078, 0.133, 0.96, stone)
  })
}
