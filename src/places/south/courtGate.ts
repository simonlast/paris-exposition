// Wrought iron gate in the hedges of the Cour des Métiers. A47172 shows both
// leaves whole, A47125S and A47122S the posts and the borders from near by: bands of
// small square rosettes, a lozenge of two rails with beads between them, spirals
// round a stem inside it, and at each side a pair of posts with twisted rods.
import * as T from 'three'
import { both } from '../../kit/kit.ts'
import { fuse, painted, slab, vase, type V3 } from '../../kit/southKit.ts'

const iron = 0x24211f,
  worn = 0x35312c
const rod = (points: V3[], r: number, steps: number) =>
  painted(
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), steps, r, 5),
    iron,
  )
// A flat bar from one point of the leaf to another.
function strut([x, y]: [number, number], [X, Y]: [number, number], wide: number, deep: number, off = 0) {
  const long = Math.hypot(X - x, Y - y),
    turn = Math.atan2(Y - y, X - x)
  return painted(
    new T.BoxGeometry(long, wide, deep)
      .translate(0, off, 0)
      .rotateZ(turn)
      .translate((x + X) / 2, (y + Y) / 2, 0),
    iron,
  )
}
// A square boss with four petals, held in its cell by the bars round it.
function rosette(x: number, y: number, cell: number) {
  const s = cell * 0.29
  const parts = [slab(x, y - s, 0, 2 * s, 2 * s, 0.012, iron)]
  for (const a of [0, 1, 2, 3]) {
    const c = Math.cos((a * Math.PI) / 2) * s * 0.52,
      d = Math.sin((a * Math.PI) / 2) * s * 0.52
    parts.push(
      painted(new T.OctahedronGeometry(s * 0.5).scale(1, 1, 0.7).translate(x + c, y + d, 0), worn),
    )
  }
  // Thin necks tie the boss to the bars, and leave a slit all round it.
  parts.push(
    slab(x, y - cell / 2, 0, 0.007, cell, 0.008, iron),
    slab(x, y - 0.0035, 0, cell, 0.007, 0.008, iron),
  )
  return parts
}
function spiral(x: number, y: number, r: number, from: number, way: number) {
  const points: V3[] = []
  for (let i = 0; i <= 15; i++) {
    const a = from + (way * i * Math.PI) / 4,
      q = r * (1 - (0.86 * i) / 15)
    points.push([x + q * Math.cos(a), y + q * Math.sin(a), 0])
  }
  return rod(points, 0.0048, 34)
}
// One leaf and its posts. x runs from the middle of the gateway outwards.
export const gate = { wide: 0.88, high: 0.95, foot: 0.04 }
export function gateLeaf() {
  const { wide, high, foot } = gate
  const x0 = 0.012,
    band = 0.128,
    nx = 7,
    cell = (wide - x0) / nx,
    top = foot + high
  const ny = 6,
    rise = (high - 2 * band) / ny,
    parts: T.BufferGeometry[] = []
  const flat = (x: number, y: number, w: number, h: number) =>
    parts.push(slab(x, y, 0, w, h, 0.026, iron))
  const mid = (x0 + wide) / 2
  // Double lines of the frame.
  for (const y of [foot, foot + band - 0.014, top - band, top - 0.018]) flat(mid, y, wide - x0, 0.016)
  for (const x of [x0 + 0.008, x0 + cell - 0.007, wide - cell + 0.007, wide - 0.008])
    flat(x, foot, 0.015, high)
  for (let i = 0; i < nx; i++)
    for (const y of [foot + band / 2, top - band / 2]) {
      parts.push(...rosette(x0 + (i + 0.5) * cell, y, 0.104))
      if (i) flat(x0 + i * cell, y - band / 2, 0.008, band)
    }
  for (let j = 0; j < ny; j++)
    for (const x of [x0 + cell / 2, wide - cell / 2]) {
      const y = foot + band + (j + 0.5) * rise
      parts.push(...rosette(x, y, 0.1))
      if (j) flat(x, y - rise / 2, cell, 0.008)
    }
  // The lozenge touches the middle of each side of the open square.
  const cx = mid,
    cy = foot + high / 2,
    a = (wide - x0) / 2 - cell,
    b = high / 2 - band
  for (const s of both)
    for (const t of both) {
      parts.push(
        strut([cx + s * a, cy], [cx, cy + t * b], 0.011, 0.02, 0.017),
        strut([cx + s * a, cy], [cx, cy + t * b], 0.011, 0.02, -0.017),
        strut([cx + s * a, cy + t * b], [cx + s * a * 0.53, cy + t * b * 0.53], 0.017, 0.018),
      )
      for (let i = 1; i < 10; i++)
        parts.push(
          painted(
            new T.OctahedronGeometry(0.0105, 1).translate(
              cx + s * a * (1 - i / 10),
              cy + (t * b * i) / 10,
              0,
            ),
            worn,
          ),
        )
      parts.push(
        spiral(cx + s * 0.075, cy + t * 0.105, 0.04, Math.PI / 2 - s * 1.2, s * t),
        spiral(cx + s * 0.04, cy + t * 0.18, 0.026, Math.PI / 2 - s * 1.2, -s * t),
        rod(
          [
            [cx + s * 0.012, cy + t * 0.02, 0],
            [cx + s * 0.06, cy + t * 0.055, 0],
            [cx + s * 0.135, cy + t * 0.05, 0],
          ],
          0.0045,
          8,
        ),
      )
    }
  for (const s of both) parts.push(spiral(cx + s * 0.13, cy, 0.056, s > 0 ? Math.PI : 0, s))
  // Stem with short leaves, two to a side at each step.
  parts.push(slab(cx, cy - 0.21, 0, 0.018, 0.4, 0.014, iron))
  for (let i = 0; i < 9; i++)
    for (const s of both)
      parts.push(strut([cx, cy - 0.13 + i * 0.03], [cx + s * 0.027, cy - 0.108 + i * 0.03], 0.009, 0.01))
  // Two posts under one cap, twisted rods between them, and a bud on top.
  const near = wide + 0.03,
    far = near + 0.125
  parts.push(
    slab(near, 0, 0, 0.044, 1.06, 0.044, iron),
    slab(far, 0, 0, 0.03, 1.06, 0.03, iron),
    slab((near + far) / 2, 1.06, 0, 0.2, 0.022, 0.075, iron),
    slab((near + far) / 2, 1.082, 0, 0.12, 0.016, 0.05, iron),
  )
  for (const y of [foot, top - band])
    parts.push(
      slab((near + far) / 2, y, 0, far - near, 0.014, 0.022, iron),
      slab((near + far) / 2, y + band - 0.014, 0, far - near, 0.014, 0.022, iron),
      ...rosette((near + far) / 2, y + band / 2, 0.09),
    )
  for (const [x, s] of [
    [near + 0.036, 1],
    [far - 0.026, -1],
  ])
    parts.push(
      rod(
        Array.from({ length: 17 }, (_, i): V3 => [
          x + s * 0.007 * Math.cos(i * 1.57),
          foot + band + ((high - 2 * band) * i) / 16,
          0.007 * Math.sin(i * 1.57),
        ]),
        0.005,
        48,
      ),
    )
  parts.push(
    vase(
      [
        [0.016, 0],
        [0.016, 0.02],
        [0.026, 0.04],
        [0.028, 0.08],
        [0.02, 0.125],
        [0, 0.15],
      ],
      10,
      worn,
    ).translate((near + far) / 2, 1.098, 0),
  )
  const g = fuse(...parts)
  g.name = 'cast court gate'
  return g
}
