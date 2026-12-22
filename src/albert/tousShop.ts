import type { Form } from '../cours/form.ts'
import { doll } from '../jouet/parts.ts'
import { river, rooms, vases, wall } from './tousPlan.ts'
import { deck, facing } from './tousShell.ts'

// The shop behind the river door. A47106S shows a dark room with a bar and its glasses, a framed
// picture beyond it, and dolls, a white cloth and flowers in the show window. The panelling
// and the shelves are inferred. The words on two papers cannot be read, so they are left out.
const floor = river.sill.y
export function shop(f: Form) {
  const west = wall.west + 0.2,
    east = rooms.lobby.west,
    { back } = rooms
  f.use('stone', 0x8d7a60)
  deck(
    f,
    [
      [west, back + 0.1],
      [east, back + 0.1],
      [east, wall.south - 0.33],
      [west, wall.south - 0.33],
    ],
    0.02,
    floor,
  )
  panelling(f, [east, back + 0.12], [west, back + 0.12])
  panelling(f, [east - 0.06, wall.south - 0.34], [east - 0.06, back + 0.12])
  panelling(f, [west, back + 0.12], [west, wall.south - 0.34])
  bar(f)
  picture(f)
  goods(f)
}

// Dark boards to the height of a door, on the inner face of a wall that runs from a to b.
function panelling(f: Form, b: [number, number], a: [number, number]) {
  facing(f, a, b, (w) => {
    const n = Math.round(w / 0.7)
    f.use('oak', 0x3e2d20)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n
      f.box(x, floor, 0.012, w / n - 0.008, 1.96, 0.024, 0.003)
      for (const [y, h] of [
        [0.14, 0.72],
        [1.0, 0.84],
      ])
        f.box(x, floor + y, 0.03, w / n - 0.17, h, 0.014, 0.005)
    }
    f.box(w / 2, floor + 1.96, 0.035, w, 0.05, 0.08, 0.008)
    f.box(w / 2, floor, 0.032, w, 0.1, 0.02, 0.004)
  })
}

function bar(f: Form) {
  const { x, from, to } = rooms.bar
  const top = floor + 0.76
  const [z, w] = [(from + to) / 2, to - from]
  f.use('oak', 0x4a3524)
  f.box(x, floor, z, 0.5, 0.71, w, 0.008)
  f.at(x - 0.25, 0, z, -90, () => {
    const n = 4
    for (let i = 0; i < n; i++)
      f.box(((i + 0.5) / n - 0.5) * w, floor + 0.1, -0.006, w / n - 0.12, 0.52, 0.02, 0.006)
  })
  f.use('metal', 0x9a9c9b)
  f.box(x, floor + 0.71, z, 0.6, 0.05, w + 0.08, 0.012)
  // Glasses in rows upside down near the door, then bottles.
  f.use('glaze', 0x7d8583)
  for (let i = 0; i < 9; i++)
    for (let k = 0; k < 3; k++) {
      const [gx, gz] = [x - 0.16 + k * 0.1 + 0.02 * f.random(), to - 0.12 - i * 0.092]
      const h = 0.1 + 0.05 * ((i + k) % 3 === 0 ? 1 : f.random() * 0.4)
      f.lathe(
        gx,
        gz,
        [
          [top, 0.034],
          [top + h, 0.026],
          [top + h, 0],
        ],
        10,
      )
    }
  for (let i = 0; i < 7; i++) {
    const h = 0.26 + 0.06 * f.random(),
      y = top
    f.use('glaze', [0x2f4a2e, 0x4a3420, 0x7a5a28, 0x6d2f26][i % 4])
    f.lathe(
      x + 0.12 + 0.05 * f.random(),
      from + 0.15 + i * 0.13,
      [
        [y, 0.036],
        [y + 0.6 * h, 0.037],
        [y + 0.76 * h, 0.014],
        [y + h, 0.014],
        [y + h, 0],
      ],
      12,
    )
  }
}

// A small picture in a pale mount on the end wall. What it shows cannot be made out.
function picture(f: Form) {
  f.at(rooms.lobby.west - 0.1, 1.62, 14.3, -90, () => {
    f.use('oak', 0x241c16)
    f.box(0, 0, -0.02, 0.36, 0.3, 0.03, 0.004)
    f.use('plaster', 0xb9ae98)
    f.box(0, 0.03, 0, 0.3, 0.24, 0.006, 0.001)
    f.use('oak', 0x3a332b)
    f.box(0.005, 0.08, 0.004, 0.17, 0.14, 0.006, 0.001)
  })
}

function goods(f: Form) {
  const { from, to, out, sill } = river.show
  const front = wall.south + out
  // White cloth over a frame at the left, with a wavy lower edge.
  f.use('plaster', 0xe9e5da)
  const n = 22
  const at = (t: number, y: number): [number, number, number] => [
    from + 0.08 + t * 0.42,
    y,
    wall.south - 0.05 + 0.022 * Math.sin(t * 26) + 0.02 * Math.sin(t * 9 + 1),
  ]
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n]
    f.quad(at(a, sill), at(b, sill), at(b, 1.66 + 0.02 * b), at(a, 1.66 + 0.02 * a))
    f.quad(at(b, sill), at(a, sill), at(a, 1.66 + 0.02 * a), at(b, 1.66 + 0.02 * b))
  }
  // Dolls sit and stand in two rows.
  for (const [t, z, s, turn] of [
    [0.24, front - 0.13, 0.5, -30],
    [0.4, front - 0.12, 0.42, 5],
    [0.53, front - 0.13, 0.48, -15],
    [0.68, front - 0.12, 0.52, 0],
    [0.86, front - 0.13, 0.46, -25],
    [0.34, front - 0.36, 0.6, -5],
    [0.6, front - 0.38, 0.68, -10],
    [0.8, front - 0.36, 0.62, -20],
  ])
    doll(f, from + (to - from) * t, sill + 0.01, z, s, turn)
  // Two pots for the flowers (see tousGarden).
  f.use('glaze', 0x46525c)
  for (const [x, z, h] of vases)
    f.lathe(
      x,
      z,
      [
        [sill, 0.045],
        [sill + 0.1, 0.06],
        [sill + h - 0.03, 0.04],
        [sill + h, 0.05],
        [sill + h - 0.01, 0.036],
      ],
      16,
    )
}
