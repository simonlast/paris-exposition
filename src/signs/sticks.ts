import { arc, line, type Form, type Pt } from './pen.ts'

// Tall capitals of one even strip with round ends.
const ring = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n = 14) =>
  arc(cx, cy, rx, ry, a, b, n)
// Strokes in a box w wide, along the middle of the strip.
const strokes: Record<string, (w: number, h: number, bar?: number) => Pt[][]> = {
  A: (w, h, bar = 0.27) => [
    [
      [0, 0],
      [w * 0.47, h],
      [w * 0.55, h],
      [w, 0],
    ],
    [
      [w * 0.48 * bar, h * bar],
      [w * (1 - 0.45 * bar), h * bar],
    ],
  ],
  B: (w, h) => [
    [[0, 0], [0, h], ...ring(w * 0.42, h * 0.77, w * 0.42, h * 0.23, 90, -90), [0, h * 0.54]],
    [...ring(w * 0.45, h * 0.27, w * 0.55, h * 0.27, 90, -90), [0, 0]],
  ],
  // With its tail hanging into the space between the lines. A47098.
  Ç: (w, h) => [
    ...strokes.C(w, h),
    [
      [w * 0.52, 0],
      [w * 0.62, -0.03],
      [w * 0.36, -0.062],
    ],
  ],
  C: (w, h) => [
    [
      ...ring(w * 0.5, h * 0.8, w * 0.5, h * 0.2, 10, 180),
      ...ring(w * 0.5, h * 0.2, w * 0.5, h * 0.2, 180, 350),
    ],
  ],
  D: (w, h) => [
    [
      [0, 0],
      [0, h],
      ...ring(w * 0.3, h * 0.7, w * 0.7, h * 0.3, 90, 0),
      ...ring(w * 0.3, h * 0.3, w * 0.7, h * 0.3, 0, -90),
      [0, 0],
    ],
  ],
  E: (w, h) => [
    [
      [w, h],
      [0, h],
      [0, 0],
      [w, 0],
    ],
    [
      [0, h * 0.5],
      [w * 0.85, h * 0.5],
    ],
  ],
  F: (w, h) => [
    [
      [w, h],
      [0, h],
      [0, 0],
    ],
    [
      [0, h * 0.5],
      [w * 0.85, h * 0.5],
    ],
  ],
  G: (w, h) => [
    [
      ...ring(w * 0.5, h * 0.8, w * 0.5, h * 0.2, 10, 180),
      ...ring(w * 0.5, h * 0.2, w * 0.5, h * 0.2, 180, 360),
      [w, h * 0.45],
      [w * 0.55, h * 0.45],
    ],
  ],
  H: (w, h) => [
    [
      [0, 0],
      [0, h],
    ],
    [
      [w, 0],
      [w, h],
    ],
    [
      [0, h * 0.5],
      [w, h * 0.5],
    ],
  ],
  I: (w, h) => [
    [
      [w / 2, 0],
      [w / 2, h],
    ],
  ],
  J: (w, h) => [[[w, h], ...ring(w * 0.4, h * 0.2, w * 0.6, h * 0.2, 0, -120)]],
  K: (w, h) => [
    [
      [0, 0],
      [0, h],
    ],
    [
      [w, h],
      [0, h * 0.42],
    ],
    [
      [w * 0.36, h * 0.62],
      [w, 0],
    ],
  ],
  L: (w, h) => [
    [
      [0, h],
      [0, 0],
      [w, 0],
    ],
  ],
  M: (w, h) => [
    [
      [0, 0],
      [0, h],
      [w / 2, h * 0.5],
      [w, h],
      [w, 0],
    ],
  ],
  N: (w, h) => [
    [
      [0, 0],
      [0, h],
      [w, 0],
      [w, h],
    ],
  ],
  O: (w, h) => [
    [
      ...ring(w / 2, h * 0.76, w / 2, h * 0.24, 0, 180),
      ...ring(w / 2, h * 0.24, w / 2, h * 0.24, 180, 360),
      [w, h * 0.76],
    ],
  ],
  P: (w, h) => [
    [[0, 0], [0, h], ...ring(w * 0.42, h * 0.75, w * 0.58, h * 0.25, 90, -90), [0, h * 0.5]],
  ],
  R: (w, h) => [
    [[0, 0], [0, h], ...ring(w * 0.42, h * 0.76, w * 0.52, h * 0.24, 90, -90), [0, h * 0.52]],
    [
      [w * 0.4, h * 0.52],
      [w, 0],
    ],
  ],
  S: (w, h) => [
    [
      ...ring(w * 0.52, h * 0.8, w * 0.46, h * 0.2, 25, 200),
      ...ring(w * 0.48, h * 0.22, w * 0.5, h * 0.22, 25, -150),
    ],
  ],
  T: (w, h) => [
    [
      [0, h],
      [w, h],
    ],
    [
      [w * 0.52, h],
      [w * 0.52, 0],
    ],
  ],
  U: (w, h) => [[[0, h], ...ring(w / 2, h * 0.2, w / 2, h * 0.2, 180, 360), [w, h]]],
  V: (w, h) => [
    [
      [0, h],
      [w / 2, 0],
      [w, h],
    ],
  ],
  Y: (w, h) => [
    [
      [0, h],
      [w / 2, h * 0.5],
      [w, h],
    ],
    [
      [w / 2, h * 0.5],
      [w / 2, 0],
    ],
  ],
}
export const dot = ([x, y]: Pt, r: number): Form => [arc(x, y, r, r, 0, 360, 10).slice(1)]
// The strip ends in a half round, which the plate shows on every free end.
// A sharp turn starts a new piece, so that no stroke loses its width there.
export function strip(path: Pt[], t: number): Form[] {
  const pieces: Pt[][] = [[path[0]]]
  for (let i = 1; i < path.length; i++) {
    const last = pieces[pieces.length - 1]
    last.push(path[i])
    const next = path[i + 1]
    if (!next) continue
    const [a, b] = [path[i - 1], path[i]]
    const u = [b[0] - a[0], b[1] - a[1]],
      v = [next[0] - b[0], next[1] - b[1]]
    if (u[0] * v[0] + u[1] * v[1] < 0.5 * Math.hypot(...u) * Math.hypot(...v)) pieces.push([b])
  }
  return pieces.flatMap((p) => [line(p, t), dot(p[0], t / 2), dot(p[p.length - 1], t / 2)])
}
export function letter(
  c: string,
  l: number,
  r: number,
  foot: number,
  h: number,
  t: number,
  bar?: number,
) {
  const w = Math.max(0, r - l - t)
  return strokes[c](w, h - t, bar).flatMap((p) =>
    strip(
      p.map(([x, y]): Pt => [x + l + t / 2, y + foot + t / 2]),
      t,
    ),
  )
}
