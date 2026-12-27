// The bentwood garden chair that A45504S shows stacked by the score south of the
// museum of Süe et Mare: a tall slatted back between two bowed stiles, pushed so
// close to its neighbour that only backs and legs can be seen.
import { dice, fuse, slab } from '../southKit.ts'
import { bar } from './seating.ts'

const wood = [0xb9a270, 0xaa9361, 0xc4ae7c],
  boards = [0x7d6a4c, 0x897452, 0x6f5d43, 0x94805d]
export function stackedChair(seed: number) {
  const roll = dice(seed * 31 + 7)
  const frame = wood[seed % wood.length]
  // How far the back leans and bows at a height.
  const lean = (y: number) => -0.16 - 0.17 * ((y - 0.44) / 0.46) ** 2 * Math.sign(y - 0.44)
  const parts = [-1, 1].flatMap((s) => [
    bar(
      [0, 0.22, 0.44, 0.62, 0.78, 0.92].map((y) => [
        s * 0.205,
        y,
        y < 0.44 ? -0.16 - 0.1 * (0.44 - y) : lean(y),
      ]),
      0.0135,
      frame,
      10,
      6,
    ),
    bar(
      [
        [s * 0.19, 0, 0.2],
        [s * 0.19, 0.24, 0.17],
        [s * 0.19, 0.43, 0.15],
      ],
      0.0125,
      frame,
      6,
      6,
    ),
    bar(
      [
        [s * 0.19, 0.43, 0.16],
        [s * 0.2, 0.42, -0.15],
      ],
      0.011,
      frame,
      0,
      6,
    ),
  ])
  parts.push(
    bar(
      [
        [-0.2, 0.2, -0.18],
        [0.2, 0.2, -0.18],
      ],
      0.009,
      frame,
      0,
      6,
    ),
  )
  const board = () => boards[Math.floor(roll() * boards.length)]
  for (let i = 0; i < 8; i++) {
    const y = 0.51 + i * 0.051
    parts.push(slab(0.004 * (roll() - 0.5), y, lean(y + 0.02) + 0.012, 0.425, 0.04, 0.011, board()))
  }
  for (let i = 0; i < 6; i++) parts.push(slab(0, 0.437, -0.125 + i * 0.053, 0.4, 0.012, 0.043, board()))
  return fuse(...parts)
}
