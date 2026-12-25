import type { Form, XYZ } from '../cours/form.ts'

// One leaf of the gate by Raymond Subes, drawn from the ministry's photograph 00159537, which
// shows both leaves shut and square on. Bars of round iron run from flower to flower: each
// leaves a flower as one side of a pointed loop, crosses its twin and turns a quarter into the
// loop of the next flower.
const iron = 0x45505e
const pitch = 0.258
const wide = 1.04
const foot = 0.055
export const gateHigh = 2.94

// `e` is the side of the hinge: 1 hangs on the right and reaches out to the left.
export function gate(f: Form, e: number) {
  // From the hinge, x is measured along the leaf towards the avenue.
  const at = (x: number, y: number, z = 0): XYZ => [e * x, y, z]
  const X = (i: number) => 0.155 + pitch * i
  const Y = (j: number) => foot + 0.235 + pitch * j
  const [columns, rows] = [3, 11]
  f.use('metal', iron)
  // Posts: a plain one on the hinge, three thin rods where the leaves meet.
  f.box(e * 0.02, 0, 0, 0.04, gateHigh + 0.05, 0.045, 0.004)
  f.lathe(
    e * 0.02,
    0,
    [
      [gateHigh + 0.05, 0.03],
      [gateHigh + 0.09, 0.034],
      [gateHigh + 0.12, 0],
    ],
    10,
  )
  for (const x of [wide - 0.15, wide - 0.1, wide - 0.02])
    f.box(e * x, foot, 0, x > wide - 0.05 ? 0.034 : 0.016, gateHigh - foot, 0.034, 0.003)
  for (const y of [foot, gateHigh - 0.03]) f.box((e * wide) / 2, y, 0, wide, 0.03, 0.04, 0.003)
  const [left, right, low, high] = [0.04, wide - 0.155, foot + 0.03, gateHigh - 0.03]
  // From one flower to the next across a diagonal, in units of the pitch.
  const loop: number[][] = [
    [0, 0.02],
    [-0.1, 0.17],
    [-0.115, 0.3],
    [-0.07, 0.44],
    [0.015, 0.56],
    [0.13, 0.72],
    [0.28, 0.87],
    [0.44, 0.985],
    [0.56, 1.07],
    [0.7, 1.115],
    [0.83, 1.1],
    [0.98, 1],
  ]
  const strand = (cx: number, cy: number, sx: number, sy: number, flip: boolean) => {
    let line: XYZ[] = []
    const flush = () => {
      if (line.length > 1) f.tube(line, 0.0068, 6)
      line = []
    }
    for (let k = 1; k < loop.length; k++) {
      // Two short steps between the points, on a smooth curve.
      for (const t of [0, 0.5]) {
        const p = [k - 2, k - 1, k, k + 1].map((i) => loop[Math.max(0, Math.min(loop.length - 1, i))])
        const c = [0, 1].map(
          (m) =>
            0.5 *
            (2 * p[1][m] +
              (p[2][m] - p[0][m]) * t +
              (2 * p[0][m] - 5 * p[1][m] + 4 * p[2][m] - p[3][m]) * t * t +
              (3 * p[1][m] - p[0][m] - 3 * p[2][m] + p[3][m]) * t ** 3),
        )
        const [u, v] = flip ? [c[1], c[0]] : c
        const [x, y] = [cx + sx * u * pitch, cy + sy * v * pitch]
        if (x < left || x > right || y < low || y > high) {
          flush()
          continue
        }
        line.push(at(x, y, flip ? 0.005 : -0.005))
      }
    }
    flush()
  }
  for (let i = -1; i <= columns; i++)
    for (let j = -1; j <= rows; j++) {
      // Flowers stand where the sum is odd: the middle column has the lowest.
      if ((i + j) % 2 === 0) continue
      const [x, y] = [X(i), Y(j)]
      for (const s of [-1, 1]) for (const t of [-1, 1]) strand(x, y, s, t, false)
      if (i < 0 || i >= columns || j < 0 || j >= rows || y > high - 0.03) continue
      flower(f, at(x, y))
    }
}
// Eight round petals about a boss, on both faces.
function flower(f: Form, [x, y]: XYZ) {
  f.use('metal', iron, 0.92)
  for (const s of [1, -1])
    f.at(x, y, 0, s > 0 ? 0 : 180, () => {
      const n = 8
      const dome = (a: number, b: number, r: number, h: number, z: number) => {
        const m = 8
        for (let i = 0; i < m; i++) {
          const [p, q] = [i, i + 1].map((k) => (k / m) * 2 * Math.PI)
          const o = (t: number, k: number, d: number): XYZ => [
            a + r * k * Math.cos(t),
            b + r * k * Math.sin(t),
            z + d,
          ]
          f.quad(o(p, 1, 0), o(q, 1, 0), o(q, 0.72, h * 0.75), o(p, 0.72, h * 0.75))
          f.tri(o(p, 0.72, h * 0.75), o(q, 0.72, h * 0.75), [a, b, z + h])
        }
      }
      for (let i = 0; i < n; i++)
        dome(
          0.036 * Math.cos((i / n) * 2 * Math.PI),
          0.036 * Math.sin((i / n) * 2 * Math.PI),
          0.019,
          0.014,
          0.004,
        )
      dome(0, 0, 0.022, 0.022, 0.01)
    })
}
