import * as T from 'three'
import { waterLevel } from '../../archive/surveys/bridgeSurvey.ts'

// Vedovelli, at rest by the south quay. La Nature (1925) pp.151–154,
// fig. 4 supplies the open baskets, square glazing and mooring position.
// Only the two diameters and float spacing are given dimensions.
export function eastFloats(scene: T.Scene) {
  const vertices: number[] = [],
    colors: number[] = []
  const dark = 0x343536,
    steel = 0x525254,
    rim = 0x766e61,
    lights = 0xd1cbb8
  const rgb = new T.Color()
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  function tri(a: T.Vector3, b: T.Vector3, c: T.Vector3, paint: number) {
    rgb.setHex(paint)
    for (const p of [a, b, c]) {
      vertices.push(p.x, p.y, p.z)
      colors.push(Math.round(255 * rgb.r), Math.round(255 * rgb.g), Math.round(255 * rgb.b))
    }
  }
  function quad(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, paint: number) {
    tri(a, b, c, paint)
    tri(a, c, d, paint)
  }
  function tube(a: T.Vector3, b: T.Vector3, r: number, paint = steel, n = 4) {
    const axis = b.clone().sub(a).normalize()
    const cross = axis
      .clone()
      .cross(Math.abs(axis.y) > 0.97 ? v(1, 0, 0) : v(0, 1, 0))
      .normalize()
    const other = axis.clone().cross(cross)
    const p = (j: number, q: T.Vector3) => {
      const t = (j * 2 * Math.PI) / n
      return q
        .clone()
        .addScaledVector(cross, r * Math.cos(t))
        .addScaledVector(other, r * Math.sin(t))
    }
    for (let j = 0; j < n; j++) {
      quad(p(j, a), p(j + 1, a), p(j + 1, b), p(j, b), paint)
      if (j > 0 && j < n - 1) {
        tri(p(0, b), p(j, b), p(j + 1, b), paint)
        tri(p(0, a), p(j + 1, a), p(j, a), paint)
      }
    }
  }
  // Separate the enamel from its dark ground in the very same triangles.
  // The Fig.4 headings are normalized here on an 8 by 10 square grid.
  const outlines: Record<string, number[][]> = {
    L: [[0, 0, 0, 10, 1.5, 10, 1.5, 1.25, 8, 1.25, 8, 0]],
    U: [
      [
        0, 10, 1.5, 10, 1.5, 3, 2.2, 1.6, 4, 1.1, 5.8, 1.6, 6.5, 3, 6.5, 10, 8, 10, 8, 3, 7, 1, 5, 0, 3,
        0, 1, 1, 0, 3,
      ],
    ],
    M: [[0, 0, 0, 10, 1.5, 10, 4, 4.3, 6.5, 10, 8, 10, 8, 0, 6.6, 0, 6.6, 7, 4, 1.5, 1.4, 7, 1.4, 0]],
    I: [[3, 0, 3, 10, 5, 10, 5, 0]],
    '-': [[0, 4.4, 0, 5.6, 8, 5.6, 8, 4.4]],
    O: [
      [0, 7, 1, 9, 3, 10, 5, 10, 7, 9, 8, 7, 8, 3, 7, 1, 5, 0, 3, 0, 1, 1, 0, 3],
      [1.5, 7, 2.2, 8.2, 4, 8.8, 5.8, 8.2, 6.5, 7, 6.5, 3, 5.8, 1.8, 4, 1.2, 2.2, 1.8, 1.5, 3],
    ],
    R: [
      [0, 0, 0, 10, 5, 10, 7, 9.4, 8, 7.4, 7.6, 5.5, 5.4, 4, 8, 0, 6.2, 0, 3.7, 4, 1.5, 4, 1.5, 0],
      [1.5, 5.3, 1.5, 8.7, 5, 8.7, 6.5, 7.6, 6, 5.7, 5, 5.3],
    ],
    F: [[0, 0, 0, 10, 8, 10, 8, 8.6, 1.6, 8.6, 1.6, 5.6, 7, 5.6, 7, 4.3, 1.6, 4.3, 1.6, 0]],
    N: [[0, 0, 0, 10, 1.5, 10, 6.5, 3, 6.5, 10, 8, 10, 8, 0, 6.5, 0, 1.5, 7, 1.5, 0]],
    T: [[3.2, 0, 3.2, 8.6, 0, 8.6, 0, 10, 8, 10, 8, 8.6, 4.8, 8.6, 4.8, 0]],
    A: [
      [0, 0, 3.1, 10, 4.9, 10, 8, 0, 6.5, 0, 5.7, 2.6, 2.3, 2.6, 1.5, 0],
      [2.7, 3.9, 4, 8.4, 5.3, 3.9],
    ],
    E: [
      [0, 0, 0, 10, 8, 10, 8, 8.6, 1.5, 8.6, 1.5, 5.6, 7, 5.6, 7, 4.3, 1.5, 4.3, 1.5, 1.4, 8, 1.4, 8, 0],
    ],
    S: [
      [
        7.7, 9, 7, 7.8, 5, 8.6, 2.6, 8.6, 1.6, 7.7, 2.1, 6.4, 6, 5, 8, 3.5, 7.6, 1.2, 5.5, 0, 2.1, 0, 0,
        1.2, 0.7, 2.5, 2.6, 1.35, 5, 1.35, 6.5, 2.3, 6, 3.6, 2, 5, 0, 6.6, 0.4, 8.8, 2.4, 10, 5.6, 10,
      ],
    ],
    V: [[0, 10, 1.6, 10, 4, 2, 6.4, 10, 8, 10, 4.8, 0, 3.2, 0]],
    D: [
      [0, 0, 0, 10, 4.6, 10, 7, 9, 8, 6, 8, 4, 7, 1, 4.6, 0],
      [1.6, 1.4, 1.6, 8.6, 4.2, 8.6, 5.7, 8, 6.5, 6, 6.5, 4, 5.7, 2, 4.2, 1.4],
    ],
  }
  function inscription(a: T.Vector3, b: T.Vector3, text: string, large: boolean) {
    const enamel = 0xa59e8c
    const corners = [new T.Vector2(0, 0), new T.Vector2(1, 0), new T.Vector2(1, 1), new T.Vector2(0, 1)]
    const letters = [...text].map((letter, k) =>
      outlines[letter].map((path) => {
        const pts: T.Vector2[] = []
        const height = large || letter === 'F' || letter === 'V' ? 0.64 : 0.4
        for (let j = 0; j < path.length; j += 2) {
          pts.push(
            new T.Vector2(
              (k + 0.12 + (0.76 * path[j]) / 8) / text.length,
              0.5 + height * (path[j + 1] / 10 - 0.5),
            ),
          )
        }
        return pts
      }),
    )
    const paint = (outer: T.Vector2[], inner: T.Vector2[][], ink: number) => {
      const faces = T.ShapeUtils.triangulateShape(outer, inner)
      const pts = [outer, ...inner].flat().map((q) =>
        a
          .clone()
          .lerp(b, q.x)
          .add(v(0, 0.55 * q.y, 0)),
      )
      for (const [i, j, k] of faces) tri(pts[i], pts[j], pts[k], ink)
    }
    paint(
      corners,
      letters.map((l) => l[0]),
      dark,
    )
    for (const [outer, ...holes] of letters) {
      paint(outer, holes, enamel)
      for (const counter of holes) paint(counter, [], dark)
    }
  }

  // Pipe in a vertical radial plane. The end rings turn with the tangent.
  function bend(
    p: (r: number, h: number, t: number) => T.Vector3,
    t: number,
    path: number[][],
    paint = steel,
  ) {
    const point = (i: number, j: number) => {
      const a = path[Math.max(i - 1, 0)],
        b = path[Math.min(i + 1, path.length - 1)]
      const [r, h, w] = path[i],
        dr = b[0] - a[0],
        dh = b[1] - a[1]
      const q = (Math.cos((j * Math.PI) / 2) * w) / Math.hypot(dr, dh),
        off = w * Math.sin((j * Math.PI) / 2)
      return p(r + dh * q, h - dr * q, t).add(v(-Math.sin(t) * off, 0, Math.cos(t) * off))
    }
    for (let i = 1; i < path.length; i++)
      for (let j = 0; j < 4; j++) {
        quad(point(i - 1, j), point(i, j), point(i, j + 1), point(i - 1, j + 1), paint)
      }
    const end = path.length - 1
    quad(point(0, 0), point(0, 1), point(0, 2), point(0, 3), paint)
    quad(point(end, 3), point(end, 2), point(end, 1), point(end, 0), paint)
  }
  const n = 28,
    az = (i: number) => (i * 2 * Math.PI) / n
  for (const x of [38.02, 73.51]) {
    const z = 42.12
    const p = (r: number, h: number, t: number) => v(x + r * Math.cos(t), h, z + r * Math.sin(t))
    // Inclined banks of lights. The alternating upper reflectors
    // follow the photograph. No guess at lamps behind the glass.
    // The V after FONTAINES is expanded by analogy with Fig. 6. The short
    // name is also legible on the farther one. Heading is approximate.
    const names: Record<number, string> =
      x < 50
        ? { 17: 'LU', 16: 'MI-', 15: 'OR', 11: 'FON', 10: 'TAI', 9: 'NES', 7: 'VED', 6: 'OVE', 5: 'LLI' }
        : { 15: 'LU', 14: 'MI-', 13: 'OR' }
    const profile = [
      [3.4, -0.48],
      [3.45, 0.49, dark],
      [3.5, 0.51, steel],
      [3.5, 0.59, rim],
      [3, 0.96, steel],
      [2.98, 0.96, dark],
      [2.98, 1.51, dark],
      [3.03, 1.52, steel],
      [3.03, 1.58, rim],
      [2.28, 1.95, steel],
      [1.53, 2.23, steel],
      [1.47, 2.25, rim],
      [1.47, 2.54, dark],
      [1.34, 2.54, rim],
      [1.34, 2.35, dark],
    ]
    const point = (j: number, i: number) => p(profile[j][0], profile[j][1], az(i))
    for (let i = 0; i < n; i++) {
      for (let j = 1; j < profile.length; j++) {
        const a = point(j - 1, i),
          b = point(j, i),
          c = point(j, i + 1),
          d = point(j - 1, i + 1)
        const body = profile[j][2]
        if (j === 6 && names[i]) inscription(d, a, names[i], i >= 13)
        else if (j === 4 || (j === 9 && i % 2 === 0) || (j === 10 && i % 2 === 1)) {
          const width = j === 4 ? 0.82 : 0.88
          const middle = a.clone().add(b).add(c).add(d).multiplyScalar(0.25)
          const [e, f, g, h] = [a, b, c, d].map((q) => middle.clone().lerp(q, width))
          quad(a, b, f, e, body)
          quad(b, c, g, f, body)
          quad(c, d, h, g, body)
          quad(d, a, e, h, body)
          // Recesses are actual openings in the skin. The lit edge
          // sits forward of the glass at all three inclinations.
          const normal = b.clone().sub(a).cross(d.clone().sub(a)).normalize()
          const [l, m, n0, o] = [e, f, g, h].map((q) =>
            middle.clone().lerp(q, 0.89).addScaledVector(normal, -0.058),
          )
          quad(e, f, m, l, steel)
          quad(f, g, n0, m, dark)
          quad(g, h, o, n0, steel)
          quad(h, e, l, o, rim)
          quad(l, m, n0, o, j === 4 ? 0xacaca6 : lights)
        } else quad(a, b, c, d, body)
      }
      const k = profile.length - 1
      tri(v(x, profile[k][1], z), point(k, i + 1), point(k, i), dark)
      tri(v(x, profile[0][1], z), point(0, i), point(0, i + 1), dark)
    }
    // 5 m spray ring. The four passes share their boundary vertices.
    for (let i = 0; i < n; i++) {
      const around = (j: number, u: number) =>
        p(2.5 + 0.053 * Math.cos((u * Math.PI) / 2), 4.57 + 0.053 * Math.sin((u * Math.PI) / 2), az(j))
      for (let k = 0; k < 4; k++)
        quad(around(i, k), around(i, k + 1), around(i + 1, k + 1), around(i + 1, k), steel)
    }
    for (let i = 0; i < 8; i++) {
      const t = (i * Math.PI) / 4
      bend(p, t, [
        [1.35, 2.46, 0.068],
        [1.67, 2.78, 0.073],
        [1.95, 3.18, 0.071],
        [2.17, 3.61, 0.066],
        [2.36, 4.1, 0.063],
        [2.5, 4.61, 0.062],
        [2.56, 4.69, 0.086],
      ])
      bend(p, t, [
        [0.38, 4.37, 0.061],
        [0.69, 4.33, 0.055],
        [0.82, 4.44, 0.056],
        [0.94, 4.47, 0.069],
      ])
      if (i % 2 === 0) {
        const a = p(1.95, 3.18, t),
          b = p(2.2, 3.43, t + 0.34),
          c = p(2.43, 4.06, t + 0.51)
        tube(a, b, 0.035)
        tube(b, c, 0.036)
        tube(c, p(2.51, 4.58, t + 0.59), 0.035)
        bend(p, t, [
          [0.53, 2.33, 0.12],
          [0.53, 2.55, 0.12],
          [0.53, 2.6, 0.061],
          [0.53, 4.41, 0.061],
        ])
        const hanging = p(1.65, 4.35, t)
        tube(p(2.5, 4.57, t), hanging, 0.034)
        bend(p, t, [
          [1.53, 3.72, 0.075],
          [1.53, 3.84, 0.065],
          [1.59, 3.88, 0.036],
          [1.65, 4.36, 0.036],
        ])
      } else {
        bend(p, t, [
          [0.12, 3.27, 0.042],
          [0.77, 3.26, 0.042],
          [1.15, 3.39, 0.042],
          [1.5, 3.71, 0.042],
          [1.87, 4.35, 0.042],
          [2.06, 4.53, 0.042],
          [2.51, 4.57, 0.042],
        ])
        bend(p, t, [
          [0.93, 2.32, 0.109],
          [0.93, 2.74, 0.087],
          [0.93, 2.79, 0.12],
        ])
      }
    }
    tube(v(x, 2.34, z), v(x, 4.49, z), 0.165, dark, 8)
    tube(v(x, 4.29, z), v(x, 4.44, z), 0.56, steel, 8)
    // Shore-side attachment types in Fig.4 are ambiguous. The cable
    // rafts turn with the mooring, so their route is approximate.
    const bank = (q: number) => 54.5 - 0.1 * q
    const span = bank(x) - z - 3
    for (const k of [-1, 1]) {
      const q = x + 1.72 * k
      tube(p(3.4, 0.48, Math.PI / 2 - 0.21 * k), v(q, 1.8, bank(q)), 0.031, dark)
    }
    tube(v(x, 0.266, z + 3.2), v(x, 0.266, bank(x)), 0.068, steel)
    for (let s = 1.12; s < span - 0.5; s += 2.5) {
      const q = z + 3 + s
      tube(v(x - 0.345, 0.21, q), v(x + 0.345, 0.21, q), 0.074, steel)
      for (const k of [-1, 1])
        tube(v(x - 0.65, 0.005, q + k * 0.24), v(x + 0.65, 0.005, q + k * 0.24), 0.22, dark, 6)
      for (const k of [-1, 1])
        tube(v(x + k * 0.33, 0.205, q - 0.45), v(x + k * 0.33, 0.205, q + 0.45), 0.1, steel, 4)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Uint8BufferAttribute(colors, 3, true))
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83 }))
  mesh.name = 'Southeast waterline study'
  mesh.position.y = waterLevel
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
  return mesh
}
