// The eave shared by the long galleries and the tower entrances, one bay of
// 6.36 m: a pierced beam, an orange soffit, a dark trough with small lamps, a
// terracotta fascia and a steep lip of white barrel tiles. The post line is
// z = 0. The section is where the lines of A45489 (west) cross those of A45595S
// (east): the eave reaches 1 m beyond the posts and hangs 5 m above the ground.
import * as T from 'three'
import { both } from '../kit.ts'
import { fuse, painted, sheet, slab, type V3 } from '../southKit.ts'
import { cloud, mix } from './plumet.ts'

// Height of the ceiling behind the beam, and of the roof where roses hang.
export const ceiling = 5.21
export const roofAt = (z: number) => 5.75 - 0.22 * z

export function awning() {
  const parts: T.BufferGeometry[] = [],
    L = 6.36,
    n = 14
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  // The web between the chords: tall ovals, with curved triangles above and
  // below each joint, so that only thin bars are left.
  add(slab(0, 4.86, 0, L, 0.06, 0.34, 0x4b4742), slab(0, 5.24, 0.09, L, 0.04, 0.17, 0x46423d))
  const iron = 0x77716a
  const web = new T.Shape(),
    w = (L - 0.36) / n,
    h = 0.33,
    q = h / 0.49
  web.moveTo(-L / 2, 0)
  web.lineTo(L / 2, 0)
  web.lineTo(L / 2, h)
  web.lineTo(-L / 2, h)
  web.closePath()
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w,
      y = h / 2
    const oval = new T.Path()
    oval.moveTo(x - 0.06, y - 0.205 * q)
    oval.lineTo(x + 0.06, y - 0.205 * q)
    oval.quadraticCurveTo(x + 0.145, y - 0.11 * q, x + 0.15, y)
    oval.quadraticCurveTo(x + 0.145, y + 0.11 * q, x + 0.06, y + 0.205 * q)
    oval.lineTo(x - 0.06, y + 0.205 * q)
    oval.quadraticCurveTo(x - 0.145, y + 0.11 * q, x - 0.15, y)
    oval.quadraticCurveTo(x - 0.145, y - 0.11 * q, x - 0.06, y - 0.205 * q)
    web.holes.push(oval)
    if (!i) continue
    for (const j of both) {
      const tip = new T.Path(),
        c = x - w / 2
      tip.moveTo(c - 0.105, y + j * 0.21 * q)
      tip.lineTo(c + 0.105, y + j * 0.21 * q)
      tip.quadraticCurveTo(c + 0.035, y + j * 0.15 * q, c, y + j * 0.065 * q)
      tip.quadraticCurveTo(c - 0.035, y + j * 0.15 * q, c - 0.105, y + j * 0.21 * q)
      web.holes.push(tip)
    }
  }
  add(
    painted(
      new T.ExtrudeGeometry(web, { depth: 0.05, curveSegments: 4, bevelEnabled: false }).translate(
        0,
        4.915,
        0.115,
      ),
      iron,
    ),
  )
  // Dark boards close the beam behind the web.
  add(slab(0, 4.91, 0.05, L, 0.34, 0.02, 0x2a2623))
  // A plain block over each post.
  for (const i of both) add(slab(i * (L / 2 - 0.09), 4.91, 0.09, 0.18, 0.34, 0.17, 0x6b655e))
  const slope = (
    o: number,
    y: number,
    O: number,
    Y: number,
    paint: number | ((x: number, y: number, z: number) => number),
    n = 1,
  ) => add(sheet(n, 1, (u, v): V3 => [(u - 0.5) * L, y + (Y - y) * v, o + (O - o) * v], paint))
  // Soffit in burnt orange, then a straight fillet and the trough behind it.
  slope(0.165, 5.28, 0.7, 4.98, (x, y) => mix(0xc08a30, 0xa06a1e, cloud(x * 1.3, y * 4)), 24)
  add(slab(0, 4.965, 0.72, L, 0.035, 0.05, 0x7d6b58))
  add(slab(0, 4.99, 0.735, L, 0.1, 0.02, 0x2b2420))
  slope(0.74, 5.08, 0.985, 5.045, 0x2b2420)
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (L / n)
    const q = new T.Shape()
    q.moveTo(0.745, 5.06)
    q.lineTo(0.745, 4.99)
    q.quadraticCurveTo(0.85, 4.985, 0.89, 4.95)
    q.lineTo(0.955, 4.94)
    q.lineTo(0.955, 5.04)
    q.closePath()
    const b = new T.ExtrudeGeometry(q, { depth: 0.16, curveSegments: 5, bevelEnabled: false })
    add(
      painted(
        b
          .translate(0, 0, -0.08)
          .rotateY(-Math.PI / 2)
          .translate(x, 0, 0),
        0x4b4038,
      ),
    )
    // Small frosted lamp in a dark cup under the bracket's nose.
    add(
      painted(new T.CylinderGeometry(0.03, 0.03, 0.02, 8).translate(x, 4.94, 0.915), 0x2d2723),
      painted(new T.CylinderGeometry(0.024, 0.02, 0.045, 8).translate(x, 4.912, 0.915), 0xc9bca6),
    )
  }
  // Fascia of terracotta slabs, their joints left open.
  add(slab(0, 4.9, 0.955, L, 0.135, 0.02, 0x3a2219))
  for (let i = 0; i < 2 * n; i++) {
    const t = cloud(i * 3.1, 2)
    add(
      slab(
        (i - n + 0.5) * (L / 2 / n),
        4.9,
        0.972,
        L / 2 / n - 0.018,
        0.135,
        0.028,
        mix(0xad9a8c, 0xcbb9aa, t),
      ),
    )
  }
  // Brown cornice in three fillets.
  slope(0.985, 5.035, 1.0, 5.055, 0x4a3a30)
  slope(1.0, 5.055, 1.0, 5.085, 0x745c4c)
  slope(1.0, 5.085, 1.02, 5.1, 0x40322a)
  slope(1.02, 5.1, 1.03, 5.145, 0x6c5342)
  slope(1.03, 5.145, 0.98, 5.155, 0x3f2822)
  // Three lapped courses of barrel tile stand steeply over the cornice. Their
  // rounded ends make the beaded edge against the sky. None sits quite true.
  const m = 28,
    pitch = L / m
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < m; i++) {
      const t = cloud(i * 2.7 + 9 * k, k * 3.3 + 1),
        s = cloud(i * 5.1 + k, 7 + k),
        x = (i - (m - 1) / 2) * pitch + 0.02 * (t - 0.5)
      const o = 1.03 - 0.075 * k + 0.012 * s,
        y = 5.15 + 0.125 * k + 0.012 * t,
        r = 0.105
      add(
        sheet(
          7,
          3,
          (u, v): V3 => {
            const a = (u - 0.5) * Math.PI,
              // The lower end is rounded over.
              e = v < 0.3 ? 0.72 + 0.28 * Math.sin((v / 0.3) * (Math.PI / 2)) : 1 - 0.12 * v,
              up = v * 0.19
            return [
              x + Math.sin(a) * r * e,
              y + up + Math.cos(a) * 0.035 * e,
              o - up * 0.62 + Math.cos(a) * 0.055 * e,
            ]
          },
          (_x, Y) => mix(mix(0xfffaf0, 0xd9cfbf, t * t), 0x8d8474, Math.max(0, 0.45 - (Y - y) * 9)),
        ),
      )
    }
  slope(1.0, 5.15, 0.8, 5.52, 0x8a8172)
  // The curled ends of the lowest course, and the knobs of the highest.
  for (let i = 0; i < m; i++)
    for (const [o, y, r] of [
      [1.04, 5.185, 0.034],
      [0.835, 5.55, 0.036],
    ])
      add(
        painted(
          new T.IcosahedronGeometry(r, 1).translate(
            (i - (m - 1) / 2) * pitch,
            y + 0.02 * (cloud(i * 3.7, y) - 0.5),
            o,
          ),
          mix(0xfffaf0, 0xddd3c4, cloud(i * 1.9, o * 7)),
        ),
      )
  // Flat tiles run back from the lip under the roses.
  slope(0.86, 5.5, 0.72, roofAt(0.72), 0xd5cbbb)
  slope(
    0.72,
    roofAt(0.72),
    -0.9,
    roofAt(-0.9),
    (x, _y, z) => mix(0xd9cfbf, 0xa79d8c, cloud(x * 3, z * 5)),
    40,
  )
  return fuse(...parts)
}
