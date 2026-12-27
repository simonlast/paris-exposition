import { Form } from '../cours/form.ts'

// The wall beside the low house on the quai d'Orsay, with a way in between two pairs of piers. The
// vertical photograph of 24 May 1925 gives its place and, by its shadow, about its height. No
// photograph shows its face, so it is plain. The frame has its origin at the corner of the house.
const height = 2.4
const runs = [
  [2.9, 11.6],
  [15.4, 18.2],
] as const

export function quaiWall() {
  const f = new Form(74)
  for (const [l, r] of runs) {
    f.use('plaster', 0xcfc6b4)
    f.box((l + r) / 2, 0.42, 0.2, r - l, height - 0.42, 0.34)
    f.use('stone', 0xb9ae9b)
    f.box((l + r) / 2, -0.1, 0.2, r - l, 0.54, 0.42, 0.015)
    for (let x = l + 0.05; x < r - 0.3; x += 1.1) {
      f.use('stone', 0xc4baa7, f.vary(0.06))
      f.box(Math.min(x + 0.55, r - 0.55), height, 0.2, 1.09, 0.12, 0.52, 0.02)
    }
    for (const x of [l, r]) {
      for (let y = -0.1, i = 0; i < 6; i++, y += 0.46) {
        f.use('stone', 0xc6bca9, f.vary(0.07))
        f.box(x, y, 0.2, 0.62, 0.45, 0.62, 0.012)
      }
      f.use('stone', 0xcdc3b0)
      f.box(x, 2.66, 0.2, 0.78, 0.16, 0.78, 0.025)
      f.box(x, 2.82, 0.2, 0.6, 0.1, 0.6, 0.02)
    }
  }
  return f
}
