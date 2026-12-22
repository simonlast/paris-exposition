import { poly, type Form } from './pen.ts'
import { spread } from './block.ts'

// The board on the gate fence of the Japanese house: a rising sun over the
// name (A46150S). Six rays can be counted; the shapes of the letters cannot.
export const board = { width: 0.46, height: 0.23 }

export function japon(): Form[] {
  const centre = 0.04,
    side = board.width / 2 - 0.008,
    top = board.height - 0.006
  const at = (angle: number, r: number): [number, number] => [
    r * Math.cos(angle),
    centre + r * Math.sin(angle),
  ]
  const rays = [30, 54, 78, 102, 126, 150].map((deg) => {
    const mid = (deg * Math.PI) / 180,
      half = 0.095
    const edge = (a: number) => Math.min(side / Math.abs(Math.cos(a)), (top - centre) / Math.sin(a))
    return poly(
      at(mid - half, 0.115),
      at(mid - half, edge(mid - half)),
      at(mid + half, edge(mid + half)),
      at(mid + half, 0.115),
    )
  })
  return [...rays, ...spread('JAPON', 0, 0.036, 0.227, 0.06, 0.0105)]
}
