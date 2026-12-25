import * as T from 'three'
import type { Form, XYZ } from './form.ts'

// A lion rampant as flat relief.
const beast = [
  [0.1, 0],
  [0.28, 0],
  [0.34, 0.12],
  [0.46, 0.2],
  [0.54, 0.06],
  [0.74, 0.04],
  [0.72, 0.14],
  [0.62, 0.18],
  [0.62, 0.34],
  [0.72, 0.42],
  [0.92, 0.38],
  [0.96, 0.48],
  [0.76, 0.54],
  [0.72, 0.62],
  [0.94, 0.68],
  [0.96, 0.78],
  [0.74, 0.74],
  [0.7, 0.84],
  [0.76, 0.92],
  [0.62, 1],
  [0.44, 0.96],
  [0.36, 0.8],
  [0.4, 0.62],
  [0.32, 0.44],
  [0.2, 0.42],
  [0.14, 0.6],
  [0.24, 0.76],
  [0.14, 0.9],
  [0.04, 0.78],
  [0.08, 0.7],
  [0.02, 0.5],
  [0.12, 0.3],
  [0.22, 0.24],
  [0.16, 0.1],
]
export function lion(
  f: Form,
  put: (x: number, y: number, z: number) => XYZ,
  face: number,
  y: number,
  h: number,
  colour: number,
  way: number,
  out = 0.055,
) {
  f.use('tile', colour)
  const shape = beast.map(([u, v]) => new T.Vector2(way * (u - 0.5) * 0.3, y + v * h))
  if (T.ShapeUtils.isClockWise(shape)) shape.reverse()
  const front = face - out,
    at = (p: T.Vector2, z: number) => put(p.x, p.y, z)
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(shape, []))
    f.tri(at(shape[c], front), at(shape[b], front), at(shape[a], front))
  for (let i = 0; i < shape.length; i++) {
    const [a, b] = [shape[i], shape[(i + 1) % shape.length]]
    f.quad(at(b, front), at(a, front), at(a, face), at(b, face))
  }
}
