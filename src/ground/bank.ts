// Lawns laid as a shallow bank. The turf comes up from the gravel in a rounded
// shoulder and its edge wanders by a few centimetres. In A45551 the shoulder is
// about 20 cm high and 70 cm wide, measured against the chairs at its foot. The
// skyline of the grass there and in A45506 puts the middle near 28 cm.
export type Corner = readonly [x: number, z: number]

// How far a point lies inside an outline. Negative outside.
export function inside(outline: readonly Corner[], x: number, z: number) {
  let near = Infinity,
    odd = false
  outline.forEach(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length]
    const dx = bx - ax,
      dz = bz - az
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    near = Math.min(near, Math.hypot(ax + dx * t - x, az + dz * t - z))
    if (az > z !== bz > z && x < ax + (dx * (z - az)) / dz) odd = !odd
  })
  return odd ? near : -near
}

export function bankHeight(outline: readonly Corner[], x: number, z: number, rise = 0.2, wide = 0.7) {
  const depth = Math.max(0, inside(outline, x, z) / wide)
  const curve = (t: number) => 1 - (1 - Math.min(1, t)) ** 2
  return rise * (curve(depth) + 0.4 * curve(depth / 3.2))
}

// The outline with an uneven edge, `by` metres either way.
export function ragged(outline: readonly Corner[], by = 0.035, step = 0.22): Corner[] {
  return outline.flatMap(([ax, az], i): Corner[] => {
    const [bx, bz] = outline[(i + 1) % outline.length]
    const long = Math.hypot(bx - ax, bz - az)
    // Rounded corners can give the same point twice.
    if (long < 1e-6) return []
    const n = Math.max(1, Math.round(long / step))
    return Array.from({ length: n }, (_, k): Corner => {
      const x = ax + ((bx - ax) * k) / n,
        z = az + ((bz - az) * k) / n
      const out =
        by *
        (0.45 * Math.sin(1.9 * x + 1.3 * z) +
          0.3 * Math.sin(4.7 * z - 3.9 * x) +
          0.25 * Math.sin(11.3 * x + 8.9 * z))
      return [x + (out * (bz - az)) / long, z - (out * (bx - ax)) / long]
    })
  })
}
