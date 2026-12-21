import { ShapeUtils, Vector2, Vector3 } from 'three'
import { Mold } from './geometry/mold.ts'

// Extruded profiles measured in millimetres.
// Maciet 309-20-39 and EALP 0 222 indicate the display, not finger lengths.
function skin(name: string, profile: number[][], radius: number) {
  const p = profile.map(([x, y]) => new Vector2(x / 1000, y / 1000))
  if (ShapeUtils.isClockWise(p)) p.reverse()
  const form = new Mold()
  const n = p.length
  for (const sign of [1, -1]) for (const v of p) form.vertex(new Vector3(v.x, v.y, sign * radius))
  for (const [a, b, c] of ShapeUtils.triangulateShape(p, []))
    form.indices.push(a, b, c, n + c, n + b, n + a)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    form.indices.push(i, n + i, n + j, i, n + j, j)
  }
  const g = form.geometry()
  g.name = name
  return g
}

export const nib = skin(
  'East · nib',
  [
    [-31, 0],
    [31, 0],
    [31, 63],
    [22, 79],
    [27, 89],
    [16, 104],
    [0, 153],
    [-16, 104],
    [-27, 89],
    [-22, 79],
    [-31, 63],
  ],
  0.008,
)

const kid = skin(
  'East · glove',
  [
    [-50, 0],
    [46, 0],
    [38, 107],
    [48, 163],
    [51, 203],
    [48, 214],
    [40, 215],
    [34, 207],
    [29, 174],
    [25, 234],
    [18, 245],
    [10, 242],
    [7, 184],
    [4, 249],
    [-4, 256],
    [-12, 249],
    [-14, 184],
    [-21, 233],
    [-28, 239],
    [-36, 236],
    [-38, 223],
    [-37, 170],
    [-56, 194],
    [-67, 197],
    [-72, 188],
    [-63, 170],
    [-56, 150],
    [-38, 119],
  ],
  0.012,
)

// Draped on a presentation rod with the fingers hanging below the cuff.
export const glove = kid.rotateZ(Math.PI).translate(0, 0.256, 0)
// Cécil, plate XXI. Narrow heel and a continuous arched vamp, side view.
export const shoe = skin(
  'East · court shoe',
  [
    [-180, 0],
    [-144, 0],
    [-129, 52],
    [-107, 41],
    [-53, 4],
    [-33, 0],
    [56, 0],
    [93, 9],
    [92, 23],
    [75, 34],
    [12, 42],
    [-17, 62],
    [-43, 67],
    [-59, 53],
    [-76, 53],
    [-106, 77],
    [-120, 113],
    [-147, 128],
    [-181, 132],
    [-189, 112],
    [-183, 76],
  ],
  0.036,
)

// One flared evening coat. Height 1, breadth in metres. A scalloped
// skirt falls from the shoulders. The sleeves hang forward at the wrist.
function garment() {
  const f = new Mold()
  // Horizontal ellipses, in ascending order. Pinch the fabric down the
  // front edges and relieve it in long shallow folds toward the hem.
  function loft(rows: number[][], sides: number, side = 0) {
    const start = f.p.length / 3
    for (const [h, w, d, x, z, r] of rows) {
      for (let i = 0; i < sides; i++) {
        const t = (i * 2 * Math.PI) / sides
        const a = 1 + r * (Math.cos(7 * t + 0.6 * h) + 0.38 * Math.sin(3 * t))
        const j = f.vertex(
          new Vector3(
            side * x + w * a * Math.sin(t),
            h + 0.16 * r * (1 - Math.cos(t)),
            z + d * a * Math.cos(t),
          ),
        )
        const k = i === sides - 1 ? j - sides + 1 : j + 1
        if (j >= start + sides) f.indices.push(j - sides, k - sides, j, k - sides, k, j)
      }
    }
    const cap = (j: number, top: boolean) => {
      const [y, , , x, z] = rows[top ? rows.length - 1 : 0]
      const c = f.vertex(new Vector3(side * x, y, z))
      for (let i = 0; i < sides; i++) {
        const a = j + i,
          b = j + ((i + 1) % sides)
        if (top) f.indices.push(c, a, b)
        else f.indices.push(c, b, a)
      }
    }
    cap(f.p.length / 3 - sides, true)
    cap(start, false)
  }
  loft(
    [
      [0, 0.313, 0.169, 0, 0, 0.123],
      [0.029, 0.329, 0.183, 0, 0, 0.142],
      [0.084, 0.326, 0.193, 0, 0, 0.128],
      [0.47, 0.261, 0.16, 0, 0, 0.074],
      [0.635, 0.207, 0.135, 0, 0.009, 0.036],
      [0.792, 0.231, 0.152, 0, 0.012, 0.02],
      [0.908, 0.253, 0.141, 0, 0.004, 0.01],
      [0.947, 0.191, 0.108, 0, 0, 0.005],
      [0.982, 0.104, 0.094, 0, 0, 0],
    ],
    24,
  )
  for (const side of [-1, 1])
    loft(
      [
        [0.386, 0.084, 0.084, 0.297, 0.132, 0],
        [0.483, 0.088, 0.09, 0.304, 0.1, 0.035],
        [0.532, 0.063, 0.073, 0.306, 0.078, 0.02],
        [0.699, 0.071, 0.081, 0.287, 0.024, 0.03],
        [0.857, 0.082, 0.096, 0.252, 0.009, 0.02],
        [0.909, 0.078, 0.073, 0.215, 0.005, 0],
        [0.942, 0.054, 0.053, 0.178, 0, 0],
      ],
      10,
      side,
    )
  const g = f.geometry()
  g.name = 'East · coat'
  return g
}
export const wrap = garment()
function fur() {
  const f = new Mold()
  const line: [number, number, number][] = []
  for (const s of [-1, 1]) {
    const start = f.p.length / 3
    f.line(
      [
        [s * 0.294, 0.38, 0.135],
        [s * 0.296, 0.408, 0.127],
        [s * 0.307, 0.49, 0.093],
      ],
      0.093,
      10,
    )
    for (const end of [0, 1]) {
      const i = start + end * 20
      const c = f.vertex(end ? new Vector3(s * 0.307, 0.49, 0.093) : new Vector3(s * 0.294, 0.38, 0.135))
      for (let k = 0; k < 10; k++) {
        const a = i + k,
          b = i + ((k + 1) % 10)
        if (end) f.indices.push(c, a, b)
        else f.indices.push(c, b, a)
      }
    }
    const half: [number, number, number][] = [
      [s * 0.079, 0.692, 0.156],
      [s * 0.091, 0.8, 0.153],
      [s * 0.124, 0.914, 0.115],
      [s * 0.133, 0.955, 0.084],
      [s * 0.124, 0.988, 0.009],
      [s * 0.09, 1, -0.068],
    ]
    if (s < 0) line.push(...half, [0, 1.004, -0.078])
    else line.push(...half.reverse())
  }
  // Return to the first loop itself. Parallel transport around a bent
  // collar can otherwise leave a twist and an open seam at the throat.
  line.push([0, 0.618, 0.14])
  const first = f.p.length / 3
  for (let j = 0; j < line.length; j++) {
    const pos = (offset: number) => new Vector3(...line[(j + offset + line.length) % line.length])
    const t = pos(1).sub(pos(-1)).normalize()
    const u = t
      .clone()
      .cross(new Vector3(0, 1, -1))
      .normalize()
    const v = t.clone().cross(u)
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5
      const p = f.vertex(
        pos(0)
          .addScaledVector(u, 0.057 * Math.cos(a))
          .addScaledVector(v, 0.057 * Math.sin(a)),
      )
      const q = i === 9 ? p - 9 : p + 1
      const delta = j === line.length - 1 ? first - p + i : 10
      f.indices.push(p, q, p + delta, q, q + delta, p + delta)
    }
  }
  const g = f.geometry()
  g.name = 'East · fur'
  return g
}
export const collar = fur()
