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

const iron = 0x7a6c5b,
  worn = 0x857460
const slats = [0xbfa583, 0xb1967a, 0xc6b08f, 0xa68c6e, 0xb99f80]
const mirror = (f: (s: number) => T.BufferGeometry[]) => [-1, 1].flatMap(f)

// A45557S and A45594S, close to the lens. Six slats run across the seat. The
// long bar rises from the front foot, passes behind the seat and bends up to
// carry two bowed slats. The short bar crosses it from the back foot.
export function slatChair() {
  const w = 0.2
  const parts = mirror((s) => [
    bar(
      [
        [s * w, 0.008, 0.235],
        [s * w, 0.43, -0.165],
        [s * w, 0.53, -0.215],
        [s * w * 0.98, 0.68, -0.238],
        [s * w * 0.95, 0.83, -0.285],
      ],
      0.0085,
      iron,
      7,
    ),
    bar(
      [
        [s * (w - 0.018), 0.008, -0.255],
        [s * (w - 0.018), 0.428, 0.17],
      ],
      0.0085,
      iron,
    ),
    bar(
      [
        [s * (w - 0.01), 0.428, 0.2],
        [s * (w - 0.01), 0.424, -0.185],
      ],
      0.0085,
      worn,
    ),
  ])
  parts.push(
    bar(
      [
        [-w, 0.12, 0.128],
        [w, 0.12, 0.128],
      ],
      0.006,
      iron,
    ),
    bar(
      [
        [-w, 0.115, -0.147],
        [w, 0.115, -0.147],
      ],
      0.006,
      iron,
    ),
  )
  for (let i = 0; i < 6; i++)
    parts.push(
      slab(0, 0.434 + 0.003 * Math.cos(i * 2), -0.168 + i * 0.071, 0.43, 0.016, 0.05, slats[i % 5]),
    )
  for (const [y, z, h, c] of [
    [0.655, -0.222, 0.048, slats[1]],
    [0.752, -0.249, 0.062, slats[2]],
  ])
    parts.push(bowed(y, z, h, c))
  return fuse(...parts)
}
// The backs are cut from thin board and dish away from the sitter.
function bowed(y: number, z: number, h: number, colour: number) {
  const g = new T.BoxGeometry(0.44, h, 0.014, 4, 1, 1)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++)
    p.setZ(i, p.getZ(i) - 0.024 * (1 - (p.getX(i) / 0.22) ** 2) - 0.25 * p.getY(i))
  g.computeVertexNormals()
  return painted(g.translate(0, y + h / 2, z + 0.012), colour)
}

// A45536. Shut and stood against its neighbours beside the blue tubs.
export function foldedChair() {
  const g = slatChair()
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      z = p.getZ(i)
    const seat = y > 0.42 && y < 0.46
    if (seat) p.setXYZ(i, p.getX(i), 0.43 + z * 0.96, -0.02 + (y - 0.434) * 0.9)
    else p.setZ(i, z * 0.16 - 0.05 + 0.05 * y)
  }
  g.computeVertexNormals()
  painted(g)
  return g
}

// A45557S, right foreground. Bent iron with a hoop back, two spindles and a
// pierced sheet seat on four splayed legs. The armchair is drawn from A45403,
// where one bar runs from arm to arm outside a smaller back with three
// spindles.
export function ironChair(arms: boolean) {
  const paint = 0x6d655a,
    sheet = 0x9a9080
  const seat = 0.45,
    r = 0.2
  const parts: T.BufferGeometry[] = []
  const line = (points: V3[], width: number, smooth: number) =>
    parts.push(bar(points, width, paint, smooth))
  if (arms) {
    line(
      [
        [-0.12, seat, 0.15],
        [-0.215, 0.51, 0.15],
        [-0.262, 0.62, 0.02],
        [-0.262, 0.74, -0.15],
        [-0.215, 0.86, -0.25],
        [-0.1, 0.905, -0.285],
        [0.1, 0.905, -0.285],
        [0.215, 0.86, -0.25],
        [0.262, 0.74, -0.15],
        [0.262, 0.62, 0.02],
        [0.215, 0.51, 0.15],
        [0.12, seat, 0.15],
      ],
      0.0085,
      26,
    )
    line(
      [
        [-0.13, seat, -0.16],
        [-0.165, 0.56, -0.19],
        [-0.195, 0.72, -0.225],
        [-0.18, 0.81, -0.245],
        [0, 0.845, -0.262],
        [0.18, 0.81, -0.245],
        [0.195, 0.72, -0.225],
        [0.165, 0.56, -0.19],
        [0.13, seat, -0.16],
      ],
      0.008,
      18,
    )
    line(
      [
        [-0.163, 0.55, -0.188],
        [0, 0.558, -0.198],
        [0.163, 0.55, -0.188],
      ],
      0.007,
      3,
    )
    for (const x of [-0.08, 0, 0.08])
      line(
        [
          [x, 0.555, -0.196],
          [x * 1.25, x ? 0.832 : 0.845, -0.256],
        ],
        0.0055,
        0,
      )
  } else {
    line(
      [
        [-0.13, seat, -0.15],
        [-0.185, 0.56, -0.195],
        [-0.2, 0.74, -0.24],
        [-0.13, 0.875, -0.268],
        [0, 0.9, -0.272],
        [0.13, 0.875, -0.268],
        [0.2, 0.74, -0.24],
        [0.185, 0.56, -0.195],
        [0.13, seat, -0.15],
      ],
      0.0095,
      18,
    )
    for (const x of [-0.062, 0.062])
      line(
        [
          [x * 0.8, seat, -0.19],
          [x, 0.64, -0.215],
          [x * 1.1, 0.888, -0.27],
        ],
        0.006,
        4,
      )
  }
  for (const a of [0.72, 2.42, 3.86, 5.56]) {
    const c = Math.sin(a),
      d = Math.cos(a)
    line(
      [
        [c * 0.07, seat - 0.022, d * 0.07],
        [c * 0.165, seat - 0.03, d * 0.165],
        [c * 0.2, seat - 0.1, d * 0.2],
        [c * 0.215, 0.2, d * 0.215],
        [c * 0.265, 0.006, d * 0.265],
      ],
      0.0085,
      8,
    )
  }
  // The seat dips a little towards the middle, inside a rolled rim.
  const dish = new T.LatheGeometry(
    [
      [0.001, seat - 0.012],
      [0.1, seat - 0.008],
      [r - 0.012, seat],
      [r, seat + 0.004],
      [r + 0.004, seat - 0.008],
      [r - 0.01, seat - 0.014],
      [0.001, seat - 0.02],
    ].map(([x, y]) => new T.Vector2(x, y)),
    16,
  )
  parts.push(painted(dish, (x, _, z) => (Math.hypot(x, z) > r - 0.02 ? paint : sheet)))
  return fuse(...parts)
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
