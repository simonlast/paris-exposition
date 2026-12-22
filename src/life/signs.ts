import * as T from 'three'
import { spread } from '../signs/block.ts'
import { fuse, painted, slab } from '../southKit.ts'

const ink = 0x3a4258,
  white = 0xe4e4df,
  blue = 0x2b3f78

// Block capitals as flat paint, so signs need no texture and share the
// grounds' one painted material. Width, cap height and stroke in metres.
function words(
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  s: number,
  colour = ink,
) {
  const position: number[] = [],
    index: number[] = []
  for (const form of spread(text, x, y, w, h, s)) {
    // Small letters need few points on their curves, but every corner.
    const [outer, ...holes] = form.map((ring) => {
      const n = ring.length
      return ring
        .filter(([x, y], i) => {
          const [a, b] = [ring[(i + n - 1) % n], ring[(i + 1) % n]]
          const turn = Math.atan2(b[1] - y, b[0] - x) - Math.atan2(y - a[1], x - a[0])
          return i % 2 === 0 || Math.cos(turn) < 0.94
        })
        .map(([a, b]) => new T.Vector2(a, b))
    })
    if (T.ShapeUtils.isClockWise(outer)) outer.reverse()
    for (const hole of holes) if (!T.ShapeUtils.isClockWise(hole)) hole.reverse()
    const first = position.length / 3
    for (const p of [outer, ...holes].flat()) position.push(p.x, p.y, z)
    for (const t of T.ShapeUtils.triangulateShape(outer, holes)) index.push(...t.map((k) => first + k))
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return painted(g, colour)
}
function plate(w: number, h: number, d: number, round: number) {
  const s = new T.Shape(),
    x = w / 2,
    y = h / 2
  s.moveTo(-x + round, -y)
  s.lineTo(x - round, -y)
  s.quadraticCurveTo(x, -y, x, -y + round)
  s.lineTo(x, y - round)
  s.quadraticCurveTo(x, y, x - round, y)
  s.lineTo(-x + round, y)
  s.quadraticCurveTo(-x, y, -x, y - round)
  s.lineTo(-x, -y + round)
  s.quadraticCurveTo(-x, -y, -x + round, -y)
  return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 3 }).translate(
    0,
    0,
    -d / 2,
  )
}

// A47096S at full size. An octagonal white post on a flared blue foot, ten
// round-cornered enamel boards on one face, a grey notice under them and a
// small cap. The place and length of every line are measured. MAGASINS,
// POSTE SECOURS with its cross, W.C., PORTE ORSAY and METRO INVALIDES can be
// read or nearly so. The others fit the lengths, and the fourth is a guess.
const boards: [text: string, way: -1 | 0 | 1, wide: number, off: number][] = [
  ['GRANDS MAGASINS', 0, 0.695, -0.03],
  ['SECTION FRANÇAISE', 0, 0.75, 0],
  ['MAGASINS', 0, 0.46, -0.007],
  ['PETITES BOUTIQUES', 1, 0.7, -0.01],
  ['POSTE SECOURS', 1, 0.59, -0.047],
  ['W.C.', 1, 0.17, -0.01],
  ['COURS DES MÉTIERS', 1, 0.7, -0.03],
  ['ATTRACTIONS', -1, 0.45, 0.02],
  ['PORTE ORSAY', -1, 0.465, 0.0],
  ['METRO INVALIDES', 1, 0.6, -0.03],
]
export function signpost() {
  const octagon = (r0: number, r1: number, y0: number, y1: number, c: number) => {
    const g = new T.CylinderGeometry(r1, r0, y1 - y0, 8, 1).toNonIndexed()
    g.computeVertexNormals()
    return painted(g.rotateY(Math.PI / 8).translate(0, (y0 + y1) / 2, 0), c)
  }
  const parts = [
    octagon(0.3, 0.115, 0, 0.36, blue),
    octagon(0.115, 0.11, 0.36, 0.6, blue),
    octagon(0.11, 0.088, 0.6, 4.02, white),
    painted(new T.SphereGeometry(0.095, 10, 6).translate(0, 4.06, 0), 0xd9cfae),
  ]
  boards.forEach(([text, way, wide, off], i) => {
    const y = 3.78 - i * 0.168,
      z = 0.125,
      paint = z + 0.0135
    parts.push(painted(plate(0.92, 0.147, 0.024, 0.036).translate(0, y, z), white))
    const h = 0.08
    parts.push(words(text, off, y - h / 2, paint, wide, h, 0.0115))
    if (text === 'POSTE SECOURS')
      for (const [w, t] of [
        [0.052, 0.018],
        [0.018, 0.052],
      ])
        parts.push(slab(0.31, y - t / 2, paint + w / 1e3, w, t, 0.001, 0xa2382f))
    // Arrow heads at the end that the visitor should take.
    if (way) {
      const x = way * 0.425
      parts.push(
        slab(x - way * 0.026, y - 0.005, paint, 0.05, 0.01, 0.001, ink),
        painted(
          new T.CircleGeometry(0.023, 3).rotateZ(way > 0 ? 0 : Math.PI).translate(x, y, paint + 0.0005),
          ink,
        ),
      )
    }
  })
  // A printed notice on grey card, too small to read. It stays plain rows.
  parts.push(slab(0, 1.71, 0.112, 0.43, 0.43, 0.012, 0x8d8f8b))
  for (let i = 0; i < 7; i++)
    parts.push(
      slab(
        0,
        2.075 - i * 0.052,
        0.1185,
        i ? 0.34 - 0.05 * ((i * 5) % 3) : 0.3,
        i ? 0.012 : 0.026,
        0.001,
        0x5e615f,
      ),
    )
  return fuse(...parts)
}

// A45578S and A45579S. A white board between two thin posts. RESTAURANT is
// read from its length and last letters. The columns below are too small to
// read on any plate, so they stay lines of reddish type.
export function noticeBoard() {
  const post = 0x76705f,
    type = 0xb98a76
  const parts = [
    slab(0, 1.0, 0, 0.78, 0.9, 0.022, 0xdfe0d8),
    slab(0, 0.93, 0, 0.78, 0.065, 0.03, 0x7a5a45),
    words('RESTAURANT', 0, 1.79, 0.0125, 0.46, 0.062, 0.009, 0xa06a50),
    slab(0, 1.745, 0.0125, 0.46, 0.008, 0.001, 0x55483f),
    painted(new T.CircleGeometry(0.02, 3).translate(0.24, 1.749, 0.0128), 0x55483f),
  ]
  for (const s of [-1, 1]) parts.push(slab(s * 0.4, 0, 0, 0.028, 1.9, 0.028, post))
  for (let c = 0; c < 3; c++)
    for (let i = 0; i < 15; i++) {
      if (i % 5 === 4) continue
      const w = 0.12 + 0.07 * Math.abs(Math.sin(i * 7.3 + c * 2.9))
      parts.push(
        slab((c - 1) * 0.235, 1.665 - i * 0.039, 0.0125, w, 0.013, 0.001, i % 5 ? type : 0x9a6b58),
      )
    }
  return fuse(...parts)
}
