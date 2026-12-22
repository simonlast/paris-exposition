import type { Mass } from './mass.ts'

const stone = 0xb9ac93,
  pale = 0xc7baa1

// A column with the volutes of its capital.
export function ionic(m: Mass, x: number, y: number, z: number, r: number, h: number) {
  m.turned(
    x,
    z,
    [
      [r * 1.4, y],
      [r * 1.35, y + r * 0.7],
      [r * 1.04, y + r * 0.9],
      [r, y + h * 0.4],
      [r * 0.86, y + h - r * 1.5],
      [r * 1.02, y + h - r * 0.9],
    ],
    12,
    pale,
  )
  m.box(x, y + h - r * 0.55, z, r * 2.7, r * 0.55, r * 2.5, pale)
  for (const s of [-1, 1])
    m.box(x + s * r * 1.15, y + h - r * 1.35, z, r * 0.85, r * 0.85, r * 2.2, pale)
}
// The tall flower-hung vases of the parapet, 3.7 m with their feet.
export function vase(m: Mass, x: number, y: number, z: number, size = 1) {
  m.box(x, y, z, 1.1 * size, 0.5 * size, 1.1 * size, stone)
  m.turned(
    x,
    z,
    (
      [
        [0.4, 0.5],
        [0.24, 0.75],
        [0.3, 0.95],
        [0.58, 1.5],
        [0.72, 2.05],
        [0.5, 2.45],
        [0.3, 2.7],
        [0.42, 2.85],
        [0.18, 3],
        [0.3, 3.35],
        [0.05, 3.75],
      ] as const
    ).map(([r, h]): [number, number] => [r * size, y + h * size]),
    8,
    stone,
  )
}
