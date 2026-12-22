// Shapes cut from sheet metal and hammered round at the edge, from outlines
// traced on a photograph. Outlines are in millimetres.
import { ShapeUtils, Vector2 } from 'three'

const cross = (p, a, b) => (a.x - p.x) * (b.y - p.y) - (a.y - p.y) * (b.x - p.x)
export function cut(
  { part },
  s,
  { region, tint = 1, frame, z0 = 0, rise = 0.005, round = 4.4, finish = 'gloss' },
) {
  const mm = 0.001
  const o = part(finish, region, { frame, tint })
  const ring = (q, solid) => {
    const v = q.map(([x, y]) => new Vector2(x, y))
    if (ShapeUtils.isClockWise(v) === solid) v.reverse()
    return v
  }
  const loops = [ring(s.outline, true), ...s.holes.map((h) => ring(h, false))]
  const every = loops.flat()
  // How far the hammered edge rolls in before it meets the opposite side.
  const inset = loops.map((v) =>
    v.map((p, i) => {
      const a = v[(i + v.length - 1) % v.length],
        b = v[(i + 1) % v.length]
      const n = new Vector2(a.y - b.y, b.x - a.x).normalize()
      let room = round
      for (const w of loops)
        for (let k = 0; k < w.length; k++) {
          const c = w[k],
            d = w[(k + 1) % w.length]
          if (c === p || d === p) continue
          const e = new Vector2().subVectors(d, c),
            den = n.x * e.y - n.y * e.x
          if (Math.abs(den) < 1e-6) continue
          const t = ((c.x - p.x) * e.y - (c.y - p.y) * e.x) / den,
            u = ((c.x - p.x) * n.y - (c.y - p.y) * n.x) / den
          if (t > 0.05 && u >= 0 && u <= 1) room = Math.min(room, t * 0.42)
        }
      return { p, n, room }
    }),
  )
  const rows = [
    [0, -0.002],
    [0, 0.0006],
    [0.42, 0.72],
    [1, 1],
  ].map(([k, h], level) =>
    inset.map((v) =>
      v.map(({ p, n, room }) =>
        o.v(
          (p.x + n.x * room * k) * mm,
          (p.y + n.y * room * k) * mm,
          level < 2 ? z0 + h : z0 + 0.0006 + h * rise * Math.min(1, 0.3 + room / 4),
          0.2 + p.x / 900 + 0.3 * k,
          0.3 + p.y / 1200,
        ),
      ),
    ),
  )
  for (let l = 1; l < rows.length; l++)
    rows[l].forEach((v, j) => {
      const w = rows[l - 1][j]
      for (let i = 0; i < v.length; i++) {
        const k = (i + 1) % v.length
        o.f(w[i], w[k], v[k], v[i])
      }
    })
  const cap = rows.at(-1).flat(),
    foot = rows[0].flat()
  for (const t of ShapeUtils.triangulateShape(loops[0], loops.slice(1))) {
    const q = cross(every[t[0]], every[t[1]], every[t[2]]) > 0 ? t : [t[0], t[2], t[1]]
    o.f(...q.map((i) => cap[i]))
    o.f(...[...q].reverse().map((i) => foot[i]))
  }
  o.done()
}
