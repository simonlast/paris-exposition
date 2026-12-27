import type { Form } from '../cours/form.ts'
import { bulb } from './pharmacieFront.ts'
import { balk, curtain } from './sabotier.ts'

// The orthopaedic shop in the oblique front (D 120), from plate 80 of La Construction moderne and
// its text: a front of black wood, a pale board without a readable name, and a hollow wooden
// canopy with a row of electric bulbs inside it.
const black = 0x232022
const [foot, head] = [0.1, 2.05]
export function shopFront(f: Form) {
  const wood = (l: number, r: number, y0: number, y1: number, face = 0.02, deep = 0.12) =>
    balk(f, l, r, y0, y1, face, deep, 1, black)
  f.use('stone', 0x9b978c)
  f.box(5.0, -0.1, -0.1, 6.3, 0.2, 0.34, 0.012)
  for (const [l, r] of [
    [1.9, 2.05],
    [2.2, 2.27],
    [3.74, 3.81],
    [3.97, 4.04],
    [4.68, 4.75],
    [4.88, 4.95],
    [6.4, 6.47],
    [6.62, 6.69],
    [7.85, 7.93],
  ])
    wood(l, r, foot, head + 0.02)
  wood(1.9, 7.93, head, 2.2, 0.03)
  // The pale board.
  f.use('oak', 0xb9b2a0)
  f.board([1, 0, 0], () => f.box(4.95, 2.2, 0.0, 5.98, 0.5, 0.05, 0.006))
  for (const [l, r] of [
    [2.27, 3.74],
    [4.95, 6.4],
    [6.69, 7.85],
  ]) {
    wood(l, r, foot, 0.42, 0.01)
    f.use('pane', 0x8d989a)
    f.quad([l, 0.42, -0.04], [r, 0.42, -0.04], [r, head, -0.04], [l, head, -0.04])
    f.use('oak', 0x6d655a, 0.8)
    f.board([1, 0, 0], () => f.box((l + r) / 2, 0.4, -0.27, r - l, 0.03, 0.44, 0.003))
    curtain(f, l, r, 0.42, head, -0.52)
  }
  // Narrow lights beside the posts.
  for (const [l, r] of [
    [2.05, 2.2],
    [3.81, 3.97],
    [4.75, 4.88],
    [6.47, 6.62],
  ])
    wood(l, r, foot, head, -0.02, 0.05)
  // The door, a glazed leaf.
  wood(4.04, 4.12, foot, head, -0.02, 0.05)
  wood(4.6, 4.68, foot, head, -0.02, 0.05)
  wood(4.12, 4.6, foot, 0.5, -0.025, 0.05)
  wood(4.12, 4.6, head - 0.1, head, -0.025, 0.05)
  f.use('pane', 0x7d888a)
  f.quad([4.12, 0.5, -0.045], [4.6, 0.5, -0.045], [4.6, head - 0.1, -0.045], [4.12, head - 0.1, -0.045])
  f.use('metal', 0x9a8248)
  f.tube(
    [
      [4.155, 1.02, -0.02],
      [4.155, 1.02, 0.03],
      [4.24, 1.015, 0.035],
    ],
    0.008,
    7,
  )
  canopy(f)
  // Boxes on feet along the pavement.
  for (const [l, r] of boxes) {
    f.use('oak', black, 1.25)
    f.board([1, 0, 0], () => {
      f.box((l + r) / 2, 0.16, 0.32, r - l, 0.27, 0.02, 0.004)
      f.box((l + r) / 2, 0.16, 0.14, r - l, 0.27, 0.02, 0.004)
      f.box((l + r) / 2, 0.41, 0.335, r - l + 0.03, 0.03, 0.035, 0.005)
    })
    for (const x of [l + 0.012, r - 0.012]) f.box(x, 0.16, 0.23, 0.024, 0.27, 0.18, 0.004)
    for (const x of [l + 0.09, r - 0.09]) f.box(x, 0.06, 0.23, 0.07, 0.1, 0.17, 0.005)
    f.use('mud', 0x43342a)
    f.box((l + r) / 2, 0.36, 0.23, r - l - 0.04, 0.02, 0.17)
  }
}
export const boxes = [
  [2.25, 3.25],
  [4.98, 5.97],
  [6.68, 7.68],
] as const
// A shallow tray of boards, open below, parted into cells with a bulb in each.
function canopy(f: Form) {
  const [l, r, out, low, top] = [1.92, 7.95, 0.52, 2.84, 3.12]
  const wood = (a: number, b: number, y0: number, y1: number, face: number, deep: number) =>
    balk(f, a, b, y0, y1, face, deep, 1.15, black)
  wood(l, r, low, top, out, 0.04)
  wood(l, r, top - 0.03, top, out - 0.03, out - 0.06)
  wood(l, l + 0.04, low, top - 0.02, out - 0.03, out - 0.05)
  wood(r - 0.04, r, low, top - 0.02, out - 0.03, out - 0.05)
  const n = 16
  for (let i = 0; i < n; i++) {
    const x = l + 0.02 + ((i + 1) * (r - l - 0.04)) / n
    if (i < n - 1) wood(x - 0.011, x + 0.011, low + 0.02, top - 0.03, out - 0.04, out - 0.08)
    f.at(x - (r - l) / n / 2, top - 0.05, out * 0.52, 0, () => bulb(f, 0, 0, 0))
  }
}
