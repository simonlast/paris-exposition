import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// Flat pieces that carry their own paint, for templates that kit.ts draws by vertex colour.
// Corners run anticlockwise when seen from outside.
export type Point = [number, number, number]
export type Ink = (p: Point) => Color
export const flat = (hex: number): Ink => {
  const c = new Color(hex)
  return () => c
}
type Frame = { x: number; y: number; z: number; s: number; c: number }
export class Painted {
  private p: number[] = []
  private c: number[] = []
  private frame: Frame = { x: 0, y: 0, z: 0, s: 0, c: 1 }
  // Stand at a point, facing `turn` degrees clockwise from +z, seen from above.
  at(x: number, y: number, z: number, turn: number, fn: () => void) {
    const f = this.frame,
      a = (-turn * Math.PI) / 180
    this.frame = {
      x: f.x + f.c * x + f.s * z,
      y: f.y + y,
      z: f.z - f.s * x + f.c * z,
      s: f.s * Math.cos(a) + f.c * Math.sin(a),
      c: f.c * Math.cos(a) - f.s * Math.sin(a),
    }
    fn()
    this.frame = f
  }
  tri(ink: Ink, ...points: Point[]) {
    const { x, y, z, s, c } = this.frame
    for (const q of points) {
      this.p.push(x + c * q[0] + s * q[2], y + q[1], z + c * q[2] - s * q[0])
      const k = ink(q)
      this.c.push(k.r, k.g, k.b)
    }
  }
  quad(ink: Ink, a: Point, b: Point, c: Point, d: Point) {
    this.tri(ink, a, b, c)
    this.tri(ink, a, c, d)
  }
  box(ink: Ink, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    this.quad(ink, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
    this.quad(ink, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
    this.quad(ink, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
    this.quad(ink, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
    this.quad(ink, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
    this.quad(ink, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
  }
  // A body turned round an upright axis.
  turned(ink: Ink, x: number, z: number, section: number[][], n = 24) {
    for (let k = 1; k < section.length; k++)
      for (let i = 0; i < n; i++) {
        const at = ([r, y]: number[], j: number): Point => {
          const a = (2 * Math.PI * j) / n
          return [x + r * Math.sin(a), y, z + r * Math.cos(a)]
        }
        const [a, b] = [section[k - 1], section[k]]
        this.quad(ink, at(a, i), at(a, i + 1), at(b, i + 1), at(b, i))
      }
  }
  done(name: string) {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3))
    g.computeVertexNormals()
    const one = mergeVertices(g, 1e-5)
    one.name = name
    return one
  }
}
