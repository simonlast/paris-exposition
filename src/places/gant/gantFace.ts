import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Shape,
  ShapeUtils,
  SphereGeometry,
  Vector2,
} from 'three'
import { fuse, painted } from '../../kit/southKit.ts'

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
// The garden porch, a clipped arch, as deep as one whole tile. Its thin front lip
// narrows the opening: in A47096S the tiles run on behind it, to a third row of
// leaves on the right, and A47967S sees them on the cheek right up to it.
export const porchDepth = 0.865
function arch(half: number, spring: number, shoulder: number, head: number, length: number) {
  return solid(
    [
      [-1.76, 0],
      [-half, 0],
      [-half, spring],
      [-shoulder, head],
      [shoulder, head],
      [half, spring],
      [half, 0],
      [1.76, 0],
      [1.76, 3.6],
      [0.96, 4.37],
      [-0.96, 4.37],
      [-1.76, 3.6],
    ],
    length,
  )
}
export const gantLip = () => arch(1.45, 3.42, 0.83, 4, 1.02 - porchDepth)
export const gantPorch = () => arch(1.66, 3.47, 0.93, 4.05, porchDepth)
// Either side of it the wall comes forward to a blunt prow. A45593S sees both
// faces, A47096S gives the depth. With `side`, the face towards the porch stops
// short behind its cheek.
export function gantProw(lip: number, height: number, side = 0, stop = 0.1) {
  const reach = 1.03 + 2 * lip,
    front = -0.72 - lip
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
// eaves up to the ridge. The eaves lie behind the parapet, because in A47096S
// the glass dies out 1.4 m short of the corner. Lighter panes fill the middle of the long sides.
export const gantRoof = { x: 3.92, z: 6.79, ridge: 2.92, rise: 1.39, sunk: 0.22 }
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
  const field = 0xc9c7bd,
    pane = 0xdbd8cd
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

// Rain that runs off a coping leaves the plaster under it darker, in uneven
// streaks that die out below. A plain skin over the wall, `wide` metres across
// and one metre high from the coping down.
export function gantRain(wide: number, seed: number) {
  const nx = Math.round(wide / (wide > 5 ? 0.07 : 0.035)),
    ny = 7
  const at: number[] = [],
    tone: number[] = [],
    index: number[] = []
  const wave = (x: number, k: number) =>
    0.5 + 0.5 * Math.sin(x * k + seed * 2.3 + 1.7 * Math.sin(x * k * 0.37 + seed))
  for (let i = 0; i <= nx; i++) {
    const x = (i / nx - 0.5) * wide
    const run = 0.25 + 0.75 * wave(x, 9.1) * wave(x, 23.7),
      dark = 0.08 + 0.2 * wave(x, 31) * wave(x, 6.3)
    // It ends in untouched wall at both sides.
    const side = Math.min(1, (wide / 2 - Math.abs(x)) / 0.12)
    for (let j = 0; j <= ny; j++) {
      const down = (j / ny) ** 1.6
      at.push(x, 1 - down, 0)
      const t = 1 - side * dark * Math.max(0, 1 - down / run) ** 1.3
      tone.push(255 * t, 255 * t * (0.94 + 0.06 * t), 255 * t * (0.88 + 0.12 * t), 255)
      if (i && j) {
        const k = i * (ny + 1) + j
        index.push(k - ny - 2, k - ny - 1, k, k - ny - 2, k, k - 1)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(at, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  g.setAttribute('color', new BufferAttribute(new Uint8Array(tone), 4, true))
  return painted(g)
}

// A lamp globe 32 cm across, 40 px in A47967S, held in a turned bronze collar that stands on
// y = 0. In A47967S the glass all but touches the coping. The collar is inferred.
export const globe = { r: 0.16, sunk: 0.018, collar: 0.05 }
export function gantGlobe() {
  const { r, sunk, collar } = globe
  const profile: [number, number, number][] = [
    [0.125, 0, 0x4f4638],
    [0.125, 0.012, 0x4f4638],
    [0.098, 0.02, 0x6a5d48],
    [0.088, 0.036, 0x4f4638],
    [0.1, collar, 0x7a6b52],
    [0.09, collar + 0.004, 0x4f4638],
  ]
  const metal = new LatheGeometry(
    profile.map(([x, y]) => new Vector2(x, y)),
    20,
  )
  const glass = new SphereGeometry(r, 28, 20).translate(0, collar - sunk + r, 0)
  const parts = [
    painted(metal, (_x, y) => profile.find((q) => Math.abs(q[1] - y) < 1e-4)?.[2] ?? 0x4f4638),
    painted(glass, (_x, y) => (y < collar + 0.05 ? 0xe9e2d2 : 0xf8f5ec)),
  ]
  // Alpha is not opacity here. Zero keeps the weathering of plaster off.
  for (const g of parts) {
    const c = g.getAttribute('color')
    for (let i = 0; i < c.count; i++) c.setW(i, 0)
  }
  return fuse(...parts)
}
