import { setSmoothNormals } from '../../../geometry/mold.ts'
import * as T from 'three'
import { galleryAt } from '../../../world/model.ts'

// A45530. Coordinates in metres in the local frame of the DELZA mounting rail.
// Both curves were traced independently. The plate resolves broad folds and a
// short puckered section at the nadir. The cross-sections are an interpretation.
// Shared dimensions for the opening and the reflective upper pane.
// The front stands 43 cm behind the plane of the return.
export const delzaFrame = {
  width: 3.18,
  z: -galleryAt(-1, 1).edges[0] - 0.43,
  mount: -0.152,
  pane: 0.085,
  centre: 3.2,
  height: 1.6,
}
type Knot = [number, number, number]
const paths: Knot[][] = [
  [
    [-1.302, 3.914, 0.19],
    [-1.274, 3.868, 0.193],
    [-1.183, 3.711, 0.207],
    [-1.112, 3.619, 0.209],
    [-1.03, 3.543, 0.21],
    [-0.947, 3.494, 0.213],
    [-0.879, 3.475, 0.216],
    [-0.782, 3.497, 0.212],
    [-0.675, 3.552, 0.209],
    [-0.595, 3.624, 0.201],
    [-0.521, 3.771, 0.191],
    [-0.477, 3.924, 0.182],
  ],
  [
    [0.478, 3.924, 0.18],
    [0.52, 3.804, 0.195],
    [0.575, 3.699, 0.21],
    [0.641, 3.59, 0.215],
    [0.741, 3.493, 0.218],
    [0.825, 3.44, 0.22],
    [0.88, 3.429, 0.22],
    [0.969, 3.456, 0.217],
    [1.065, 3.513, 0.215],
    [1.141, 3.578, 0.211],
    [1.218, 3.681, 0.202],
    [1.296, 3.921, 0.185],
  ],
]
const drops: Knot[][] = [
  [
    [-1.31, 3.921, 0.188],
    [-1.347, 3.873, 0.187],
    [-1.35, 3.68, 0.202],
    [-1.361, 3.43, 0.206],
    [-1.37, 3.167, 0.209],
    [-1.373, 3.072, 0.21],
  ],
  [
    [1.296, 3.921, 0.185],
    [1.355, 3.866, 0.179],
    [1.362, 3.672, 0.2],
    [1.357, 3.43, 0.211],
    [1.335, 3.115, 0.22],
    [1.33, 3.011, 0.221],
  ],
]

const tau = 2 * Math.PI
const step = T.MathUtils.smoothstep
const curve = (points: Knot[]) => new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))

// One indexed surface for both festoons and their pendant ends. The section
// follows the tangent of the hanging cloth, so the ribs run along the fall.
export function drapery() {
  const positions: number[] = [],
    indices: number[] = [],
    colors: number[] = [],
    uv: number[] = []
  const gold = new T.Color(0xcfc0a5),
    shadow = new T.Color(0x887260)
  function section(path: T.CatmullRomCurve3, t: number) {
    const p = path.getPointAt(t)
    const tangent = path.getTangentAt(t)
    const up = new T.Vector3(-tangent.y, tangent.x, 0).normalize()
    return { p, up, out: tangent.cross(up) }
  }
  function gather(t: number, centre: number) {
    return 1 - step(Math.abs(t - centre), 0.075, 0.116)
  }
  function sweep(path: T.CatmullRomCurve3, drop: boolean, centre: number) {
    const n = drop ? 96 : 152,
      sides = 60
    const start = positions.length / 3
    for (let j = 0; j <= n; j++) {
      const t = j / n
      const { p, up, out } = section(path, t)
      const fullness = drop
        ? 0.34 + 0.24 * step(t, 0, 0.54) + 0.42 * step(t, 0.51, 0.96)
        : 0.22 + 0.78 * Math.sin(Math.PI * t) ** 0.77
      const bound = drop ? step(t, 0.882, 0.917) : gather(t, centre)
      const radius = (drop ? 0.052 : 0.046) * fullness
      // End a pendant with one shared tip vertex. Avoid an entire ring
      // collapsing to a point and producing degenerate triangles.
      if (drop && j === n) {
        positions.push(p.x, p.y, p.z)
        colors.push(gold.r, gold.g, gold.b)
        uv.push(0, 6)
        break
      }
      for (let k = 0; k < sides; k++) {
        const a = (tau * k) / sides
        const twist = drop ? 0.37 * t - 0.24 : -0.3 * Math.sin(5.7 * t) + 0.13 * Math.sin(17 * t)
        const fold = (a + twist) * (drop ? 15 : 12)
        const ridge = 0.5 + 0.5 * Math.cos(fold + 0.52 * Math.sin(2 * a + 3 * t))
        // Only the middle is bunched. Short, obliquely pinched folds meet
        // over the face, then run out into the lengthwise ridges.
        const pinch = drop ? (t - 0.93) * 20 : (t - centre) * 25
        const wrap =
          0.5 +
          0.5 *
            Math.cos(
              tau * pinch +
                0.32 * Math.cos(t * 57 + a) +
                1.3 * Math.sin(2 * a + 0.65 * Math.sin(31 * t)) +
                0.32 * Math.sin(7 * a),
            )
        // Unevenly gathered centres and hems. Keep the long strands
        // running into the wraps rather than repeating round beads.
        const puff =
          0.5 +
          0.5 * Math.cos(7 * (a + twist) + 0.82 * Math.sin(2 * a + tau * pinch) + 0.4 * Math.sin(39 * t))
        const hem = drop ? Math.abs(t - 0.906) : Math.abs(Math.abs(t - centre) - 0.093)
        const piping = 1 - step(hem, 0.001, 0.009)
        const fullnessAtAngle =
          T.MathUtils.lerp(
            0.77 + 0.22 * ridge ** 0.5 + 0.018 * Math.sin(19 * a + 6 * t),
            0.772 + 0.21 * wrap + 0.17 * puff,
            bound,
          ) +
          piping * 0.093
        const finish = drop ? Math.sqrt(1 - step(t, 0.946 + 0.035 * puff, 1)) : 1
        const r = radius * fullnessAtAngle * finish
        const point = p
          .clone()
          .addScaledVector(up, r * Math.cos(a))
          .addScaledVector(out, r * Math.sin(a) * (drop ? 0.9 : 0.69))
        const sheen = T.MathUtils.lerp(0.21 + 0.68 * ridge, 0.06 + 0.57 * wrap + 0.37 * puff, bound)
        const c = shadow.clone().lerp(gold, sheen + 0.11 * piping)
        positions.push(point.x, point.y, point.z)
        colors.push(c.r, c.g, c.b)
        uv.push(0.24 * Math.cos(a + twist), t * (drop ? 6 : 9))
        if (j === n) continue
        const i = start + j * sides + k,
          l = start + j * sides + ((k + 1) % sides)
        if (drop && j === n - 1) indices.push(i, l, start + n * sides)
        else indices.push(i, l, i + sides, l, l + sides, i + sides)
      }
    }
  }
  sweep(curve(paths[0]), false, 0.521)
  sweep(curve(paths[1]), false, 0.501)
  for (const p of drops) sweep(curve(p), true, 0)
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  setSmoothNormals(geo)
  return geo
}
