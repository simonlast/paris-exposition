// Forged and beaten shapes for the shop displays: rods, flat bars, scrolls,
// leaves, roses and cut letters. Flat work is drawn in its own frame.
import { CatmullRomCurve3 } from 'three'
import { V } from './cloth.mjs'

export const lerp = (a, b, t) => a + (b - a) * t
export const tau = 2 * Math.PI
const bowl = [[0, 1], [0.35, 1], [0.7, 0.99], [0.94, 0.9], [1, 0.75], [0.94, 0.6], [0.7, 0.51], [0.35, 0.5], [0, 0.5]] // prettier-ignore
const strokes = {
  ' ': [],
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.3], [0.8, 0.3]]],
  E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.52], [0.82, 0.52]]],
  F: [[[1, 1], [0, 1], [0, 0]], [[0, 0.52], [0.82, 0.52]]],
  I: [[[0.5, 0], [0.5, 1]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.52], [1, 0.52]]],
  B: [[[0, 0], [0, 1]], bowl, [[0, 0.5], [0.4, 0.5], [0.75, 0.49], [0.96, 0.39], [1, 0.25], [0.96, 0.1], [0.75, 0.01], [0.4, 0], [0, 0]]],
  D: [[[0, 0], [0, 1]], [[0, 1], [0.4, 1], [0.78, 0.94], [1, 0.7], [1, 0.3], [0.78, 0.06], [0.4, 0], [0, 0]]],
  É: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.52], [0.82, 0.52]], [[0.35, 1.15], [0.72, 1.3]]],
  C: [[[1, 0.82], [0.85, 0.95], [0.5, 1], [0.15, 0.94], [0, 0.76], [0, 0.24], [0.15, 0.06], [0.5, 0], [0.85, 0.05], [1, 0.18]]],
  G: [[[1, 0.82], [0.85, 0.95], [0.5, 1], [0.15, 0.94], [0, 0.76], [0, 0.24], [0.15, 0.06], [0.5, 0], [0.85, 0.05], [1, 0.2]], [[1, 0], [1, 0.45], [0.58, 0.45]]],
  J: [[[1, 1], [1, 0.6], [1, 0.25], [0.85, 0.06], [0.5, 0], [0.15, 0.06], [0, 0.24]]],
  M: [[[0, 0], [0, 1], [0.5, 0.3], [1, 1], [1, 0]]],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  V: [[[0, 1], [0.5, 0], [1, 1]]],
  X: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]],
  Y: [[[0, 1], [0.5, 0.46], [1, 1]], [[0.5, 0.46], [0.5, 0]]],
  Z: [[[0, 1], [1, 1], [0, 0], [1, 0]]],
  È: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.52], [0.82, 0.52]], [[0.65, 1.15], [0.28, 1.3]]],
  "'": [[[0.5, 1], [0.35, 0.74]]],
  '-': [[[0, 0.5], [1, 0.5]]],
  '.': [[[0.5, -0.02], [0.5, 0.06]]],
  K: [[[0, 0], [0, 1]], [[1, 1], [0.06, 0.45]], [[0.32, 0.6], [1, 0]]],
  L: [[[0, 1], [0, 0], [1, 0]]],
  N: [[[0, 0], [0, 1], [1, 0], [1, 1]]],
  O: [[[0.5, 1], [0.85, 0.94], [1, 0.76], [1, 0.24], [0.85, 0.06], [0.5, 0], [0.15, 0.06], [0, 0.24], [0, 0.76], [0.15, 0.94], [0.5, 1]]],
  P: [[[0, 0], [0, 1]], bowl],
  R: [[[0, 0], [0, 1]], bowl, [[0.52, 0.5], [1, 0]]],
  S: [[[1, 0.8], [0.86, 0.95], [0.5, 1], [0.14, 0.94], [0, 0.77], [0.12, 0.6], [0.5, 0.51], [0.88, 0.41], [1, 0.23], [0.86, 0.06], [0.5, 0], [0.14, 0.05], [0, 0.2]]],
  U: [[[0, 1], [0, 0.6], [0, 0.25], [0.15, 0.06], [0.5, 0], [0.85, 0.06], [1, 0.25], [1, 0.6], [1, 1]]],
} // prettier-ignore
export function forge({ random }) {
  // Flat work is drawn in the plane of its own frame and faces +z.
  // A path is a list of [x, y] or [x, y, z].
  function frames(path) {
    let run = 0
    return path.map((p, i) => {
      const a = path[Math.max(0, i - 1)],
        b = path[Math.min(path.length - 1, i + 1)]
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      if (i) run += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])
      return { x: p[0], y: p[1], z: p[2] ?? 0, nx: (a[1] - b[1]) / d, ny: (b[0] - a[0]) / d, run }
    })
  }
  // Sweep a section [[off, height], …], right to left, along a path.
  function sweep(o, path, section, print = 0.12) {
    const shift = random() * 7
    const rows = frames(path).map((f, i, all) =>
      section(i / (all.length - 1), i).map(([off, up]) =>
        o.v(
          f.x + f.nx * off,
          f.y + f.ny * off,
          f.z + up,
          (f.run + shift) / print,
          (off + shift) / print,
        ),
      ),
    )
    for (let i = 1; i < rows.length; i++)
      for (let j = 1; j < rows[0].length; j++)
        o.f(rows[i - 1][j - 1], rows[i][j - 1], rows[i][j], rows[i - 1][j])
    return rows
  }
  // A forged rod, seen from the front.
  const rod = (o, path, r) =>
    sweep(o, path, (t, i) => {
      const w = typeof r === 'function' ? r(t, i) : r
      return [
        [-w, -w * 0.7],
        [0, w],
        [w, -w * 0.7],
      ]
    })
  // A flat bar with hammered edges. Deep bars show their sides from an angle.
  function bar(o, path, w, up = 0.006, down = 0.012, rough = 0.025) {
    const rows = sweep(o, path, () => {
      const a = w * (1 + rough * (random() - 0.5) * 2),
        b = w * (1 + rough * (random() - 0.5) * 2),
        e = Math.min(w * 0.3, 0.003)
      return [
        [-a, -down],
        [-a, up - e],
        [-a + e, up],
        [b - e, up],
        [b, up - e],
        [b, -down],
      ]
    })
    o.f(...rows[0])
    o.f(...rows.at(-1).slice().reverse())
  }
  const line = (a, b, step = 0.05) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
    return Array.from({ length: n + 1 }, (_, i) => a.map((q, j) => lerp(q, b[j], i / n)))
  }
  function curve(points, step, closed = false) {
    const c = new CatmullRomCurve3(
      points.map(([x, y, z = 0]) => V(x, y, z)),
      closed,
      'centripetal',
    )
    return c.getSpacedPoints(Math.max(3, Math.round(c.getLength() / step))).map((p) => [p.x, p.y, p.z])
  }
  // A traced line steps from pixel to pixel. Ease it into the curve the smith
  // drew, and let both ends run on a little so that it meets its neighbours.
  function forged(path) {
    let p = path
    if (p.length > 3)
      for (let n = 0; n < 2; n++)
        p = p.map((q, i) =>
          i && i < p.length - 1 ? q.map((v, j) => 0.5 * v + 0.25 * (p[i - 1][j] + p[i + 1][j])) : q,
        )
    if (p.length > 2) p = curve(p, Math.max(0.006, frames(p).at(-1).run / (p.length * 1.3)))
    const reach = (a, b) => {
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1
      return [a[0] + ((a[0] - b[0]) / d) * 0.0035, a[1] + ((a[1] - b[1]) / d) * 0.0035, a[2]]
    }
    return [reach(p[0], p[1]), ...p.slice(1, -1), reach(p.at(-1), p.at(-2))]
  }
  // A beaten leaf with a rounded outline, a raised rib and a curled tip.
  function blade(o, x, y, a, long, wide, up, z = 0, tipUp = 0) {
    const c = Math.cos(a),
      d = Math.sin(a)
    const at = (u, v, h) => o.v(x + c * u - d * v, y + d * u + c * v, z + h, u / 0.1 + a, v / 0.1)
    const steps = [[0, 0.15], [0.2, 0.75], [0.45, 1], [0.7, 0.8], [0.9, 0.35], [1, 0.04]] // prettier-ignore
    const rows = steps.map(([u, w]) => {
      const h = tipUp * u * u + up * Math.sin(Math.PI * Math.min(1, 0.15 + u))
      return [at(u * long, -w * wide, h - up * 0.9 * w), at(u * long, -w * wide * 0.5, h), at(u * long, 0, h + up * 0.35), at(u * long, w * wide * 0.5, h), at(u * long, w * wide, h - up * 0.9 * w)] // prettier-ignore
    })
    for (let i = 1; i < rows.length; i++)
      for (let j = 1; j < 5; j++) o.f(rows[i - 1][j - 1], rows[i][j - 1], rows[i][j], rows[i - 1][j])
  }
  // Leaves and petals: a ridge between two drooping edges.
  function leaf(o, x, y, a, long, wide, up = 0.003, z = 0, tipUp = 0) {
    const c = Math.cos(a),
      d = Math.sin(a)
    const at = (u, v, h) => o.v(x + c * u - d * v, y + d * u + c * v, z + h, u / 0.1 + a, v / 0.1)
    const root = at(0, 0, 0),
      tip = at(long, 0, tipUp),
      r = at(long * 0.45, -wide, 0),
      l = at(long * 0.45, wide, 0),
      m = at(long * 0.5, 0, up)
    o.f(root, r, m)
    o.f(r, tip, m)
    o.f(tip, l, m)
    o.f(l, root, m)
  }
  function boss(o, x, y, r, z = 0, n = 7, high = 0.8) {
    const ring = (q, h) =>
      Array.from({ length: n }, (_, i) =>
        o.v(
          x + q * r * Math.cos((tau * i) / n),
          y + q * r * Math.sin((tau * i) / n),
          z + h * r,
          i / n,
          q,
        ),
      )
    const a = ring(1, 0),
      b = ring(0.68, high * 0.72),
      top = o.v(x, y, z + high * r, 0.5, 0.5)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      o.f(a[i], a[j], b[j], b[i])
      o.f(b[i], b[j], top)
    }
  }
  function spiral(x, y, r, turns = 1.7, spin = 1, start = 0, step = 0.45, inner = 0.12) {
    const n = Math.max(6, Math.ceil((turns * tau) / step))
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        q = r * lerp(1, inner, t ** 0.85),
        a = start + spin * turns * tau * t
      return [x + q * Math.cos(a), y + q * Math.sin(a), r * 0.1 * t]
    })
  }
  // A rod dressed with pairs of leaves that shrink towards the eye of a scroll.
  function laurel(o, path, wide, thin, pitch) {
    rod(o, path, (t) => lerp(wide, thin, t) * 0.17)
    const f = frames(path)
    const total = f.at(-1).run
    for (let d = 0, i = 1; d < total;) {
      while (i < f.length - 1 && f[i].run < d) i++
      const a = f[i - 1],
        b = f[i],
        t = (d - a.run) / (b.run - a.run),
        w = lerp(wide, thin, d / total)
      const x = lerp(a.x, b.x, t),
        y = lerp(a.y, b.y, t),
        along = Math.atan2(b.y - a.y, b.x - a.x)
      for (const e of [1, -1])
        leaf(
          o,
          x,
          y,
          along + e * (0.82 + 0.16 * random()),
          w * 1.35,
          w * 0.34,
          w * 0.3,
          w * 0.12,
          w * 0.25,
        )
      d += pitch * lerp(1, 0.55, d / total)
    }
  }
  function flower(o, x, y, r, petals, z = 0, turn = random()) {
    for (let i = 0; i < petals; i++)
      leaf(o, x, y, turn + (tau * i) / petals, r, (r * 2.1) / petals + r * 0.1, r * 0.2, z, r * 0.12)
    boss(o, x, y, r * 0.3, z + r * 0.08, 8, 0.9)
  }

  // A beaten rose: three whorls of rounded, cupped petals round a folded heart.
  function rose(o, x, y, r, z = 0) {
    for (const [q, n, up] of [
      [1, 7, 0],
      [0.7, 6, 0.24],
      [0.4, 4, 0.42],
    ]) {
      const turn = random() * tau
      for (let i = 0; i < n; i++) {
        const a = turn + (tau * i) / n + 0.25 * (random() - 0.5),
          long = r * q * (0.9 + 0.2 * random()),
          wide = long * Math.sin(Math.PI / n) * 1.25
        const at = (u, v, h) =>
          o.v(
            x + Math.cos(a) * u - Math.sin(a) * v,
            y + Math.sin(a) * u + Math.cos(a) * v,
            z + (up + h) * r,
            u / 0.05,
            v / 0.05 + i,
          )
        const root = at(0, 0, 0),
          mid = at(long * 0.62, 0, 0.05)
        const rim = [[0.45, -0.62, 0.1], [0.82, -0.95, 0.2], [1, -0.45, 0.13], [0.95, 0, 0.08], [1, 0.45, 0.13], [0.82, 0.95, 0.22], [0.45, 0.62, 0.1]].map(([u, v, h]) => at(long * u, wide * v, h)) // prettier-ignore
        o.f(root, rim[0], mid)
        for (let j = 1; j < 7; j++) o.f(rim[j - 1], rim[j], mid)
        o.f(rim[6], root, mid)
      }
    }
    boss(o, x, y, r * 0.16, z + 0.45 * r, 6, 1.2)
  }

  // Ribs laid across a band, from its inner to its outer edge.
  function ribs(o, path, wide, pitch, z, high, closed = true) {
    const f = frames(path),
      total = f.at(-1).run,
      n = Math.round(total / pitch)
    for (let j = 0, i = 1; j < n + (closed ? 0 : 1); j++) {
      const d = (j / n) * total
      while (i < f.length - 1 && f[i].run < d) i++
      const a = f[i - 1],
        b = f[i],
        t = (d - a.run) / (b.run - a.run),
        x = lerp(a.x, b.x, t),
        y = lerp(a.y, b.y, t),
        nx = lerp(a.nx, b.nx, t),
        ny = lerp(a.ny, b.ny, t)
      rod(
        o,
        [-1, -0.6, 0.6, 1].map((e) => [
          x + nx * e * wide,
          y + ny * e * wide,
          z + (Math.abs(e) < 1 ? high : 0),
        ]),
        pitch * 0.47,
      )
    }
  }
  // Letters of cut plate, with their strokes mitred. slots gives each letter its
  // left edge and its width, w the width of a stroke. waist moves the middle bars,
  // which gives a sign its period and its temper.
  function lettering(o, { waist = 0.5, thick = 0.012 } = {}) {
    // Mitre each corner so that strokes meet as cut plate.
    const cut = (path, w) => {
      const closed = Math.hypot(path[0][0] - path.at(-1)[0], path[0][1] - path.at(-1)[1]) < 1e-6
      const rows = path.map((p, i) => {
        const n = path.length
        const a = i ? path[i - 1] : closed ? path[n - 2] : null,
          b = i < n - 1 ? path[i + 1] : closed ? path[1] : null
        const normal = (u, v) => {
          const d = Math.hypot(v[0] - u[0], v[1] - u[1])
          return [(u[1] - v[1]) / d, (v[0] - u[0]) / d]
        }
        const m = a ? normal(a, p) : normal(p, b),
          q = b ? normal(p, b) : m
        const x = m[0] + q[0],
          y = m[1] + q[1],
          s = Math.min(2.4, 2 / Math.max(0.3, x * x + y * y))
        return [-1, 1].map((e) => [p[0] + e * w * x * s, p[1] + e * w * y * s])
      })
      for (let i = 1; i < rows.length; i++) {
        const [[a, b], [c, d]] = [rows[i - 1], rows[i]]
        const face = (list, z) =>
          list.map(([x, y], j) => o.v(x, y, Array.isArray(z) ? z[j] : z, x / 0.3, y / 0.3))
        o.f(...face([a, c, d, b], thick))
        o.f(...face([a, c, c, a], [-thick, -thick, thick, thick]))
        o.f(...face([d, b, b, d], [-thick, -thick, thick, thick]))
        if (i === 1 && !closed) o.f(...face([b, a, a, b], [-thick, -thick, thick, thick]))
        if (i === rows.length - 1 && !closed) o.f(...face([c, d, d, c], [-thick, -thick, thick, thick]))
      }
    }
    const level = (v) =>
      v <= 0.5 ? (v * waist) / 0.5 : v <= 1 ? waist + ((v - 0.5) * (1 - waist)) / 0.5 : v
    const write = (word, x, y, high, slots, w) =>
      [...word].forEach((c, i) => {
        const [a, wide] = slots(i, c)
        for (const path of strokes[c]) {
          const line = path.map(([u, v]) => [
            x + a + w / 2 + u * (wide - w),
            y + w / 2 + level(v) * (high - w),
          ])
          cut(path.length > 5 ? curve(line, 0.03) : line, w / 2)
        }
      })
    return write
  }
  return {
    frames,
    sweep,
    rod,
    bar,
    line,
    curve,
    forged,
    blade,
    leaf,
    boss,
    spiral,
    laurel,
    flower,
    rose,
    ribs,
    lettering,
  }
}
