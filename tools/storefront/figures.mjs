// Small statues in the round, blended from limbs and skinned as one surface.
// Lengths in centimetres: x to the right as seen from the street, y up from the
// foot, z toward the street.
const hyp = Math.hypot
const ease = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - (h * h * k) / 4
}
// A limb between two joints, thick a at one end and b at the other.
export const limb = (p, q, a, b = a) => {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
    l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9
  const box = [0, 1, 2].map((i) => [
    Math.min(p[i] - a, q[i] - b),
    Math.max(p[i] + a, q[i] + b),
  ])
  return {
    box,
    at(x, y, z) {
      const [u, v, w] = [x - p[0], y - p[1], z - p[2]]
      const t = Math.min(1, Math.max(0, (u * d[0] + v * d[1] + w * d[2]) / l))
      return hyp(u - t * d[0], v - t * d[1], w - t * d[2]) - a - (b - a) * t
    },
  }
}
export const egg = (c, r) => ({
  box: [0, 1, 2].map((i) => [c[i] - r[i], c[i] + r[i]]),
  at(x, y, z) {
    const [u, v, w] = [x - c[0], y - c[1], z - c[2]]
    const k = hyp(u / r[0], v / r[1], w / r[2]),
      g = hyp(u / r[0] ** 2, v / r[1] ** 2, w / r[2] ** 2) || 1e-6
    return (k * (k - 1)) / g
  },
})
// A body turned through oval rings [y, x, z, half width, half depth], bottom up.
// folds [count, share, from, to] ripple the cloth between two heights.
export const body = (rings, folds) => {
  const at = (y) => {
    let i = 1
    while (i < rings.length - 1 && rings[i][0] < y) i++
    const [a, b] = [rings[i - 1], rings[i]]
    const t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])))
    const before = rings[Math.max(0, i - 2)],
      after = rings[Math.min(rings.length - 1, i + 1)]
    const h = b[0] - a[0]
    return [1, 2, 3, 4].map((k) => {
      const m = ((b[k] - before[k]) / Math.max(1e-6, b[0] - before[0])) * h,
        n = ((after[k] - a[k]) / Math.max(1e-6, after[0] - a[0])) * h
      const t2 = t * t,
        t3 = t2 * t
      return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * n
    })
  }
  const low = rings[0][0],
    high = rings.at(-1)[0]
  const wide = (k) => [
    Math.min(...rings.map((r) => r[k] - 1.15 * r[k + 2])),
    Math.max(...rings.map((r) => r[k] + 1.15 * r[k + 2])),
  ]
  return {
    box: [wide(1), [low, high], wide(2)],
    at(x, y, z) {
      const c = Math.min(high, Math.max(low, y))
      let [cx, cz, rx, rz] = at(c)
      if (folds) {
        const [n, share, from, to] = folds
        const f = Math.min(1, Math.max(0, (to - c) / (to - from)))
        const a = Math.atan2((x - cx) / rx, (z - cz) / rz)
        const s = 1 + share * f * (0.7 * Math.sin(n * a) + 0.3 * Math.sin((n * 1.7 + 1) * a + 2))
        rx *= s
        rz *= s
      }
      const k = hyp((x - cx) / rx, (z - cz) / rz)
      const side = (k - 1) * Math.min(rx, rz)
      const end = Math.max(low - y, y - high)
      return Math.max(side, end)
    },
  }
}
// Several solids as one. blend is the width of the fillet between them.
export const joined = (list, blend) => ({
  box: [0, 1, 2].map((i) => [
    Math.min(...list.map((s) => s.box[i][0])),
    Math.max(...list.map((s) => s.box[i][1])),
  ]),
  at: (x, y, z) => {
    let d = 1e3
    for (const s of list) d = ease(d, s.at(x, y, z), blend)
    return d
  },
})
export const less = (a, b, blend = 0.2) => ({
  box: a.box,
  at: (x, y, z) => -ease(-a.at(x, y, z), b.at(x, y, z), blend),
})

// Surface nets: one point in each cell that the surface crosses.
export function skin(solid, cell) {
  const low = solid.box.map((b) => b[0] - 1.6 * cell),
    n = solid.box.map((b) => Math.ceil((b[1] - b[0]) / cell) + 4)
  const [X, Y, Z] = n
  const id = (i, j, k) => i + X * (j + Y * k)
  const v = new Float32Array(X * Y * Z)
  for (let k = 0; k < Z; k++)
    for (let j = 0; j < Y; j++)
      for (let i = 0; i < X; i++)
        v[id(i, j, k)] = solid.at(low[0] + i * cell, low[1] + j * cell, low[2] + k * cell)
  const points = [],
    faces = [],
    at = new Int32Array(X * Y * Z).fill(-1)
  for (let k = 0; k < Z - 1; k++)
    for (let j = 0; j < Y - 1; j++)
      for (let i = 0; i < X - 1; i++) {
        let sx = 0, sy = 0, sz = 0, c = 0 // prettier-ignore
        for (let a = 0; a < 8; a++)
          for (let b = 0; b < 3; b++) {
            if (a & (1 << b)) continue
            const e = a | (1 << b)
            const p = v[id(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))],
              q = v[id(i + (e & 1), j + ((e >> 1) & 1), k + (e >> 2))]
            if (p < 0 === q < 0) continue
            const t = p / (p - q)
            sx += (a & 1) + (b === 0 ? t : 0)
            sy += ((a >> 1) & 1) + (b === 1 ? t : 0)
            sz += (a >> 2) + (b === 2 ? t : 0)
            c++
          }
        if (!c) continue
        at[id(i, j, k)] = points.length
        points.push([low[0] + (i + sx / c) * cell, low[1] + (j + sy / c) * cell, low[2] + (k + sz / c) * cell])
      }
  for (let k = 1; k < Z - 1; k++)
    for (let j = 1; j < Y - 1; j++)
      for (let i = 1; i < X - 1; i++) {
        const here = v[id(i, j, k)] < 0
        const quad = (other, a, b, c, d) => {
          if (here === other < 0) return
          const f = [a, b, c, d].map((q) => at[q])
          faces.push(here ? f : f.reverse())
        }
        quad(v[id(i + 1, j, k)], id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k))
        quad(v[id(i, j + 1, k)], id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1))
        quad(v[id(i, j, k + 1)], id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k))
      }
  return { points, faces }
}
