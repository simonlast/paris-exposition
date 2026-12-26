export const airAcross = 120
export const airUp = 60

// Dust shows where sun and shade lie side by side. Air that is sunlit all round only lays a
// milky veil over what stands behind it, so of the sun in each cell of 28 cm no more counts
// than what it has over its surroundings, four cells every way.
export function shafts(air: Uint8Array) {
  const reach = 4
  let from = Float32Array.from(air)
  for (const [step, length] of [
    [1, airAcross],
    [airAcross, airUp],
    [airAcross * airUp, airAcross],
  ]) {
    const to = new Float32Array(from.length)
    for (let start = 0; start < from.length; start++) {
      if (Math.floor(start / step) % length) continue
      let sum = 0
      for (let i = 0; i < reach; i++) sum += from[start + i * step]
      for (let i = 0; i < length; i++) {
        if (i + reach < length) sum += from[start + (i + reach) * step]
        if (i > reach) sum -= from[start + (i - reach - 1) * step]
        to[start + i * step] = sum / (Math.min(length - 1, i + reach) - Math.max(0, i - reach) + 1)
      }
    }
    from = to
  }
  return air.map((sun, i) => Math.max(0, sun - from[i]))
}
