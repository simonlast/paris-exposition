import * as T from 'three'
import { fuse, painted, slab, type V3 } from '../southKit.ts'

// Round bar bent through the given points. Five sides are enough for iron
// under two centimetres thick.
export function bar(points: V3[], r: number, colour: number, smooth = 0, sides = 5) {
  let path = points.map((p) => new T.Vector3(...p))
  if (smooth) path = new T.CatmullRomCurve3(path, false, 'centripetal').getPoints(smooth)
  const position: number[] = [],
    normal: number[] = [],
    index: number[] = []
  const side = new T.Vector3(),
    up = new T.Vector3(),
    along = new T.Vector3()
  path.forEach((p, i) => {
    along.subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)]).normalize()
    // Carry the frame along the bar so that it never flips.
    if (!i) up.set(Math.abs(along.y) > 0.8 ? 1 : 0, Math.abs(along.y) > 0.8 ? 0 : 1, 0)
    side.crossVectors(along, up).normalize()
    up.crossVectors(side, along).normalize()
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2
      const n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a))
      normal.push(n.x, n.y, n.z)
      position.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r)
      if (!i) continue
      const q = i * sides,
        b = (k + 1) % sides
      // Facing out: the ring runs clockwise as seen along the bar.
      index.push(q + k - sides, q + k, q + b - sides, q + b - sides, q + k, q + b)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setIndex(index)
  return painted(g, colour)
}

// A45691, on the far side of the avenue. The city's own bench: dark green
// slats on three cast-iron frames, with a low sloping back.
export function parkBench() {
  const green = [0x3a4a3a, 0x33433a, 0x415040],
    cast = 0x2d3832
  const parts: T.BufferGeometry[] = []
  for (const x of [-1.02, 0, 1.02]) {
    for (const s of [-1, 1])
      parts.push(
        bar(
          [
            [x, 0.012, s * 0.25],
            [x, 0.1, s * 0.2],
            [x, 0.24, s * 0.13],
            [x, 0.4, s * 0.2],
          ],
          0.024,
          cast,
          6,
        ),
      )
    parts.push(
      slab(x, 0.385, 0, 0.045, 0.04, 0.46, cast),
      bar(
        [
          [x, 0.4, -0.17],
          [x, 0.6, -0.225],
          [x, 0.83, -0.285],
        ],
        0.02,
        cast,
      ),
      slab(x, 0.18, 0, 0.03, 0.03, 0.26, cast),
    )
  }
  for (let i = 0; i < 4; i++)
    parts.push(slab(0, 0.425, -0.13 + i * 0.112, 2.3, 0.032, 0.085, green[i % 3]))
  for (let i = 0; i < 2; i++) {
    const g = new T.BoxGeometry(2.3, 0.115, 0.03).rotateX(-0.25)
    parts.push(painted(g.translate(0, 0.61 + i * 0.165, -0.2 - i * 0.043), green[i]))
  }
  return fuse(...parts)
}

// The round tables of the same café terrace, on a three-footed iron stem.
export function cafeTable() {
  const paint = 0x4d5048
  const parts = [
    painted(new T.CylinderGeometry(0.3, 0.3, 0.022, 20).translate(0, 0.722, 0), 0xd3cdbf),
    painted(new T.CylinderGeometry(0.303, 0.303, 0.016, 20, 1, true).translate(0, 0.716, 0), 0x8f8a7a),
    painted(new T.CylinderGeometry(0.019, 0.024, 0.66, 7, 1, true).translate(0, 0.38, 0), paint),
  ]
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2,
      c = Math.sin(a),
      d = Math.cos(a)
    parts.push(
      bar(
        [
          [c * 0.015, 0.2, d * 0.015],
          [c * 0.11, 0.1, d * 0.11],
          [c * 0.24, 0.012, d * 0.24],
        ],
        0.012,
        paint,
        5,
      ),
    )
  }
  return fuse(...parts)
}
