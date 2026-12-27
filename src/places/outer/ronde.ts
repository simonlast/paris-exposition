import type { Form, XYZ } from '../cours/form.ts'
import { pantiles } from './espagneTile.ts'
import { ronde } from './rondePlan.ts'

// The small white building that closes the walk beside the Halte-relais: plot G.74 of plate
// VII, a regular octagon 6.84 m across with three steps before its south-east side. The
// front, the side to its left and half of the one to its right are in A45625S, A45626S and
// A45627S. The other sides repeat the plain right one, and the doors are drawn shut.
// In the frame of the Halte-relais, whose long front lies parallel to the door.
const { half, eave } = ronde
const side = half * Math.tan(Math.PI / 8)
const wall = 0xe6e0d0

export function drawRonde(f: Form) {
  const face = (turn: number, fn: () => void) =>
    f.at(ronde.x, 0, ronde.z, turn, () => f.at(0, 0, half, 0, fn))
  const rise = 1.35,
    reach = half + 0.42,
    slope = Math.atan2(rise, reach),
    long = Math.hypot(rise, reach)
  for (let k = 0; k < 8; k++)
    face(k * 45, () => {
      const door = k === 0
      // The left side has one small window.
      const holes: [number, number][][] = door
        ? [
            [
              [-1.1, 0.42],
              [1.1, 0.42],
              [1.1, 2.5],
              [-1.1, 2.5],
            ],
          ]
        : k === 1
          ? [
              [
                [-0.34, 1.82],
                [0.28, 1.82],
                [0.28, 2.56],
                [-0.34, 2.56],
              ],
            ]
          : []
      f.use('plaster', wall)
      f.slab(
        [
          [-side, 0],
          [side, 0],
          [side, eave],
          [-side, eave],
        ],
        -0.25,
        0.25,
        holes,
      )
      // A plain frieze stands a finger proud under the eaves, over a dark foot.
      f.box(0, 3.55, 0.012, 2 * side + 0.02, eave - 3.55, 0.03, 0.006)
      if (!door) {
        f.use('stone', 0x8d8574)
        f.box(0, 0, 0.02, 2 * side + 0.03, 0.34, 0.05, 0.008)
      }
      if (k === 1) {
        f.use('wood', 0x4a4238)
        f.box(-0.03, 1.82, -0.13, 0.62, 0.74, 0.04)
        f.use('plaster', wall)
        f.box(-0.03, 1.74, 0.03, 0.78, 0.07, 0.1, 0.008)
      }
      // Eaves: a sloped soffit, a fillet and the round tiles.
      const e = reach * Math.tan(Math.PI / 8)
      f.use('plaster', 0xd8d0bd)
      f.quad(
        [-side, eave - 0.02, 0],
        [side, eave - 0.02, 0],
        [e, eave - 0.02, reach - half],
        [-e, eave - 0.02, reach - half],
      )
      f.box(0, eave - 0.03, reach - half - 0.03, 2 * e, 0.1, 0.05, 0.008)
      f.at(0, eave + 0.07, reach - half, 0, () => {
        f.use('plaster', 0x9b8d78)
        f.tri([-e, -0.02, 0], [e, -0.02, 0], [0, rise - 0.02, -reach])
        pantiles(
          f,
          e,
          slope,
          (u) => long * (1 - Math.abs(u) / e),
          [0xd3c3aa, 0xc6b195, 0xdccfb9, 0xbfa88c, 0xcfbda2],
        )
        // Hip tiles in mortar.
        f.use('tile', 0xcbb99f)
        const p = (t: number): XYZ => [e * (1 - t), rise * t + 0.05, -reach * t]
        for (let i = 0; i < 11; i++) f.tube([p(i / 11), p((i + 1.12) / 11.12)], 0.06, 7)
      })
    })
  f.use('tile', 0xcbb99f)
  f.lathe(
    ronde.x,
    ronde.z,
    [
      [eave + rise, 0.16],
      [eave + rise + 0.16, 0.13],
      [eave + rise + 0.26, 0.05],
      [eave + rise + 0.3, 0],
    ],
    14,
  )

  face(0, () => {
    // Broad pilasters, and a canopy with a bowed top that reaches past them.
    f.use('plaster', 0xeee8da)
    for (const s of [-1, 1]) f.box(s * 1.26, 0, 0.07, 0.32, 3.55, 0.16, 0.012)
    const n = 16,
      w = 1.66
    const top = (x: number) => 2.72 + 0.2 * Math.max(0, 1 - (x / 1.3) ** 2)
    f.slab(
      [
        [-w, 2.52],
        [w, 2.52],
        ...Array.from({ length: n + 1 }, (_, i): [number, number] => {
          const x = w - (2 * w * i) / n
          return [x, top(x)]
        }),
      ],
      0.1,
      0.75,
    )
    f.use('plaster', 0xcfc5b0)
    for (let i = 0; i < 24; i++)
      f.box(-w + 0.07 + (i * (2 * w - 0.14)) / 23, 2.46, 0.82, 0.075, 0.075, 0.06, 0.006)
    // Doors in the shade, on the top step.
    f.use('wood', 0x3a332b)
    for (const s of [-1, 1]) {
      f.box(s * 0.55, 0.42, -0.2, 1.08, 2.08, 0.05)
      f.box(s * 0.55, 1.5, -0.165, 0.86, 0.85, 0.03, 0.006)
      f.box(s * 0.55, 0.6, -0.165, 0.86, 0.75, 0.03, 0.006)
    }
    f.use('wood', 0x7d6a4e)
    for (const s of [-1, 1]) f.box(s * 1.07, 0.42, -0.08, 0.07, 2.08, 0.12, 0.006)
    f.use('stone', 0xd2c8b4)
    for (let i = 0; i < 3; i++)
      f.box(0, 0, 0.45 - i * 0.16, 2 * side + 0.5 - 0.3 * i, 0.14 * (i + 1), 1.2 - 0.32 * i, 0.012)
  })
}
