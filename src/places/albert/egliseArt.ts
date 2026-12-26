import * as T from 'three'
import { group } from '../../kit/kit.ts'
import { painting, paintedForm } from '../../kit/paintings.ts'
import { inner, retable, rise, table } from './eglisePlan.ts'
import { lights } from './egliseShell.ts'

// The painted choir of the village church, from plate CNAM-II-25 by way of
// tools/egliseMurals.py: Maurice Denis on the end wall, Georges Desvallières over the altar,
// two frescoes by Marret beside the arch and De Maistre's angels on the ceiling.
// Colours are not recorded: the plate is one tone, and so are the pictures.
const { arch, back, dado } = inner
const end = -10.9
export function egliseArt() {
  group(0, rise, 0, 0, () => {
    const sheet = (
      name: string,
      l: number,
      b: number,
      r: number,
      t: number,
      z: number,
      tone: number,
      oil = false,
    ) =>
      painting(
        name,
        [
          [l, b],
          [r, b],
          [r, t],
          [l, t],
        ],
        0,
        0,
        z,
        { tone, oil },
      )
    // The end wall stops at the ceiling, which is nearly flat there.
    painting(
      'eglise-denis',
      [
        [-2.42, 3.95],
        [2.42, 3.95],
        ...Array.from({ length: 25 }, (_, i): [number, number] => {
          const a = (i / 24) * Math.PI
          return [2.42 * Math.cos(a), 7.94 + 0.26 * Math.sin(a)]
        }),
      ],
      0,
      0,
      back + 0.004,
      { tone: 0xa49781 },
    )
    sheet('eglise-face', -1.4, 2.02, 1.3, 3.9, retable.z, 0x7d7060, true)
    sheet('eglise-angel', -3.355, 3.1, -2.415, 6.6, -10.552, 0xc3b6a2)
    sheet('eglise-mary', 2.48, 3.4, 3.36, 6.9, -10.552, 0xcabeab)
    sheet('eglise-altar', table.x - 0.75, 0.75, table.x + 0.75, 1.22, table.front - 0.05, 0x8a7d68)
    side(-1)
    side(1)
    ceiling()
  })
}
// Plaster above the dado with three lights cut in it. The picture runs from the end wall to
// the arch on the west side, and the other way on the east side.
function side(s: number) {
  const [b, t] = [dado, 7.95]
  const line = [
    [back, b],
    [end, b],
    [end, t],
    [back, t],
  ].map(([z, y]) => new T.Vector2(z, y))
  const shape = new T.Shape(line)
  for (const z of lights.at) {
    const [l, r] = [z - lights.wide / 2, z + lights.wide / 2]
    shape.holes.push(
      new T.Path(
        [
          [l, lights.bottom],
          [l, lights.top],
          [r, lights.top],
          [r, lights.bottom],
        ].map(([p, q]) => new T.Vector2(p, q)),
      ),
    )
  }
  const flat = new T.ShapeGeometry(shape)
  const p = flat.attributes.position
  const uv = flat.attributes.uv
  const n = flat.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const [z, y] = [p.getX(i), p.getY(i)]
    const u = (z - back) / (end - back)
    uv.setXY(i, s < 0 ? u : 1 - u, (y - b) / (t - b))
    p.setXYZ(i, s * (arch - 0.004), y, z)
    n.setXYZ(i, -s, 0, 0)
  }
  paintedForm(s < 0 ? 'eglise-side' : 'eglise-side-east', facing(flat, -s), 0x9a8d7a)
}
// Turn the triangles so that they look along x in the given direction.
function facing(g: T.BufferGeometry, way: number) {
  const [p, k] = [g.attributes.position, g.index!]
  for (let i = 0; i < k.count; i += 3) {
    const [a, b, c] = [k.getX(i), k.getX(i + 1), k.getX(i + 2)]
    const area =
      (p.getY(b) - p.getY(a)) * (p.getZ(c) - p.getZ(a)) -
      (p.getZ(b) - p.getZ(a)) * (p.getY(c) - p.getY(a))
    if (area * way < 0) {
      k.setX(i + 1, c)
      k.setX(i + 2, b)
    }
  }
  return g
}
// The ceiling of the choir: almost flat at the end wall, it rises to the arch. The picture is
// unrolled along the curve.
function ceiling() {
  const n = 36
  const [pos, uv, index]: number[][] = [[], [], []]
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI
    for (const [k, z] of [back, end].entries()) {
      pos.push(-arch * Math.cos(a), 7.94 + (k ? 1.05 : 0.25) * Math.sin(a), z)
      uv.push(i / n, 1 - k)
    }
  }
  for (let i = 0; i < n; i++) {
    const a = 2 * i
    index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  paintedForm('eglise-ceiling', g, 0x817567)
}
