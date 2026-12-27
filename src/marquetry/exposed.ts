// How much of each loose part of a shape can be seen at all: leaves deep in a plant hide behind
// others from every side. When a mass of leaves gets simpler those go first, and nothing has to
// grow for them.
const across = 384
// From all round, a little from below up to straight above.
const views = [-0.15, 0.2, 0.5, 0.8].flatMap((y, i) =>
  Array.from({ length: [6, 8, 8, 4][i] }, (_, k) => {
    const turn = (2 * Math.PI * (k + i / 2)) / [6, 8, 8, 4][i]
    const flat = Math.sqrt(1 - y * y)
    return [Math.cos(turn) * flat, y, Math.sin(turn) * flat]
  }),
)

/** For each vertex the share of its part that is seen, a mean over all views. */
export function exposed(position: Float32Array, index: Uint32Array, partOf: (v: number) => number) {
  const count = position.length / 3
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity]
  for (const v of index)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], position[3 * v + k])
      hi[k] = Math.max(hi[k], position[3 * v + k])
    }
  const middle = lo.map((v, k) => (v + hi[k]) / 2)
  const wide = Math.hypot(...hi.map((v, k) => v - lo[k])) || 1
  const scale = across / wide
  const seen = new Float64Array(count),
    whole = new Float64Array(count)
  const depth = new Float32Array(across * across),
    front = new Int32Array(across * across)
  const flat = new Float32Array(position.length)
  for (const [x, y, z] of views) {
    const long = Math.hypot(x, z)
    for (let i = 0; i < flat.length; i += 3) {
      const a = position[i] - middle[0],
        b = position[i + 1] - middle[1],
        c = position[i + 2] - middle[2]
      flat[i] = ((a * z - c * x) / long) * scale + across / 2
      flat[i + 1] = (b * long - (y * (a * x + c * z)) / long) * scale + across / 2
      flat[i + 2] = a * x + b * y + c * z
    }
    depth.fill(-Infinity)
    front.fill(-1)
    for (let t = 0; t < index.length; t += 3) {
      const [p, q, r] = [3 * index[t], 3 * index[t + 1], 3 * index[t + 2]]
      const area =
        (flat[q] - flat[p]) * (flat[r + 1] - flat[p + 1]) -
        (flat[r] - flat[p]) * (flat[q + 1] - flat[p + 1])
      if (!area) continue
      const part = partOf(index[t])
      whole[part] += Math.abs(area) / 2
      const x0 = Math.max(0, Math.ceil(Math.min(flat[p], flat[q], flat[r]) - 0.5)),
        x1 = Math.min(across - 1, Math.floor(Math.max(flat[p], flat[q], flat[r]) - 0.5)),
        y0 = Math.max(0, Math.ceil(Math.min(flat[p + 1], flat[q + 1], flat[r + 1]) - 0.5)),
        y1 = Math.min(across - 1, Math.floor(Math.max(flat[p + 1], flat[q + 1], flat[r + 1]) - 0.5))
      for (let j = y0; j <= y1; j++)
        for (let i = x0; i <= x1; i++) {
          const u = i + 0.5,
            v = j + 0.5
          const a = ((flat[q] - u) * (flat[r + 1] - v) - (flat[r] - u) * (flat[q + 1] - v)) / area,
            b = ((flat[r] - u) * (flat[p + 1] - v) - (flat[p] - u) * (flat[r + 1] - v)) / area,
            c = 1 - a - b
          if (a < 0 || b < 0 || c < 0) continue
          const near = a * flat[p + 2] + b * flat[q + 2] + c * flat[r + 2],
            at = j * across + i
          if (near > depth[at]) {
            depth[at] = near
            front[at] = part
          }
        }
    }
    for (const part of front) if (part >= 0) seen[part]++
  }
  return Float32Array.from({ length: count }, (_, v) => {
    const part = partOf(v)
    return whole[part] ? Math.min(1, seen[part] / whole[part]) : 0
  })
}
