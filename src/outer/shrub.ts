import { Vector3 } from 'three'
import type { Form } from '../cours/form.ts'

// A clipped evergreen that has grown out since: a lumpy body with rounded shoulders,
// covered in single leaves at three depths, so that no flat core shows between them.
// `square` runs from 2, an ellipse from above, to about 5, a box with soft corners.
export interface Shrub {
  x: number
  z: number
  y?: number
  rx: number
  rz: number
  h: number
  square?: number
  // Share of the height over which the top rounds off, and width left at the foot.
  crown?: number
  foot?: number
  leaf?: number
  density?: number
  colours?: number[]
}
export function shrub(
  f: Form,
  {
    x,
    z,
    y = 0,
    rx,
    rz,
    h,
    square = 3,
    crown = 0.35,
    foot = 0.86,
    leaf = 0.05,
    density = 900,
    colours = [0x2f4426, 0x3b5430, 0x486339, 0x587445, 0x6d8656],
  }: Shrub,
) {
  const lump = (a: number, t: number) =>
    1 +
    0.05 * Math.sin(3 * a + 7 * t + 9 * x) +
    0.045 * Math.sin(5 * a - 11 * t * h + 4 * z) +
    0.03 * Math.sin(9 * a + 17 * t * h)
  const width = (t: number) => {
    const shoulder = t > 1 - crown ? Math.sqrt(Math.max(0, 1 - ((t - 1 + crown) / crown) ** 2)) : 1
    const low = t < 0.2 ? foot + (1 - foot) * Math.sin((t / 0.2) * (Math.PI / 2)) : 1
    return shoulder * low
  }
  const at = (a: number, t: number, k: number): [number, number, number] => {
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const r = (Math.abs(c) ** square + Math.abs(s) ** square) ** (-1 / square)
    const q = r * width(t) * lump(a, t) * k
    return [x + rx * q * c, y + h * t * (0.9 + 0.1 * k), z + rz * q * s]
  }
  // The body behind the leaves, in their own shade of green.
  const [sides, rows] = [18, 9]
  f.use('leaf', colours[0], 0.5)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < sides; i++) {
      const [a, b] = [(i * 2 * Math.PI) / sides, ((i + 1) * 2 * Math.PI) / sides]
      const [t, u] = [j / rows, (j + 1) / rows]
      f.quad(at(b, t, 0.84), at(a, t, 0.84), at(a, u, 0.84), at(b, u, 0.84))
    }
  const area = 2 * Math.PI * Math.sqrt((rx * rx + rz * rz) / 2) * h + Math.PI * rx * rz
  const count = Math.round(area * density)
  const out = new Vector3()
  for (let i = 0; i < count; i++) {
    const a = f.random() * 2 * Math.PI
    const top = f.random() < (Math.PI * rx * rz) / area
    const t = top ? 1 - crown * f.random() ** 2 : f.random() ** 0.94
    // A few shoots stand clear of the clipped face, most leaves lie just under it.
    const stray = f.random() < 0.05 ? 0.1 * f.random() : 0
    const k = 0.86 + 0.17 * Math.sqrt(f.random()) + stray
    const p = at(a, t, k)
    const rise = t > 1 - crown ? ((t - 1 + crown) / crown) * 1.4 : 0.12
    out.set(Math.cos(a) / rx, rise / Math.max(rx, rz), Math.sin(a) / rz).normalize()
    f.leaf(p, out, leaf * f.vary(0.35), colours)
  }
}
