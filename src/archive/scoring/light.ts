// Compare the light and dark pattern at a chosen scale without matching
// autochrome dyes. Pool before measuring to ignore grain and bright wires.
export function lightPattern(a: Uint8Array, b: Uint8Array, width: number, height: number, span: number) {
  if (
    ![width, height, span].every(Number.isSafeInteger) ||
    width * height !== a.length ||
    b.length !== a.length ||
    span < 2 ||
    span > Math.min(width, height) * 0.125
  )
    throw Error('Invalid light pattern dimensions')
  const stride = width + 1
  function table(gray: Uint8Array) {
    const sum = new Float64Array(stride * (height + 1))
    for (let y = 0; y < height; y++) {
      let total = 0
      for (let x = 0; x < width; x++) {
        total += gray[y * width + x]
        const p = y * stride + x + 1
        sum[p + stride] = sum[p] + total
      }
    }
    return sum
  }
  const photo = table(a),
    render = table(b)
  function average(t: Float64Array, p: number, r: number) {
    const u = p - r * stride,
      d = p + r * stride
    return (t[d + r] - t[d - r] - t[u + r] + t[u - r]) / (4 * r * r)
  }
  function contrast(t: Float64Array, p: number) {
    const outer = average(t, p, span)
    return (average(t, p, Math.max(1, Math.round(span / 4))) - outer) / Math.max(32, outer)
  }
  let scan = 0,
    sim = 0,
    cross = 0,
    count = 0
  const mx = Math.ceil(0.08 * width) + span,
    my = Math.ceil(0.08 * height) + span
  for (let y = my; y < height - my; y++)
    for (let x = mx; x < width - mx; x++) {
      const i = y * stride + x
      const a = contrast(photo, i),
        b = contrast(render, i)
      scan += a * a
      sim += b * b
      cross += a * b
      count++
    }
  if (!scan) throw Error('No reference contrast')
  return {
    span,
    reference: Math.sqrt(scan / count),
    rendered: Math.sqrt(sim / count),
    ratio: Math.sqrt(sim / scan),
    agreement: sim ? cross / Math.sqrt(scan * sim) : 0,
  }
}
