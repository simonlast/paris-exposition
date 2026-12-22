import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Shape,
  ShapeUtils,
  Vector2,
} from 'three'
import { painted } from './southKit.ts'

// A47967S and La Construction moderne, 4 October. Use shared vertices
// on the cut edges of the lettering. Each chamois panel is a flat design.
function drawing(depth = 0) {
  const xyz: number[] = [],
    indices: number[] = []
  function draw(a: number[], hole: number[] = []) {
    const path = (list: number[]) =>
      Array.from({ length: list.length / 2 }, (_, i) => new Vector2(list[2 * i], list[2 * i + 1]))
    const outline = path(a),
      inside = path(hole)
    const offset = xyz.length / 3
    if (ShapeUtils.isClockWise(outline)) outline.reverse()
    if (!ShapeUtils.isClockWise(inside)) inside.reverse()
    const faces = ShapeUtils.triangulateShape(outline, inside.length ? [inside] : [])
    for (const triangle of faces) indices.push(...triangle.map((i) => offset + i))
    const count = outline.length + inside.length
    for (const v of [...outline, ...inside]) xyz.push(v.x, v.y, 0)
    if (depth) {
      for (const loop of [outline, inside]) {
        const first = xyz.length / 3
        for (let i = 0; i < loop.length; i++) {
          const v = loop[i],
            j = first + i,
            k = first + ((i + 1) % loop.length)
          xyz.push(v.x, v.y, -depth)
          indices.push(j, k, j - count, k, k - count, j - count)
        }
      }
    }
  }
  function geometry() {
    const g = new BufferGeometry()
    g.setIndex(indices)
    g.setAttribute('position', new Float32BufferAttribute(xyz, 3))
    g.computeVertexNormals()
    return g
  }
  return { draw, geometry }
}

export function gantTitle() {
  const { draw, geometry } = drawing(0.021)
  // The narrow uprights after V extend above the other letters.
  const font: Record<string, number[][]> = {
    P: [
      [0, 0, 0, 10, 9, 10, 9, 4, 2, 4, 2, 0],
      [2, 5, 7, 5, 7, 9, 2, 9],
    ],
    A: [[0, 0, 5, 10, 7, 10, 12, 0, 9.5, 0, 6, 7.6, 2, 0]],
    V: [[0, 10, 2.2, 10, 4.5, 2.3, 7, 10, 9, 10, 5.4, 0, 3.7, 0]],
    I: [[0, 0, 0, 10, 2, 10, 2, 0]],
    L: [[0, 0, 0, 15, 2, 15, 2, 0]],
    O: [
      [0, 1, 0, 9, 1, 10, 8, 10, 9, 9, 9, 1, 8, 0, 1, 0],
      [2, 1, 7, 1, 7, 9, 2, 9],
    ],
    N: [[0, 0, 0, 10, 2, 10, 8, 3, 8, 10, 10, 10, 10, 0, 8, 0, 2, 7, 2, 0]],
    D: [
      [0, 0, 0, 10, 7, 10, 9, 8, 9, 2, 7, 0],
      [2, 1, 6, 1, 7, 2, 7, 8, 6, 9, 2, 9],
    ],
    U: [[0, 10, 2, 10, 2, 1, 7, 1, 7, 10, 9, 10, 9, 1, 8, 0, 1, 0, 0, 1]],
    G: [[0, 0, 0, 10, 9, 10, 9, 7, 7, 7, 7, 9, 2, 9, 2, 1, 7, 1, 7, 4, 5, 4, 5, 5, 9, 5, 9, 0]],
    T: [[0, 10, 10, 10, 10, 9, 6, 9, 6, 0, 4, 0, 4, 9, 0, 9]],
  }
  let x = 0
  for (const letter of 'PAVILLON DU GANT') {
    if (letter === ' ') {
      x += 4
      continue
    }
    const [o, h] = font[letter]
    const map = (a: number[]) => a.map((v, i) => (i % 2 ? v * 0.0166 : (x + v) * 0.0218))
    draw(map(o), h && map(h))
    x += Math.max(...o.filter((_, i) => !(i % 2))) + 2.21
  }
  return geometry().center()
}

// Irregular angular outlines traced from the paired painted fields.
// Keep the two postures distinct. Interior shading is not recoverable.
export function gantPainting(north: boolean) {
  const { draw, geometry } = drawing()
  function fill(...p: number[]) {
    draw(p.map((v, i) => (i % 2 ? (1 - v / 145) * 1.29 : (v / 300 - 0.5) * 3.13)))
  }
  if (north) {
    fill(35, 68, 54, 31, 69, 49, 88, 20, 98, 39, 89, 32, 64, 68, 55, 43)
    fill(119, 27, 130, 11, 146, 24, 164, 0, 186, 21, 166, 10, 147, 40, 132, 24)
    fill(214, 65, 257, 26, 262, 37, 275, 24, 287, 40, 277, 39, 259, 57, 252, 42, 229, 68)
    // prettier-ignore
    fill(
      117, 17,  130, 10,  137, 16,  137, 57,  151, 63,  133, 76,
      117, 69,  90, 82,  83, 109,  78, 111,  82, 74,  96, 69,
      91, 54,  115, 66,  127, 56,  130, 23,
    )
    fill(139, 18, 162, 43, 149, 38)
    // prettier-ignore
    fill(
      148, 93,  177, 109,  212, 88,  235, 129,  235, 142,  223, 135,
      207, 104,  184, 119,  174, 133,  134, 101,  116, 100,  124, 90,
    )
    // prettier-ignore
    fill(
      178, 39,  193, 43,  194, 84,  220, 80,  251, 53,  239, 86,
      216, 98,  175, 108,  149, 82,  174, 88,  184, 86,
    )
    // prettier-ignore
    fill(
      190, 34,  203, 24,  222, 23,  235, 31,  240, 50,  235, 68,
      220, 78,  204, 80,  218, 75,  228, 64,  232, 52,  230, 37,
      218, 28,  203, 29,
    )
  } else {
    fill(37, 84, 58, 44, 69, 59, 85, 30, 102, 47, 88, 40, 69, 77, 56, 59)
    fill(102, 24, 115, 6, 130, 24, 141, 19, 152, 42, 137, 31, 117, 23)
    fill(26, 113, 54, 80, 73, 72, 91, 76, 68, 82, 54, 90)
    // prettier-ignore
    fill(
      91, 35,  106, 21,  114, 25,  106, 65,  130, 71,  146, 63,
      147, 85,  156, 94,  168, 92,  188, 103,  196, 117,  176, 103,
      156, 112,  129, 91,  108, 91,  101, 116,  89, 128,  97, 105,
      93, 83,  98, 62,  104, 29,
    )
    fill(123, 59, 146, 41, 161, 36, 179, 74, 166, 66, 158, 47)
    // prettier-ignore
    fill(
      176, 70,  186, 36,  201, 20,  211, 16,  197, 30,  189, 56,
      207, 53,  233, 60,  247, 57,  247, 70,  254, 84,  269, 101,
      251, 96,  229, 83,  206, 76,  179, 82,
    )
    fill(224, 46, 243, 22, 254, 36, 260, 25, 270, 48, 253, 41, 244, 30)
    // prettier-ignore
    fill(
      82, 139,  103, 122,  114, 132,  125, 115,  139, 112,  156, 123,
      131, 121,  121, 131,  114, 143,  99, 132,
    )
  }
  for (const x of [14, 280]) {
    // prettier-ignore
    fill(
      x, 131,  x - 7, 103,  x - 2, 108,  x + 3, 115,  x + 4, 90,  x - 9, 76,
      x + 3, 81,  x + 1, 58,  x + 11, 79,  x + 19, 66,  x + 15, 91,  x + 8, 98,
      x + 7, 117,  x + 15, 109,  x + 10, 134,
    )
  }
  return geometry()
}

// The inset light at the secondary entrance carries four gilded corners.
export function gantCorners() {
  const { draw, geometry } = drawing()
  for (const a of [-1, 1])
    for (const b of [-1, 1]) draw([a * 0.45, b * 1.37, a * 0.45, b * 1.07, a * 0.235, b * 1.37])
  return geometry()
}

// Shape in plan. Duplicate the upper and lower edge so that the tangent
// of the plaster return doesn't tilt the normal of the flat soffit.
export function gantHood() {
  const p: number[] = [],
    triangles: number[] = []
  const count = 18
  for (let i = 0; i <= count; i++) {
    const a = ((2 * i) / count - 1) * 0.746
    const x = 6 * Math.sin(a),
      z = 6 * Math.cos(a) - 4.08
    p.push(x, 0, z, x, 0, -0.08, x, 1, z, x, 1, -0.08, x, 0, z, x, 1, z)
    const j = i * 6
    if (i)
      triangles.push(
        j - 6,
        j - 5,
        j,
        j,
        j - 5,
        j + 1,
        j - 4,
        j + 2,
        j - 3,
        j - 3,
        j + 2,
        j + 3,
        j - 2,
        j + 4,
        j - 1,
        j - 1,
        j + 4,
        j + 5,
      )
  }
  for (const i of [0, count]) {
    const j = i * 6
    const k = p.length / 3
    p.push(...p.slice(j * 3, j * 3 + 12))
    triangles.push(
      ...(i ? [k, k + 1, k + 2, k + 2, k + 1, k + 3] : [k, k + 2, k + 1, k + 2, k + 3, k + 1]),
    )
  }
  const g = new BufferGeometry()
  g.setIndex(triangles)
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.computeVertexNormals()
  return g
}

// Half of the pressed tile, from the joint with the three flutes to the axis
// between the two leaves, top row first. Read by laying every repeat of three
// panels over one another, two in A47096S and one in A47967S, which clears the
// grain of the plates. The three agree on it. 0 is the deepest cut, z the face.
const relief = [
  'rpokklnomlmmlikqr',
  'kghdjoopnkjkjjkoo',
  'ibhhpuuutqmmmljlm',
  'iaintwwvwurqqmjij',
  'iairvvtrsuwvuqljj',
  'jdlvwrkegqxyvsokl',
  'lipwtk602jvxtqron',
  'mnsvp9000jvxrnrqp',
  'knttk100apwyslpmk',
  'gmuth00antwzvopjf',
  'jputh00jsvxyuorlf',
  'nsvsj58ntxxxslsqm',
  'qtvsmegpvxvvqlttr',
  'tuurnjlpststppwvu',
  'ttsqnlloqpoolrzyw',
  'ssqoomlqusplltzxw',
  'tsqnnkksxwtpruxwv',
  'ssqnmkouxxurqopst',
  'ssqnmmqvwwvpicakp',
  'ttrnllqttvwria5gm',
  'ttrnkjnomptqlheim',
  'uusokgjidgllnqpoo',
  'uusokhifbdhjputrq',
  'uusojhkifdgkswvss',
  'tusnignnd4aluxwts',
  'ttrnjhorj5aovxwts',
  'utrmhgosqhjswxvtt',
  'vvsnihpssqswxxvts',
  'vxupjiprqrsuvttts',
  'uvtpkjppnopqqmoss',
  'rpokklnomlmmlikqr',
]
export const gantTileSize = { depth: 0.024 }
export function gantTile(left: boolean) {
  const n = relief[0].length - 1,
    m = relief.length - 1
  const at: number[] = [],
    index: number[] = []
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const level = parseInt(relief[j][left ? i : n - i], 36) / 35
      at.push(i / n - 0.5, 1 - j / m, gantTileSize.depth * level)
      if (i < n && j < m) {
        const a = j * (n + 1) + i,
          b = a + n + 1
        index.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(at, 3))
  g.setIndex(index)
  // Little daylight reaches the bottom of the cuts.
  return painted(g, (_x, _y, z) => {
    const v = Math.round(255 * Math.min(1, 0.7 + (0.5 * z) / gantTileSize.depth))
    return (v << 16) | (Math.round(v * 0.985) << 8) | Math.round(v * 0.95)
  })
}

// An upright or level bar of any section, with crisp edges.
function solid(outline: [number, number][], length: number) {
  const g = new ExtrudeGeometry(new Shape(outline.map(([x, y]) => new Vector2(x, y))), {
    depth: length,
    bevelEnabled: false,
  })
  g.deleteAttribute('uv')
  g.clearGroups()
  return g
}
// The garden porch is one clipped frame.
export const gantPorch = () =>
  solid(
    [
      [-1.76, 0],
      [-1.45, 0],
      [-1.45, 3.42],
      [-0.83, 4],
      [0.83, 4],
      [1.45, 3.42],
      [1.45, 0],
      [1.76, 0],
      [1.76, 3.6],
      [0.96, 4.37],
      [-0.96, 4.37],
      [-1.76, 3.6],
    ],
    1.02,
  )
// Either side of it the wall comes forward to a blunt prow. A45593S sees both
// faces, A47096S gives the depth. With `side`, the face towards the porch stops
// short behind its cheek.
export function gantProw(lip: number, height: number, side = 0) {
  const reach = 1.03 + 2 * lip,
    front = -0.72 - lip,
    stop = 0.4
  const face = (s: number): [number, number][] =>
    s === -side
      ? [
          [s * stop, 0.02],
          [s * stop, front * (1 - stop / reach)],
        ]
      : [[s * reach, 0.02]]
  return () =>
    solid([...face(-1), [-0.04, front], [0.04, front], ...face(1).reverse()], height).rotateX(
      -Math.PI / 2,
    )
}

// Glass laid on bars at a low pitch, hipped at both ends: four faces from the
// eaves up to the ridge. Lighter panes fill the middle of the long sides.
export const gantRoof = { x: 3.92, z: 6.79, ridge: 2.92, rise: 1.17 }
export const roofHeight = (x: number, z: number) =>
  gantRoof.rise *
  Math.max(
    0,
    Math.min(1 - Math.abs(x) / gantRoof.x, (gantRoof.z - Math.abs(z)) / (gantRoof.z - gantRoof.ridge)),
  )
export function gantGlass() {
  const { x: X, z: Z, ridge: R } = gantRoof
  const at: number[] = [],
    tone: number[] = []
  const face = (points: [number, number][], lift: number, colour: number) => {
    for (const [a, b, c] of points.slice(2).map((_, i) => [0, i + 1, i + 2])) {
      const v = [a, b, c].map((k) => points[k])
      // Anticlockwise from above.
      const [p, q, r] = v
      if ((q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) < 0) v.reverse()
      for (const [x, z] of v) {
        at.push(x, roofHeight(x, z) + lift, z)
        tone.push(colour)
      }
    }
  }
  const field = 0xcfd0c8,
    pane = 0xeceae2
  for (const s of [-1, 1]) {
    const f = (x: number, z: number): [number, number] => [s * x, z]
    face([f(0, -R), f(X, -Z), f(X, Z), f(0, R)], 0, field)
    face(
      [
        [-X, s * Z],
        [X, s * Z],
        [0, s * R],
      ],
      0,
      field,
    )
    for (const e of [-1, 1]) {
      face([f(0.3, e * 0.12), f(2.7, e * 0.12), f(2.7, e * 2.5), f(0.3, e * 2.5)], 0.012, pane)
      face([f(0.3, e * 2.72), f(2.7, e * 2.72), f(2.7, e * 5.2), f(0.3, e * 3.02)], 0.012, pane)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(at, 3))
  g.setIndex(tone.map((_, i) => i))
  g.computeVertexNormals()
  g.setAttribute(
    'color',
    new BufferAttribute(
      new Uint8Array(
        tone.flatMap((hex) => {
          const c = new Color(hex)
          return [c.r * 255, c.g * 255, c.b * 255, 255]
        }),
      ),
      4,
      true,
    ),
  )
  g.name = 'glazed roof of the Ganterie'
  return painted(g)
}
