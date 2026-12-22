import type { Planting } from './foliage.ts'
import { bush, sward, turfed } from './gardens.ts'
import { box, dark, drum, finish, group, quayBox, trim } from './kit.ts'
import { eastApron } from './model.ts'
import * as T from 'three'

// The low quay upstream of plots 54 and 53, on to the Pont de la Concorde.
// A-144_0029 and the straight-down photograph of 24 May 1925 show a pale open
// quay with a whitewashed kerb, a board fence behind it, a shaded strip, and
// trees on a terrace under the street. Plan V (sheet 22) gives the lines:
// fence at 10.4 m from the bank, wall at 13.8 m, planted strip to 21.3 m.
// The heights are inferred from A-144_0029.
// Everything here is in the frame of the south bank: a runs along the wall,
// d inland from the river's edge.
const from = 138,
  // White boards close the open part here. Beyond them the ground is rough.
  board = 316.5,
  to = eastApron.underHall,
  floor = -5.985,
  fence = 10.4,
  wall = 13.8,
  terrace = -4.05
// How far the masonry edge stands out into the river from the bank line.
export const lowQuay = (a: number) => 1.5 + (a - 23) * 0.0065
const share = (i: number, step: number) => (i * step) % 1

function boards() {
  const timber = [0x9a9284, 0xa39b8c, 0x8f8779, 0xa09684]
  const pitch = 0.196
  for (let i = 0; i * pitch < board - 134; i++) {
    const r = share(i, 0.618),
      q = share(i, 0.4142)
    box(
      134 + (i + 0.5) * pitch,
      floor - 0.02,
      fence + 0.006 * r,
      0.158 + 0.018 * q,
      2.19 + 0.07 * r,
      0.024,
      timber[(i * 7 + Math.floor(5 * q)) % 4],
      0,
      0,
      0.018 * (r - 0.5),
    )
  }
  for (let a = 134; a < board; a += 2.45) {
    box(a, floor - 0.1, fence + 0.1, 0.1, 2.2, 0.1, 0x7d7568)
    for (const y of [0.5, 1.72])
      box(Math.min(a + 1.225, board - 1.2), floor + y, fence + 0.05, 2.47, 0.09, 0.05, 0x867e70)
  }
}

// Whitewashed boards across the quay.
function barrier() {
  const near = -lowQuay(board) + 0.5,
    n = 72,
    w = (fence - near) / n
  for (let i = 0; i < n; i++) {
    const r = share(i, 0.618)
    box(
      board,
      floor + 0.04,
      near + (i + 0.5) * w,
      0.026,
      2.3 + 0.03 * r,
      w - 0.006,
      i % 5 ? 0xece7da : 0xe2dccd,
    )
  }
  for (let i = 0; i <= 6; i++) {
    const d = near + (i * (fence - near)) / 6
    box(board + 0.07, floor - 0.1, d, 0.1, 2.35, 0.1, 0x8d8577)
    // Raking struts on the side away from the fair.
    if (i % 2 === 0) box(board + 0.62, floor, d, 0.08, 1.9, 0.08, 0x8d8577, 0, 0, 0.6)
  }
}

// The small hut before the fence. Its size is read from A-144_0029; the door
// and the window are inferred.
function hut() {
  const a = 285,
    d = 8.6,
    w = 2.9,
    deep = 2.3
  for (const [side, len, turn] of [
    [deep / 2, w, 0],
    [-deep / 2, w, 0],
    [w / 2, deep, 90],
    [-w / 2, deep, 90],
  ]) {
    const n = Math.round(len / 0.145)
    for (let i = 0; i < n; i++) {
      const t = -len / 2 + ((i + 0.5) * len) / n,
        c = i % 4 === 2 ? 0xdcd5c4 : 0xe6e0d0
      if (turn) box(a + side, floor, d + t, 0.03, 2.2, len / n - 0.006, c)
      else box(a + t, floor, d + side, len / n - 0.006, 2.2, 0.03, c)
    }
  }
  box(a - 0.6, floor + 0.03, d - deep / 2 - 0.025, 0.86, 1.92, 0.03, 0x5d6b60)
  box(a + 0.72, floor + 1.02, d - deep / 2 - 0.025, 0.74, 0.7, 0.03, 0xf0ebde)
  box(a + 0.72, floor + 1.07, d - deep / 2 - 0.035, 0.62, 0.6, 0.03, 0x39403f)
  box(a + 0.72, floor + 1.35, d - deep / 2 - 0.05, 0.62, 0.035, 0.03, 0xf0ebde)
  finish('zinc', () => box(a, floor + 2.17, d, w + 0.34, 0.05, deep + 0.4, 0xa3a7a4, 0, 0.07))
}

export function eastQuay() {
  // The masonry edge drifts out into the river, so the paving behind it widens.
  quayBox((from + to) / 2, -9, -0.75, to - from, 3.005, 1.6, 0xcbbca3)
  // The white line of the kerb stops at the boards.
  group(
    from,
    0,
    -lowQuay(from),
    (Math.atan2(lowQuay(from) - lowQuay(to), to - from) * 180) / Math.PI,
    () => {
      const n = 90,
        w = (board - from) / n
      finish('paint', () => {
        for (let i = 0; i < n; i++)
          box((i + 0.5) * w, floor, 1.15, w - 0.012, 0.15, 0.32, i % 7 === 3 ? 0xdcd6c8 : 0xeae5d8)
      })
      for (let a = 9; a < board - from; a += 24) {
        drum(a, floor, 0.72, 0.21, 0.09, dark, 14)
        drum(a, floor + 0.09, 0.72, 0.14, 0.36, dark, 14, 0.85)
        drum(a, floor + 0.45, 0.72, 0.19, 0.1, dark, 14, 0.8)
      }
    },
  )
  finish('timber', () => {
    boards()
    barrier()
    hut()
  })
  // The terrace under the street, with its low wall.
  quayBox((from + to) / 2, -9, wall + 0.2, to - from, 9 + terrace, 0.4, 0xb9a482)
  quayBox((from + to) / 2, terrace, wall + 0.19, to - from, 0.16, 0.5, trim)
  box((from + to) / 2, -9, (wall + 21.3) / 2 + 0.15, to - from, 9 + terrace, 21.3 - wall - 0.3, 0x8f8468)
  quayBox(from + 0.15, -9, (wall + 21.3) / 2, 0.3, 9 + terrace + 0.12, 21.3 - wall, 0xb9a482)
  // Past the boards the ground is rough, and grass comes in from the wall.
  const verge = new T.SplineCurve(
    [2.6, 5.1, 3.7, 1.6, 4.4, 6.6, 5.4, 7.8, 6.6, 8.6].map(
      (d, i) => new T.Vector2(board + 1.7 + (i * (to - board - 2)) / 9, d),
    ),
  )
    .getPoints(54)
    .map((p, i) => [p.x, p.y + 0.35 * (share(i, 0.618) - 0.5)] as const)
  const rough = [...verge, [to - 0.3, wall - 0.2] as const, [board + 1.7, wall - 0.2] as const]
  sward('east-rough', () =>
    new T.ShapeGeometry(new T.Shape(rough.map(([a, d]) => new T.Vector2(a, -d))))
      .rotateX(-Math.PI / 2)
      .translate(0, floor + 0.03, 0),
  )
  turfed(rough, () => floor + 0.03, { wild: true })
  // Loose growth along the top of the wall and in the strip behind the boards.
  for (let i = 0; i < 118; i++) {
    const r = share(i, 0.618),
      q = share(i, 0.4142),
      a = from + 2 + ((i + r) * (to - from - 4)) / 118
    if (i % 3) bush(a, wall + 0.7 + 0.9 * q, 0.75 + 0.5 * q, 0.7 + 0.7 * r, terrace)
    else bush(a, wall - 0.7 - 0.8 * q, 0.7 + 0.4 * r, 0.8 + 0.9 * q, floor)
  }
}

// Two rows on the terrace, whose crowns reach out over the fence. The
// straight-down photograph has them unbroken from plot 53 to the bulb.
export const eastGrove: Planting[] = [
  { d: 15.7, from: 141, step: 7.4 },
  { d: 18.5, from: 144.5, step: 7.9 },
].flatMap((row, k) =>
  Array.from({ length: Math.floor((to - 3 - row.from) / row.step) + 1 }, (_, i) => {
    const r = share(i + 1, 0.618 + 0.07 * k),
      q = share(i + 1, 0.4142 + 0.05 * k)
    const a = row.from + i * row.step + 2 * (r - 0.5),
      d = row.d + 0.9 * (q - 0.5)
    const x = (a + 0.1 * d) / Math.sqrt(1.01)
    return {
      x,
      z: 56 + d * Math.sqrt(1.01) - 0.1 * x,
      height: 13.5 + 5 * r,
      angle: i * 2.4 + k * 1.1,
      width: 0.84 + 0.24 * q,
      lift: terrace,
    }
  }),
)
