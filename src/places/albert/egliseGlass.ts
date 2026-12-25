import type { Form } from '../cours/form.ts'
import type { P } from '../outer/alsace.ts'

// Leading of the church windows. A47107 shows close upright cames with short slanting ones
// between them, paler than the glass. The run of each piece is inferred.
export function leads(
  f: Form,
  line: readonly P[],
  z: number,
  { every = 0.088, wide = 0.009, back = true } = {},
) {
  const xs = line.map((p) => p[0])
  const [l, r] = [Math.min(...xs), Math.max(...xs)]
  const n = Math.max(1, Math.round((r - l) / every))
  // Height range of the opening at x, for a convex outline.
  const span = (x: number) => {
    const ys: number[] = []
    line.forEach((a, i) => {
      const b = line[(i + 1) % line.length]
      if (Math.abs(a[0] - b[0]) > 1e-6 && (a[0] - x) * (b[0] - x) <= 0)
        ys.push(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]))
    })
    return [Math.min(...ys), Math.max(...ys)]
  }
  const stops = Array.from({ length: n + 1 }, (_, i) =>
    i === 0 ? l + 1e-4 : i === n ? r - 1e-4 : l + ((i + 0.34 * (f.random() - 0.5)) * (r - l)) / n,
  )
  f.use('metal', 0x8f918d, 0.9)
  const came = (a: P, b: P) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]],
      long = Math.hypot(dx, dy)
    if (long < 0.01) return
    const [u, v] = [(-dy / long) * (wide / 2), (dx / long) * (wide / 2)]
    const [p, q, s, t]: P[] = [
      [a[0] - u, a[1] - v],
      [b[0] - u, b[1] - v],
      [b[0] + u, b[1] + v],
      [a[0] + u, a[1] + v],
    ]
    const [h, k] = [z + 0.004, z - 0.004]
    f.quad([p[0], p[1], h], [q[0], q[1], h], [s[0], s[1], h], [t[0], t[1], h])
    if (back) f.quad([t[0], t[1], k], [s[0], s[1], k], [q[0], q[1], k], [p[0], p[1], k])
  }
  for (let i = 0; i < stops.length; i++) {
    const [b, t] = span(stops[i])
    if (i && i < n && t - b > 0.02) came([stops[i], b], [stops[i], t])
    if (i === n) continue
    const [c, d] = span(stops[i + 1])
    const [low, high] = [Math.min(b, c), Math.max(t, d)]
    for (let y = low + 0.12 * f.random(); y < high; y += 0.07 + 0.19 * f.random()) {
      const e = y + 0.13 * (f.random() - 0.5)
      if (y > b && y < t && e > c && e < d) came([stops[i], y], [stops[i + 1], e])
    }
  }
}
