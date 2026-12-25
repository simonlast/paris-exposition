import * as T from 'three'
import type { Form } from './pen.ts'

// The letters as solids with flat faces and square edges.
export function solid(forms: Form[], back: number, front: number) {
  const position: number[] = [],
    normal: number[] = [],
    index: number[] = []
  for (const form of forms) {
    const outer = form[0].map(([x, y]) => new T.Vector2(x, y))
    const contours = [outer, ...form.slice(1).map((c) => c.map(([x, y]) => new T.Vector2(x, y)))]
    for (const [i, c] of contours.entries()) if (T.ShapeUtils.isClockWise(c) !== !!i) c.reverse()
    const start = position.length / 3
    for (const c of contours)
      for (const p of c) {
        position.push(p.x, p.y, front)
        normal.push(0, 0, 1)
      }
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(contours[0], contours.slice(1)))
      index.push(start + a, start + b, start + c)
    // Paint and shallow cutting have no sides to draw.
    if (back === front) continue
    for (const c of contours) {
      const n = c.length
      const side = c.map((p, i) => {
        const q = c[(i + 1) % n]
        return new T.Vector2(q.y - p.y, p.x - q.x).normalize()
      })
      for (let i = 0; i < n; i++) {
        const p = c[i],
          q = c[(i + 1) % n],
          a = position.length / 3
        // Shallow turns belong to a curve and share a normal.
        const at = (j: number) => {
          const s = side[(j + n) % n]
          return s.dot(side[i]) > 0.8 ? s.clone().add(side[i]).normalize() : side[i]
        }
        for (const [v, m] of [
          [p, at(i - 1)],
          [q, at(i + 1)],
        ] as const)
          for (const z of [front, back]) {
            position.push(v.x, v.y, z)
            normal.push(m.x, m.y, 0)
          }
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setIndex(index)
  return g
}
