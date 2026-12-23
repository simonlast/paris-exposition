// Counts the threads of a cloth that pass through one of its faces. `every` looks at a
// part of the threads only. A tidy flag has none, or a few inside a tight fold.
export function tangles(p, nx, ny, every = 1) {
  const across = nx + 1,
    n = across * (ny + 1)
  const cell =
    2.2 *
    Math.max(
      Math.hypot(p[3] - p[0], p[4] - p[1], p[5] - p[2]),
      Math.hypot(p[3 * across] - p[0], p[3 * across + 1] - p[1], p[3 * across + 2] - p[2]),
    )
  const heads = new Int32Array(1 << 14).fill(-1),
    faces = 2 * nx * ny,
    next = new Int32Array(faces),
    at = new Int32Array(3 * faces)
  const key = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & (heads.length - 1)
  let f = 0
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * across + i
      for (const [b, c] of [
        [a + 1, a + across + 1],
        [a + across + 1, a + across],
      ]) {
        at.set([a, b, c], 3 * f)
        const [x, y, z] = [0, 1, 2].map((e) =>
          Math.floor((p[3 * a + e] + p[3 * b + e] + p[3 * c + e]) / 3 / cell),
        )
        const h = key(x, y, z)
        next[f] = heads[h]
        heads[h] = f++
      }
    }
  let count = 0
  for (let i = 0; i < n; i += every)
    for (const o of [i % across < nx ? i + 1 : -1, i + across < n ? i + across : -1])
      if (o >= 0 && pierced(i, o)) count++
  return count * every

  function pierced(i, o) {
    const [ax, ay, az] = [p[3 * i], p[3 * i + 1], p[3 * i + 2]]
    const dx = p[3 * o] - ax,
      dy = p[3 * o + 1] - ay,
      dz = p[3 * o + 2] - az
    const [x, y, z] = [ax + dx / 2, ay + dy / 2, az + dz / 2].map((v) => Math.floor(v / cell))
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (let c = -1; c <= 1; c++)
          for (let t = heads[key(x + a, y + b, z + c)]; t >= 0; t = next[t]) {
            const [u, v, w] = [at[3 * t], at[3 * t + 1], at[3 * t + 2]]
            if (u === i || v === i || w === i || u === o || v === o || w === o) continue
            const ex = p[3 * v] - p[3 * u],
              ey = p[3 * v + 1] - p[3 * u + 1],
              ez = p[3 * v + 2] - p[3 * u + 2]
            const gx = p[3 * w] - p[3 * u],
              gy = p[3 * w + 1] - p[3 * u + 1],
              gz = p[3 * w + 2] - p[3 * u + 2]
            const qx = dy * gz - dz * gy,
              qy = dz * gx - dx * gz,
              qz = dx * gy - dy * gx
            const det = ex * qx + ey * qy + ez * qz
            if (Math.abs(det) < 1e-12) continue
            const sx = ax - p[3 * u],
              sy = ay - p[3 * u + 1],
              sz = az - p[3 * u + 2]
            const m = (sx * qx + sy * qy + sz * qz) / det
            if (m < 0 || m > 1) continue
            const rx = sy * ez - sz * ey,
              ry = sz * ex - sx * ez,
              rz = sx * ey - sy * ex
            const k = (dx * rx + dy * ry + dz * rz) / det
            if (k < 0 || m + k > 1) continue
            const l = (gx * rx + gy * ry + gz * rz) / det
            if (l > 0 && l < 1) return true
          }
    return false
  }
}
