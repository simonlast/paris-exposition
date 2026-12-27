import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { bush, conifer, grassPlot } from '../../plants/gardens.ts'
import { chair, type P } from '../outer/alsace.ts'
import { rise } from './eglisePlan.ts'

// The court round the village church. Every plant and seat stands where its foot meets the
// ground in A47985 and A47107, whose cameras were solved together.
export const court = {
  bench: [
    [-6.22, -1.45],
    [-5.05, -0.19],
  ],
  double: { x: -1.15, z: 6.62, w: 2.15, d: 1.0 },
} as const
export function yard(f: Form) {
  f.at(0, -rise, 0, 0, () => {
    plank(f)
    double(f)
    chair(f, -4.62, 0.98, -35)
    chair(f, -4.2, 1.62, -48)
    chair(f, 0.35, 7.75, 160)
  })
}
export function egliseGarden() {
  // A tall loose laurel, a slim dark conifer and lower growth at the corners.
  // Those by the door are several upright leaders from one foot, leafy down to the grass.
  bush(-7.05, -1.95, 0.62, 3.0, 0, true)
  bush(-6.85, -1.7, 0.5, 2.4, 0, true)
  for (const [x, z] of [
    [-4.3, -1.65],
    [-4.24, -1.7],
    [-4.35, -1.6],
  ])
    conifer(x, z, 0.46, 2.85 - Math.abs(x + 4.3) * 5, 0.03)
  // Its twigs came through the wall into the nave.
  bush(-3.4, -0.6, 0.45, 1.75, 0.03, true, 0.58)
  bush(3.62, -0.32, 0.5, 1.55, 0.05, true)
  bush(3.7, -0.22, 0.42, 1.3, 0.05, true)
  // Rough grass on the raised strips at the foot of the walls.
  const swell = (l: number, r: number, b: number, t: number) => (x: number, z: number) =>
    0.02 +
    0.11 *
      Math.sin(Math.PI * Math.min(1, Math.max(0, (x - l) / (r - l)))) *
      Math.sqrt(Math.max(0, Math.min(1, (t - z) / (t - b))))
  // The outer edge is trodden, so it wanders between the points read from the plates.
  const ragged = (line: P[], from: number, to: number) =>
    line.flatMap((p, i): P[] => {
      if (i < from || i >= to) return [p]
      const q = line[i + 1]
      const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.22))
      return Array.from({ length: n }, (_, k): P => {
        const t = k / n,
          x = p[0] + (q[0] - p[0]) * t,
          z = p[1] + (q[1] - p[1]) * t
        const off = 0.05 * Math.sin(x * 7.1 + z * 3.3) + 0.045 * Math.sin(x * 17.3 - z * 11.9)
        return [x + off * 0.5, z + off]
      })
    })
  grassPlot(
    'eglise-east',
    ragged(
      [
        [2.85, -1.2],
        [2.85, 0.15],
        [4.4, 0.05],
        [5.9, -0.7],
        [6.6, -2.0],
        [6.4, -3.2],
        [4.75, -3.25],
        [4.75, -2.25],
        [3.75, -2.25],
        [3.75, -1.2],
      ],
      1,
      5,
    ),
    swell(2.6, 6.8, -2, 0.2),
  )
  grassPlot(
    'eglise-west',
    ragged(
      [
        [-2.9, -1.2],
        [-3.75, -1.2],
        [-3.75, -2.25],
        [-4.75, -2.25],
        [-4.75, -3.25],
        [-7.4, -3.4],
        [-7.7, -2.2],
        [-6.4, -1.6],
        [-5.1, -0.4],
        [-3.4, 0.05],
        [-2.9, -0.1],
      ],
      5,
      10,
    ),
    swell(-7.9, -2.6, -2, 0.1),
  )
}
// A long bare plank on two iron feet by the west wall.
function plank(f: Form) {
  const [[x, z], [X, Z]] = court.bench
  const long = Math.hypot(X - x, Z - z) + 0.25
  f.at((x + X) / 2, 0, (z + Z) / 2, (Math.atan2(Z - z, X - x) * 180) / Math.PI, () => {
    f.use('wood', 0x8c8370, 0.95)
    f.box(0, 0.41, -0.075, long, 0.034, 0.14, 0.006)
    f.box(0, 0.41, 0.075, long, 0.034, 0.14, 0.006)
    f.use('metal', 0x3f423c)
    for (const s of [-1, 1]) {
      const p = s * (long / 2 - 0.22)
      f.bar([p, 0.4, -0.13], [p, 0.4, 0.13], 0.035, 0.01)
      for (const k of [-1, 1])
        f.tube(
          [
            [p, 0.4, k * 0.1],
            [p + s * 0.02, 0.2, k * 0.1],
            [p - s * 0.03, 0, k * 0.15],
          ],
          0.011,
          6,
        )
    }
  })
}
// The double bench under the chestnuts: slatted seats to both sides of one high back board.
function double(f: Form) {
  const { x, z, w } = court.double
  f.at(x, 0, z, 2, () => {
    f.use('wood', 0x9c927c)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) f.box(0, 0.43, s * (0.13 + i * 0.125), w, 0.03, 0.108, 0.006)
    f.use('wood', 0x7f755f)
    f.box(0, 0.82, 0, w + 0.06, 0.16, 0.035, 0.008)
    f.use('metal', 0x4a4d45)
    for (const s of [-1, 1]) {
      const p = s * (w / 2 - 0.12)
      for (const k of [-1, 1]) {
        f.box(p, 0, k * 0.03, 0.035, 0.98, 0.012, 0.003)
        const arm: XYZ[] = [
          [p, 0.1, k * 0.03],
          [p, 0.24, k * 0.14],
          [p, 0.38, k * 0.36],
          [p, 0.42, k * 0.44],
        ]
        f.tube(arm, 0.014, 6)
        f.box(p, 0.405, k * 0.24, 0.035, 0.02, 0.44, 0.003)
      }
      f.lathe(
        p,
        0,
        [
          [0.98, 0.012],
          [1.0, 0.026],
          [1.025, 0.026],
          [1.05, 0.001],
        ],
        10,
      )
    }
  })
}
