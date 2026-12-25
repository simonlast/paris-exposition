// The card of the tea room of Ti Breiz, lettered by hand with a full brush. Measured on
// A45610S, A45611S and A45612S, in metres from the middle of its lower edge.
import { block } from './block.ts'
import { line, poly, type Form, type Pt } from './pen.ts'

export const card = { width: 0.42, height: 0.37 }
const drop = (x: number, y: number, a: number, b: number) =>
  poly(
    ...Array.from({ length: 14 }, (_, i): Pt => {
      const t = (i * Math.PI) / 7
      return [x + a * Math.cos(t), y + b * Math.sin(t)]
    }),
  )
export function teaCard(): Form[] {
  const write = (letters: string, edges: [number, number][], y: number, h: number, s: number) =>
    edges.flatMap(([l, r], i) => block(letters[i], l, r, y, h, { s, t: s * 0.95 }))
  return [
    ...write('S', [[-0.142, -0.08]], 0.233, 0.088, 0.02),
    ...write(
      'ALON',
      [
        [-0.062, -0.014],
        [0.003, 0.036],
        [0.054, 0.092],
        [0.111, 0.158],
      ],
      0.244,
      0.054,
      0.0145,
    ),
    ...write(
      'DE',
      [
        [-0.013, 0],
        [0.005, 0.015],
      ],
      0.206,
      0.02,
      0.0035,
    ),
    ...write(
      'THE',
      [
        [-0.126, -0.07],
        [-0.044, 0.014],
        [0.066, 0.126],
      ],
      0.13,
      0.054,
      0.0175,
    ),
    // The stroke under it, with a drop of the brush at each end.
    line(
      [
        [-0.1, 0.081],
        [0.112, 0.073],
      ],
      0.0055,
    ),
    drop(-0.1, 0.0815, 0.0145, 0.0095),
    drop(0.112, 0.073, 0.0095, 0.007),
  ]
}
