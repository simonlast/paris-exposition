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
