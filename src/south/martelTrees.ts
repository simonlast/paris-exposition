// The four concrete trees by Jan and Joël Martel in Mallet-Stevens's garden,
// on the two lawns north of Roubaix. A45557S shows two of them edge on and gives
// the heights of the upper tiers; the air photograph of May 1925 gives the four
// places and the reach. The way the slabs meet the trunk follows the brothers'
// own wooden model. The lowest tier and the far sides are inferred from it.
import * as T from 'three'
import { lawn } from '../gardens.ts'
import { box, relief } from '../kit.ts'
import { trees } from './roubaixSites.ts'
import { fuse, painted, slab, type V3 } from '../southKit.ts'
import { cloud, mix } from './plumet.ts'

const cement = (x: number, y: number, z: number) => {
  const run = cloud(x * 9 + z * 7, y * 0.8)
  return mix(0xcfc9bd, 0xf4f0e6, 0.35 + 0.5 * cloud(x * 3 + z * 2, y * 4) + 0.3 * run)
}
// A cast slab between four corners, 5 cm thick.
function cast(corners: V3[], thick = 0.05) {
  const p = corners.map((c) => new T.Vector3(...c))
  const n = p[1]
    .clone()
    .sub(p[0])
    .cross(p[3].clone().sub(p[0]))
    .normalize()
    .multiplyScalar(thick / 2)
  const top = p.map((c) => c.clone().add(n)),
    foot = p.map((c) => c.clone().sub(n))
  const at: number[] = []
  const face = (a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3) => {
    for (const q of [a, b, c, a, c, d]) at.push(q.x, q.y, q.z)
  }
  face(top[0], top[1], top[2], top[3])
  face(foot[3], foot[2], foot[1], foot[0])
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face(top[i], foot[i], foot[j], top[j])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.computeVertexNormals()
  return painted(g, cement)
}
function tree() {
  const parts: T.BufferGeometry[] = [slab(0, 0, 0, 1.1, 0.12, 1.1, cement)]
  // Trunk of two crossed slabs, up to the highest tier.
  for (const turn of [0, 90])
    parts.push(slab(0, 0.1, 0, 0.46, 4.72, 0.07, cement).rotateY((turn * Math.PI) / 180))
  const tiers = [
    { y: 2.62, near: -0.55, far: 0.12, wing: 1.15, reach: 1.6 },
    { y: 3.74, near: -0.3, far: 0.1, wing: 1.3, reach: 1.95 },
    { y: 4.84, near: -0.12, far: 0.06, wing: 1.35, reach: 2.05 },
  ]
  for (let k = 0; k < 4; k++)
    for (const [i, t] of tiers.entries()) {
      // Each slab turns round the trunk like the sail of a mill: one side runs
      // out along an arm of the cross, the other falls away beside it.
      const turn = (k * Math.PI) / 2 + i * 0.05
      const c = 0.05
      parts.push(
        cast([
          [c, t.y, c],
          [t.wing, t.y + t.far * 0.5, c],
          [t.reach * 0.86, t.y + t.far, t.reach * 0.52],
          [c + 0.08, t.y + t.near, t.wing * 0.72],
        ]).rotateY(-turn),
      )
      // Upright slabs widen from the trunk towards the tier above them.
      const foot = i ? tiers[i - 1].y + 0.04 : 1.7
      if (k % 2 === i % 2 || i === 2)
        parts.push(
          cast([
            [0.2, foot, 0],
            [0.74 - 0.1 * (k % 2), t.y - 0.03, 0],
            [0.02, t.y - 0.03, 0],
            [0.02, foot, 0],
          ]).rotateY(-(k * Math.PI) / 2),
        )
    }
  return fuse(...parts)
}

// French colours hanging still from a mast on the roof behind the lawns.
function colours() {
  const hang = (u: number, v: number): V3 => [
    0.04 + 0.3 * u * (0.75 + 0.35 * v) + 0.03 * Math.sin(v * 9 + 4 * u),
    -3.3 * v,
    0.07 * Math.sin(u * 13 + v * 3) * (0.4 + v),
  ]
  const g = new T.PlaneGeometry(1, 1, 18, 30),
    p = g.attributes.position,
    ink = new Float32Array(p.count * 3),
    tone = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5,
      v = 0.5 - p.getY(i)
    p.setXYZ(i, ...hang(u, v))
    tone.setHex(v + 0.12 * u < 0.36 ? 0x2c3f74 : v + 0.12 * u < 0.68 ? 0xe9e5da : 0xa8322f)
    ink.set([tone.r, tone.g, tone.b], 3 * i)
  }
  g.setAttribute('color', new T.BufferAttribute(ink, 3))
  g.computeVertexNormals()
  const back = g.clone()
  back.index!.array.reverse()
  const n = back.attributes.normal
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i))
  return fuse(g, back)
}

export function martelTrees() {
  // The southern of the two lawns in the air photograph. The northern one lies
  // before pavilion 18 and is laid there.
  lawn(23.7, 339.95, 15.6, 6.3)
  for (const [i, [x, z]] of trees.entries())
    relief('martel-tree', tree, x, 0, z, 1, 1, 1, 0xffffff, i * 90 + (x > 24 ? 0 : 180))
  box(30, 6.4, 315.4, 0.09, 5.85, 0.09, 0xd9d4c8)
  relief('martel-flag', colours, 30.02, 11.95, 315.4, 1, 1, 1, 0xffffff)
}
