import * as T from 'three'
import type { Form, XYZ } from '../cours/form.ts'

export const both = [-1, 1] as const
export const paint = {
  blue: 0x92adcd,
  deep: 0x6f8fb9,
  navy: 0x3b4866,
  white: 0xe9e4d6,
  cream: 0xe0d8bc,
  yellow: 0xdcc878,
  felt: 0xa99c8a,
  roll: 0x9a7f6c,
  black: 0x2f2d2c,
  green: 0x5f8f69,
  red: 0xb0553c,
}

// Rows of points joined by a smooth skin. Every row has the same count, and
// runs anticlockwise seen from above when it closes round a roof.
export function skin(f: Form, rows: XYZ[][], closed = false) {
  const n = rows[0].length,
    m = rows.length
  const at = (i: number, j: number) => {
    const p = rows[Math.max(0, Math.min(m - 1, i))]
    return p[closed ? (j + n) % n : Math.max(0, Math.min(n - 1, j))]
  }
  const normal = (i: number, j: number) => {
    const [a, b, c, d] = [at(i, j - 1), at(i, j + 1), at(i - 1, j), at(i + 1, j)]
    const along = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const up = new T.Vector3(d[0] - c[0], d[1] - c[1], d[2] - c[2])
    return along.cross(up).normalize()
  }
  const span = (a: XYZ, b: XYZ) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  let v = 0
  for (let i = 1; i < m; i++) {
    const rise = span(rows[i - 1][0], rows[i][0])
    let u = 0
    for (let j = 0; j < (closed ? n : n - 1); j++) {
      const a = at(i - 1, j),
        b = at(i - 1, j + 1),
        c = at(i, j + 1),
        d = at(i, j)
      const w = Math.max(span(a, b), span(d, c))
      const [A, B, C, D] = [normal(i - 1, j), normal(i - 1, j + 1), normal(i, j + 1), normal(i, j)]
      f.tri(a, b, c, [A, B, C], [u, v, u + w, v, u + w, v + rise])
      f.tri(a, c, d, [A, C, D], [u, v, u + w, v + rise, u, v + rise])
      u += w
    }
    v += rise
  }
}
// A roof of felt laid over a soft form. Each step shrinks the outline towards
// the middle: how far it goes in, in parts of the whole, out in metres, and y.
export function cap(
  f: Form,
  outline: readonly (readonly number[])[],
  middle: readonly number[],
  steps: readonly (readonly [inward: number, out: number, y: number])[],
  dent = 0,
) {
  const line = [...outline].reverse()
  skin(
    f,
    steps.map(([inward, out, y], i) =>
      line.map(([x, z], j) => {
        const dx = x - middle[0],
          dz = z - middle[1],
          r = Math.hypot(dx, dz)
        const k = 1 - inward + out / r
        const lump = dent * Math.sin(j * 1.9 + i * 0.7) * Math.sin(j * 0.73 + i * 2.1)
        return [middle[0] + dx * k, y + lump, middle[1] + dz * k] as const
      }),
    ),
    true,
  )
}
// Clockwise from above: rounded box, with n points to a corner.
export function rounded(l: number, r: number, far: number, near: number, c: number, n = 6) {
  const out: [number, number][] = []
  const corners = [
    [r - c, far + c, -90],
    [r - c, near - c, 0],
    [l + c, near - c, 90],
    [l + c, far + c, 180],
  ]
  for (let k = 0; k < 4; k++) {
    const [x, z, a] = corners[k]
    for (let i = 0; i <= n; i++) {
      const t = ((a + (90 * i) / n) * Math.PI) / 180
      out.push([x + c * Math.cos(t), z + c * Math.sin(t)])
    }
    // Straight sides need points too, so that felt can sag along them.
    const [X, Z, b] = corners[(k + 1) % 4],
      t = (b * Math.PI) / 180
    const [p, q] = out[out.length - 1],
      e = X + c * Math.cos(t),
      g = Z + c * Math.sin(t),
      m = Math.floor(Math.hypot(e - p, g - q) / 0.9)
    for (let i = 1; i < m; i++) out.push([p + ((e - p) * i) / m, q + ((g - q) * i) / m])
  }
  return out
}
// Level slab over an outline that runs clockwise from above.
export function deck(
  f: Form,
  outline: readonly (readonly number[])[],
  y0: number,
  y1: number,
  ceiling = false,
) {
  const flat = T.ShapeUtils.triangulateShape(
    outline.map(([x, z]) => new T.Vector2(x, z)),
    [],
  )
  const p = (i: number, y: number): XYZ => [outline[i][0], y, outline[i][1]]
  for (const [a, b, c] of flat) {
    const [A, B, C] = [outline[a], outline[b], outline[c]]
    const turn = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0
    const [q, r] = turn ? [c, b] : [b, c]
    if (y1 > y0 || !ceiling) f.tri(p(a, y1), p(q, y1), p(r, y1))
    if (ceiling) f.tri(p(a, y0), p(r, y0), p(q, y0))
  }
  if (y1 > y0)
    for (let i = 0; i < outline.length; i++) {
      const j = (i + 1) % outline.length
      f.quad(p(j, y0), p(i, y0), p(i, y1), p(j, y1))
    }
}
// White pickets with round heads on two rails, facing +z.
export function pickets(
  f: Form,
  l: number,
  r: number,
  h: number,
  pitch = 0.17,
  w = 0.085,
  colour = paint.white,
) {
  const n = Math.round((r - l) / pitch)
  for (let i = 0; i <= n; i++) {
    const x = l + ((r - l) * i) / n,
      t = h * f.vary(0.012)
    f.use('wood', colour, f.vary(0.04))
    const head = Array.from({ length: 7 }, (_, k) => {
      const a = (k * Math.PI) / 6
      return [x + (w / 2) * Math.cos(a), t - w / 2 + (w / 2) * Math.sin(a)]
    })
    f.slab([[x - w / 2, 0.03], [x + w / 2, 0.03], ...head], 0, 0.028, [], true)
  }
  f.use('wood', colour, 0.97)
  for (const y of [0.17, h - 0.24]) f.box((l + r) / 2, y, -0.02, r - l + w, 0.075, 0.035, 0.004)
}
// Board cut to an outline and painted one colour, 18 mm thick.
export function cut(f: Form, colour: number, points: number[][], z = 0, depth = 0.018) {
  f.use('wood', colour)
  f.slab(points, z, depth, [], true)
}
// Hoops of iron wire along the edge of a lawn.
export function hoops(f: Form, line: readonly (readonly number[])[], h = 0.17, pitch = 0.2) {
  f.use('metal', 0x4b4c46)
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1],
      [c, d] = line[i],
      l = Math.hypot(c - a, d - b),
      n = Math.max(1, Math.round(l / pitch))
    for (let k = 0; k < n; k++) {
      const p = (t: number, y: number): XYZ => [
        a + ((c - a) * (k + t * 1.45)) / n,
        y,
        b + ((d - b) * (k + t * 1.45)) / n,
      ]
      f.tube(
        [
          p(0, -0.02),
          p(0.06, 0.62 * h),
          p(0.28, 0.95 * h),
          p(0.5, h),
          p(0.72, 0.95 * h),
          p(0.94, 0.62 * h),
          p(1, -0.02),
        ],
        0.005,
        3,
      )
    }
  }
}
export function smooth(points: readonly (readonly number[])[], times = 2, open = false) {
  let p = points.map((q) => [...q])
  for (let k = 0; k < times; k++) {
    const next: number[][] = open ? [p[0]] : []
    for (let i = 0; i < p.length - (open ? 1 : 0); i++) {
      const a = p[i],
        b = p[(i + 1) % p.length]
      next.push(
        a.map((v, m) => 0.75 * v + 0.25 * b[m]),
        a.map((v, m) => 0.25 * v + 0.75 * b[m]),
      )
    }
    if (open) next.push(p[p.length - 1])
    p = next
  }
  return p
}
