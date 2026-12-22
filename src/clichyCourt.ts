import { BufferGeometry, Float32BufferAttribute } from 'three'
import { box, beam, flagstone, group, relief, drum } from './kit.ts'
import { level } from './clichySites.ts'
import { eastern, turf } from './lambertSites.ts'
import { carvedFigure } from './maitriseFigure.ts'
import { turned } from './turned.ts'

// Separate silhouette studies. A45568S and A45571X show opposite
// faces of the archer. A47977S constrains the seated stone figure.
// Local paths use an elliptical section in the horizontal plane or
// across the limb's main axis. No portrait detail is recoverable.
type Station = [number, number, number, number, number?]
function study(seated: boolean) {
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
  if (seated) {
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
  } else {
    for (const s of [-1, 1]) {
      const v = s === 1 ? -0.081 : 0.084
      path(
        [0.135 * s, 0, v + 0.066, 0.033, 0.029],
        [0.134 * s, 0.035, v + 0.044, 0.049, 0.071],
        [0.135 * s, 0.071, v, 0.047, 0.052],
        [0.13 * s, 0.123, v - 0.014, 0.033, 0.036],
        [0.127 * s, 0.207, v - 0.021, 0.037, 0.041],
        [0.117 * s, 0.314, v - 0.019, 0.054, 0.068],
        [0.092 * s, 0.428, v * 0.93, 0.044, 0.054],
        [0.087 * s, 0.494, v * 0.96 + 0.01, 0.056, 0.054],
        [0.083 * s, 0.631, v * 0.724, 0.079, 0.082],
        [0.063 * s, 0.801, v * 0.61, 0.096, 0.112],
      )
    }
    path(
      [0, 0.721, -0.021, 0.088, 0.107],
      [0.005, 0.799, -0.045, 0.153, 0.14],
      [0.009, 0.881, -0.026, 0.16, 0.126],
      [0.02, 0.938, 0.003, 0.135, 0.121],
      [0.018, 1.019, 0.043, 0.109, 0.102],
      [0.014, 1.125, 0.05, 0.125, 0.117],
      [0.008, 1.19, 0.036, 0.161, 0.131],
      [0.001, 1.264, 0.019, 0.176, 0.143],
      [0, 1.347, -0.008, 0.18, 0.118],
      [0.003, 1.398, -0.023, 0.066],
    )
    path(
      [0, 1.339, -0.038, 0.064],
      [0, 1.428, -0.069, 0.054],
      [0.004, 1.498, -0.101, 0.086, 0.119],
      [0.011, 1.562, -0.11, 0.091, 0.115],
      [0.009, 1.618, -0.132, 0.047, 0.069],
    )
    for (const s of [-1, 1]) {
      path(
        [0.112 * s, 1.296, -0.001, 0.072],
        [0.176 * s, 1.386, -0.027, 0.071],
        [0.235 * s, 1.49, -0.043, 0.057],
        [0.264 * s, 1.608, -0.029, 0.043],
        [0.279 * s, 1.666, -0.008, 0.038],
      )
      const top = s < 0 ? 2.024 : 1.942
      path(
        [0.267 * s, 1.613, -0.027, 0.042],
        [0.301 * s, 1.722, -0.012, 0.045],
        [0.344 * s, top - 0.097, 0.022, 0.026],
        [0.364 * s, top - 0.057, 0.032, 0.04, 0.032],
        [0.376 * s, top, 0.036, 0.04, 0.026],
      )
      if (s === 1)
        for (let i = -2; i <= 2; i++)
          path(
            [0.373 + i * 0.013, top - 0.017, 0.034, 0.01],
            [0.39 + i * 0.023, top + 0.042 - 0.006 * i * i, 0.027, 0.006],
          )
      else
        for (let i = 0; i < 4; i++)
          path(
            [-0.363 - i * 0.004, top - 0.046 + i * 0.014, 0.031, 0.043, 0.035],
            [-0.366 - i * 0.004, top - 0.037 + i * 0.014, 0.034, 0.04, 0.034],
          )
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
const stone = 0xdfd9cb,
  bronze = 0x685c4c
export function seated(x: number, z: number) {
  box(x, level, z, 0.584, 0.576, 0.584, stone)
  drum(x, level + 0.57, z, 0.319, 0.079, stone)
  relief('clichy-seated', () => study(true), x, level + 0.645, z, 1.065, 1.065, 1.065, stone)
}
// The archer stands at the edge of Lambert's lawn, on the axis of his garden.
// A45590 and A45568S put him at (36.4, 170.3), the aerial at (36.0, 171.5).
export const archer = { x: 36.42, z: 170.3 }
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
    relief(
      'clichy-round',
      () =>
        turned(
          'Globe',
          [
            [0, 0],
            [0.396, 0],
            [0.39, 0.087],
            [0.342, 0.206],
            [0.245, 0.315],
            [0.121, 0.37],
            [0, 0.377],
          ],
          16,
        ),
      0,
      0.133,
      0,
      1,
      1,
      1,
      0x9b9178,
    )
    group(0, 0.476, 0, -81, () => {
      relief('clichy-archer', () => study(false), 0, 0, 0, 1.53, 1.53, 1.53, bronze)
      beam(-0.567, 3.044, 0.052, -0.876, 4.323, -0.341, 0.033, 0.033, bronze)
    })
  })
}
