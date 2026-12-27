// A calibrated 3×4 pinhole camera in the object's local frame. The first
// two rows are pixel numerators and the third is positive viewing depth.
import type { Point } from './projection.ts'
export function projectPoint(matrix: number[][], point: number[]): Point {
  if (matrix.length !== 3 || matrix.some((r) => r.length !== 4) || point.length !== 3)
    throw Error('Expected a 3×4 camera and a 3D point')
  const [u, v, w] = matrix.map(([a, b, c, d]) => a * point[0] + b * point[1] + c * point[2] + d)
  if (!(w > 0) || ![u, v, w].every(Number.isFinite)) throw Error('Invalid or behind-camera point')
  return [u / w, v / w]
}
