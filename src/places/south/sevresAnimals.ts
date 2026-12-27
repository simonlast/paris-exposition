// The small white animals of the garden of Sèvres: a ram that lies with its horn rolled
// up beside it, a smooth curled animal, and the pointed little heads on the ends of the
// low seats. A47088S shows the ram and a head from close by, A47087S and A47066 the
// curled one from its side and its front. The far sides are inferred.
import * as T from 'three'
import { ease, painted } from '../../kit/southKit.ts'
import { mix, noise } from './faience.ts'

type V3 = [number, number, number]
type Field = (x: number, y: number, z: number) => number
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const melt = (a: number, b: number, k: number) => {
  const h = Math.max(0, k - Math.abs(a - b)) / k
  return Math.min(a, b) - h * h * k * 0.25
}
// Close to the distance from an ellipsoid.
const egg = (x: number, y: number, z: number, [cx, cy, cz]: V3, [a, b, c]: V3) => {
  const u = (x - cx) / a,
    v = (y - cy) / b,
    w = (z - cz) / c
  const p = Math.hypot(u, v, w),
    q = Math.hypot(u / a, v / b, w / c)
  return q < 1e-6 ? -Math.min(a, b, c) : (p * (p - 1)) / q
}
// A limb through points that each have their own thickness.
const limb = (x: number, y: number, z: number, points: [number, number, number, number][]) => {
  let near = 9
  for (let i = 1; i < points.length; i++) {
    const [ax, ay, az, ar] = points[i - 1],
      [bx, by, bz, br] = points[i]
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az
    const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz))
    near = Math.min(
      near,
      Math.hypot(x - ax - t * dx, y - ay - t * dy, z - az - t * dz) - ar - (br - ar) * t,
    )
  }
  return near
}

// The horn starts on the brow, runs back over the head, rolls up one and a half times,
// and its long outer band comes down in front of the shoulder to the foot.
const horn: [number, number, number, number][] = []
for (let i = 0; i <= 26; i++) {
  const t = i / 26,
    a = 0.4 - t * 9.2,
    r = 0.018 + 0.125 * t ** 0.85
  horn.push([0.17 + r * Math.cos(a), 0.31 + r * Math.sin(a), 0.165 - 0.02 * t, 0.02 + 0.014 * t])
}
const band: [number, number, number, number][] = [
  [0.09, 0.44, 0.1, 0.03],
  [0.02, 0.38, 0.165, 0.032],
  [0.01, 0.29, 0.19, 0.032],
  [0.06, 0.2, 0.195, 0.031],
  [0.17, 0.125, 0.185, 0.029],
  [0.28, 0.085, 0.165, 0.026],
]
const foreleg: [number, number, number, number][] = [
  [-0.06, 0.03, 0.2, 0.04],
  [0.0, 0.1, 0.205, 0.036],
  [0.1, 0.115, 0.2, 0.034],
  [0.24, 0.05, 0.18, 0.036],
  [0.35, 0.03, 0.15, 0.036],
]
const hind: [number, number, number, number][] = [
  [-0.42, 0.05, 0.17, 0.05],
  [-0.3, 0.035, 0.205, 0.042],
  [-0.14, 0.03, 0.2, 0.034],
]
const ram: Field = (x, y, z0) => {
  const z = Math.abs(z0)
  let d = egg(x, y, z, [-0.16, 0.19, 0], [0.36, 0.2, 0.2])
  d = melt(d, egg(x, y, z, [-0.3, 0.17, 0.08], [0.17, 0.18, 0.13]), 0.06)
  d = melt(d, egg(x, y, z, [0.0, 0.2, 0.06], [0.17, 0.2, 0.13]), 0.06)
  d = melt(d, egg(x, y, z, [0.2, 0.31, 0], [0.2, 0.165, 0.15]), 0.04)
  d = melt(d, egg(x, y, z, [0.35, 0.27, 0], [0.085, 0.14, 0.085]), 0.05)
  d = melt(d, egg(x, y, z, [0.2, 0.09, 0], [0.2, 0.11, 0.13]), 0.04)
  d = melt(d, limb(x, y, z, horn), 0.012)
  d = melt(d, limb(x, y, z, band), 0.014)
  d = melt(d, limb(x, y, z, foreleg), 0.016)
  d = melt(d, limb(x, y, z, hind), 0.02)
  return melt(d, egg(x, y, z, [0.38, 0.075, 0.08], [0.035, 0.075, 0.035]), 0.02)
}
const curled: Field = (x, y, z0) => {
  const z = Math.abs(z0)
  let d = egg(x, y, z, [0.1, 0.17, 0], [0.32, 0.26, 0.205])
  d = melt(d, egg(x, y, z, [-0.14, 0.1, 0], [0.33, 0.19, 0.2]), 0.12)
  // Folded head against the breast, with its flat nose on top.
  d = melt(
    d,
    limb(x, y, z, [
      [0.2, 0.36, 0, 0.05],
      [0.29, 0.385, 0, 0.034],
    ]),
    0.05,
  )
  d = Math.max(
    d,
    -(
      limb(x, y, z, [
        [0.34, 0.36, 0, 0.004],
        [0.42, 0.24, 0, 0.007],
        [0.43, 0.13, 0, 0.004],
      ]) - 0.004
    ),
  )
  const fold = Math.abs(y - 0.12 - 0.05 * Math.sin(x * 6)) - 0.004
  return d + 0.008 * ease(0.012, 0, Math.max(0, fold)) * ease(-0.05, 0.2, x)
}
const bud: Field = (x, y, z) => {
  let d = egg(x, y, z, [0, 0.05, 0], [0.13, 0.115, 0.125])
  d = melt(
    d,
    limb(x, y, z, [
      [-0.03, 0.13, 0, 0.05],
      [-0.045, 0.2, 0, 0.008],
    ]),
    0.05,
  )
  d = melt(
    d,
    limb(x, y, z, [
      [0.08, 0.075, 0, 0.045],
      [0.145, 0.06, 0, 0.022],
    ]),
    0.04,
  )
  // A raised seam runs up each side to the point.
  const a = Math.abs(z)
  d = melt(
    d,
    limb(x, y, a, [
      [-0.1, 0.0, 0.085, 0.012],
      [-0.075, 0.09, 0.075, 0.012],
      [-0.04, 0.17, 0.01, 0.01],
    ]),
    0.012,
  )
  return melt(
    d,
    limb(x, y, a, [
      [0.02, 0.0, 0.125, 0.012],
      [0.08, 0.02, 0.11, 0.012],
      [0.13, 0.055, 0.03, 0.009],
    ]),
    0.012,
  )
}

// A closed skin round a body that can be seen whole from its own spine.
function skin(body: Field, spine: [number, number], up: number, reach: V3, nu: number, nv: number) {
  const p = new Float32Array((nu + 1) * (nv + 1) * 3),
    n = new Float32Array(p.length),
    index: number[] = []
  for (let j = 0, k = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++, k += 3) {
      // Around the long axis, a little below the ground at the lowest.
      const b = (j / nv) * Math.PI,
        a = (i / nu) * Math.PI * 2
      const cx = spine[0] + (spine[1] - spine[0]) * clamp(j / nv)
      const dir: V3 = [
        -Math.cos(b),
        Math.sin(b) * Math.cos(a) * (Math.cos(a) < 0 ? up / reach[1] : 1),
        Math.sin(b) * Math.sin(a),
      ]
      const far = [cx + dir[0] * reach[0], up + dir[1] * reach[1], dir[2] * reach[2]]
      const l = Math.hypot(far[0] - cx, far[1] - up, far[2]) || 1
      const s = [(cx - far[0]) / l, (up - far[1]) / l, -far[2] / l]
      let t = 0
      for (let q = 0; q < 26 && t < l; q++) {
        const d = body(far[0] + s[0] * t, far[1] + s[1] * t, far[2] + s[2] * t)
        if (d < 0.0008) break
        t += 0.8 * d
      }
      t = Math.min(t, l)
      const [x, y, z] = [far[0] + s[0] * t, far[1] + s[1] * t, far[2] + s[2] * t]
      p.set([x, y, z], k)
      const e = 0.003
      const g = [
        body(x + e, y, z) - body(x - e, y, z),
        body(x, y + e, z) - body(x, y - e, z),
        body(x, y, z + e) - body(x, y, z - e),
      ]
      const m = Math.hypot(g[0], g[1], g[2]) || 1
      n.set([g[0] / m, g[1] / m, g[2] / m], k)
      if (!i || !j) continue
      const q = k / 3,
        w = nu + 1
      index.push(q - w - 1, q - w, q - 1, q - w, q, q - 1)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  g.setAttribute('normal', new T.BufferAttribute(n, 3))
  g.setIndex(index)
  // Biscuit ware, a little grey where dust lies in the folds.
  return painted(g, (x, y, z) => {
    const hollow = body(x * 1.0, y + 0.012, z) + body(x, y, z + (z > 0 ? 0.012 : -0.012))
    return mix(
      mix(0xf1efeb, 0xd9d6d0, 0.5 * noise(x * 9 + 4, z * 9 + y * 6)),
      0xb4ab9a,
      0.5 * ease(0.012, 0.0, hollow) + 0.35 * ease(0.05, 0, y),
    )
  })
}
// All look toward +x and stand on y 0.
export const lyingRam = () => skin(ram, [-0.22, 0.2], 0.17, [0.6, 0.5, 0.45], 150, 130)
export const curledAnimal = () => skin(curled, [-0.2, 0.15], 0.14, [0.6, 0.5, 0.45], 90, 80)
export const smallHead = () => skin(bud, [-0.02, 0.03], 0.05, [0.3, 0.3, 0.3], 48, 40)
