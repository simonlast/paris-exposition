import * as T from 'three'
import type { Form, XYZ } from '../cours/form.ts'

// The pavilion has its own set of finishes on the shared casting form.
export type ItalianFinish = StreetFinish | HallFinish
export type StreetFinish =
  | 'travertine'
  | 'marble'
  | 'brick'
  | 'tile'
  | 'cipollino'
  | 'walnut'
  | 'bronze'
  | 'gilt'
  | 'iron'
  | 'shade'
// Finishes of the entrance hall, which has its own light.
export type HallFinish =
  | 'plaster'
  | 'frieze'
  | 'carrara'
  | 'sienna'
  | 'inlay'
  | 'gilded'
  | 'voussoir'
  | 'tiles'
  | 'bowl'
  | 'pool'
  | 'glaze'
  | 'glow'
  | 'olive'
  | 'velvet'
  | 'patina'
  | 'silver'
  | 'gold'
export type Mason = Omit<Form, 'use' | 'parts' | 'geometry' | 'finish'> & {
  use(finish: ItalianFinish, colour?: number, scale?: number): Mason
  geometry(finish: ItalianFinish): { geometry: T.BufferGeometry; matrix: T.Matrix4 }
  parts: Map<ItalianFinish, unknown>
}
export type Point = readonly [number, number]

// Plan offset at each corner of a path, mitred. Outward lies to the right of
// a path that runs along the front with increasing x.
function mitres(path: Point[], closed: boolean) {
  const n = path.length
  const out = (i: number): Point => {
    const [a, b] = [path[i], path[(i + 1) % n]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
  }
  return path.map((_, i): Point => {
    const before = i > 0 || closed ? out((i + n - 1) % n) : out(i)
    const after = i < n - 1 || closed ? out(i) : before
    const k = 1 + before[0] * after[0] + before[1] * after[1]
    return [(before[0] + after[0]) / k, (before[1] + after[1]) / k]
  })
}
// Run a moulding along a plan path. The section is [projection, height] from
// the bottom upwards. Neighbouring facets under 35° share a normal.
export function run(f: Mason, path: Point[], section: Point[], closed = false) {
  const corners = mitres(path, closed)
  const faces = section.slice(1).map(([o, y], j) => {
    const [p, q] = section[j]
    const l = Math.hypot(o - p, y - q) || 1
    return [(y - q) / l, -(o - p) / l]
  })
  const blend = (j: number, k: number) => {
    const a = faces[j],
      b = faces[k]
    if (!b || a[0] * b[0] + a[1] * b[1] < 0.82) return a
    const l = Math.hypot(a[0] + b[0], a[1] + b[1])
    return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]
  }
  let along = 0
  const last = closed ? path.length : path.length - 1
  for (let i = 0; i < last; i++) {
    const k = (i + 1) % path.length
    const [a, b] = [path[i], path[k]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const nx = -(b[1] - a[1]) / l,
      nz = (b[0] - a[0]) / l
    const at = (e: number, [o, y]: Point): XYZ => [
      path[e][0] + corners[e][0] * o,
      y,
      path[e][1] + corners[e][1] * o,
    ]
    // Metres along the wall, kept true through the mitre.
    const chart = (p: XYZ) => along + ((p[0] - a[0]) * (b[0] - a[0]) + (p[2] - a[1]) * (b[1] - a[1])) / l
    let rise = section[0][1]
    for (let j = 0; j < faces.length; j++) {
      const p = section[j],
        q = section[j + 1]
      const [lo, hi] = [blend(j, j - 1), blend(j, j + 1)]
      const normal = ([o, y]: number[]) => new T.Vector3(nx * o, y, nz * o)
      const [A, B, C, D] = [at(i, p), at(k, p), at(k, q), at(i, q)]
      const next = rise + Math.hypot(q[0] - p[0], q[1] - p[1])
      const [n, m] = [normal(lo), normal(hi)]
      f.tri(A, B, C, [n, n, m], [chart(A), rise, chart(B), rise, chart(C), next])
      f.tri(A, C, D, [n, m, m], [chart(A), rise, chart(C), next, chart(D), next])
      rise = next
    }
    along += l
  }
}
// Close the end of a run that stops against nothing.
export function cap(f: Mason, x: number, z: number, section: Point[], side: 1 | -1, base = 0) {
  const outline = [...section.map(([o, y]) => [o, y]), [base, section.at(-1)![1]], [base, section[0][1]]]
  const shape = outline.map(([o, y]) => new T.Vector2(o, y))
  const list = T.ShapeUtils.isClockWise(shape) ? shape.reverse() : shape
  for (const tri of T.ShapeUtils.triangulateShape(list, [])) {
    const [a, b, c] = tri.map((i): XYZ => [x, list[i].y, z + list[i].x])
    if (side < 0) f.tri(a, b, c)
    else f.tri(a, c, b)
  }
}
// Repeat an ornament at an even pitch along every edge of a path.
export function along(
  f: Mason,
  path: Point[],
  y: number,
  projection: number,
  pitch: number,
  fn: (n: number) => void,
  closed = false,
) {
  const corners = mitres(path, closed)
  const last = closed ? path.length : path.length - 1
  let n = 0
  for (let i = 0; i < last; i++) {
    const k = (i + 1) % path.length
    const p = (e: number) => [
      path[e][0] + corners[e][0] * projection,
      path[e][1] + corners[e][1] * projection,
    ]
    const [a, b] = [p(i), p(k)]
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dx, dz)
    if (l < pitch * 0.6) continue
    const count = Math.max(1, Math.round(l / pitch))
    const turn = (Math.atan2(dz, dx) * 180) / Math.PI
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count
      f.at(a[0] + dx * t, y, a[1] + dz * t, turn, () => fn(n++))
    }
  }
}
// Rounded lobe on a plane, for eggs, bosses and studs. Half extents.
export function lobe(
  f: Mason,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  n = 8,
  m = 3,
) {
  const point = (i: number, j: number): { p: XYZ; n: T.Vector3 } => {
    const a = (i * 2 * Math.PI) / n,
      b = (j * Math.PI) / 2 / m
    const [c, s, o] = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]
    return { p: [x + w * c, y + h * s, z + d * o], n: new T.Vector3(c / w, s / h, o / d).normalize() }
  }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const [a, b, c, e] = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)]
      f.tri(a.p, b.p, c.p, [a.n, b.n, c.n])
      if (j < m - 1) f.tri(a.p, c.p, e.p, [a.n, c.n, e.n])
    }
}
export const arc = (x: number, y: number, r: number, from: number, to: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  })
// Quarter curves for sections. A cavetto hollows, an ovolo swells.
export const curve = (a: Point, b: Point, bend: number, n = 5): Point[] => {
  const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bend,
    my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend
  return Array.from({ length: n + 1 }, (_, i): Point => {
    const t = i / n,
      s = 1 - t
    return [s * s * a[0] + 2 * s * t * mx + t * t * b[0], s * s * a[1] + 2 * s * t * my + t * t * b[1]]
  })
}
