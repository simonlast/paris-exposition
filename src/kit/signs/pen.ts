// Outlines of sign letters, in metres with Y up. A form is an outer contour
// followed by its counters. Forms may overlap: a letter is their union.
export type Pt = readonly [number, number]
export type Form = Pt[][]

export const rect = (x0: number, y0: number, x1: number, y1: number): Form => [
  [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ],
]
export const poly = (...points: Pt[]): Form => [points]
// Contours as flat runs of numbers, in a box with its foot at (x, y).
export const trace = (x: number, y: number, w: number, h: number, ...contours: number[][]): Form =>
  contours.map((c) => {
    const p: Pt[] = []
    for (let i = 0; i < c.length; i += 2) p.push([x + c[i] * w, y + c[i + 1] * h])
    return p
  })
export function arc(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
  n = Math.max(3, Math.ceil(Math.abs(to - from) / 7)),
): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]
  })
}
// A line of even width with mitred corners.
export function line(points: Pt[], width: number): Form {
  const last = points.length - 1,
    left: Pt[] = [],
    right: Pt[] = []
  const side = points.slice(1).map(([x, y], i) => {
    const [a, b] = points[i],
      l = Math.hypot(x - a, y - b)
    return [(b - y) / l, (x - a) / l]
  })
  for (const [i, [x, y]] of points.entries()) {
    const a = side[Math.max(0, i - 1)],
      b = side[Math.min(i, last - 1)]
    const k = width / 2 / Math.max(0.4, 1 + a[0] * b[0] + a[1] * b[1])
    const dx = (a[0] + b[0]) * k,
      dy = (a[1] + b[1]) * k
    left.push([x + dx, y + dy])
    right.push([x - dx, y - dy])
  }
  return [[...right, ...left.reverse()]]
}
// A curve through its points, with `steps` pieces between two of them.
export function smooth(knots: Pt[], steps: number): Pt[] {
  const at = (i: number) => knots[Math.min(knots.length - 1, Math.max(0, i))]
  const out: Pt[] = []
  for (let i = 0; i < knots.length - 1; i++)
    for (let j = 0; j < steps; j++) {
      const t = j / steps,
        [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
      const go = (k: 0 | 1) =>
        q[k] +
        0.5 *
          t *
          (r[k] -
            p[k] +
            t * (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k] + t * (3 * (q[k] - r[k]) + s[k] - p[k])))
      out.push([go(0), go(1)])
    }
  return [...out, knots[knots.length - 1]]
}
export const shift = (forms: Form[], dx: number, dy: number, sx = 1, sy = sx): Form[] =>
  forms.map((f) => f.map((c) => c.map(([x, y]): Pt => [x * sx + dx, y * sy + dy])))
export function extent(forms: Form[]) {
  const box = { left: Infinity, right: -Infinity, low: Infinity, high: -Infinity }
  for (const f of forms)
    for (const [x, y] of f[0]) {
      box.left = Math.min(box.left, x)
      box.right = Math.max(box.right, x)
      box.low = Math.min(box.low, y)
      box.high = Math.max(box.high, y)
    }
  return box
}
