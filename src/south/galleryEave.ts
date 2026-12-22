// The eave shared by the long galleries and the tower entrances, one bay of
// 6.36 m: a pierced beam, an orange soffit, dark brackets with small lamps, a
// terracotta fascia and a lip of white tiles set with bulbs. A45489 shows all
// of it, A45594S and A45557S the bulbs against the sky. The post line is z = 0.
import * as T from 'three'
import { both } from '../kit.ts'
import { fuse, painted, sheet, slab, turned, type V3 } from '../southKit.ts'
import { cloud, lamps, mix } from './plumet.ts'

export function awning() {
  const parts: T.BufferGeometry[] = [],
    L = 6.36,
    n = 14
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  // The web between the chords: tall ovals, with curved triangles above and
  // below each joint, so that only thin bars are left.
  add(slab(0, 4.86, 0, L, 0.16, 0.34, 0x4b4742), slab(0, 5.5, 0, L, 0.05, 0.2, 0x46423d))
  const web = new T.Shape(),
    w = (L - 0.36) / n,
    h = 0.49
  web.moveTo(-L / 2, 0)
  web.lineTo(L / 2, 0)
  web.lineTo(L / 2, h)
  web.lineTo(-L / 2, h)
  web.closePath()
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w,
      y = h / 2
    const oval = new T.Path()
    oval.moveTo(x - 0.07, y - 0.205)
    oval.lineTo(x + 0.07, y - 0.205)
    oval.quadraticCurveTo(x + 0.155, y - 0.11, x + 0.16, y)
    oval.quadraticCurveTo(x + 0.155, y + 0.11, x + 0.07, y + 0.205)
    oval.lineTo(x - 0.07, y + 0.205)
    oval.quadraticCurveTo(x - 0.155, y + 0.11, x - 0.16, y)
    oval.quadraticCurveTo(x - 0.155, y - 0.11, x - 0.07, y - 0.205)
    web.holes.push(oval)
    if (!i) continue
    for (const j of both) {
      const tip = new T.Path(),
        c = x - w / 2
      tip.moveTo(c - 0.105, y + j * 0.21)
      tip.lineTo(c + 0.105, y + j * 0.21)
      tip.quadraticCurveTo(c + 0.035, y + j * 0.15, c, y + j * 0.065)
      tip.quadraticCurveTo(c - 0.035, y + j * 0.15, c - 0.105, y + j * 0.21)
      web.holes.push(tip)
    }
  }
  add(painted(new T.ExtrudeGeometry(web, { depth: 0.05, curveSegments: 4, bevelEnabled: false }).translate(0, 5.01, -0.02), 0x5a5650))
  // A plain block over each post.
  for (const i of both) add(slab(i * (L / 2 - 0.1), 5.0, 0, 0.2, 0.5, 0.16, 0x55504a))
  const slope = (
    o: number,
    y: number,
    O: number,
    Y: number,
    paint: number | ((x: number, y: number, z: number) => number),
    n = 1,
  ) => add(sheet(n, 1, (u, v): V3 => [(u - 0.5) * L, y + (Y - y) * v, o + (O - o) * v], paint))
  // Soffit in burnt orange, a pale fillet, then brackets in the fascia's shadow.
  slope(0.06, 5.52, 0.9, 5.1, (x, y) => mix(0xb9743f, 0xa6632f, cloud(x * 1.3, y * 4)), 24)
  slope(0.9, 5.1, 0.9, 5.07, 0x3d2c22)
  slope(0.9, 5.07, 0.94, 5.05, 0xa08468)
  slope(0.94, 5.05, 1.34, 5.0, 0x352c26)
  const tips: V3[] = []
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (L / n)
    const q = new T.Shape()
    q.moveTo(0.94, 5.06)
    q.lineTo(0.94, 5.0)
    q.quadraticCurveTo(1.1, 4.99, 1.2, 4.93)
    q.quadraticCurveTo(1.25, 4.89, 1.31, 4.89)
    q.lineTo(1.31, 5.03)
    q.closePath()
    const b = new T.ExtrudeGeometry(q, { depth: 0.1, curveSegments: 5, bevelEnabled: false })
    add(painted(b.translate(0, 0, -0.05).rotateY(-Math.PI / 2).translate(x, 0, 0), 0x3f342c))
    tips.push([x, 4.87, 1.255])
  }
  add(lamps(tips, 0.028, 0xc9bca6))
  // Fascia of terracotta slabs, their joints left open.
  add(slab(0, 4.86, 1.345, L, 0.19, 0.015, 0x3a2219))
  for (let i = 0; i < 2 * n; i++) {
    const t = cloud(i * 3.1, 2)
    add(slab((i - n + 0.5) * (L / 2 / n), 4.86, 1.36, L / 2 / n - 0.02, 0.19, 0.03, mix(0xb28d7a, 0xcdae9b, t)))
  }
  // Brown cornice in three fillets.
  slope(1.375, 5.05, 1.41, 5.08, 0x4e3129)
  slope(1.41, 5.08, 1.41, 5.12, 0x7a5244)
  slope(1.41, 5.12, 1.44, 5.14, 0x452b24)
  slope(1.44, 5.14, 1.47, 5.19, 0x74503f)
  slope(1.47, 5.19, 1.44, 5.2, 0x3f2822)
  // White tiles. The lip rolls over in two short courses, then the slope runs
  // back in larger ones. Every tile sits a little differently.
  const lip = 40
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < lip; i++) {
      const t = cloud(i * 2.3 + 9 * k, k * 5.1),
        x = (i - (lip - 1) / 2 + 0.5 * k) * (L / lip)
      if (x > L / 2) continue
      const tile = new T.BoxGeometry(L / lip - 0.016, 0.105, 0.03).rotateX(k ? -0.95 : -0.25).rotateZ(0.05 * (t - 0.5))
      add(painted(tile.translate(x, (k ? 5.325 : 5.245) + 0.012 * t, (k ? 1.46 : 1.5) + 0.02 * t), mix(0xfffaf0, 0xdcd2c2, t * t)))
    }
  slope(1.46, 5.19, 1.44, 5.33, 0x6d6457)
  const m = 28,
    courses = 6
  for (let k = 0; k < courses; k++)
    for (let i = 0; i < m; i++) {
      const t = cloud(i * 2.7 + k, k * 3.3),
        x = (i - (m - 1) / 2 + 0.5 * (k % 2)) * (L / m)
      if (x > L / 2) continue
      const z = 1.42 - k * 0.39,
        y = 5.27 + k * 0.122 + 0.012 * t
      const tile = new T.BoxGeometry(L / m - 0.014, 0.024, 0.45).rotateX(0.302)
      add(painted(tile.translate(x, y + 0.075, z - 0.22), mix(0xf6f0e4, 0xcfc4b3, t)))
    }
  slope(1.44, 5.2, -0.9, 5.9, 0x8f8577)
  // Glass bulbs stand on the lip in dark sockets, a few of them askew.
  const bulbs: V3[] = []
  for (let i = 0; i < 2 * n; i++) {
    const x = (i - n + 0.5) * (L / 2 / n) + 0.012 * Math.sin(i * 7)
    add(turned([[0, 5.2], [0.014, 5.2], [0.013, 5.235], [0, 5.24]], 6, 0x6b6055).translate(x, 0, 1.525))
    bulbs.push([x, 5.36, 1.5])
  }
  for (const [x, y, z] of bulbs)
    add(painted(new T.SphereGeometry(0.02, 6, 5).scale(1, 1.25, 1).translate(x, y, z), 0xfffdf6))
  return fuse(...parts)
}
