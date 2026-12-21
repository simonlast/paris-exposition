import { Vector3, type BufferGeometry } from 'three'
import { Mold } from './geometry/mold.ts'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { turned } from './turned.ts'

// Rapport XI, pl. XXXI. The stems almost touch both rails. A has a
// narrow flat cap, R has a very shallow bowl and J turns up at the foot.
const letters = () => {
  const f = new Mold()
  function glyph(c: string, x: number, y: number, w: number, h: number, t: number) {
    // A ribbon of dark metal pressed into the face of the opal panel.
    function stroke(...xy: number[]) {
      const p: Vector3[] = []
      for (let i = 0; i < xy.length; i += 2) p.push(new Vector3(x + w * xy[i], y + h * xy[i + 1], 0))
      const loop = p[0].distanceTo(p.at(-1)!) < 1e-6
      if (loop) p.pop()
      const start = f.p.length / 3
      for (let i = 0; i < p.length; i++) {
        const a = p[i]
          .clone()
          .sub(p[i - 1] ?? (loop ? p.at(-1)! : p[i]))
          .normalize()
        const b = (p[i + 1] ?? (loop ? p[0] : p[i])).clone().sub(p[i]).normalize()
        const d = a.add(b).normalize()
        const v = new Vector3(d.y, -d.x, 0).multiplyScalar(0.5 * t)
        for (const depth of [0, 0.013])
          for (const s of [-1, 1]) f.vertex(p[i].clone().addScaledVector(v, s).setZ(depth))
        const j = start + 4 * i,
          k = i === 0 ? start + 4 * (p.length - 1) : j - 4
        if (i || loop)
          f.indices.push(
            k + 2,
            k + 3,
            j + 2,
            j + 2,
            k + 3,
            j + 3,
            k,
            j,
            k + 1,
            k + 1,
            j,
            j + 1,
            k,
            k + 2,
            j,
            k + 2,
            j + 2,
            j,
            k + 1,
            j + 1,
            k + 3,
            k + 3,
            j + 1,
            j + 3,
          )
        if (!loop && i === 0) f.indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
        if (!loop && i === p.length - 1) f.indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3)
      }
    }
    function ellipse(x: number, y: number, rx: number, ry: number, a: number, b: number, n: number) {
      return Array.from({ length: n + 1 }, (_, i) => {
        const q = Math.PI * (a + (i * (b - a)) / n)
        return [x + rx * Math.cos(q), y + ry * Math.sin(q)]
      }).flat()
    }
    if (c === 'I') stroke(0.5, 0, 0.5, 1)
    if (c === 'N') {
      stroke(0, 0, 0, 1)
      stroke(0, 1, 1, 0)
      stroke(1, 0, 1, 1)
    }
    if (c === 'M') {
      stroke(0, 0, 0, 1)
      stroke(0, 1, 0.5, 0.45, 1, 1)
      stroke(1, 0, 1, 1)
    }
    if (c === 'R') {
      stroke(0, 0, 0, 1, 0.82, 1, ...ellipse(0.82, 0.853, 0.18, 0.147, 0.375, -0.5, 7), 0, 0.706)
      stroke(0.725, 0.706, 1, 0)
    }
    if (c === 'F' || c === 'E') {
      stroke(1, 1, 0, 1, 0, 0)
      stroke(0, 0.64, 0.76, 0.64)
      if (c === 'E') stroke(0, 0, 1, 0)
    }
    if (c === 'A') {
      stroke(0, 0, 0.32, 1, 0.68, 1, 1, 0)
      stroke(0.195, 0.634, 0.805, 0.634)
    }
    if (c === 'J') stroke(1, 1, ...ellipse(0.49, 0.39, 0.51, 0.39, 0, -0.827, 9))
    if (c === 'U') stroke(0, 1, ...ellipse(0.5, 0.365, 0.5, 0.365, 1, 2, 10), 1, 1)
    if (c === 'D') stroke(0, 0.5, 0, 1, ...ellipse(0.32, 0.5, 0.68, 0.5, 0.5, -0.5, 12), 0, 0, 0, 0.5)
    if (c === 'O' || c === 'Q') stroke(...ellipse(0.5, 0.5, 0.5, 0.5, 0, 2, 24))
    if (c === 'Q') stroke(0.56, 0.198, 1.03, -0.044)
    if (c === 'C') stroke(...ellipse(0.53, 0.5, 0.53, 0.5, 0.231, 1.777, 19))
    if (c === 'S')
      stroke(
        ...ellipse(0.476, 0.757, 0.371, 0.243, 0.2, 1.445, 11),
        0.578,
        0.472,
        ...ellipse(0.482, 0.237, 0.501, 0.237, 0.375, -0.844, 13),
      )
  }
  const row = (s: string, y: number, span: number[][]) => {
    for (const [i, [a, b]] of span.entries()) glyph(s[i], a, y, b - a, y > 3 ? 0.371 : 0.391, 0.016)
  }
  row('FRANCIS', 3.148, [
    [-1.704, -1.305],
    [-1.166, -0.792],
    [-0.6, -0.188],
    [-0.036, 0.31],
    [0.477, 0.852],
    [1.07, 1.08],
    [1.266, 1.636],
  ])
  row('JOURDAIN', 2.715, [
    [-1.715, -1.404],
    [-1.265, -0.869],
    [-0.776, -0.424],
    [-0.266, 0.111],
    [0.236, 0.595],
    [0.662, 1.059],
    [1.203, 1.213],
    [1.365, 1.707],
  ])
  for (const [i, c] of [...'CERAMIQUES'].entries())
    glyph(c, 1.045 + i * 0.072, 2.482, 0.051, 0.194, 0.008)
  const g = f.geometry()
  g.name = 'FRANCIS JOURDAIN'
  return g
}
export const jourdainName = letters()
const jar = turned(
  'Jourdain · covered jar',
  [
    [0, 0],
    [0.6, 0],
    [0.64, 0.055],
    [0.62, 0.12],
    [0.907, 0.28],
    [1, 0.51],
    [0.941, 0.72],
    [0.733, 0.846],
    [0.78, 0.881],
    [0.33, 0.921],
    [0.19, 0.947],
    [0.19, 1],
    [0, 1],
  ],
  10,
)
const cup = turned(
  'Jourdain · cup',
  [
    [0, 0],
    [0.55, 0],
    [0.56, 0.121],
    [0.811, 0.31],
    [0.999, 1],
    [0.896, 1],
    [0.674, 0.334],
    [0, 0.207],
  ],
  10,
)

// The overhanging conical silhouette and the taller plain pale vessel
// immediately below it are distinctive. Their sections are estimates.
const conical = turned(
  'Jourdain · conical lid',
  [
    [0, 0],
    [0.25, 0],
    [0.277, 0.075],
    [0.434, 0.138],
    [0.618, 0.407],
    [0.59, 0.505],
    [1, 0.508],
    [1, 0.547],
    [0.248, 0.929],
    [0.196, 0.944],
    [0.19, 1],
    [0, 1],
  ],
  12,
)
const spindle = turned(
  'Jourdain · spindle',
  [
    [0, 0],
    [0.72, 0],
    [0.79, 0.063],
    [1, 0.365],
    [0.89, 0.59],
    [0.501, 0.92],
    [0.35, 0.97],
    [0.35, 1],
    [0.229, 1],
    [0.296, 0.925],
    [0, 0.753],
  ],
  12,
)

// Rectified using both outer edges and the full opening. The left-hand
// high kettle does not have a crossbar above it. Keep the right gate clear.
export function jourdain(
  put: Put,
  m: Finishes,
  cube: BufferGeometry,
  vase: BufferGeometry,
  dish: BufferGeometry,
) {
  const black = 0x292626,
    walnut = 0x513527,
    milk = 0xf9ead0,
    pewter = 0xaba598
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c = black,
    metal = true,
  ) {
    put(cube, metal ? m.bronze : m.stone, c, x, y, z, w, h, d)
  }
  box(0, 3.121, -0.061, 3.586, 0.85, 0.07, milk, false)
  box(1.397, 2.575, -0.061, 0.79, 0.253, 0.07, milk, false)
  for (const h of [2.704, 3.122, 3.541]) box(0, h, -0.018, 3.578, 0.021, 0.028)
  box(1.398, 2.462, -0.024, 0.779, 0.017, 0.031)
  put(jourdainName, m.bronze, 0x241f1b, 0, 0, -0.027, 1, 1, 1)
  box(0, 0.61, -0.119, 3.578, 0.429, 0.212, black)
  box(-0.381, 0.523, -0.805, 2.773, 0.586, 1.378, walnut, false)
  box(-0.381, 0.836, -0.768, 2.797, 0.044, 1.433, pewter)
  box(1.01, 1.754, -0.038, 0.024, 1.867, 0.046)
  box(1.693, 1.625, -0.038, 0.019, 1.638, 0.045)
  for (const y of [1.266, 1.346]) box(1.58, y, -0.021, 0.24, 0.024, 0.032, pewter)
  const levels = [0.858, 1.279, 1.633, 1.984, 2.335]
  const x = (n: number) => -1.772 + n * 0.352
  for (const [i, [left, right]] of [
    [0, 7],
    [1, 6],
    [2, 5],
    [3, 4],
  ].entries()) {
    const y = levels[i + 1]
    box(x((left + right) / 2), y - 0.01, -0.519, (right - left) * 0.352 + 0.012, 0.02, 0.326, pewter)
    for (let j = left; j <= right; j++)
      box(x(j), (levels[i] + y - 0.02) / 2, -0.385, 0.015, y - 0.02 - levels[i], 0.046, pewter)
  }
  // Index by shelf and horizontal position in bays. The outlines are
  // clearest above the second shelf. Lower groups overlap and reflect.
  const cream = 0xf9edce,
    ash = 0x92b7af,
    blue = 0x39656b,
    red = 0x985538,
    ochre = 0xdebd8d
  function piece(
    g: BufferGeometry,
    level: number,
    position: number,
    r: number,
    h: number,
    tone: number,
    z = -0.514,
  ) {
    put(g, m.stone, tone, x(position), levels[level], z, r, h, r)
  }
  piece(jar, 4, 3.44, 0.079, 0.132, ochre)
  piece(spindle, 3, 2.41, 0.074, 0.226, ash)
  piece(cup, 3, 3.45, 0.092, 0.203, cream)
  piece(vase, 3, 4.39, 0.062, 0.203, ochre)
  piece(conical, 2, 1.37, 0.145, 0.223, cream)
  piece(jar, 2, 2.44, 0.094, 0.199, red)
  piece(jar, 2, 3.4, 0.135, 0.212, ochre)
  piece(jar, 2, 4.44, 0.086, 0.168, cream)
  piece(jar, 2, 5.47, 0.108, 0.186, blue)
  piece(spindle, 1, 0.42, 0.084, 0.278, cream)
  for (const [i, tone] of [cream, ash, ochre].entries())
    piece(vase, 1, 1.18 + i * 0.315, 0.046, 0.144 + 0.058 * (i % 2), tone)
  piece(dish, 1, 2.242, 0.072, 0.141, ochre)
  piece(dish, 1, 2.728, 0.073, 0.143, ash)
  piece(vase, 1, 3.23, 0.062, 0.211, cream)
  piece(cup, 1, 3.69, 0.082, 0.162, blue)
  piece(spindle, 1, 4.255, 0.068, 0.235, cream)
  piece(vase, 1, 4.753, 0.065, 0.19, red)
  piece(jar, 1, 5.47, 0.114, 0.15, ochre)
  for (const [i, tone] of [cream, ash, red].entries())
    piece(cup, 1, 6.204 + i * 0.292, 0.044, 0.11 + i * 0.023, tone)
  // Small wares in front of the bottom tier mask the feet of larger ones.
  piece(dish, 0, 0.39, 0.112, 0.198, blue)
  piece(jar, 0, 1.37, 0.102, 0.231, cream)
  piece(cup, 0, 2.31, 0.085, 0.114, red)
  piece(cup, 0, 2.73, 0.056, 0.154, ash)
  piece(dish, 0, 3.57, 0.136, 0.219, ochre)
  piece(jar, 0, 4.429, 0.128, 0.224, cream)
  piece(dish, 0, 5.282, 0.084, 0.195, blue)
  piece(dish, 0, 5.756, 0.065, 0.149, red)
  piece(cup, 0, 6.56, 0.107, 0.127, cream)
  piece(jar, 0, 7.43, 0.096, 0.175, ash)
  for (const [i, tone] of [
    cream,
    ochre,
    red,
    cream,
    blue,
    ash,
    cream,
    ochre,
    blue,
    cream,
    red,
    ochre,
  ].entries()) {
    piece(
      [cup, dish, jar][i % 3],
      0,
      0.33 + i * 0.624,
      0.071,
      0.091 + 0.012 * ((i * 7) % 5),
      tone,
      -0.209,
    )
  }
}
