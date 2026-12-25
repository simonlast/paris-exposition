import * as T from 'three'
import type { Put } from '../street'
import type { Finishes } from '../../../kit/streetMaterials'
import { Mold } from '../../../geometry/mold.ts'
import { decorator } from './herbstPlan.ts'
import { herbstName } from './herbstName.ts'
import { both } from '../../../kit/kit.ts'

const { half, lift, porch, head, sill, room, ceiling, back } = decorator
// The river front keeps its own frame, measured from deck() and centred
// 460 mm to the north, with panes 40 mm behind its face.
const river = { x: -0.46, y: 1.918, z: -5.5085, width: 3.265, height: 3.354 }

// Voile over the whole river window, as in the report plate XXX. It hangs in
// loose folds and gathers a little on the floor.
export function voile() {
  const mold = new Mold()
  const n = 46 * 6,
    rows = 10
  const at = (j: number, i: number) => {
    const u = j / n,
      v = i / rows
    const a = u * 46 * Math.PI * 2
    const deep = (0.012 + 0.008 * Math.sin(u * 23) + 0.005 * Math.sin(u * 61 + 2)) * (0.75 + 0.35 * v)
    const foot = Math.max(0, v - 0.96) * 25
    return new T.Vector3(
      -1.42 + 2.85 * u + 0.012 * v * Math.sin(u * 17),
      lift + 2.66 - 2.545 * v + 0.004 * Math.sin(a * 0.5) * foot,
      -back +
        0.155 +
        deep * Math.sin(a + 0.9 * Math.sin(u * 31 + v * 1.7)) +
        0.03 * foot * (0.5 + 0.5 * Math.sin(u * 40)),
    )
  }
  for (let i = 0; i < rows; i++) mold.span(n, (j) => [at(j, i + 1), at(j, i)])
  const mesh = mold.geometry()
  mesh.name = 'Herbst veil'
  // Three sorts transparent batches by their bounding-sphere centres. Keep
  // the cloth between the two panes from both sides: centre a sphere that
  // holds it on the line that joins them.
  const front = new T.Vector3(0, lift + (sill + head) / 2, -porch),
    rear = new T.Vector3(river.x, river.y, river.z)
  const centre = front.clone().lerp(rear, (back - 0.155 - porch) / (-river.z - porch))
  const p = mesh.attributes.position,
    q = new T.Vector3()
  let radius = 0
  for (let i = 0; i < p.count; i++)
    radius = Math.max(radius, centre.distanceTo(q.fromBufferAttribute(p, i)))
  mesh.boundingSphere = new T.Sphere(centre, radius + 0.001)
  return mesh
}

// René Herbst, plot 27, Rapport général XI pl. XXX. Porch, door, furniture and
// the draped figure are baked by tools/storefront/herbst.mjs. This file holds
// the plain shell, the panes and the river front.
export function herbst(put: Put, m: Finishes, cube: T.BufferGeometry, plane: T.BufferGeometry) {
  const box = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    c: number,
    at: number = lift,
  ) => put(cube, m.stone, c, (x0 + x1) / 2, (y0 + y1) / 2 + at, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0)
  const lining = 0x4a4038,
    plaster = 0xcfc5b1,
    dark = 0x2d2826
  // Lining of the room, behind the papered walls.
  box(-room, room, 0, decorator.floor - 0.004, -back, -porch, lining)
  box(-room, room, ceiling + 0.02, ceiling + 0.2, -back, -porch, lining)
  box(-room, room, head + 0.06, decorator.top, -porch - 0.02, -0.1, lining)
  for (const s of both)
    box(
      Math.min(s * (room + 0.02), s * 1.72),
      Math.max(s * (room + 0.02), s * 1.72),
      0,
      ceiling,
      -back,
      -0.08,
      lining,
    )
  // The left cheek is solid behind its door.
  box(-room, -half - 0.062, 0, head, -porch, -0.09, lining)

  // Every pane is drawn from both sides. The far skin comes first.
  const high = head - sill
  const front = plane.clone(),
    rear = plane.clone(),
    cheek = plane.clone()
  const glaze = (g: T.BufferGeometry, z: number, turn: number) =>
    g === rear
      ? put(
          rear,
          m.secondaryGlass,
          0xffffff,
          river.x,
          river.y,
          z,
          river.width,
          river.height,
          1,
          0,
          0,
          turn,
        )
      : put(
          front,
          m.secondaryGlass,
          0xffffff,
          0,
          lift + sill + high / 2,
          z,
          2 * half - 0.1,
          high,
          1,
          0,
          0,
          turn,
        )
  glaze(rear, river.z + 0.0015, 0)
  glaze(front, -porch - 0.0085, 0)
  glaze(front, -porch - 0.0115, Math.PI)
  glaze(rear, river.z - 0.0015, Math.PI)
  const deep = porch - 0.12
  put(
    cheek,
    m.secondaryGlass,
    0xffffff,
    half + 0.012,
    lift + sill + high / 2,
    -0.11 - deep / 2,
    deep,
    high,
    1,
    0,
    0,
    -Math.PI / 2,
  )

  // The polished porch floor. Like the panes it mirrors what stands over it.
  put(
    plane,
    m.secondaryGlass,
    0xffffff,
    0,
    lift + 0.003,
    -(porch + 0.045) / 2,
    2 * half,
    porch - 0.045,
    1,
    -Math.PI / 2,
  )

  put(herbstName(), m.stone, 0x2a231e, 0, lift + head, 0.004, 1, 1, 1)
  for (const { geometry, material } of m.herbst) put(geometry, material, 0xffffff, 0, lift, 0, 6, 6, 6)
  put(voile(), m.herbstVeil, 0xf6eee1, 0, 0, 0, 1, 1, 1)

  // River front. Stepped returns take up the two unequal margins of this bay.
  for (const s of both) {
    const inner = s < 0 ? 1.28 : 1.143,
      wide = 1.66 - s * 0.46 - inner
    const [a, b] = [s * inner, s * (inner + wide)]
    box(Math.min(a, b), Math.max(a, b), 0.205, 3.609, -5.486, -5.31, plaster, 0)
    put(cube, m.bronze, dark, s * (inner + 0.022), 1.653, -5.44, 0.056, 2.822, 0.15)
  }
  box(-1.3015, 1.1645, 3.021, 3.595, -5.478, -5.31, 0xede5d4, 0)
  put(cube, m.bronze, dark, -0.0685, 0.265, -5.465, 2.47, 0.083, 0.106)
  put(cube, m.bronze, dark, -0.0685, 3.02, -5.461, 2.47, 0.046, 0.11)
  for (const u of [-0.583, 0.46]) put(cube, m.bronze, dark, u, 1.65, -5.4, 0.046, 2.76, 0.05)
}
