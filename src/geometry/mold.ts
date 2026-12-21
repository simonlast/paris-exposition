import * as T from 'three'
import { smooth } from './normals.ts'

// Fresh indexed geometry with tightly packed, unnormalized Float32 positions.
// Reuse the same area-weighted normal builder as the bridge foundry.
export function setSmoothNormals(g: T.BufferGeometry) {
  const p = g.attributes.position.array as Float32Array
  const index = g.index!.array as Uint16Array | Uint32Array
  // Three's plane constructor already allocated one normal per vertex.
  // Reuse that storage while deforming a fresh grid, before the first upload.
  const n = g.attributes.normal
  if (n instanceof T.BufferAttribute && n.array instanceof Float32Array && n.itemSize === 3)
    smooth(p, index, n.array)
  else g.setAttribute('normal', new T.BufferAttribute(smooth(p, index), 3))
}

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
    const u = V(0, 0, 1),
      v = new T.Vector3(),
      d = new T.Vector3(),
      q = new T.Vector3()
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        t = points[i + 1] ?? (closed ? points[1] : p),
        b = points[i - 1] ?? (closed ? points.at(-2)! : p)
      d.subVectors(t, b).normalize()
      if (Math.abs(d.dot(u)) > 0.99) u.set(1, 0, 0)
      v.crossVectors(d, u).normalize()
      u.crossVectors(v, d)
      const j = this.p.length / 3
      for (let k = 0; k < sides; k++) {
        const a = (tau * k) / sides
        this.vertex(
          q
            .copy(p)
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
    setSmoothNormals(g)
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
