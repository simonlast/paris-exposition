import * as T from 'three'
import type { Form, XYZ } from '../../cours/form.ts'

// Painting on plaster. A chart carries two wall coordinates and a height
// above the wall into space, so the same border runs along a flat front and
// round a corner. Every face is turned to look out of its wall.
export type Chart = (a: number, b: number, h: number) => XYZ
export type Point = readonly [number, number]

const p0 = new T.Vector3(),
  p1 = new T.Vector3(),
  p2 = new T.Vector3(),
  out = new T.Vector3()
export function face(f: Form, points: XYZ[], towards: T.Vector3) {
  p0.set(...points[0])
  p1.set(...points[1]).sub(p0)
  p2.set(...points[2]).sub(p0)
  if (points.length > 3 && p1.clone().cross(p2).lengthSq() < 1e-12) p2.set(...points[3]).sub(p0)
  if (p1.cross(p2).dot(towards) < 0) points = [...points].reverse()
  for (let i = 2; i < points.length; i++) f.tri(points[0], points[i - 1], points[i])
}
const outward = (chart: Chart, a: number, b: number) => {
  const [x, y, z] = chart(a, b, 0),
    [X, Y, Z] = chart(a, b, 0.1)
  return out.set(X - x, Y - y, Z - z)
}

export function fill(f: Form, chart: Chart, points: Point[], h = 0.008) {
  const shape = points.map(([a, b]) => new T.Vector2(a, b))
  if (T.ShapeUtils.isClockWise(shape)) shape.reverse()
  for (const tri of T.ShapeUtils.triangulateShape(shape, [])) {
    const [a, b, c] = tri.map((i) => shape[i])
    face(
      f,
      [a, b, c].map((p) => chart(p.x, p.y, h)),
      outward(chart, a.x, a.y),
    )
  }
}
// Area between two curves over a, in upright strips that follow a bend.
export function between(
  f: Form,
  chart: Chart,
  from: number,
  to: number,
  n: number,
  low: (t: number) => number,
  high: (t: number) => number,
  h = 0.008,
) {
  for (let i = 0; i < n; i++) {
    const [t, u] = [i / n, (i + 1) / n],
      a = from + (to - from) * t,
      b = from + (to - from) * u
    face(
      f,
      [chart(a, low(t), h), chart(b, low(u), h), chart(b, high(u), h), chart(a, high(t), h)],
      outward(chart, a, low(t)),
    )
  }
}
// One brush line. The width may swell and taper along its length.
export function stroke(
  f: Form,
  chart: Chart,
  points: Point[],
  width: number | ((t: number) => number),
  h = 0.013,
) {
  const n = points.length - 1
  const closed = Math.hypot(points[0][0] - points[n][0], points[0][1] - points[n][1]) < 1e-6
  const edge = points.map(([a, b], i) => {
    const q = points[i + 1] ?? (closed ? points[1] : points[i]),
      r = points[i - 1] ?? (closed ? points[n - 1] : points[i])
    const dir = (p: Point, o: Point) => {
      const l = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1
      return [(p[0] - o[0]) / l, (p[1] - o[1]) / l]
    }
    const u = dir(q, points[i]),
      v = dir(points[i], r)
    const t = [u[0] + v[0], u[1] + v[1]],
      l = Math.hypot(t[0], t[1]) || 1
    const [nx, ny] = [-t[1] / l, t[0] / l]
    // Keep the line's width through a corner.
    const lean = Math.max(0.45, l / ((Math.hypot(...u) || 0) + (Math.hypot(...v) || 0) || 1))
    const w = (typeof width === 'number' ? width : width(i / n)) / 2 / lean
    return [
      [a + nx * w, b + ny * w],
      [a - nx * w, b - ny * w],
    ]
  })
  for (let i = 0; i < n; i++) {
    const [a, b] = edge[i],
      [c, d] = edge[i + 1]
    face(
      f,
      [a, b, d, c].map(([x, y]) => chart(x, y, h)),
      outward(chart, points[i][0], points[i][1]),
    )
  }
}
export const curve = (n: number, at: (t: number) => Point) =>
  Array.from({ length: n + 1 }, (_, i) => at(i / n))
export const oval = (x: number, y: number, rx: number, ry: number, n = 20, from = 0, to = 1) =>
  curve(n, (t) => {
    const a = 2 * Math.PI * (from + (to - from) * t)
    return [x + rx * Math.cos(a), y + ry * Math.sin(a)]
  })

// Smooth surface over a grid. `towards` picks the visible side.
export function sheet(
  f: Form,
  nu: number,
  nv: number,
  at: (u: number, v: number) => XYZ,
  towards: (p: T.Vector3) => T.Vector3,
  colour?: (u: number, v: number) => number | T.Color,
  // Place in a picture of the point u, v of face i, j.
  picture?: (u: number, v: number, i: number, j: number) => Point,
) {
  const e = 1e-3
  const point = (u: number, v: number) => new T.Vector3(...at(u, v))
  const grid = Array.from({ length: (nu + 1) * (nv + 1) }, (_, k) => {
    const u = (k % (nu + 1)) / nu,
      v = Math.floor(k / (nu + 1)) / nv
    const p = point(u, v)
    const along = point(Math.min(1, u + e), v).sub(point(Math.max(0, u - e), v)),
      up = point(u, Math.min(1, v + e)).sub(point(u, Math.max(0, v - e)))
    const n = along.cross(up).normalize()
    if (n.dot(towards(p)) < 0) n.negate()
    return { p, n, u, v }
  })
  const tint = new T.Color()
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const [a, b, c, d] = [
        j * (nu + 1) + i,
        j * (nu + 1) + i + 1,
        (j + 1) * (nu + 1) + i + 1,
        (j + 1) * (nu + 1) + i,
      ].map((k) => grid[k])
      if (colour) f.paint(tint.set(colour((i + 0.5) / nu, (j + 0.5) / nv)).getHex())
      for (const [x, y, z] of [
        [a, b, c],
        [a, c, d],
      ]) {
        const g = y.p.clone().sub(x.p).cross(z.p.clone().sub(x.p))
        const flip = g.dot(x.n.clone().add(y.n).add(z.n)) < 0
        const [q, r] = flip ? [z, y] : [y, z]
        const spot = (k: { u: number; v: number }) => picture!(k.u, k.v, i, j)
        f.tri(
          x.p.toArray(),
          q.p.toArray(),
          r.p.toArray(),
          [x.n, q.n, r.n],
          picture && [...spot(x), ...spot(q), ...spot(r)],
        )
      }
    }
}
