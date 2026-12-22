import * as T from 'three'
import { alphabet } from '../clichySigns.ts'
import { fuse, painted, slab } from '../southKit.ts'

const ink = 0x2c3344,
  white = 0xe9e6dc,
  blue = 0x2b3f78
const extra: Record<string, string> = {
  V: '09 50 99',
  Q: '39 18 06 03 11 30 60 81 93 96 88 69 39/63 90',
  J: '99 92 81 60 30 11',
  K: '00 09/99 04 90',
  '-': '15 85',
  '+': '15 85/59 51',
}

// Strokes as flat ribbons, so signs need no texture and share the grounds'
// one painted material. Height and position in metres on the plane z.
function words(text: string, x: number, y: number, h: number, z: number, colour = ink, stretch = 1) {
  const position: number[] = [],
    index: number[] = []
  const t = h * 0.075
  const w = h * 0.55 * stretch,
    pitch = w + h * 0.24 * stretch
  const ribbon = (a: number, b: number, c: number, d: number) => {
    const l = Math.hypot(c - a, d - b) || 1,
      u = ((c - a) / l) * t,
      v = ((d - b) / l) * t,
      k = position.length / 3
    position.push(
      a - u - v,
      b - v + u,
      z,
      a - u + v,
      b - v - u,
      z,
      c + u - v,
      d + v + u,
      z,
      c + u + v,
      d + v - u,
      z,
    )
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  const letters = [...text]
  let at = x - (letters.length * pitch - h * 0.24 * stretch) / 2
  for (const c of letters) {
    for (const stroke of (alphabet[c] ?? extra[c] ?? '').split('/')) {
      const p = stroke.split(' ').filter(Boolean)
      for (let i = 1; i < p.length; i++)
        ribbon(
          at + (+p[i - 1][0] / 9) * w,
          y + (+p[i - 1][1] / 9) * h,
          at + (+p[i][0] / 9) * w,
          y + (+p[i][1] / 9) * h,
        )
    }
    at += pitch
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
// round-cornered boards on one face and a small cap. MAGASINS, W.C., the
// first-aid cross, PORTE ORSAY and METRO INVALIDES can be read or nearly so.
// The others are plausible readings of their length and arrows.
const boards: [string, -1 | 0 | 1][] = [
  ['GRANDS MAGASINS', -1],
  ['SECTION FRANCAISE', -1],
  ['MAGASINS', 0],
  ['PETITES BOUTIQUES', 1],
  ['POSTE DE SECOURS +', 1],
  ['W.C.', 1],
  ['COURS DES METIERS', 1],
  ['ATTRACTIONS', -1],
  ['PORTE ORSAY', -1],
  ['METRO INVALIDES', 1],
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
  boards.forEach(([text, way], i) => {
    const y = 3.78 - i * 0.168,
      z = 0.125
    parts.push(painted(plate(0.92, 0.142, 0.024, 0.035).translate(0, y, z), white))
    const h = 0.062
    parts.push(words(text, way * -0.03, y - h / 2, h, z + 0.0135, ink, Math.min(1, 13 / text.length)))
    // Arrow heads at the end that the visitor should take.
    if (way) {
      const x = way * 0.425
      parts.push(
        slab(x - way * 0.022, y - 0.004, z + 0.0135, 0.06, 0.008, 0.001, ink),
        painted(
          new T.CircleGeometry(0.021, 3).rotateZ(way > 0 ? 0 : Math.PI).translate(x, y, z + 0.014),
          ink,
        ),
      )
    }
  })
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
    words('RESTAURANT', 0, 1.79, 0.062, 0.0125, 0xa06a50, 0.82),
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
