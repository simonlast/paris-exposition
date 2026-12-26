import * as T from 'three'

// Rooftop sculpture modelled as blended round limbs, then skinned with a
// surface net. Each limb is a tapered capsule: two ends and two radii.
export type Limb = [T.Vector3Tuple, T.Vector3Tuple, number, number]
export type Skin = { position: number[]; normal: number[]; index: number[] }

export function pose(limbs: Limb[], m: T.Matrix4): Limb[] {
  const scale = m.getMaxScaleOnAxis(),
    v = new T.Vector3()
  const move = (p: T.Vector3Tuple) =>
    v
      .set(...p)
      .applyMatrix4(m)
      .toArray() as T.Vector3Tuple
  return limbs.map(([a, b, r, s]) => [move(a), move(b), r * scale, s * scale])
}

export function skin(limbs: Limb[], cell: number, blend = cell * 0.9): Skin {
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9]
  for (const [a, b, r, s] of limbs)
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], a[i] - r, b[i] - s)
      hi[i] = Math.max(hi[i], a[i] + r, b[i] + s)
    }
  const pad = 2 * cell + blend
  const n = lo.map((l, i) => Math.ceil((hi[i] - l + 2 * pad) / cell) + 1)
  const at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k)
  // Sum of exponentials: a smooth union that does not depend on limb order.
  const field = new Float32Array(n[0] * n[1] * n[2])
  for (const [a, b, r, s] of limbs) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      dd = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9
    const reach = Math.max(r, s) + 3 * cell + 3 * blend
    const from = [0, 1, 2].map((i) =>
      Math.max(0, Math.floor((Math.min(a[i], b[i]) - reach - lo[i] + pad) / cell)),
    )
    const to = [0, 1, 2].map((i) =>
      Math.min(n[i] - 1, Math.ceil((Math.max(a[i], b[i]) + reach - lo[i] + pad) / cell)),
    )
    for (let k = from[2]; k <= to[2]; k++)
      for (let j = from[1]; j <= to[1]; j++)
        for (let i = from[0]; i <= to[0]; i++) {
          const x = lo[0] - pad + i * cell - a[0],
            y = lo[1] - pad + j * cell - a[1],
            z = lo[2] - pad + k * cell - a[2]
          const t = Math.min(1, Math.max(0, (x * d[0] + y * d[1] + z * d[2]) / dd))
          const away = Math.hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) - r - (s - r) * t
          field[at(i, j, k)] += Math.exp((-4 * away) / blend)
        }
  }
  // Surface nets: one vertex in each cell the surface crosses.
  const value = (i: number) => (field[i] > 0 ? Math.log(field[i]) : -40)
  const position: number[] = [],
    normal: number[] = [],
    index: number[] = []
  const id = new Int32Array(field.length).fill(-1)
  const corner = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => at(c & 1, (c >> 1) & 1, c >> 2))
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        const o = at(i, j, k)
        let inside = 0
        for (const c of corner) if (field[o + c] > 1) inside++
        if (!inside || inside === 8) continue
        const f = corner.map((c) => value(o + c))
        const p = [0, 0, 0],
          g = [0, 0, 0]
        let crossings = 0
        for (let c = 0; c < 8; c++)
          for (let axis = 0; axis < 3; axis++) {
            const e = c | (1 << axis)
            if (e === c) continue
            g[axis] -= f[e] - f[c]
            if (f[c] > 0 === f[e] > 0) continue
            const t = f[c] / (f[c] - f[e])
            for (let q = 0; q < 3; q++) p[q] += (c >> q) & 1
            p[axis] += t
            crossings++
          }
        id[o] = position.length / 3
        const length = Math.hypot(g[0], g[1], g[2]) || 1
        for (let q = 0; q < 3; q++) {
          position.push(lo[q] - pad + ([i, j, k][q] + p[q] / crossings) * cell)
          normal.push(g[q] / length)
        }
      }
  const step = [1, n[0], n[0] * n[1]]
  for (let k = 1; k < n[2] - 1; k++)
    for (let j = 1; j < n[1] - 1; j++)
      for (let i = 1; i < n[0] - 1; i++) {
        const o = at(i, j, k)
        for (let axis = 0; axis < 3; axis++) {
          const inside = field[o] > 1
          if (inside === field[o + step[axis]] > 1) continue
          const u = step[(axis + 1) % 3],
            v = step[(axis + 2) % 3]
          const [a, b, c, d] = [id[o - u - v], id[o - v], id[o], id[o - u]]
          if (inside) index.push(a, b, c, a, c, d)
          else index.push(a, c, b, a, d, c)
        }
      }
  return { position, normal, index }
}
