import * as T from 'three'
import { both } from './kit.ts'
// Fixed sprays on a rounded dome, with a steep side down to the clipped
// underside. One shared crown and the same leaf material as the avenue.
export function clippedCrown() {
  const xyz: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    color: number[] = [],
    bend: number[] = [],
    index: number[] = []
  const up = new T.Vector3(0, 1, 0)
  const count = 219
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996
    const t = (i + 0.5) / count
    const b = t * 2.06 - 0.52
    const side = new T.Vector3(Math.cos(a), 0, Math.sin(a))
    const radial = 0.417 * Math.cos(Math.max(b, 0)) + 0.014 * Math.sin(8.32 * i)
    const center = side.clone().multiplyScalar(radial)
    center.y = b < 0 ? 0.37 + b * 0.525 : 0.37 + 0.542 * Math.sin(b)
    const n = side.clone().multiplyScalar(Math.cos(b)).addScaledVector(up, Math.sin(b))
    const across = new T.Vector3().crossVectors(side, up).applyAxisAngle(n, 1.53 * i)
    const along = new T.Vector3()
      .crossVectors(across, n)
      .applyAxisAngle(across, 0.78 * Math.cos(0.57 * i))
    const r = 0.114 + 0.027 * Math.sin(2.94 * i)
    const k = xyz.length / 3
    for (const j of both)
      for (const s of both) {
        const tip = center
          .clone()
          .addScaledVector(across, r * s)
          .addScaledVector(along, r * j)
        const light = 0.62 + 0.23 * Math.sin(i * 4.63) + 0.4 * tip.y
        xyz.push(tip.x, tip.y, tip.z)
        normal.push(n.x, n.y, n.z)
        color.push(light, light, light)
        uv.push((i % 4 === 0 ? 0.25 : 0.75) + s * 0.244, 0.75 + j * 0.244)
        bend.push(0, 0, 0, j === 1 ? 0.1 : 0)
      }
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  const g = new T.BufferGeometry()
  for (const [name, data, size] of [
    ['position', xyz, 3],
    ['normal', normal, 3],
    ['uv', uv, 2],
    ['color', color, 3],
    ['bend', bend, 4],
  ] as const)
    g.setAttribute(name, new T.Float32BufferAttribute(data, size))
  g.setIndex(index)
  g.computeBoundingSphere()
  g.boundingSphere!.radius += 0.02
  return g
}
