import * as T from 'three'
import type { Form, XYZ } from '../cours/form.ts'

export const both = [-1, 1] as const
export const paint = {
  blue: 0xa3b3c8,
  deep: 0x8a9cb9,
  navy: 0x424c61,
  white: 0xe9e4d6,
  cream: 0xe0d8bc,
  yellow: 0xd9ca8c,
  felt: 0xa99c8a,
  roll: 0x9a7f6c,
  black: 0x2f2d2c,
  green: 0x6d8f72,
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
    f.standing(() => f.slab([[x - w / 2, 0.03], [x + w / 2, 0.03], ...head], 0, 0.028, [], true))
  }
  f.use('wood', colour, 0.97)
  for (const y of [0.17, h - 0.24]) f.box((l + r) / 2, y, -0.02, r - l + w, 0.075, 0.035, 0.004)
}
// Board cut to an outline and painted one colour, 18 mm thick.
export function cut(f: Form, colour: number, points: number[][], z = 0, depth = 0.018) {
  f.use('wood', colour)
  const span = (k: number) => Math.max(...points.map((p) => p[k])) - Math.min(...points.map((p) => p[k]))
  const draw = () => f.slab(points, z, depth, [], true)
  if (span(1) > span(0)) f.standing(draw)
  else draw()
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

// Dressed doll of about 1925, seated or standing, facing +z. Its height is s.
export function doll(f: Form, x: number, y: number, z: number, s: number, turn: number) {
  const pick = <V>(list: readonly V[]) => list[Math.floor(f.random() * list.length)]
  const lace = [0xeae4d6, 0xe4d9c4, 0xdcc3b4, 0xc2cbd0, 0xe8ddc0, 0xb98d7c, 0xa9b3a0]
  const coat = pick(lace),
    hair = pick([0x5a3d28, 0x8a5f34, 0x2f2926, 0xb08a4e])
  const sit = f.random() < 0.45,
    drop = sit ? 0.27 : 0
  f.at(x, y, z, turn + 40 * (f.random() - 0.5), () => {
    const ring = (list: number[][], wave = 0, lobes = 0, n = 12) =>
      f.lathe(
        0,
        0,
        list.map(([h, r]) => [(h - drop) * s, r * s]),
        n,
        wave,
        lobes,
      )
    f.use('weave', coat, f.vary(0.08))
    // Two flounces, bodice and collar.
    if (!sit) {
      ring(
        [
          [0.16, 0.17],
          [0.3, 0.125],
          [0.31, 0.15],
          [0.44, 0.09],
        ],
        0.1,
        7,
        14,
      )
      f.use('wood', 0xe0bb9c)
      for (const e of both) f.box(e * 0.045 * s, 0.03 * s, 0, 0.05 * s, 0.15 * s, 0.05 * s)
      f.use('wood', 0x4a3a30)
      for (const e of both) f.box(e * 0.045 * s, 0, 0.015 * s, 0.055 * s, 0.035 * s, 0.09 * s)
    } else {
      ring(
        [
          [0.27, 0.19],
          [0.34, 0.17],
          [0.44, 0.09],
        ],
        0.1,
        7,
        14,
      )
      f.use('wood', 0xe0bb9c)
      for (const e of both) f.box(e * 0.06 * s, 0.01 * s, 0.17 * s, 0.05 * s, 0.05 * s, 0.17 * s)
      f.use('wood', 0x4a3a30)
      for (const e of both) f.box(e * 0.06 * s, 0, 0.27 * s, 0.055 * s, 0.09 * s, 0.035 * s)
    }
    f.use('weave', coat)
    ring([
      [0.43, 0.09],
      [0.52, 0.085],
      [0.62, 0.07],
      [0.655, 0.035],
    ])
    // Arms held a little forward.
    for (const e of both) {
      const lift = 0.02 + 0.1 * f.random()
      const [a, b, c] = [
        [e * 0.075, 0.6, 0],
        [e * 0.135, 0.5, 0.03],
        [e * 0.115, 0.44 + lift, 0.11],
      ].map(([p, q, r]): XYZ => [p * s, (q - drop) * s, r * s])
      f.use('weave', coat, 0.96)
      f.tube([a, b], 0.03 * s, 6)
      f.use('wood', 0xe0bb9c)
      f.tube([b, c], 0.019 * s, 5)
    }
    // Head with painted eyes and mouth.
    f.use('wood', 0xe6c4a8)
    const globe = (r: number, from: number, to: number, n = 7) =>
      Array.from({ length: n }, (_, i) => {
        const a = from + ((to - from) * i) / (n - 1)
        return [0.77 + r * 1.08 * Math.sin(a), Math.max(0.0001, r * Math.cos(a))]
      })
    ring(
      [
        [0.64, 0.03],
        [0.68, 0.03],
      ],
      0,
      0,
      8,
    )
    ring(globe(0.1, -1.45, 1.5), 0, 0, 14)
    f.use('wood', 0x33302e)
    const h = (0.77 - drop) * s
    for (const e of both) f.box(e * 0.036 * s, h, 0.091 * s, 0.019 * s, 0.017 * s, 0.012 * s)
    f.use('wood', 0xa8493c)
    f.box(0, h - 0.052 * s, 0.083 * s, 0.026 * s, 0.01 * s, 0.012 * s)
    // Hair behind the face, then a bonnet, a bow or bare curls.
    f.at(0, 0, -0.018 * s, 0, () => {
      f.use('weave', hair)
      ring(globe(0.112, 0.35, 1.5, 5), 0.05, 9, 14)
      for (const e of both)
        f.tube(
          [
            [e * 0.095 * s, h + 0.03 * s, 0],
            [e * 0.112 * s, h - 0.04 * s, 0],
            [e * 0.1 * s, h - 0.1 * s, 0],
          ],
          0.03 * s,
          6,
        )
      const hat = f.random()
      f.use('weave', hat < 0.35 ? coat : pick(lace), 1.02)
      if (hat < 0.6)
        ring(
          [
            [0.8, 0.17],
            [0.815, 0.175],
            [0.83, 0.115],
            [0.89, 0.095],
            [0.905, 0],
          ],
          0.05,
          9,
          14,
        )
      else
        for (const e of both) f.box(e * 0.045 * s, h + 0.105 * s, 0.02 * s, 0.07 * s, 0.05 * s, 0.02 * s)
    })
  })
}
