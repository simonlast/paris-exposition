import type { Form } from './form.ts'
import { limoges } from './limogesPlan.ts'
import { group } from '../../kit/kit.ts'
import { chair } from '../../kit/furniture/index.ts'
import { paper } from '../../kit/paintings.ts'

// The kiosk R 42b north of Limoges, an octagon whose walls are covered with sample tiles.
// Plan VI gives its outline. A45563S shows the corner towards the garden and most of the
// roof, and puts it a few metres east of the plan, midway between two trees.
const { x: u, z: v, half, flat, eave } = limoges.kiosk
const slant = (half - flat) * Math.SQRT2
// Middle of each wall, clockwise from the south, its width, and whether it stands on a corner.
const walls = [0, 45, 90, 135, 180, 225, 270, 315].map((way) => {
  const corner = way % 90 !== 0
  return { way, wide: corner ? slant : 2 * flat, out: corner ? (half + flat) / Math.SQRT2 : half }
})
const outline = (h: number, f: number): [number, number][] => [
  [-f, h],
  [f, h],
  [h, f],
  [h, -f],
  [f, -h],
  [-f, -h],
  [-h, -f],
  [-h, f],
]
const post = 0.18
const foot = 0.1
const panel = 0.99
const top = foot + 2.4

export function tiledKiosk(f: Form) {
  const plate = (h: number, fl: number, y: number, high: number) => {
    const p = outline(h, fl)
    p.forEach(([x0, z0], i) => {
      const [x1, z1] = p[(i + 1) % 8]
      f.quad([x0, y, z0], [x1, y, z1], [x1, y + high, z1], [x0, y + high, z0])
      f.tri([0, y + high, 0], [x0, y + high, z0], [x1, y + high, z1])
      f.tri([0, y, 0], [x1, y, z1], [x0, y, z0])
    })
  }
  f.at(u, 0, v, 0, () => {
    f.use('stone', 0x57524a)
    plate(half + 0.03, flat + 0.013, -0.05, foot + 0.05)
    f.use('plaster', 0x8a7a66)
    plate(half - 0.03, flat - 0.013, foot, eave - foot)
    // The deep eave: a dark soffit, a narrow fascia and two rows of small pale tiles.
    f.use('wood', 0x4a463c)
    plate(half + 0.62, flat + 0.257, eave, 0.13)
    f.use('glaze', 0x9a948c)
    plate(half + 0.66, flat + 0.273, eave + 0.13, 0.05)
    for (const { way, wide, out } of walls)
      f.at(0, 0, 0, way, () => {
        const d = out + 0.66
        const long = wide + 2 * 0.66 * Math.tan(Math.PI / 8)
        const n = Math.round(long / 0.1)
        for (let i = 0; i < n; i++) {
          f.use('glaze', [0xcfc6bd, 0xb9b0ab, 0xd8cfc2][i % 3], f.vary(0.1))
          f.box((i + 0.5 - n / 2) * (long / n), eave + 0.18, d - 0.05, 0.062, 0.05, 0.1, 0.004)
        }
      })
    f.use('zinc', 0x55554f)
    f.lathe(
      0,
      0,
      [
        [eave + 0.18, half + 0.5],
        [eave + 0.26, 1.5],
        [eave + 0.36, 1.3],
        [eave + 0.46, 0.9],
        [eave + 0.52, 0.4],
        [eave + 0.53, 0],
      ],
      24,
    )
    for (const { way, wide, out } of walls)
      f.at(0, 0, 0, way, () => {
        // Fluted posts at the corners, grey green.
        for (const s of [-1, 1]) {
          const x = s * (wide / 2 - post / 2 + 0.03)
          f.use('glaze', 0x86897f, f.vary(0.05))
          f.box(x, foot, out - 0.01, post, eave - foot, 0.05, 0.004)
          for (let k = 0; k < 5; k++)
            f.tube(
              [
                [x + (k - 2) * 0.036, foot + 0.01, out + 0.016],
                [x + (k - 2) * 0.036, top + 0.02, out + 0.016],
              ],
              0.015,
              7,
            )
          f.box(x, top + 0.02, out + 0.005, post + 0.03, 0.05, 0.075, 0.006)
        }
        if (way !== 270 && way !== 180) return
        // Closed openings: towards the avenue, where the plan has the counter, and to the
        // east, where the plate shows a dark one with a pale frame.
        const [wd, hi] = [1.36, 2.02]
        f.use('wood', 0xa79a86)
        for (const s of [-1, 1]) f.box(s * (wd / 2 + 0.03), foot, out + 0.01, 0.06, hi, 0.07, 0.004)
        f.box(0, foot + hi, out + 0.01, wd + 0.12, 0.06, 0.07, 0.004)
        f.use('wood', 0x3c362e)
        for (let i = 0; i < 8; i++)
          f.box((i - 3.5) * (wd / 8), foot, out + 0.002, wd / 8 - 0.006, hi, 0.04, 0.004)
      })
  })
}
// Each wall carries the one panel the plate shows, whole or in part.
export function kioskTiles() {
  // Two folding chairs in ochre paint, traced from the same plate.
  chair('ochre', 0.79, -5.95, 25, 0)
  chair('ochre', -1.21, -6.78, 40, 0)
  for (const { way, wide, out } of walls) {
    const free = wide - 2 * post + 0.06
    const parts: [number, number][] =
      way % 90
        ? [[-free / 2, free / 2]]
        : way === 270 || way === 180
          ? [
              [-free / 2, -0.74],
              [0.74, free / 2],
            ]
          : [
              [-free / 2, 0],
              [0, free / 2],
            ]
    for (const [i, [a, b]] of parts.entries()) {
      // Which strip of the panel: two on one wall begin with different tiles.
      const w = b - a,
        from = i ? 1 - w / panel : 0,
        to = from + w / panel,
        d = out - 0.022
      group(u, 0, v, 0, () =>
        group(0, 0, 0, way, () =>
          paper(
            'limoges-kiosk',
            [a, foot, d, b, foot, d, b, top, d, a, top, d],
            [from, 0, to, 0, to, 1, from, 1],
            [0, 1, 2, 0, 2, 3],
            { tone: 0xb4aa99 },
          ),
        ),
      )
    }
  }
}
