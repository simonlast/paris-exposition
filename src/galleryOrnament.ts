import * as T from 'three'
import { carving } from './carving.ts'
type Opening = { half: number; flat: number; high: number; crown: number }
// A45530 and A47154 show paired concave courses around a square pier.
// Continue the arc around each corner, with a hard return and a stepped lip.
function capital(upper: boolean) {
  const positions: number[] = [],
    indices: number[] = []
  function point(x: number, y: number, z: number) {
    const index = positions.length / 3
    positions.push(x, y, z)
    return index
  }
  const n = 12
  for (let side = 0; side < 4; side++) {
    // Exterior elevation of one face, starting at the left-hand corner.
    function rim(i: number, r: number, y: number, h: number) {
      const t = (2 * i) / n - 1
      const v = upper ? ((Math.abs(t) - 0.5) * 2) ** 2 : t * t
      const x = t * r,
        Y = y + h * v
      return side === 0
        ? point(x, Y, r)
        : side === 1
          ? point(r, Y, -x)
          : side === 2
            ? point(-x, Y, -r)
            : point(-r, Y, x)
    }
    // radius, central elevation and rise towards the corner
    const outline = upper
      ? [
          [0.89, -0.43, 0.03],
          [0.89, -0.13, 0.07],
          [0.94, -0.13, 0.07],
          [0.94, -0.066, 0.07],
          [1, -0.066, 0.07],
          [1, 0.004, 0.071],
        ]
      : [
          [0.935, -0.555, 0.19],
          [0.935, -0.262, 0.218],
          [1, -0.262, 0.218],
          [1, 0, 0.24],
        ]
    for (let j = 1; j < outline.length; j++) {
      const [a, b, c] = outline[j - 1],
        [d, e, f] = outline[j]
      for (let i = 0; i <= n; i++) {
        const p = rim(i, a, b, c),
          q = rim(i, d, e, f)
        if (i) indices.push(p - 2, p, q, q, p - 1, p - 2)
      }
    }
    for (const top of [true, false]) {
      const [r, y, h] = outline[top ? outline.length - 1 : 0]
      const ctr = point(0, y, 0)
      for (let i = 0; i <= n; i++) {
        const u = rim(i, r, y, h)
        if (i) top ? indices.push(ctr, u - 1, u) : indices.push(ctr, u, u - 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export const cap = capital(false),
  crest = capital(true)
export function arcProfile({ half, high, crown }: Opening, d: number) {
  const edge = half + 2.67
  const c = new T.SplineCurve([
    new T.Vector2(-edge, 6.74 + d),
    new T.Vector2(-half - 1.92, 6.773 + d),
    new T.Vector2(-half - 1.29, 6.87 + d),
    new T.Vector2(-half - 0.58, 7.095 + d),
    new T.Vector2(-half, 7.435 + d),
  ])
  const left = c.getPoints(12)
  return [
    ...left,
    ...Array.from({ length: 33 }, (_, i) => {
      const u = i / 16 - 1
      return new T.Vector2(crown * u, high + 1.555 + d + 0.255 * u * u)
    }),
    ...left.reverse().map((p) => new T.Vector2(-p.x, p.y)),
  ]
}
// Uniform pitch follows the developed length instead of depending on
// tessellation. Lamps continue into the curved shoulder, up to the pier.
export function* lampStations(rim: T.Vector2[]) {
  const edge = rim[rim.length - 1].x
  let advance = 0.506
  for (let i = 0; i < rim.length - 1; i++) {
    const a = rim[i],
      b = rim[i + 1],
      length = a.distanceTo(b)
    for (; advance < length; advance += 0.204) {
      const x = a.x + ((b.x - a.x) * advance) / length,
        y = a.y + ((b.y - a.y) * advance) / length
      if (x > edge - 0.44) continue
      yield { x, y }
    }
    advance -= length
  }
}

const pattern = carving('repeat')
export function archRelief({ half, flat, high }: Opening, rim: T.Vector2[], j: number) {
  const low = 5.112,
    edge = half + 2.67
  const cheek = j === 0 || j === 6
  const g = new T.PlaneGeometry(1, 1, cheek || half > 5 ? 80 : 64, cheek ? 84 : 60),
    p = g.attributes.position
  const N = pattern.parameters.widthSegments
  const tint = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  g.setAttribute('color', tint)
  for (let i = 0; i < p.count; i++) {
    const u0 = p.getX(i) + 0.5
    const x = cheek
      ? (j === 0 ? -1 : 1) * (half + (j === 0 ? 1 - u0 : u0) * (edge - 0.33 - half))
      : ((2 * (j - 1 + u0)) / 5 - 1) * half
    const l = rim.findIndex((v) => v.x > x),
      a = rim[l - 1],
      b = rim[l]
    const top = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x) - 0.18
    const bottom = cheek
      ? 4.27
      : high - ((high - low) * Math.max(0, Math.abs(x) - flat)) / (half - flat) + 0.115
    // A47154. One rigid pattern across the entire span, trimmed by
    // both mouldings. Phase is shared across independently culled grids.
    const y = bottom + (top - bottom) * (p.getY(i) + 0.5)
    g.attributes.uv.setXY(i, x, y)
    const u = (((x + edge - 0.25) / 0.96 + 1) % 1) * N,
      v = (((4.27 - y) / 0.98 + 9) % 1) * N
    const ix = Math.floor(u),
      iy = Math.floor(v),
      k = ix + iy * (N + 1),
      h = u - ix,
      w = v - iy
    const sample = (field: T.BufferAttribute | T.InterleavedBufferAttribute) =>
      (field.getZ(k) * (1 - h) + field.getZ(k + 1) * h) * (1 - w) +
      (field.getZ(k + N + 1) * (1 - h) + field.getZ(k + N + 2) * h) * w
    const mask = Math.min(
      1,
      16 * (top - y),
      16 * (y - bottom),
      16 * Math.max(0, edge - 0.33 - Math.abs(x)),
      cheek ? 16 * Math.max(Math.abs(x) - half, y - low - 0.115) : 1,
    )
    p.setXYZ(i, x, y, 0.002 + sample(pattern.attributes.position) * mask * 1.04)
    const ao = sample(pattern.attributes.color)
    tint.setXYZ(i, ao, ao, ao)
  }
  g.computeVertexNormals()
  return g
}
