import * as T from 'three'
import type { Form, XYZ } from '../cours/form.ts'

export const both = [-1, 1] as const
export const paint = {
  blue: 0xb9c7d5,
  deep: 0x93a8c0,
  // Undersides of the gables, the strongest blue of the village (A47188S, A47198S).
  soffit: 0x93b0cf,
  navy: 0x4b566a,
  white: 0xe9e4d6,
  cream: 0xe0d8bc,
  yellow: 0xd9ca8c,
  // Felt a summer old, soiled by soot and rain, and the roll it is drawn round (A47186S, A47198S).
  felt: 0xafa491,
  roll: 0xa88e68,
  tuck: 0x8c6c47,
  black: 0x2f2d2c,
  green: 0x6d8f72,
  red: 0xb0553c,
}

// Rows of points joined by a smooth skin. Every row has the same count, and
// runs anticlockwise seen from above when it closes round a roof.
export function skin(
  f: Form,
  rows: XYZ[][],
  closed = false,
  tone?: (row: number, column: number) => XYZ,
) {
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
    // Where corners fall together the skin lies flat.
    if (along.cross(up).lengthSq() < 1e-14) return along.set(0, 1, 0)
    return along.normalize()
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
      const k = (j + 1) % n,
        [p, q, r, s] = tone ? [tone(i - 1, j), tone(i - 1, k), tone(i, k), tone(i, j)] : []
      f.tri(a, b, c, [A, B, C], [u, v, u + w, v, u + w, v + rise], p && [p, q!, r!])
      f.tri(a, c, d, [A, C, D], [u, v, u + w, v + rise, u, v + rise], p && [p, r!, s!])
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
const tint = new T.Color()
// A colour between two paints, for one corner of a shape.
export const between = (a: number, b: number, t: number, k = 1): XYZ => {
  const [r, g, u] = tint.set(a).toArray()
  tint.set(b)
  return [(r + (tint.r - r) * t) * k, (g + (tint.g - g) * t) * k, (u + (tint.b - u) * t) * k]
}
// Uneven like stretched cloth: a wave of no fixed length, from -1 to 1.
export const uneven = (s: number, seed: number) =>
  (Math.sin(s * 1.7 + seed) + Math.sin(s * 2.93 + 2.1 * seed) + Math.sin(s * 4.71 + 3.7 * seed)) / 3
// The same outline with a point at least every so many metres.
export function finer(outline: readonly (readonly number[])[], pitch: number) {
  return outline.flatMap((a, i) => {
    const b = outline[(i + 1) % outline.length],
      n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / pitch))
    return Array.from({ length: n }, (_, k) => [
      a[0] + ((b[0] - a[0]) * k) / n,
      a[1] + ((b[1] - a[1]) * k) / n,
    ])
  })
}
// Lip of a roof: cloth drawn round a roll and tucked in below, where it gathers in fine slanting
// puckers (A47198S, A47247). On the round stands the roof itself swells out over the board, and only
// the tuck is brown (A47196S). Its foot lies at y, and it is 0.35 m high.
export function lip(
  f: Form,
  outline: readonly (readonly number[])[],
  y: number,
  seed: number,
  soft = false,
) {
  const line = finer(smooth(outline, 1), 0.055).reverse(),
    n = line.length
  let s = 0
  const run = line.map((p, i) => {
    if (i) s += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1])
    return s
  })
  const out = line.map((_, i) => {
    const a = line[(i + n - 2) % n],
      b = line[(i + 2) % n],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
  })
  const side = Math.sign(
    out.reduce((t, [e, g], i) => t + e * (line[i][0] - line[0][0]) + g * (line[i][1] - line[0][1]), 0),
  )
  const steps = 15,
    rows = Array.from({ length: steps + 1 }, (_, k) => {
      // From the tuck behind the board, under the roll and over it to the roof.
      const a = (-118 + (212 * k) / steps) * (Math.PI / 180),
        tight = Math.pow(1 - k / steps, 1.6)
      return line.map(([x, z], i) => {
        const w = run[i] + 0.09 * Math.sin(a),
          big = 0.02 * uneven(run[i] * 0.9, seed),
          fold = 0.007 * tight * uneven(w * 27, seed + 1) + 0.004 * uneven(w * 11, seed + 2)
        const r = 0.175 + big + fold,
          d = side * (r * Math.cos(a) - 0.01)
        return [x + out[i][0] * d, y + 0.17 + r * Math.sin(a), z + out[i][1] * d] as const
      })
    })
  // Dark brown where it is tucked in, paler and dusty on top, with soiled creases across (A47198S).
  const soil = line.map(
    (_, i) => 0.94 + 0.1 * uneven(run[i] * 23, seed + 4) + 0.07 * uneven(run[i] * 3.1, seed + 6),
  )
  const from = soft ? -0.55 : -0.2,
    to = soft ? 0.1 : 1
  f.use('plaster', paint.roll)
  skin(f, rows, true, (row, i) => {
    const up = Math.sin((-118 + (212 * row) / steps) * (Math.PI / 180)),
      t = Math.min(1, Math.max(0, (up - from) / (to - from)))
    // Tan with dark matted clumps a hand long, thickest below (A47224S).
    const matted = uneven((run[i] + 0.05 * row) * 19, seed + 8 + 1.7 * row),
      dim = soil[i] * (1 - 0.42 * (1 - t) * Math.max(0, matted + 0.25))
    return row < 3 || t < 0.5
      ? between(paint.tuck, paint.roll, Math.min(1, 2 * t), dim)
      : between(paint.roll, paint.felt, 2 * t - 1, dim)
  })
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
  pitch = 0.2,
  w = 0.075,
  colour = paint.white,
) {
  const n = Math.round((r - l) / pitch)
  for (let i = 0; i <= n; i++) {
    const x = l + ((r - l) * i) / n,
      t = h * f.vary(0.012)
    f.use('plaster', colour, f.vary(0.04))
    const head = Array.from({ length: 7 }, (_, k) => {
      const a = (k * Math.PI) / 6
      return [x + (w / 2) * Math.cos(a), t - w / 2 + (w / 2) * Math.sin(a)]
    })
    f.standing(() => f.slab([[x - w / 2, 0.03], [x + w / 2, 0.03], ...head], 0, 0.028, [], true))
  }
  f.use('plaster', colour, 0.97)
  for (const y of [0.17, h - 0.24]) f.box((l + r) / 2, y, -0.02, r - l + w, 0.075, 0.035, 0.004)
}
// Board cut to an outline and painted one colour, 18 mm thick.
export function cut(f: Form, colour: number, points: number[][], z = 0, depth = 0.018) {
  f.use('plaster', colour)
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
  const fine = s > 0.36 ? 1 : 0
  const coat = pick(lace),
    hair = pick([0x4a3222, 0x7a5330, 0x2f2926, 0xa9834a]),
    skin = 0xe9c9b0
  const sit = f.random() < 0.45,
    drop = sit ? 0.27 : 0
  f.at(x, y, z, turn + 40 * (f.random() - 0.5), () => {
    const Y = (h: number) => (h - drop) * s
    const ring = (list: number[][], n: number, wave = 0, lobes = 0) =>
      f.lathe(
        0,
        0,
        list.map(([h, r]) => [Y(h), r * s]),
        n,
        wave,
        lobes,
      )
    const orb = (cx: number, cy: number, cz: number, r: number, n = 8, tall = 1) =>
      f.lathe(
        cx * s,
        cz * s,
        Array.from({ length: fine ? 6 : 4 }, (_, i) => {
          const a = -Math.PI / 2 + (i * Math.PI) / (fine ? 5 : 3)
          return [Y(cy) + r * s * tall * Math.sin(a), Math.max(0, r * s * Math.cos(a))]
        }),
        fine ? n : 5,
      )
    const pleats = fine ? 36 : 14
    f.use('plaster', coat, f.vary(0.08))
    // Pleated skirt with a turned hem, then a lace edge below it.
    const hem = sit ? 0.27 : 0.17
    ring(
      [
        [hem, 0.165],
        [hem + 0.012, 0.172],
        [hem + 0.05, 0.16],
        [0.38, 0.118],
        [0.435, 0.078],
      ],
      pleats,
      0.055,
      11,
    )
    f.use('plaster', 0xf1ece0)
    ring(
      [
        [hem - 0.018, 0.15],
        [hem + 0.004, 0.158],
      ],
      pleats,
      0.07,
      11,
    )
    f.use('plaster', skin)
    if (!sit)
      for (const e of both)
        f.lathe(
          e * 0.05 * s,
          0,
          [
            [Y(0.03), 0.018 * s],
            [Y(0.1), 0.026 * s],
            [Y(0.2), 0.024 * s],
          ],
          8,
        )
    else
      for (const e of both)
        f.tube(
          [
            [e * 0.055 * s, 0.045 * s, 0.1 * s],
            [e * 0.065 * s, 0.04 * s, 0.31 * s],
          ],
          0.024 * s,
          fine ? 8 : 5,
        )
    f.use('plaster', pick([0x3b2f2a, 0xe6dfd0, 0x6e4034]))
    for (const e of both)
      if (sit) f.box(e * 0.066 * s, 0.012 * s, 0.32 * s, 0.05 * s, 0.085 * s, 0.035 * s, 0.01 * s)
      else f.box(e * 0.052 * s, 0, 0.018 * s, 0.048 * s, 0.035 * s, 0.085 * s, 0.01 * s)
    // Sash, bodice and collar.
    f.use('plaster', pick([0xb56a62, 0x7f93a8, 0xd9c79a, 0x6f7f68]))
    ring(
      [
        [0.425, 0.081],
        [0.462, 0.079],
      ],
      fine ? 20 : 9,
    )
    f.use('plaster', coat)
    ring(
      [
        [0.46, 0.077],
        [0.55, 0.08],
        [0.615, 0.068],
        [0.645, 0.035],
      ],
      fine ? 20 : 9,
    )
    f.use('plaster', 0xf1ece0)
    ring(
      [
        [0.6, 0.088],
        [0.612, 0.09],
        [0.648, 0.036],
      ],
      fine ? 22 : 10,
      0.06,
      9,
    )
    // Puffed sleeves and arms held a little forward.
    for (const e of both) {
      const lift = 0.02 + 0.1 * f.random()
      const [a, b, c]: XYZ[] = [
        [e * 0.092 * s, Y(0.565), 0.012 * s],
        [e * 0.128 * s, Y(0.5), 0.04 * s],
        [e * 0.1 * s, Y(0.445 + lift), 0.115 * s],
      ]
      f.use('plaster', coat, 0.97)
      orb(e * 0.088, 0.58, 0.004, 0.036, 9)
      f.use('plaster', skin)
      f.tube([a, b, c], 0.015 * s, fine ? 6 : 3)
      orb(e * 0.1, 0.448 + lift, 0.12, 0.018, 6)
    }
    // Head of bisque: cheeks, chin, nose, eyes under brows and a small mouth.
    f.use('plaster', skin, 1.03)
    ring(
      [
        [0.63, 0.027],
        [0.69, 0.027],
      ],
      10,
    )
    const n = fine ? 18 : 9
    f.lathe(
      0,
      0.004 * s,
      [
        [0.672, 0],
        [0.677, 0.03],
        [0.692, 0.058],
        [0.717, 0.082],
        [0.75, 0.095],
        [0.785, 0.096],
        [0.82, 0.087],
        [0.85, 0.062],
        [0.868, 0],
      ].map(([h, r]) => [Y(h), r * s]),
      n,
    )
    if (fine) orb(0, 0.745, 0.101, 0.0085, 6)
    f.use('plaster', 0xdf9f8c)
    if (fine) for (const e of both) orb(e * 0.05, 0.727, 0.0715, 0.0165, 7, 0.8)
    f.use('plaster', 0xf3efe6)
    if (fine) for (const e of both) orb(e * 0.034, 0.766, 0.0895, 0.0125, 8, 0.75)
    f.use('plaster', 0x2c2624)
    for (const e of both) orb(e * 0.034, 0.766, 0.0965, 0.0085, 7)
    f.use('plaster', 0x5b4030)
    for (const e of both) f.box(e * 0.035 * s, Y(0.786), 0.091 * s, 0.026 * s, 0.004 * s, 0.006 * s)
    f.use('plaster', 0xb0483f)
    orb(0, 0.707, 0.081, 0.0105, 7, 0.6)
    // Curls round the face and down the neck.
    f.use('plaster', hair, f.vary(0.08))
    f.at(0, 0, -0.014 * s, 0, () => {
      ring(
        [
          [0.79, 0.103],
          [0.83, 0.1],
          [0.865, 0.076],
          [0.884, 0],
        ],
        n,
      )
      const count = fine ? 10 : 6
      for (let i = 0; i < count; i++) {
        const a = ((35 + (290 * i) / (count - 1)) * Math.PI) / 180,
          r = 0.094,
          low = 0.66 + 0.03 * f.random()
        const p = (h: number, k: number): XYZ => [r * k * s * Math.sin(a), Y(h), r * k * s * Math.cos(a)]
        f.tube(
          [p(0.835, 0.92), p(0.77, 1.1), p(low + 0.03, 1.13), p(low, 1.02)],
          0.0215 * s,
          fine ? 5 : 3,
        )
      }
      for (let i = 0; i < (fine ? 5 : 0); i++)
        orb((i - 2) * 0.032, 0.838 - 0.004 * (i - 2) ** 2, 0.088 - 0.007 * (i - 2) ** 2, 0.02, 6)
      const hat = f.random()
      f.use('plaster', hat < 0.35 ? coat : pick(lace), 1.02)
      if (hat < 0.55) {
        // Soft bonnet, its brim lifted off the brow.
        f.at(0, 0, 0, 0, () =>
          ring(
            [
              [0.838, 0.15],
              [0.846, 0.156],
              [0.856, 0.112],
              [0.895, 0.1],
              [0.92, 0.07],
              [0.928, 0],
            ],
            fine ? 26 : 12,
            0.035,
            9,
          ),
        )
        f.use('plaster', pick([0xb56a62, 0x7f93a8, 0x6f7f68]))
        ring(
          [
            [0.857, 0.1115],
            [0.874, 0.1075],
          ],
          n,
        )
      } else if (hat < 0.85) {
        for (const e of both) orb(e * 0.034, 0.893, 0.03, 0.03, 7, 0.75)
        orb(0, 0.893, 0.036, 0.014, 6)
      }
    })
  })
}
