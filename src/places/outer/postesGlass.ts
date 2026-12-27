import type { Form, XYZ } from '../cours/form.ts'

// The leaded windows of the hall, by Gruber. Outlines were measured on notices 00159542 and
// 00159543 from outside and 00159151 from inside. The copies are too small for the picture in the
// glass, so only its leads are drawn: a net of upright and level lines, with a few long boughs.
export type Pane = [number, number][]
export const octagon: Pane = [
  [-0.99, 4.9],
  [0.99, 4.9],
  [1.92, 5.52],
  [1.92, 6.36],
  [0.99, 6.98],
  [-0.99, 6.98],
  [-1.92, 6.36],
  [-1.92, 5.52],
]
export const hexagon: Pane = [
  [0, 5.29],
  [0.48, 5.62],
  [0.48, 6.38],
  [0, 6.71],
  [-0.48, 6.38],
  [-0.48, 5.62],
]
// Three lights side by side make a flat hexagon with two uprights.
export const eastGlass: Pane[] = [
  [
    [-1.54, 4.83],
    [-1.54, 6.68],
    [-2.18, 6.24],
    [-2.18, 5.27],
  ],
  [
    [-1.17, 4.77],
    [1.17, 4.77],
    [1.17, 6.78],
    [-1.17, 6.78],
  ],
  [
    [1.54, 4.83],
    [2.18, 5.27],
    [2.18, 6.24],
    [1.54, 6.68],
  ],
]
// The stretch of a line that lies within a convex outline.
function clip(pane: Pane, [x, y]: number[], [X, Y]: number[]): [number, number] | undefined {
  let [t, T] = [0, 1]
  const m = pane.reduce(([a, b], [c, d]) => [a + c / pane.length, b + d / pane.length], [0, 0])
  for (const [i, [a, b]] of pane.entries()) {
    const [c, d] = pane[(i + 1) % pane.length]
    const side = (u: number, v: number) => (c - a) * (v - b) - (d - b) * (u - a)
    const sign = Math.sign(side(m[0], m[1]))
    const [p, q] = [sign * side(x, y), sign * side(X, Y)]
    if (p < 0 && q < 0) return
    if (p * q < 0) {
      const k = p / (p - q)
      if (p < 0) t = Math.max(t, k)
      else T = Math.min(T, k)
    }
  }
  return T - t > 1e-3 ? [t, T] : undefined
}
export function leaded(f: Form, pane: Pane, z: number) {
  // Gruber's glass was pale and let the day through without a view.
  f.use('milk', 0x9c9c8c)
  const m = pane.reduce(([a, b], [c, d]) => [a + c / pane.length, b + d / pane.length], [0, 0])
  // Seen from both sides.
  pane.forEach((a, i) => {
    const b = pane[(i + 1) % pane.length]
    const [p, q, r]: XYZ[] = [
      [a[0], a[1], z],
      [b[0], b[1], z],
      [m[0], m[1], z],
    ]
    f.tri(p, q, r)
    f.tri(r, q, p)
  })
  const xs = pane.map(([x]) => x),
    ys = pane.map(([, y]) => y)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  f.use('metal', 0x26282a)
  pane.forEach((a, i) => {
    const b = pane[(i + 1) % pane.length]
    f.bar([a[0], a[1], z], [b[0], b[1], z], 0.06, 0.06)
  })
  const rod = (a: number[], b: number[], w: number) => {
    const c = clip(pane, a, b)
    if (!c) return
    const at = (t: number): XYZ => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z]
    f.bar(at(c[0]), at(c[1]), w, w * 1.6)
  }
  const n = Math.max(2, Math.round((x1 - x0) / 0.42)),
    k = Math.max(2, Math.round((y1 - y0) / 0.42))
  for (let i = 1; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    rod([x, y0], [x, y1], i % 3 ? 0.012 : 0.024)
  }
  for (let j = 1; j < k; j++) {
    const y = y0 + ((y1 - y0) * j) / k
    rod([x0, y], [x1, y], j % 2 ? 0.012 : 0.022)
  }
  // Boughs that cross the net, as the plate of the hall shows in the north window.
  if (x1 - x0 < 2) return
  for (const [h, rise, bend] of [
    [0.3, 0.42, 0.1],
    [0.62, -0.2, 0.08],
    [0.16, 0.12, -0.05],
  ]) {
    const at = (t: number) => [
      x0 + (x1 - x0) * t,
      y0 + (y1 - y0) * (h + rise * t + bend * Math.sin(Math.PI * 2 * t)),
    ]
    for (let i = 0; i < 12; i++) rod(at(i / 12), at((i + 1) / 12), 0.013)
  }
}
