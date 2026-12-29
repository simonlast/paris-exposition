import { Vector3 } from 'three'
import type { Form, XYZ } from './form.ts'

// Roofs of round Provençal tiles, one above another in rows, and the eaves of
// tile ends set in mortar (génoise) under them. Colours follow A45671S and
// A46128S, where the tiles are pale, sun-bleached and all a little different.
// Sun-bleached: nearly without colour in A46192S and A46145S, faintly pink in A46128S.
const clays = [0xb09e91, 0xbba99a, 0xa49083, 0xb7a79c, 0xa58d7e, 0xc2b3a6, 0x9c887c, 0xaf9686]
const mortar = 0xb9a893
export const pitch = 0.215
const row = 0.335

type Roof = {
  from: number
  to: number
  run: number // level distance from the eave to the top
  rise: number
  // Leaves out tiles beyond a hip. `t` is the level distance from the eave.
  keep?: (s: number, t: number) => boolean
  soffit?: number
  thick?: number
}
// The eave lies along x at z = 0 and y = 0, and faces +z.
export function tileRoof(f: Form, { from, to, run, rise, keep, soffit, thick = 0.09 }: Roof) {
  const long = Math.hypot(run, rise),
    [up, out] = [run / long, rise / long]
  const p = (s: number, t: number, h: number): XYZ => [
    s,
    (t / long) * rise + h * up,
    (-t / long) * run + h * out,
  ]
  const inside = (s: number, t: number) => !keep || keep(s, (t / long) * run)
  const n = Math.max(1, Math.round((to - from) / pitch)),
    w = (to - from) / n
  const rows = Math.max(1, Math.round(long / row)),
    step = long / rows
  // Channel tiles, seen only as a dark hollow between the rows.
  for (let i = 0; i <= n; i++) {
    const s = from + i * w
    const [a, b] = [Math.max(from, s - w / 2), Math.min(to, s + w / 2)]
    for (let j = 0; j < rows; j++) {
      const [t, T] = [j * step, (j + 1) * step]
      if (!inside(s, (t + T) / 2)) continue
      f.use('tile', clays[Math.floor(f.random() * clays.length)], 0.62 * f.vary(0.12))
      f.quad(p(a, t, 0.045), p(s, t, 0.008), p(s, T, 0), p(a, T, 0.035))
      f.quad(p(s, t, 0.008), p(b, t, 0.045), p(b, T, 0.035), p(s, T, 0))
    }
  }
  const sides = 6
  const normal = (a: number) => new Vector3(Math.cos(a), up * Math.sin(a), out * Math.sin(a))
  for (let i = 0; i < n; i++) {
    const s0 = from + (i + 0.5) * w,
      lean = 0.008 * (f.random() - 0.5)
    for (let j = 0; j < rows; j++) {
      const t0 = j * step - 0.02,
        t1 = (j + 1) * step + 0.05
      if (!inside(s0, (j + 0.5) * step)) continue
      const s = s0 + lean + 0.012 * (f.random() - 0.5),
        skew = 0.012 * (f.random() - 0.5)
      f.use('tile', clays[Math.floor(f.random() * clays.length)], f.vary(0.16))
      const at = (k: number, high: boolean, shrink = 0): XYZ => {
        const a = (k / sides) * Math.PI,
          r = (high ? 0.072 : 0.09) - shrink
        return p(
          s + (high ? skew : 0) + r * Math.cos(a),
          high ? t1 : t0,
          0.028 + (high ? 0 : 0.022) + 0.92 * r * Math.sin(a),
        )
      }
      for (let k = 0; k < sides; k++) {
        const [na, nb] = [normal((k / sides) * Math.PI), normal(((k + 1) / sides) * Math.PI)]
        const [a, b, c, d] = [at(k, false), at(k, true), at(k + 1, true), at(k + 1, false)]
        f.tri(a, b, c, [na, na, nb])
        f.tri(a, c, d, [na, nb, nb])
        // Thickness of the lower lip.
        const [e, g] = [at(k, false, 0.016), at(k + 1, false, 0.016)]
        f.quad(e, a, d, g)
      }
      if (j === 0) {
        // The first tile is stopped with mortar.
        f.use('plaster', mortar, 0.62 * f.vary(0.12))
        for (let k = 0; k < sides; k++)
          f.tri(p(s, t0 + 0.012, 0.05), at(k, false, 0.014), at(k + 1, false, 0.014))
      }
    }
  }
  if (soffit !== undefined) {
    f.use('wood', soffit)
    const under = (s: number, t: number) => p(s, t, -thick)
    f.quad(under(from, 0), under(from, long), under(to, long), under(to, 0))
    f.quad(under(from, 0), under(to, 0), p(to, 0, 0.02), p(from, 0, 0.02))
    f.quad(under(to, 0), under(to, long), p(to, long, 0.02), p(to, 0, 0.02))
    f.quad(under(from, long), under(from, 0), p(from, 0, 0.02), p(from, long, 0.02))
    f.quad(under(to, long), under(from, long), p(from, long, 0.02), p(to, long, 0.02))
  }
}

// Tiles laid end to end over a ridge, a hip or the edge of a gable.
export function ridgeTiles(f: Form, a: XYZ, b: XYZ, r = 0.105) {
  const from = new Vector3(...a),
    axis = new Vector3(...b).sub(from),
    long = axis.length()
  axis.divideScalar(long)
  const side = new Vector3(0, 1, 0).cross(axis).normalize(),
    up = new Vector3().crossVectors(axis, side)
  const n = Math.max(1, Math.round(long / 0.36)),
    sides = 6
  for (let i = 0; i < n; i++) {
    f.use('tile', clays[Math.floor(f.random() * clays.length)], f.vary(0.15))
    const [t0, t1] = [(i / n) * long - 0.02, ((i + 1) / n) * long + 0.03]
    const at = (k: number, t: number, R: number) => {
      const c = -0.12 + (k / sides) * 1.24
      const [x, y] = [Math.cos(c * Math.PI), Math.sin(c * Math.PI)]
      const n1 = side.clone().multiplyScalar(x).addScaledVector(up, y)
      const q = from.clone().addScaledVector(axis, t).addScaledVector(n1, R)
      return { p: [q.x, q.y, q.z] as XYZ, n: n1 }
    }
    for (let k = 0; k < sides; k++) {
      const [A, B, C, D] = [at(k, t0, r), at(k + 1, t0, r), at(k + 1, t1, r * 0.84), at(k, t1, r * 0.84)]
      f.tri(A.p, B.p, C.p, [A.n, B.n, C.n])
      f.tri(A.p, C.p, D.p, [A.n, C.n, D.n])
      const [E, G] = [at(k, t0, r - 0.018), at(k + 1, t0, r - 0.018)]
      f.quad(E.p, G.p, B.p, A.p)
    }
  }
}

// Rows of tile ends in mortar that carry the eave out from the wall, each
// further out than the one below. The wall face is z = 0 and the top row ends
// at y = 0. Returns how far the eave stands out.
// With `closed` the tiles are stopped with mortar and each row stands over the joints of the next.
export function genoise(f: Form, from: number, to: number, count: number, tone = 1, closed = false) {
  const high = 0.125,
    reach = 0.095
  const n = Math.round((to - from) / 0.19),
    w = (to - from) / n,
    sides = 5
  for (let j = 0; j < count; j++) {
    const y = -(count - j) * high,
      out = reach * (j + 1)
    f.use('plaster', mortar, 0.86 * tone)
    f.quad([from, y + high, 0], [from, y + high, out], [to, y + high, out], [to, y + high, 0])
    for (let i = 0; i < n; i++) {
      const s = from + (i + (closed && j % 2 ? 0.98 : 0.5)) * w
      if (s + w / 2 > to + 0.01) continue
      f.use('tile', clays[Math.floor(f.random() * clays.length)], 0.92 * tone * f.vary(0.16))
      const at = (k: number, z: number, r: number): XYZ => {
        const a = (k / sides) * Math.PI
        return [s + r * Math.cos(a), y + 0.02 + 0.98 * r * Math.sin(a), z]
      }
      for (let k = 0; k < sides; k++) {
        const r = w / 2 - 0.014
        f.quad(at(k, 0, r), at(k + 1, 0, r), at(k + 1, out, r), at(k, out, r))
        f.quad(at(k, out, r), at(k + 1, out, r), at(k + 1, out, r + 0.014), at(k, out, r + 0.014))
      }
      if (closed) {
        f.use('plaster', mortar, 0.62 * tone * f.vary(0.08))
        for (let k = 1; k < sides - 1; k++)
          f.tri(
            at(0, out - 0.03, w / 2 - 0.014),
            at(k, out - 0.03, w / 2 - 0.014),
            at(k + 1, out - 0.03, w / 2 - 0.014),
          )
      }
      // Mortar above the arch of the tile.
      f.use('plaster', mortar, 0.92 * tone * f.vary(0.05))
      for (let k = 0; k < sides; k++) {
        const [a, b] = [at(k, out - 0.004, w / 2), at(k + 1, out - 0.004, w / 2)]
        f.quad(a, [a[0], y + high, a[2]], [b[0], y + high, b[2]], b)
      }
    }
    f.use('plaster', mortar, 0.8 * tone)
    f.quad([from, y, 0], [from, y, out], [from, y + high, out], [from, y + high, 0])
    f.quad([to, y, out], [to, y, 0], [to, y + high, 0], [to, y + high, out])
  }
  return reach * count
}

// The half-round gutter of brown zinc before an eave, whose line is z = 0 and y = 0 (A45671S, A45647S).
export function gutter(f: Form, from: number, to: number) {
  const r = 0.068,
    n = 8
  const at = (x: number, k: number, q = r): XYZ => {
    const a = Math.PI + (k * Math.PI) / n
    return [x, 0.012 + q * Math.sin(a), 0.045 + q * Math.cos(a)]
  }
  for (let k = 0; k < n; k++) {
    f.use('metal', 0x6d5443)
    f.quad(at(to, k), at(to, k + 1), at(from, k + 1), at(from, k))
    f.use('metal', 0x4a3a31)
    f.quad(
      at(from, k, r - 0.004),
      at(from, k + 1, r - 0.004),
      at(to, k + 1, r - 0.004),
      at(to, k, r - 0.004),
    )
    f.use('metal', 0x6d5443)
    f.tri([from, 0.012, 0.045], at(from, k), at(from, k + 1))
    f.tri([to, 0.012, 0.045], at(to, k + 1), at(to, k))
  }
  // Rolled lip.
  f.bar([from, 0.014, 0.045 + r], [to, 0.014, 0.045 + r], 0.018)
}
// Small lamps on short stems in a row under the eave, seen in A45671S on the house and the tower.
export function eaveLamps(f: Form, from: number, to: number, y: number, z: number) {
  const n = Math.round((to - from) / 0.4)
  for (let i = 0; i < n; i++) {
    const x = from + ((i + 0.5) * (to - from)) / n
    f.use('metal', 0x5a4c40)
    f.bar([x, y + 0.02, z], [x, y - 0.075, z], 0.014)
    f.use('glaze', 0xd9d6ca)
    f.lathe(
      x,
      z,
      [
        [y - 0.07, 0.012],
        [y - 0.088, 0.021],
        [y - 0.106, 0.016],
        [y - 0.115, 0],
      ],
      8,
    )
  }
}

// A wall topped with tiles that fall to both sides. The wall runs along x.
export function coping(f: Form, x0: number, x1: number, y: number, z0: number, z1: number) {
  const mid = (z0 + z1) / 2,
    run = (z1 - z0) / 2 + 0.13,
    rise = run * 0.42
  const n = Math.round((x1 - x0) / pitch)
  for (const s of [1, -1])
    f.at((x0 + x1) / 2, y, mid, s > 0 ? 0 : 180, () =>
      f.at(0, -0.02, run, 0, () =>
        tileRoof(f, {
          from: (-n * pitch) / 2,
          to: (n * pitch) / 2,
          run,
          rise,
          soffit: 0x9a8a78,
          thick: 0.05,
        }),
      ),
    )
  ridgeTiles(f, [x0 - 0.04, y + rise + 0.02, mid], [x1 + 0.04, y + rise + 0.02, mid])
}
