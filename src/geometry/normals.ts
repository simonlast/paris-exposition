// Indexed, area-weighted normals. Work directly in the same typed buffers
// uploaded by Three, without per-triangle attribute access or intermediate
// vector objects. Write each normal once more to unit length after summing.
export function smooth(p: Float32Array, index: Uint16Array | Uint32Array, destination?: Float32Array) {
  if (destination && (destination.length !== p.length || destination.buffer === p.buffer))
    throw Error('Normal storage must match and be separate from positions')
  const out = destination ? destination.fill(0) : new Float32Array(p.length)
  for (let k = 0; k < index.length; k += 3) {
    const a = index[k] * 3,
      b = index[k + 1] * 3,
      c = index[k + 2] * 3
    const ux = p[c] - p[b],
      uy = p[c + 1] - p[b + 1],
      uz = p[c + 2] - p[b + 2]
    const vx = p[a] - p[b],
      vy = p[a + 1] - p[b + 1],
      vz = p[a + 2] - p[b + 2]
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx
    for (let j = k; j < k + 3; j++) {
      const i = 3 * index[j]
      out[i] += x
      out[i + 1] += y
      out[i + 2] += z
    }
  }
  for (let i = 0; i < out.length; i += 3) {
    const x = out[i],
      y = out[i + 1],
      z = out[i + 2]
    const length = Math.sqrt(x * x + y * y + z * z) || 1
    out[i] = x / length
    out[i + 1] = y / length
    out[i + 2] = z / length
  }
  return out
}
