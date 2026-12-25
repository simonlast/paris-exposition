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

// A47096S at full size, with A45570 and A47977S from behind and from the side. A
// square white post on a blue foot that four struts hold up, ten enamel boards
// set a little to one side of it, a grey notice under them and a small cap. The
// place and length of every line are measured. MAGASINS, POSTE SECOURS with its
// cross, W.C., ATTRACTIONS, PORTE ORSAY and METRO INVALIDES can be read or nearly
// so. Three others fit the lengths. The fourth can't be read and stays bare. The arrows are read:
// two boards point both ways, and two point ahead at a slant.
type Arrow = [side: -1 | 1, slant?: boolean]
const boards: [text: string, wide: number, off: number, arrows: Arrow[]][] = [
  ['GRANDS MAGASINS', 0.72, -0.004, []],
  ['SECTION FRANÇAISE', 0.75, -0.007, []],
  ['MAGASINS', 0.455, -0.027, []],
  ['', 0.69, 0, [[-1], [1]]],
  ['POSTE SECOURS', 0.6, -0.047, [[1]]],
  ['W.C.', 0.165, -0.027, [[1, true]]],
  ['COURS DES MÉTIERS', 0.69, -0.02, [[-1], [1]]],
  ['ATTRACTIONS', 0.445, -0.014, [[-1]]],
  ['PORTE ORSAY', 0.41, 0.007, [[-1, true]]],
  ['METRO INVALIDES', 0.56, -0.027, [[1]]],
]
// A post with its corners planed off.
function squared(w: number, y0: number, y1: number, colour: number) {
  const a = w / 2,
    b = a - 0.012
  const s = new T.Shape()
  s.moveTo(-b, -a)
  for (const [x, y] of [
    [b, -a],
    [a, -b],
    [a, b],
    [b, a],
    [-b, a],
    [-a, b],
    [-a, -b],
  ])
    s.lineTo(x, y)
  const g = new T.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false })
  return painted(g.rotateX(-Math.PI / 2).translate(0, y0, 0), colour)
}
function arrow(side: number, slant: boolean, y: number, z: number) {
  const g = fuse(
    slab(-0.004, -0.005, 0, 0.046, 0.01, 0.001, ink),
    painted(new T.CircleGeometry(0.021, 3).translate(0.021, 0, 0.0005), ink),
  )
  const turn = slant ? 50 : 0
  return g.rotateZ(((side > 0 ? turn : 180 - turn) * Math.PI) / 180).translate(side * 0.408, y, z)
}
export function signpost() {
  const thick = 0.2,
    face = thick / 2
  const parts = [
    squared(thick + 0.006, 0, 0.49, blue),
    squared(thick, 0.49, 4.2, white),
    painted(new T.CylinderGeometry(0.088, 0.1, 0.03, 14).translate(0, 4.215, 0), 0xd9cfae),
    painted(new T.SphereGeometry(0.088, 14, 7, 0, 6.2832, 0, 1.5708).translate(0, 4.23, 0), 0xd9cfae),
  ]
  // Each strut is a wedge almost as broad as the post.
  const strut = new T.Shape([new T.Vector2(0, 0), new T.Vector2(0.16, 0), new T.Vector2(0, 0.27)])
  for (let k = 0; k < 4; k++)
    parts.push(
      painted(
        new T.ExtrudeGeometry(strut, { depth: 0.13, bevelEnabled: false })
          .translate(face, 0, -0.065)
          .rotateY((k * Math.PI) / 2),
        blue,
      ),
    )
  // The boards stand off the post on two flat irons.
  const back = face + 0.022,
    aside = -0.075
  for (const x of [-0.06, 0.06]) parts.push(slab(x, 2.24, face + 0.011, 0.03, 1.8, 0.022, 0x8b8c88))
  boards.forEach(([text, wide, off, arrows], i) => {
    const y = 3.99 - i * 0.189
    const paint = back + 0.0085,
      h = 0.097
    // Enamel turned grey in different degrees.
    const worn = [0xe4e4df, 0xdcddd8, 0xe1e0d8][(i * 2) % 3]
    parts.push(painted(plate(0.915, 0.161, 0.014, 0.052).translate(aside, y, back), worn))
    if (text) parts.push(words(text, aside + off, y - h / 2, paint, wide, h, 0.0135))
    for (const [side, slant] of arrows) parts.push(arrow(side, !!slant, y, paint).translate(aside, 0, 0))
    if (text === 'POSTE SECOURS')
      for (const [w, t] of [
        [0.054, 0.019],
        [0.019, 0.054],
      ])
        parts.push(slab(aside + 0.3, y - t / 2, paint + w / 1e3, w, t, 0.001, 0xa2382f))
  })
  // A printed notice on grey card, too small to read. It stays plain rows.
  const [wide, foot] = [0.44, 1.77]
  parts.push(slab(0, foot, face + 0.008, wide, 0.42, 0.016, 0x8d8f8b))
  for (let i = 0; i < 9; i++) {
    const w = i ? 0.36 - 0.045 * ((i * 5) % 3) : 0.3
    parts.push(slab(0, foot + 0.365 - i * 0.041, face + 0.0165, w, i ? 0.011 : 0.022, 0.001, 0x5e615f))
  }
  parts.push(slab(0, foot - 0.23, face + 0.006, 0.25, 0.2, 0.012, 0xb9b6a6))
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
