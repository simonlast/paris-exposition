import * as T from 'three'

// Pairs of opposite edges along the pale turn on A45530. Units are the
// 320 × 420 coordinates of research/bridge-survey/soffit/soffit.svg.
// Start at the lower rail. Each trimmed variant ends exactly at its rail.
const stem = [
  [104, 420, 135, 420],
  [83, 390, 114, 390],
  [71, 360, 102, 360],
  [67, 342, 98, 346],
  [65, 313, 100, 316],
  [66, 286, 97, 287],
  [69, 257, 96, 255],
  [74, 234, 99, 233],
  [83, 209, 120, 214],
  [94, 182, 128, 198],
  [104, 166, 134, 166],
  [119, 146, 141, 150],
  [139, 131, 157, 146],
  [168, 116, 184, 137],
  [195, 100, 210, 123],
  [213, 92, 233, 110],
  [246, 82, 257, 111],
  [276, 85, 279, 106],
  [300, 79, 300, 100],
  [320, 73, 320, 101],
]
const sections = [
  [0, -1],
  [0.073, 3.8],
  [0.22, 6.6],
  [0.56, 8],
  [0.82, 6.9],
  [0.952, 3.4],
  [1, -1],
]

// Local Y points into the slab. Share its UVs and one draw. Only the
// pale stroke stands proud. The flowers keep the flat support normal.
export function paintedBoard(direction: -1 | 1, visible = 1) {
  const box = new T.BoxGeometry()
  const { position, normal, uv } = box.attributes
  for (let i = 0; i < position.count; i++) {
    if (normal.getY(i) > -0.99) uv.setXY(i, 0, 0)
    else
      uv.setXY(i, 0.5 + direction * position.getZ(i), 1 - (0.5 + direction * position.getX(i)) * visible)
  }
  const points = Array.from(position.array),
    tex = Array.from(uv.array),
    idx = Array.from(box.index!.array)
  const first = points.length / 3
  for (const [x0, y0, x1, y1] of stem) {
    if (y0 > 420 * visible) continue
    for (const [s, mm] of sections) {
      const u = T.MathUtils.lerp(x0, x1, s) / 320,
        v = T.MathUtils.lerp(y0, y1, s) / 420
      const k = points.length / 3,
        prev = k - sections.length
      points.push(direction * (v / visible - 0.5), -0.5 - mm / 34, direction * (u - 0.5))
      tex.push(u, 1 - v)
      if (prev >= first && s > 0) idx.push(prev - 1, prev, k, k, k - 1, prev - 1)
    }
  }
  const g = new T.BufferGeometry()
  g.name = 'Painted soffit'
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
