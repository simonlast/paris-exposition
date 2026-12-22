import { Vector3 } from 'three'
import type { Form, XYZ } from '../cours/form.ts'
import { grassPlot } from '../gardens.ts'
import { chair } from '../outer/alsace.ts'
import { rise } from './eglisePlan.ts'

// The court round the village church. Every plant and seat stands where its foot meets the
// ground in A47985 and A47107, whose cameras were solved together.
const laurel = [0x263b21, 0x31492a, 0x405c34, 0x527042]
const dark = [0x22341f, 0x2c4126, 0x37502d, 0x466037]
export const court = {
  bench: [
    [-6.22, -1.45],
    [-5.05, -0.19],
  ],
  double: { x: -1.15, z: 6.62, w: 2.15, d: 1.0 },
} as const
export function yard(f: Form) {
  f.at(0, -rise, 0, 0, () => {
    // Laurels grown loose on many stems, a dark conifer, and lower growth at the corners.
    loose(f, { x: -7.05, z: -1.95, h: 3.0, r: 0.8, stems: 30, leaf: 0.1, foot: 0.12, colours: laurel })
    loose(f, { x: -4.3, z: -1.65, h: 2.85, r: 0.42, stems: 44, leaf: 0.05, foot: 0.5, colours: dark })
    loose(f, { x: -3.45, z: -0.62, h: 1.75, r: 0.42, stems: 26, leaf: 0.055, foot: 0.3, colours: dark })
    loose(f, { x: 3.65, z: -0.35, h: 1.5, r: 0.44, stems: 40, leaf: 0.055, foot: 0.26, colours: laurel })
    plank(f)
    double(f)
    chair(f, -4.62, 0.98, -35)
    chair(f, -4.2, 1.62, -48)
    chair(f, 0.35, 7.75, 160)
  })
}
export function egliseGarden() {
  // Rough grass on the raised strips at the foot of the walls.
  const swell = (l: number, r: number, b: number, t: number) => (x: number, z: number) =>
    0.02 +
    0.11 *
      Math.sin(Math.PI * Math.min(1, Math.max(0, (x - l) / (r - l)))) *
      Math.sqrt(Math.max(0, Math.min(1, (t - z) / (t - b))))
  grassPlot(
    'eglise-east',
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
    swell(2.6, 6.8, -2, 0.2),
  )
  grassPlot(
    'eglise-west',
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
    swell(-7.9, -2.6, -2, 0.1),
  )
}
type Loose = {
  x: number
  z: number
  h: number
  r: number
  stems: number
  leaf: number
  foot: number
  colours: number[]
}
// A shrub as it grows: thin stems that rise from one place, lean out, and carry leaves from
// the knee up. No two end at one height, so the outline stays ragged.
function loose(f: Form, { x, z, h, r, stems, leaf, foot, colours }: Loose) {
  for (let i = 0; i < stems; i++) {
    const a = i * 2.39996 + 0.7 * f.random()
    const out = r * Math.sqrt((i + 0.5) / stems) * (0.8 + 0.4 * f.random())
    const top = h * (1 - 0.42 * (out / r) ** 1.6) * (0.8 + 0.24 * f.random())
    const bow = 0.55 + 0.3 * f.random()
    const at = (t: number): XYZ => {
      const q =
        foot * r * (1 - t) +
        out * Math.sin((Math.PI / 2) * Math.min(1, t / bow)) * (1 - 0.22 * Math.max(0, t - bow))
      return [
        x + q * Math.cos(a) + 0.02 * Math.sin(9 * t + i),
        top * t,
        z + q * Math.sin(a) + 0.02 * Math.cos(8 * t + 2 * i),
      ]
    }
    f.use('wood', 0x584b39, 0.9)
    f.tube(
      Array.from({ length: 6 }, (_, k) => at(k / 5)),
      (t) => 0.011 * (1 - 0.75 * t),
      5,
    )
    const n = Math.round((top / leaf) * 3.4)
    for (let k = 0; k < n; k++) {
      const t = 0.13 + 0.87 * ((k + f.random()) / n)
      const p = at(t)
      const turn = k * 2.4 + i
      const reach = leaf * (0.5 + 1.5 * f.random()) * (1.15 - 0.6 * t)
      f.leaf(
        [
          p[0] + reach * Math.cos(turn),
          p[1] + (f.random() - 0.35) * leaf,
          p[2] + reach * Math.sin(turn),
        ],
        new Vector3(Math.cos(turn), 0.55 + 0.5 * f.random(), Math.sin(turn)).normalize(),
        leaf * (0.7 + 0.5 * f.random()),
        colours,
      )
    }
  }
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
