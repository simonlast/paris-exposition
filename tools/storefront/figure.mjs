// Smooth figures from soft unions of simple solids, meshed with surface nets.
// Used for the small wax mannequins of the period windows.
import { Vector3 } from 'three'

const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const capsule = (a, b, r, s = r) => {
  const ab = new Vector3().subVectors(b, a),
    l = ab.lengthSq()
  return (p) => {
    const x = p.x - a.x,
      y = p.y - a.y,
      z = p.z - a.z
    const t = clamp((x * ab.x + y * ab.y + z * ab.z) / l, 0, 1)
    return Math.hypot(x - t * ab.x, y - t * ab.y, z - t * ab.z) - (r + (s - r) * t)
  }
}
export const egg = (c, r) => (p) => {
  const x = (p.x - c.x) / r.x,
    y = (p.y - c.y) / r.y,
    z = (p.z - c.z) / r.z
  return (Math.hypot(x, y, z) - 1) * Math.min(r.x, r.y, r.z)
}
// Polynomial soft minimum: neighbouring solids flow into one another.
export const blend =
  (k, ...solids) =>
  (p) => {
    let d = solids[0](p)
    for (let i = 1; i < solids.length; i++) {
      const e = solids[i](p),
        h = Math.max(k - Math.abs(d - e), 0) / k
      d = Math.min(d, e) - (h * h * k) / 4
    }
    return d
  }
export function mesh(solid, low, high, cell) {
  const n = ['x', 'y', 'z'].map((k) => Math.ceil((high[k] - low[k]) / cell) + 1),
    id = (i, j, k) => i + n[0] * (j + n[1] * k)
  const field = new Float32Array(n[0] * n[1] * n[2]),
    q = new Vector3()
  for (let k = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++)
        field[id(i, j, k)] = solid(q.set(low.x + i * cell, low.y + j * cell, low.z + k * cell))
  const p = [],
    index = [],
    at = new Map()
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        const c = [],
          s = [0, 0, 0]
        let count = 0
        for (let v = 0; v < 8; v++) c.push(field[id(i + (v & 1), j + ((v >> 1) & 1), k + (v >> 2))])
        for (let v = 0; v < 8; v++)
          for (const b of [1, 2, 4]) {
            const w = v | b
            if (v & b || c[v] < 0 === c[w] < 0) continue
            const t = c[v] / (c[v] - c[w])
            for (let a = 0; a < 3; a++) s[a] += ((v >> a) & 1) + (b === 1 << a ? t : 0)
            count++
          }
        if (!count) continue
        at.set(id(i, j, k), p.length)
        p.push(
          new Vector3(
            low.x + (i + s[0] / count) * cell,
            low.y + (j + s[1] / count) * cell,
            low.z + (k + s[2] / count) * cell,
          ),
        )
      }
  const step = [1, n[0], n[0] * n[1]]
  for (let k = 1; k < n[2] - 1; k++)
    for (let j = 1; j < n[1] - 1; j++)
      for (let i = 1; i < n[0] - 1; i++)
        for (let a = 0; a < 3; a++) {
          const o = id(i, j, k),
            f = field[o] < 0
          if (f === field[o + step[a]] < 0) continue
          const u = step[(a + 1) % 3],
            v = step[(a + 2) % 3]
          const r = [o - u - v, o - v, o, o - u].map((x) => at.get(x))
          if (!f) r.reverse()
          index.push(r[0], r[1], r[2], r[0], r[2], r[3])
        }
  return { p, index }
}
