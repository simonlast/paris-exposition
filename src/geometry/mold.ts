import * as T from 'three'
import { smooth } from './normals.ts'

type XYZ = [number, number, number]
const tau = Math.PI * 2
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
// Loft solid sections and swept wire in entrance coordinates. Collect by
// finish so the bent returns, metal ties and door furniture share draw calls.
export class Mold {
  p: number[] = []
  indices: number[] = []
  vertex(q: T.Vector3) {
    this.p.push(q.x, q.y, q.z)
    return this.p.length / 3 - 1
  }
  span(n: number, at: (i: number) => [T.Vector3, T.Vector3], reverse = false) {
    for (let i = 0; i <= n; i++) {
      const [a, b] = at(i)
      const j = this.vertex(reverse ? b : a)
      this.vertex(reverse ? a : b)
      if (i) this.indices.push(j - 2, j, j + 1, j - 2, j + 1, j - 1)
    }
  }
  cord(points: T.Vector3[], r: number, sides = 6) {
    const closed = points[0].distanceToSquared(points[points.length - 1]) < 1e-12
    let u = V(0, 0, 1)
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        t = points[i + 1] ?? (closed ? points[1] : p),
        b = points[i - 1] ?? (closed ? points.at(-2)! : p)
      const d = t.clone().sub(b).normalize()
      if (Math.abs(d.dot(u)) > 0.99) u = V(1, 0, 0)
      const v = d.clone().cross(u).normalize()
      u = v.clone().cross(d)
      const j = this.p.length / 3
      for (let k = 0; k < sides; k++) {
        const a = (tau * k) / sides
        this.vertex(
          p
            .clone()
            .addScaledVector(u, r * Math.cos(a))
            .addScaledVector(v, r * Math.sin(a)),
        )
        const p0 = j + k,
          p1 = j + ((k + 1) % sides)
        if (i) this.indices.push(p0 - sides, p1 - sides, p1, p0 - sides, p1, p0)
      }
    }
  }
  line(points: XYZ[], r: number, sides?: number) {
    this.cord(
      points.map((v) => V(...v)),
      r,
      sides,
    )
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setIndex(this.indices)
    const normal = smooth(
      g.attributes.position.array as Float32Array,
      g.index!.array as Uint16Array | Uint32Array,
    )
    g.setAttribute('normal', new T.BufferAttribute(normal, 3))
    return g
  }
}
export const layer = (m: Map<number, Mold>, colour: number) => {
  let b = m.get(colour)
  if (!b) {
    b = new Mold()
    m.set(colour, b)
  }
  return b
}
